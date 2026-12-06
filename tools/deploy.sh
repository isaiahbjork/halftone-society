#!/bin/bash
# Builds the site and publishes dist/ to the gh-pages branch of github.com/isaiahbjork/halftone-society
# as a normal commit. GitHub Pages serves gh-pages; main holds the source and is never touched here.
set -e
# case-study.mp4 at the site root is the README's case-study video, published on its own; the exclude keeps --delete from removing it.
REPO=isaiahbjork/halftone-society
DIR=$(cd "$(dirname "$0")/.." && pwd)
cd "$DIR" && npm run build >/dev/null
TMP=$(mktemp -d)
git clone -q --depth 1 --branch gh-pages "https://github.com/$REPO.git" "$TMP"
rsync -a --delete --exclude .git --exclude case-study.mp4 "$DIR/dist/" "$TMP/"
touch "$TMP/.nojekyll"
cd "$TMP" && git add -A
if git diff --cached --quiet; then echo "gh-pages already up to date"; else git commit -qm "Publish site build" && git push -q origin gh-pages; fi
cd "$DIR" && rm -rf "$TMP"
echo "https://isaiahbjork.github.io/${REPO#*/}/"
