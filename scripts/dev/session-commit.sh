#!/usr/bin/env bash
# Commit one step to `develop` while the hosting sandbox's own branch stays checked out.
#
# Why: the sandbox keeps a snapshot commit ("Initial commit from v0") on its own branch, and it has moved the
# checked-out branch back to that commit while a session was running (2026-12-07; engineer-handoff-prompt.md §8,
# case 4). A step committed on the checked-out branch was then on no branch at all. With this script HEAD stays on
# the sandbox's branch: the working files are staged into a separate index and committed on `develop`. A verified
# bundle is written outside the workspace only when a suffix is given: the owner asked for no bundle (2026-12-09),
# because the working files are the handover. SESSION_BASE names the bundle's base when `origin` is not the project's
# remote (the sandbox's snapshot has had a remote `origin` that is its own bundle file).
#
#   bash scripts/dev/session-commit.sh <message-file>                    # commit only
#   bash scripts/dev/session-commit.sh <message-file> <bundle-suffix>    # e.g. /tmp/message.txt s14-b12-record
#
# What a commit would hold (every file to add, change or remove; nothing when the working files equal `develop`):
#   GIT_INDEX_FILE=$WORK/session.index git read-tree develop && GIT_INDEX_FILE=$WORK/session.index git add -A -n .
# `git status` does not answer that here: it compares with the sandbox's commit, which HEAD points to.
#
# It refuses the sandbox's `.gitignore` template (which would let environment files and private material into a
# commit) and an empty commit. It never pushes.
set -euo pipefail

usage='usage: session-commit.sh <message-file> [bundle-suffix]'
message_file=${1:?$usage}
bundle_suffix=${2:-}
WORK=${WORK:-/vercel/share/work}

cd "$(git rev-parse --show-toplevel)"

sandbox_branch=$(git symbolic-ref --short HEAD)
if [ "$sandbox_branch" = develop ]; then
  echo "session-commit: develop is checked out; use git commit, or check out the sandbox's branch first" >&2
  exit 1
fi
if head -n 1 .gitignore | grep -q 'v0 sandbox internal files'; then
  echo "session-commit: .gitignore is the sandbox's template; run: git checkout develop -- .gitignore" >&2
  exit 1
fi

export GIT_INDEX_FILE="$WORK/session.index"
git read-tree develop
git add -A .
if git diff --cached --quiet develop; then
  echo "session-commit: the working files equal develop; nothing to commit" >&2
  exit 1
fi
git diff --cached --name-status develop

restore_head() { git symbolic-ref HEAD "refs/heads/$sandbox_branch"; }
trap restore_head EXIT
git symbolic-ref HEAD refs/heads/develop
# The committer is the sandbox's signer, so GitHub verifies the signature (D-140; scripts/dev/commit-identity.sh).
GIT_COMMITTER_NAME='v0' GIT_COMMITTER_EMAIL='v0@vercel.com' \
  git commit -q --author='Whyme <nodexone@users.noreply.github.com>' -F "$message_file"
restore_head
trap - EXIT
unset GIT_INDEX_FILE

git log -1 --format='commit  %H%ntree    %T%nauthor  %an <%ae>%nsubject %s' develop
if [ -n "$bundle_suffix" ]; then
  mkdir -p "$WORK/bundles"
  bundle="$WORK/bundles/invitesion-develop-$(date -u +%F)-$bundle_suffix.bundle"
  git bundle create -q "$bundle" "${SESSION_BASE:-origin/develop}..develop"
  git bundle verify -q "$bundle"
  echo "bundle  $bundle"
else
  echo "bundle  none (no suffix given; the owner reads the working files, not a bundle)"
fi
echo "HEAD    $(git symbolic-ref --short HEAD) at $(git rev-parse --short HEAD)"
