#!/usr/bin/env bash
# Post finished Hermes cron runs to the dashboard (Firestore) via agent/post-to-firestore.js.
#
# Hermes jobs are LLM prompts run by the Hermes scheduler, not shell scripts, so there is no
# per-job script to wrap. This sweeper is the "wrapper": a systemd timer runs it every 2 min; it
# reads finished runs from executions.db, builds the agent JSON, and pipes it to the agent.
# Exit code = 1 if any agent call failed (that run stays unposted and is retried next sweep).
# If the same run fails on ALERT_AFTER consecutive sweeps, one Telegram message is sent via `hermes send`.
#
# Env: HERMES_CRON_DIR (~/.hermes/cron), POST_STATE_FILE (~/.hermes/cron/dashboard-posted.txt),
#      POST_AGENT_CMD (node /home/ubuntu/git/cron-dashboard/agent/post-to-firestore.js),
#      POST_ALERT_CMD (~/.local/bin/hermes send -q --to telegram; message on stdin)
set -u
CRON_DIR=${HERMES_CRON_DIR:-$HOME/.hermes/cron}
STATE=${POST_STATE_FILE:-$CRON_DIR/dashboard-posted.txt}
FAILS=$STATE.failures
AGENT=${POST_AGENT_CMD:-node /home/ubuntu/git/cron-dashboard/agent/post-to-firestore.js}
ALERT=${POST_ALERT_CMD:-$HOME/.local/bin/hermes send -q --to telegram}
ALERT_AFTER=3
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
exec 9>"$STATE.lock"; flock -n 9 || exit 0  # a previous sweep is still running

# First run: mark all history as posted so we don't backfill every past run.
SEED=0; [ -f "$STATE" ] || { SEED=1; : > "$STATE"; }

# One TSV line per unposted finished run: id, job_name, title, status, timestamp, duration, format, output file.
python3 - "$CRON_DIR" "$STATE" "$TMP" "$SEED" > "$TMP/runs.tsv" <<'PY' || exit 1
import json, os, re, sqlite3, sys
from datetime import datetime, timezone
cron, state, tmp, seed = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4] == "1"
jobs = {j["id"]: j for j in json.load(open(f"{cron}/jobs.json"))["jobs"]}
posted = set(open(state).read().split())
db = sqlite3.connect(f"file:{cron}/executions.db?mode=ro", uri=True)
rows = db.execute("select id, job_id, status, started_at, finished_at, error from executions "
                  "where status in ('completed','failed') and finished_at is not null order by finished_at").fetchall()
if seed:
    open(state, "a").write("".join(r[0] + "\n" for r in rows)); sys.exit(0)
def utc(t):  # Hermes writes aware ISO (+00:00); treat a naive value as UTC.
    d = datetime.fromisoformat(t)
    return d.astimezone(timezone.utc) if d.tzinfo else d.replace(tzinfo=timezone.utc)
for eid, job, status, started, finished, error in rows:
    if eid in posted or job not in jobs: continue
    s = utc(started or finished); f = utc(finished)
    script_job = jobs[job].get("no_agent", False)
    # Hermes writes one output file per run into output/<job_id>/; pick the newest one inside the run window.
    out, best, has_response = "", None, False
    d = f"{cron}/output/{job}"
    if os.path.isdir(d):
        for n in os.listdir(d):
            m = os.path.getmtime(f"{d}/{n}")
            if s.timestamp() - 5 <= m <= f.timestamp() + 120 and (best is None or m > best[0]): best = (m, f"{d}/{n}")
    if best:
        # Agent jobs: keep only the "## Response" section (drop the prompt). Script jobs: whole file.
        parts = ("\n" + open(best[1], errors="replace").read()).split("\n## Response\n", 1)
        has_response, out = len(parts) == 2, parts[-1]
    # Script jobs never write a Response section, so only agent jobs are judged on it.
    if status != "completed": result = "fail"
    elif not out.strip() or (not script_job and not has_response): result = "warning"
    else: result = "success"
    if error: out = f"{error}\n\n{out}"
    path = f"{tmp}/{eid}.out"; open(path, "w").write(out.strip())
    title = jobs[job]["name"]
    slug = re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
    print("\t".join([eid, slug, title.replace("\t", " "), result,
                     f.strftime("%Y-%m-%dT%H:%M:%SZ"), str(round((f - s).total_seconds())),
                     "text" if script_job else "markdown", path]))
PY

# Consecutive failed posts per run, one "<id> <count>" line each.
touch "$FAILS"
rc=0
while IFS=$'\t' read -r id job title status ts dur fmt out; do
  # --rawfile, not --arg: outputs >128KB overflow the per-argument limit.
  if jq -n --arg job_name "$job" --arg title "$title" --arg run_id "$id" --arg status "$status" \
       --arg timestamp "$ts" --argjson duration "$dur" --arg format "$fmt" --rawfile output "$out" \
       '{job_name:$job_name,title:$title,run_id:$run_id,status:$status,output:$output,timestamp:$timestamp,duration:$duration,format:$format}' | $AGENT; then
    echo "$id" >> "$STATE"
    grep -v "^$id " "$FAILS" > "$FAILS.tmp"; mv "$FAILS.tmp" "$FAILS"
  else
    echo "post-hermes-runs: agent failed for $job run $id" >&2; rc=1
    n=$(( $(awk -v id="$id" '$1==id{print $2}' "$FAILS") + 1 ))
    { grep -v "^$id " "$FAILS"; echo "$id $n"; } > "$FAILS.tmp"; mv "$FAILS.tmp" "$FAILS"
    # The count equals ALERT_AFTER only once, so a run is never alerted twice; retries go on.
    if [ "$n" -eq "$ALERT_AFTER" ]; then
      printf 'Cron dashboard: posting "%s" run %s (%s) failed on %s sweeps in a row. Still retrying.\n' \
        "$title" "$id" "$ts" "$n" | $ALERT || echo "post-hermes-runs: alert send failed for run $id" >&2
    fi
  fi
done < "$TMP/runs.tsv"
exit $rc
