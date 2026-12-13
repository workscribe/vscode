#!/usr/bin/env bash
# Cuts a release from main: bumps the version, dates the changelog, commits, tags and pushes.
# Usage: npm run release -- [patch|minor|major]   (default: patch)
#
# Pushing the v*.*.* tag runs .github/workflows/publish.yml, which publishes to the Marketplace.
set -euo pipefail

BUMP="${1:-patch}"
RELEASE_BRANCH="main"

fail() {
  echo "✗ $1" >&2
  exit 1
}

case "$BUMP" in
  patch | minor | major) ;;
  *) fail "Unknown bump '$BUMP'. Use patch, minor or major." ;;
esac

[ "$(git branch --show-current)" = "$RELEASE_BRANCH" ] ||
  fail "Run the release from $RELEASE_BRANCH (you are on '$(git branch --show-current)')."

[ -z "$(git status --porcelain)" ] ||
  fail "The working tree has uncommitted changes. Commit or stash them first."

git fetch --quiet origin "$RELEASE_BRANCH" --tags
LOCAL="$(git rev-parse HEAD)"
REMOTE="$(git rev-parse "origin/$RELEASE_BRANCH")"
if [ "$LOCAL" != "$REMOTE" ]; then
  if git merge-base --is-ancestor "$LOCAL" "$REMOTE"; then
    fail "$RELEASE_BRANCH is behind origin/$RELEASE_BRANCH. Run: git pull origin $RELEASE_BRANCH"
  fi
  fail "$RELEASE_BRANCH has commits that origin/$RELEASE_BRANCH does not. Push or drop them first."
fi

grep -q '^## Unreleased' CHANGELOG.md ||
  fail "CHANGELOG.md has no '## Unreleased' section to release."

# --no-git-tag-version: this script makes the commit and the tag itself
npm version "$BUMP" --no-git-tag-version > /dev/null
VERSION="$(node -p "require('./package.json').version")"
TAG="v$VERSION"

if git rev-parse --quiet --verify "refs/tags/$TAG" > /dev/null; then
  git checkout -- package.json package-lock.json
  fail "Tag $TAG already exists."
fi

node -e "
const fs = require('node:fs')
const changelog = fs.readFileSync('CHANGELOG.md', 'utf8')
fs.writeFileSync('CHANGELOG.md', changelog.replace(/^## Unreleased/m, '## $VERSION'))
"

git add package.json package-lock.json CHANGELOG.md
git commit --quiet -m "chore: release $VERSION"
git tag "$TAG"
git push origin "$RELEASE_BRANCH" "$TAG"

echo "✓ Released $TAG. The publish workflow is running: https://github.com/workscribe/vscode/actions"
