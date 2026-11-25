# MULTI-AI implementation roadmap

## Phase 1 — working foundation (included)
- [x] Next.js glassmorphism UI
- [x] FastAPI backend
- [x] Gemini + OpenRouter adapters
- [x] Single-model chat
- [x] Sequential Planner → Researcher → Critic → Judge/Synthesizer flow
- [x] Vercel + Render deployment docs

## Phase 2 — accounts and secure workspaces
- [ ] Supabase Auth
- [ ] Neon PostgreSQL schema and migrations
- [ ] Workspace membership and authorization
- [ ] Per-user request quotas and rate limiting
- [ ] Cloudflare Turnstile
- [ ] Security tests and secret-redaction logging

## Phase 3 — real multi-model orchestration
- [ ] Independent provider/model per agent
- [ ] Parallel specialist agents
- [ ] 2–3 bounded debate turns
- [ ] Judge scoring rubric and evidence weighting
- [ ] Disagreement Trace
- [ ] Human approval before each new delegation

## Phase 4 — shared memory and tools
- [ ] Shared workspace memory with provenance/versioning
- [ ] Retrieval and memory controls
- [ ] Tool Gateway with per-tool permissions
- [ ] User approval before tool actions
- [ ] Sandboxed code/data tools
- [ ] Prompt-injection defenses

## Phase 5 — production readiness
- [ ] Monitoring and alerting
- [ ] Abuse reporting and moderation controls
- [ ] Load and failure testing
- [ ] Backup/recovery plan
- [ ] Privacy policy and terms reviewed before public launch
