# 02: Hermes agent: post-to-firestore

**What to build:**

A Hermes agent that reads JSON input from crons, validates it, posts to Firestore with retry logic, and exits with appropriate codes:
- Agent accepts JSON input: `{ job_name, status, output, timestamp, duration }`
- Validates all required fields present and typed correctly
- If output >1MB: uploads to Cloud Storage, embeds logUrl in Firestore doc
- Creates Firestore doc at `/categories/{job_name}/posts/{timestamp}`
- Writes fields: title, category, timestamp, status, output, duration, logUrl
- On Firestore error: retries 3x with exponential backoff (1s, 2s, 4s)
- If all retries fail: logs error, exits code 1 (cron fails)
- On success: exits code 0

**Blocked by:** 01 (Firestore must exist to write to)

**Status:** ready-for-agent

- [ ] Agent reads JSON from stdin
- [ ] Input validation (required fields, types)
- [ ] Cloud Storage upload for output >1MB (with logUrl return)
- [ ] Firestore document creation with all required fields
- [ ] Retry logic: 3 attempts, exponential backoff (1s, 2s, 4s)
- [ ] Error handling: logs to stderr, exits non-zero on failure
- [ ] Success case: exits 0
- [ ] Test: Mock JSON input → Firestore doc created
- [ ] Test: Simulate Firestore failure → verify retries + exit 1
- [ ] Test: Output >1MB → Cloud Storage upload + logUrl set
