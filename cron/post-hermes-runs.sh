#!/usr/bin/env bash
# Post finished Hermes cron runs to the dashboard (Firestore) via agent/post-to-firestore.js.
#
# Hermes jobs are LLM prompts run by the Hermes scheduler, not shell scripts, so there is no
# per-job script to wrap. This sweeper is the "wrapper": a systemd timer runs it every 2 min; it
# reads finished runs from executions.db, builds the agent JSON, and pipes it to the agent.
# Exit code = 1 if any agent call failed (that run stays unposted and is retried next sweep).
#
# Env: HERMES_CRON_DIR (~/.hermes/cron), POST_STATE_FILE (~/.hermes/cron/dashboard-posted.txt),
#      POST_AGENT_CMD (node /home/ubuntu/git/cron-dashboard/agent/post-to-firestore.js)
set -u
CRON_DIR=${HERMES_CRON_DIR:-$HOME/.hermes/cron}
STATE=${POST_STATE_FILE:-$CRON_DIR/dashboard-posted.txt}
AGENT=${POST_AGENT_CMD:-node /home/ubuntu/git/cron-dashboard/agent/post-to-firestore.js}
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
exec 9>"$STATE.lock"; flock -n 9 || exit 0  # a previous sweep is still running

# First run: mark all history as posted so we don't backfill every past run.
SEED=0; [ -f "$STATE" ] || { SEED=1; : > "$STATE"; }

# One TSV line per unposted finished run: id, job_name, status, timestamp, duration, output file.
python3 - "$CRON_DIR" "$STATE" "$TMP" "$SEED" > "$TMP/runs.tsv" <<'PY' || exit 1
import json, os, re, sqlite3, sys
from datetime import datetime
cron, state, tmp, seed = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4] == "1"
names = {j["id"]: j["name"] for j in json.load(open(f"{cron}/jobs.json"))["jobs"]}
posted = set(open(state).read().split())
db = sqlite3.connect(f"file:{cron}/executions.db?mode=ro", uri=True)
rows = db.execute("select id, job_id, status, started_at, finished_at, error from executions "
                  "where status in ('completed','failed') and finished_at is not null order by finished_at").fetchall()
if seed:
    open(state, "a").write("".join(r[0] + "\n" for r in rows)); sys.exit(0)
for eid, job, status, started, finished, error in rows:
    if eid in posted or job not in names: continue
    s = datetime.fromisoformat(started or finished); f = datetime.fromisoformat(finished)
    # Hermes writes one output file per run into output/<job_id>/; pick the newest one inside the run window.
    out, best = error or "", None
    d = f"{cron}/output/{job}"
    if os.path.isdir(d):
        for n in os.listdir(d):
            m = os.path.getmtime(f"{d}/{n}")
            if s.timestamp() - 5 <= m <= f.timestamp() + 120 and (best is None or m > best[0]): best = (m, f"{d}/{n}")
    if best:
        # Agent jobs: keep only the "## Response" section (drop the prompt). Script jobs: whole file.
        out = ("\n" + open(best[1], errors="replace").read()).split("\n## Response\n", 1)[-1]
        if error: out = f"{error}\n\n{out}"
    path = f"{tmp}/{eid}.out"; open(path, "w").write(out.strip())
    slug = re.sub(r"[^a-z0-9]+", "-", names[job].lower()).strip("-")
    print("\t".join([eid, slug, "success" if status == "completed" else "fail",
                     f.strftime("%Y-%m-%dT%H:%M:%SZ"), str(round((f - s).total_seconds())), path]))
PY

rc=0
while IFS=$'\t' read -r id job status ts dur out; do
  # --rawfile, not --arg: outputs >128KB overflow the per-argument limit.
  if jq -n --arg job_name "$job" --arg status "$status" --arg timestamp "$ts" \
       --argjson duration "$dur" --rawfile output "$out" \
       '{job_name:$job_name,status:$status,output:$output,timestamp:$timestamp,duration:$duration}' | $AGENT; then
    echo "$id" >> "$STATE"
  else
    echo "post-hermes-runs: agent failed for $job run $id" >&2; rc=1
  fi
done < "$TMP/runs.tsv"
exit $rc
