#!/usr/bin/env bash
# Fails if voice/audio recordings or eval data are tracked by git. The repository is public and voice is
# personal data (docs/10); reference clips and golden sets live outside git (docs/04, docs/07).
set -euo pipefail
forbidden=$(git ls-files | grep -iE '\.(wav|opus|mp3|m4a|webm)$|^evals/data/' || true)
if [ -n "$forbidden" ]; then
  echo "Forbidden files are tracked (audio recordings or evals/data/):" >&2
  echo "$forbidden" | sed 's/^/  /' >&2
  exit 1
fi
echo "No audio files or eval data tracked."
