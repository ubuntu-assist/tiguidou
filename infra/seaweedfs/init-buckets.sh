#!/bin/sh
# Creates the local buckets that stand in for the R2 buckets (ADR-0011). Safe to re-run.
set -e
for i in $(seq 1 30); do
  if echo "s3.bucket.list" | weed shell -master=storage:9333 >/dev/null 2>&1; then break; fi
  sleep 2
done
for bucket in tiguidou-audio tiguidou-documents tiguidou-cards; do
  echo "s3.bucket.create -name $bucket" | weed shell -master=storage:9333
done
echo "s3.bucket.list" | weed shell -master=storage:9333
