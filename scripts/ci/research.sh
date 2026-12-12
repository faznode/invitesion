#!/usr/bin/env bash
# CI job "research" (B-020): the research repository's own checks: references, the commit guard (privacy, showcase links,
# eligibility), derived outputs reproduce, dispositions agree with the upgrade order, and the research-tool unit tests.
# Read-only; Python standard library, Node, tar and local Git history including 097aa89; no network.
#   bash scripts/ci/research.sh            # GIT=… overrides the git command (the commit guard needs a repository)
set -euo pipefail
cd "$(dirname "$0")/../.."
. scripts/ci/lib.sh
export GIT=${GIT:-git}
R=invitation-research

# The owner removes the research archive by hand; this job checks nothing else, so it retires with the folder (A.6).
if [ ! -d "$R" ]; then
  echo "ci: research archive absent; job retired with the folder (A.6)"
  exit 0
fi

# The archive cites the application as audited, before the roster consolidation and route translations.
# Do not accept historical evidence for changed research, or use it to check the maintained guide.
frozen_references() (
  local audited=097aa89e66553bff08d6e8c8b3b92070f451ea59 snapshot extras
  local -a repo
  read -r -a repo <<< "$GIT"
  if ! "${repo[@]}" cat-file -e "$audited^{commit}" 2>/dev/null; then
    echo "research: the archived audit requires commit $audited in local history" >&2
    return 1
  fi
  "${repo[@]}" diff --quiet "$audited" -- "$R" archive/README.md || {
    echo 'research: archived sources differ from the audited revision' >&2
    return 1
  }
  extras=$("${repo[@]}" ls-files --others --exclude-standard -- "$R") || return 1
  if [ -n "$extras" ]; then
    echo 'research: unexpected untracked files in the frozen archive' >&2
    return 1
  fi
  snapshot=$(mktemp -d) || return 1
  trap 'rm -rf -- "$snapshot"' EXIT
  "${repo[@]}" archive "$audited" | tar -xf - -C "$snapshot" || return 1
  python3 -B "$snapshot/$R/_tools/safety/check-references.py"
)

step "frozen references resolve on audited source" frozen_references
step "live references resolve on current source" node scripts/check-docs-links.mjs
step "commit guard" bash "$R/_tools/safety/commit-guard.sh"
step "feature matrix reproduces" python3 -B "$R/05-feature-matrix/build-matrix.py" --check
step "idea ranking reproduces" python3 -B "$R/07-ideation/score-ideas.py" --check
step "dispositions agree with the upgrade order" python3 -B "$R/06-gap-analysis/check-dispositions.py"
step "benchmark pack reproduces" python3 -B "$R/_tools/capture/benchmark-pack.py" --check
for test in "$R"/_tools/*/test_*.py; do
  step "unit: ${test#"$R"/_tools/}" python3 -B "$test"
done
ci_finish
