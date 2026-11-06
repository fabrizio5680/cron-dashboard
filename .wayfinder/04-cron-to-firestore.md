## Question

How do the 6 cron jobs post their output to Firestore? Design the integration layer.

**What to clarify:**
- One Hermes agent that all 6 crons call, or wrapper scripts per job?
- Agent input: cron name, status, output text, timestamp (cron provides these, or agent extracts?)
- Firestore write: document create with retries, error handling, what if Firestore is down?
- Auth to Firestore: Firebase service account key (provisioned where?), or ambient (cron runs as user with gcloud auth)?
- Metadata extraction: parse cron output for run duration, success/failure, alerts?

**Deliverable:** Integration design (agent interface, input/output contract, error handling, deployment model for secrets/auth).

## Blocking

- `02-firestore-schema` (schema drives what fields the agent writes)
- `03-firebase-auth-deploy` (auth design affects cron-to-Firestore auth story)
