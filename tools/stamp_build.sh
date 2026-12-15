#!/bin/sh
# Writes which build this is into a small file the game shows on its title
# (web/src/build.js reads it): the branch, the commit, whether what goes into
# web/ had changes not committed, the app's version and build number, and
# when it was built. So a phone, a browser or a preview URL says at a glance
# what it runs.
#
#   tools/stamp_build.sh                      -> web/build.json
#   tools/stamp_build.sh web/build.json app   -> with the app's version and build number (the iOS scripts)
#   tools/stamp_build.sh dist/play/build.json -> another place (tools/build_site.sh)
#
# tools/ios_run.sh, tools/ios_upload.sh and tools/build_site.sh call it.
# On Vercel there is no .git: its own variables name the branch and commit.
# The file is not committed (.gitignore); without it the title shows nothing,
# and tools/serve.py answers for it from the checkout.
set -eu
cd "$(dirname "$0")/.."
OUT="${1:-web/build.json}"
if git rev-parse --git-dir >/dev/null 2>&1; then
  branch=$(git rev-parse --abbrev-ref HEAD)
  commit=$(git rev-parse --short=7 HEAD)
  if [ -n "$(git status --porcelain -- web | grep -v 'web/build.json' || true)" ]; then dirty=true; else dirty=false; fi
else
  branch="${VERCEL_GIT_COMMIT_REF:-?}"
  commit=$(printf '%s' "${VERCEL_GIT_COMMIT_SHA:-?}" | cut -c1-7)
  dirty=false
fi
version=; number=
if [ "${2:-}" = app ]; then
  version=$(sed -n 's/^MARKETING_VERSION *= *//p' ios/Version.xcconfig)
  number=$(sed -n 's/^CURRENT_PROJECT_VERSION *= *//p' ios/Version.xcconfig)
fi
built=$(date '+%Y-%m-%d %H:%M')
printf '{"branch":"%s","commit":"%s","dirty":%s,"version":"%s","number":"%s","built":"%s"}\n' \
  "$branch" "$commit" "$dirty" "$version" "$number" "$built" > "$OUT"
echo "build: $branch $commit$( [ "$dirty" = true ] && echo ' (with changes not committed)' ) -> $OUT"
