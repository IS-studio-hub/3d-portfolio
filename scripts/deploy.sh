#!/bin/sh
# Builds the site and publishes it to the gh-pages branch, which GitHub Pages serves.
set -e
cd "$(dirname "$0")/.."
URL=$(git remote get-url origin)
NAME=$(git config user.name)
EMAIL=$(git config user.email)
npm run build
OUT=$(mktemp -d)
cp -R dist/. "$OUT"
touch "$OUT/.nojekyll"
cd "$OUT"
git init -q -b gh-pages
git add -A
git -c user.name="$NAME" -c user.email="$EMAIL" commit -q -m "Publish site"
git push -q --force "$URL" gh-pages
echo "Published. GitHub Pages usually updates within a minute or two."
