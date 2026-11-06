#!/usr/bin/env bash
# Shell test harness for cron/post-hermes-runs.sh. Run: bash cron/test/post-hermes-runs.test.sh
set -u
HERE=$(cd "$(dirname "$0")" && pwd)
SUT="$HERE/../post-hermes-runs.sh"
fails=0
check() { if [ "$2" = "$3" ]; then echo "ok - $1"; else echo "not ok - $1 (want '$3' got '$2')"; fails=$((fails+1)); fi; }

# Fake Hermes cron dir (jobs.json, executions.db, output/) plus a fake agent that logs stdin.
setup() {
  T=$(mktemp -d); export HERMES_CRON_DIR="$T/cron" POST_STATE_FILE="$T/posted"
  mkdir -p "$HERMES_CRON_DIR/output/job1"
  echo '{"jobs":[{"id":"job1","name":"AI Skills Top 10"}]}' > "$HERMES_CRON_DIR/jobs.json"
  python3 -c "import sqlite3,sys;c=sqlite3.connect(sys.argv[1]);c.execute('create table executions(id text, job_id text, status text, started_at text, finished_at text, error text)');c.commit()" "$HERMES_CRON_DIR/executions.db"
  printf '#!/usr/bin/env bash\ncat >> "$FAKE_AGENT_LOG"; echo >> "$FAKE_AGENT_LOG"; exit "${FAKE_AGENT_EXIT:-0}"\n' > "$T/agent"
  chmod +x "$T/agent"
  export POST_AGENT_CMD="$T/agent" FAKE_AGENT_LOG="$T/agent.log" FAKE_AGENT_EXIT=0
  printf '#!/usr/bin/env bash\ncat >> "$FAKE_ALERT_LOG"; echo "<<END>>" >> "$FAKE_ALERT_LOG"\n' > "$T/alert"
  chmod +x "$T/alert"
  export POST_ALERT_CMD="$T/alert" FAKE_ALERT_LOG="$T/alert.log"
  : > "$FAKE_AGENT_LOG"; : > "$FAKE_ALERT_LOG"
}
add_exec() { # id status started finished [error]
  python3 -c "import sqlite3,sys;a=sys.argv;c=sqlite3.connect(a[1]);c.execute('insert into executions values(?,?,?,?,?,?)',(a[2],'job1',a[3],a[4] or None,a[5] or None,a[6] if len(a)>6 else None));c.commit()" \
    "$HERMES_CRON_DIR/executions.db" "$@"
}
add_output() { # file content; mtime inside the run window
  printf '%s' "$2" > "$HERMES_CRON_DIR/output/job1/$1"
  touch -d "2026-11-06T09:01:00Z" "$HERMES_CRON_DIR/output/job1/$1"
}
field() { jq -r "$1" < "$FAKE_AGENT_LOG"; }
posts() { grep -c '"job_name"' "$FAKE_AGENT_LOG"; }

# 1: completed run posts success with response section only
setup; touch "$POST_STATE_FILE"
add_exec e1 completed 2026-11-06T09:00:10.5+00:00 2026-11-06T09:01:40.2+00:00
add_output r.md $'# Cron Job\n## Prompt\nsecret prompt "q"\n## Response\nline1 "quoted"\nline2'
bash "$SUT"; check "exit 0 on success" $? 0
check "job_name slug" "$(field .job_name)" ai-skills-top-10
check "title is display name" "$(field .title)" "AI Skills Top 10"
check "run_id sent" "$(field .run_id)" e1
check "status success" "$(field .status)" success
check "output is response only" "$(field .output)" $'line1 "quoted"\nline2'
check "timestamp" "$(field .timestamp)" 2026-11-06T09:01:40Z
check "duration" "$(field .duration)" 90
check "agent job format markdown" "$(field .format)" markdown
bash "$SUT"; check "not reposted" "$(posts)" 1

# 2: failed run posts status=fail, error text as output
setup; touch "$POST_STATE_FILE"
add_exec e2 failed 2026-11-06T09:00:00+00:00 2026-11-06T09:00:05+00:00 boom
bash "$SUT"; check "status fail" "$(field .status)" fail
check "fail output has error" "$(field .output)" boom

# 3: agent failure propagates exit 1; run retried next sweep
setup; touch "$POST_STATE_FILE"
add_exec e3 completed 2026-11-06T09:00:00+00:00 2026-11-06T09:02:00+00:00
FAKE_AGENT_EXIT=1 bash "$SUT"; check "agent failure exits 1" $? 1
bash "$SUT"; check "retry exits 0" $? 0
check "posted again on retry" "$(posts)" 2

# 4: first run (no state file) seeds history without posting
setup
add_exec e4 completed 2026-11-06T09:00:00+00:00 2026-11-06T09:02:00+00:00
bash "$SUT"; check "seed exit 0" $? 0
check "seed posts nothing" "$(posts)" 0

# 5: running executions skipped
setup; touch "$POST_STATE_FILE"
add_exec e5 running 2026-11-06T09:00:00+00:00 ""
bash "$SUT"; check "running skipped" "$(posts)" 0

# 6: >1MB output passes intact (no argv limit)
setup; touch "$POST_STATE_FILE"
add_exec e6 completed 2026-11-06T09:00:00+00:00 2026-11-06T09:02:00+00:00
add_output big.md "## Response
$(head -c 1200000 /dev/zero | tr '\0' 'x')"
bash "$SUT"; check "big exit 0" $? 0
check "big output length" "$(field '.output|length')" 1200000

# 7: aware non-UTC and naive timestamps are converted to UTC
setup; touch "$POST_STATE_FILE"
add_exec e7 completed 2026-11-06T10:00:00+01:00 2026-11-06T10:01:40.9+01:00
bash "$SUT"; check "+01:00 converted to UTC" "$(field .timestamp)" 2026-11-06T09:01:40Z
check "+01:00 duration" "$(field .duration)" 101
setup; touch "$POST_STATE_FILE"
add_exec e7b completed 2026-11-06T09:00:00 2026-11-06T09:01:00
bash "$SUT"; check "naive treated as UTC" "$(field .timestamp)" 2026-11-06T09:01:00Z

# 8: completed with empty output or no Response section is a warning
setup; touch "$POST_STATE_FILE"
add_exec e8 completed 2026-11-06T09:00:00+00:00 2026-11-06T09:02:00+00:00
add_output r.md $'# Cron Job\n## Prompt\nonly a prompt'
bash "$SUT"; check "no Response section is warning" "$(field .status)" warning
setup; touch "$POST_STATE_FILE"
add_exec e8b completed 2026-11-06T09:00:00+00:00 2026-11-06T09:02:00+00:00
add_output r.md $'## Response\n  \n'
bash "$SUT"; check "empty response is warning" "$(field .status)" warning
setup; touch "$POST_STATE_FILE"
add_exec e8c completed 2026-11-06T09:00:00+00:00 2026-11-06T09:02:00+00:00
bash "$SUT"; check "no output file is warning" "$(field .status)" warning
setup; touch "$POST_STATE_FILE"
echo '{"jobs":[{"id":"job1","name":"Script Job","no_agent":true}]}' > "$HERMES_CRON_DIR/jobs.json"
add_exec e8d completed 2026-11-06T09:00:00+00:00 2026-11-06T09:02:00+00:00
add_output r.md '{"status": "complete"}'
bash "$SUT"; check "script job without Response section is success" "$(field .status)" success
check "script job format text" "$(field .format)" text

# 9: one Telegram alert after 3 consecutive failed posts of the same run, never twice
setup; touch "$POST_STATE_FILE"
add_exec e9 completed 2026-11-06T09:00:00+00:00 2026-11-06T09:02:00+00:00
export FAKE_AGENT_EXIT=1
bash "$SUT"; bash "$SUT"; check "no alert before 3 failures" "$(grep -c '<<END>>' "$FAKE_ALERT_LOG")" 0
bash "$SUT"; check "alert on 3rd failure" "$(grep -c '<<END>>' "$FAKE_ALERT_LOG")" 1
check "alert names the run" "$(grep -c 'e9' "$FAKE_ALERT_LOG")" 1
bash "$SUT"; bash "$SUT"; check "never alerts twice" "$(grep -c '<<END>>' "$FAKE_ALERT_LOG")" 1
check "keeps retrying after alert" "$(posts)" 5
export FAKE_AGENT_EXIT=0
bash "$SUT"; check "posts once it recovers" "$(posts)" 6
bash "$SUT"; check "no repost after recovery" "$(posts)" 6

[ "$fails" -eq 0 ] && echo "all passed" || { echo "$fails failed"; exit 1; }
