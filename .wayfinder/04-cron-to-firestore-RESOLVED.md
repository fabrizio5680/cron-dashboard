## Question

How do the 6 cron jobs post their output to Firestore? Design the integration layer.

## Resolution

**Agent architecture:**
- One shared Hermes agent that all 6 crons call
- Single point of logic, centralized error handling, easy to maintain
- ~3,000 tokens/day total (negligible cost)

**Agent input contract (JSON):**
```json
{
  "job_name": "ai-skills-top-10",
  "status": "success|fail|warning",
  "output": "cron stdout text",
  "timestamp": "2026-11-06T09:30:00Z",
  "duration": 42
}
```
- Explicit contract, no guessing
- Easy to test and validate

**Firestore authentication:**
- Firebase service account key (JSON file in Hermes secrets)
- Works anywhere (laptop, cron env, CI)
- Agent loads key, signs requests to Firestore
- Service account UID is embedded in Firestore security rules (from Q4 of ticket 03)

**Agent logic flow:**
1. Validate JSON input
2. Extract fields (job_name, status, output, timestamp, duration)
3. If output > 1 MB: store in Cloud Storage, set `logUrl`
4. Create Firestore doc at `/categories/{job_name}/posts/{timestamp}`
5. Write fields: `title`, `category`, `timestamp`, `status`, `output`, `duration`, `logUrl`
6. On error: retry 3x with exponential backoff (1s, 2s, 4s)
7. If all retries fail: exit with error (cron sees non-zero exit, alerts you)
8. On success: exit 0

**Cron wrapper (simple bash):**
```bash
# After cron job finishes, call Hermes agent
hermes-agent post-to-firestore <<EOF
{
  "job_name": "ai-skills-top-10",
  "status": "$STATUS",
  "output": "$(cat /path/to/output.log)",
  "timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "duration": $((END_TIME - START_TIME))
}
EOF
```

**Deployment checklist:**
1. Generate Firebase service account key (Google Cloud Console)
2. Store key in Hermes secrets (e.g., `~/.hermes/secrets/firebase-sa-key.json`)
3. Extract service account UID, add to Firestore security rules
4. Create Hermes agent (or skill) that reads JSON, writes to Firestore
5. Update each cron job script to call agent after completion
6. Test with one cron, verify doc appears in Firestore
7. Deploy to all 6 crons

**Error scenarios:**
- Firestore down: agent retries 3x, then fails cron → you see exit code 1, can investigate
- Invalid input: agent validates JSON, logs error, fails cron
- Output too large: agent uploads to Cloud Storage, sets `logUrl`, continues
