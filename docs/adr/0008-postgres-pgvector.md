# ADR-0008 — PostgreSQL with pgvector as the single database

- Status: Accepted
- Date: 2026-12-20

## Context
Money and entitlements need transactions; anti-recitation needs vector similarity over answers and templates.

## Options
1. Postgres + a separate vector database (more infrastructure, sync issues)
2. **Postgres + pgvector** (one database, transactional, HNSW indexes)

## Decision
Option 2, with Drizzle ORM (vector column type) and managed Postgres that supports the extension.
Embedding model and dimension recorded per row; changing model = new column/table + backfill job.

## Consequences
Revisit only if vector volume or latency outgrows pgvector (millions of rows with strict p99 needs).
