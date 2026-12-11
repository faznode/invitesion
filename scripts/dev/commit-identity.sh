#!/usr/bin/env bash
# scripts/dev/commit-identity.sh: a commit that GitHub marks "Verified" (D-140; the owner's word, 2026-12-11).
#
# Why: the hosting sandbox signs every commit with its own SSH key (gpg.ssh.program in ~/.gitconfig). GitHub accepts
# that signature only when the commit's committer is the identity the key is registered to. Read from GitHub's API on
# 2026-12-11, one key (SHA256:MY9FHz16ArX1j92xyVRQxfWt3lJDAXeMVt50NTGjSrY) on every commit:
#   committer v0 <v0@vercel.com>                           verified: true,  reason: valid        (sessions up to 44)
#   committer Whyme <nodexone@users.noreply.github.com>    verified: false, reason: unknown_key  (sessions 45 to 49)
# Sessions 45 to 49 had set user.name and user.email in the checkout, and git names the committer from them too. So
# the author is the project's identity and the committer is the signer's, which is what the handoff always asked.
#
#   bash scripts/dev/commit-identity.sh                  # set both identities in this checkout; run after every restore
#   bash scripts/dev/commit-identity.sh --check          # the commits GitHub does not have yet (origin/develop..HEAD)
#   bash scripts/dev/commit-identity.sh --check <range>
#
# --check prints one line per commit and exits 1 when one of them would not be verified: its signature is not good, or
# its committer is not the signer. It reads the signature with the real ssh-keygen, because the sandbox's signing
# program only signs: with it, `git log --format=%G?` answers B for every commit, the verified ones included.
# It changes no commit. A commit that fails stays as it is: rewriting history is not an agent's to do (AGENTS.md, Git).
set -euo pipefail

AUTHOR_NAME='Whyme'
AUTHOR_EMAIL='nodexone@users.noreply.github.com'
COMMITTER_NAME='v0'
COMMITTER_EMAIL='v0@vercel.com'

cd "$(git rev-parse --show-toplevel)"

if [ "${1:-}" != "--check" ]; then
  git config user.name "$AUTHOR_NAME"
  git config user.email "$AUTHOR_EMAIL"
  git config committer.name "$COMMITTER_NAME"
  git config committer.email "$COMMITTER_EMAIL"
  echo "author    $AUTHOR_NAME <$AUTHOR_EMAIL>"
  echo "committer $COMMITTER_NAME <$COMMITTER_EMAIL>"
  exit 0
fi

range=${2:-origin/develop..HEAD}
# A range git does not know must not read as "nothing to check": the loop below would see no commit and pass.
git rev-list "$range" > /dev/null
count=0
failed=0
while IFS='|' read -r short verdict author committer subject; do
  count=$((count + 1))
  state='ok        '
  if [ "$verdict" != G ] || [ "$committer" != "$COMMITTER_EMAIL" ]; then
    state='UNVERIFIED'
    failed=$((failed + 1))
  fi
  printf '%s %s signature=%s author=%s committer=%s | %.70s\n' "$state" "$short" "$verdict" "$author" "$committer" "$subject"
done < <(git -c gpg.ssh.program=ssh-keygen log --format='%h|%G?|%ae|%ce|%s' "$range")

echo "$count commits in $range; $failed that GitHub would not mark Verified"
[ "$failed" -eq 0 ]
