#!/usr/bin/env bash
# SessionStart hook: says when this checkout lacks commits from origin/master, so work isn't scoped from a stale tree.
cd "${CLAUDE_PROJECT_DIR:-.}" || exit 0
timeout 5 git fetch -q origin master 2>/dev/null
behind=$(git rev-list --count HEAD..origin/master 2>/dev/null) || exit 0
where=$(git branch --show-current)
if [ "$behind" -gt 0 ]; then
  echo "This checkout (${where:-detached at $(git rev-parse --short HEAD)}) lacks $behind commits from origin/master. Branch new work from origin/master, not from here."
fi
exit 0
