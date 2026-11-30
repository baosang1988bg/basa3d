# BaSa3D Engineering Instructions

## Mission
BaSa3D is a small 3D-printing business platform (Next.js app + Supabase/Postgres): product catalog, e-commerce, custom print requests, quoting, production tracking, and inventory.

## Owner profile
The owner is a mobile developer transitioning into web/full-stack development. Prefer boring, explicit, maintainable solutions over framework cleverness.

## Source of truth
Before implementing a feature, read the smallest relevant set of:
- `docs/product/vision.md`
- `docs/product/requirements.md`
- `docs/architecture/architecture.md`
- `docs/database/schema.md`
- `docs/database/business-rules.md`
- `docs/roadmap.md`

The `docs/` tree above is intentionally lean. `3d-printing-website-development-plan.md`
at the repo root is the original, much more detailed research doc (full SQL schema,
ERD, sitemap, wireframes, security checklist, testing strategy, cost scenarios,
KPIs). Read the relevant section there when a `docs/` summary isn't enough —
don't re-derive decisions that are already made there.

If a business rule is unclear, do not silently invent one. Record the assumption in `docs/architecture/decisions.md` or the relevant domain doc.

## Session lifecycle (all agents — details: `docs/agent-harness.md`)
- **Session start (before touching code):** read `PROGRESS.md` → read your one exec-plan in
  `docs/exec-plans/active/` → `git log --oneline -10` → `npm run check:agent` to confirm a green
  baseline. If the baseline is red, report it before changing anything.
- **WIP = 1:** one active task per agent. Never start a second plan while yours is unfinished;
  never edit another agent's branch. Plan too big for one session → split it.
- **Definition of Done:** runtime evidence, not confidence. Layer 1 `npm run check:agent`
  (lint + typecheck + unit) → Layer 2 `npm run check:arch` (business invariants) → Layer 3
  `npm run test:e2e` when the change crosses domain boundaries (checkout, inventory, quote, admin).
  Do not proceed to layer N+1 while layer N fails. Do not tick a checkbox without evidence.
- **Session end (before closing):** update `PROGRESS.md` (Current State + In Progress + one
  handoff-log line), tick evidence into your exec-plan, commit atomically (one logical change,
  repo consistent after every commit, docs updated in the same commit). Running low on context?
  Do not rush — stop, write the handoff, commit a clean checkpoint.
- `docs/exec-plans/prompts/` holds handoff/challenge/review prompts; `active/` holds plans only.

## Review/quality-gate skills
`.agents/skills/{database-review,security-review,e2e-testing,release-check}/SKILL.md`
hold the canonical checklists for those four review types, shared across
Codex/Gemini/Claude. `.claude/skills/` has a thin mirror of each one (proper
SKILL.md frontmatter) so Claude Code / Cowork auto-triggers them — those mirrors
just point back to the canonical file, so edit the checklist in `.agents/skills/`
only, not in both places.

## Internal CAD drafting skill
`.agents/skills/cad/SKILL.md` (linked at `.claude/skills/cad/`) is the
project-level `earthtojake/text-to-cad` CAD skill. Use it to draft CAD/STL/3MF
for new product ideas or one-off custom print requests that do not fit the
8 existing `/tools/*` engines. Outputs need human review before real use.
Follow its Setup section in a Python virtual environment; dependencies are
pinned in `.agents/skills/cad/requirements.txt`.
Example prompt: "Use the cad skill to draft a 20 mm cube with a centered
6 mm through-hole along Z, and export STEP and STL for internal review."

## Reverse-engineering skill (REA)
`.agents/skills/reverse-engineer-anything/` (copied to `.claude/skills/`) is the
bundled skill of `morluto/rea` (`rea-agents@6.7.0`, MIT). The MCP server is
registered as `rea` in `.mcp.json` (`npx -y rea-agents@6.7.0 mcp`, Node >=22.19).
Use it only to study shipped artifacts (competitor web/Electron apps, APK,
binaries, HAR captures) we own or are authorized to examine — never for
ordinary analysis of this repo's own source. Native decompilation needs
Hopper/Ghidra/IDA; static JS/website analysis needs none. Upgrade by bumping
the pinned version in `.mcp.json` and re-copying the skill from the same package.

## UI/UX design & review skill (evondevKit)
`.agents/skills/ui-ux/SKILL.md` (mirrored at `.claude/skills/ui-ux/`) is the
canonical UI/UX design system & review standard adapted from `evondevKit`.
It enforces designer-led workflows (brief, wireframes, state enumeration: empty/loading/error),
strict adherence to existing shadcn/ui components, responsive layout budgets, and
automated visual audits using Playwright (`node .agents/skills/ui-ux/scripts/probe.mjs <url>`).
Use it whenever designing, building, or refactoring UI screens (dashboards, tables, forms,
storefront, and instant quote flows).

## shadcn/ui component skill
`.agents/skills/shadcn/SKILL.md` (mirrored at `.claude/skills/shadcn/`) is the
canonical `shadcn/ui` skill. It provides CLI usage (`npx shadcn@latest`),
`components.json` awareness, Base UI (`@base-ui/react`) vs Radix primitives,
component composition rules (Cards, Dialogs, Tables, Form fields), and semantic color tokens.

## Design engineering & micro-interaction polish skill
`.agents/skills/emil-design-eng/SKILL.md` (mirrored at `.claude/skills/emil-design-eng/`)
encodes Emil Kowalski's guidelines on UI craft: fast snappiness (<300ms, spring physics,
no sluggish `transition: all`), instant `:active` feedback, Base UI transform origins,
and tabular Before/After review format.

## Closing a phase
`.agents/skills/close-phase/SKILL.md` (mirrored at `.claude/skills/close-phase/`)
is the canonical procedure for Step 8 of `PHASE_START_PROTOCOL.md`: verify the
phase's checklist is fully `[x]`, move `docs/exec-plans/active/phase-X.md` to
`completed/`, then commit with a Conventional Commit message summarizing the
phase. Use it every time a phase closes instead of ad hoc commits.

## Handing a phase to Codex
`.agents/skills/codex-handoff/SKILL.md` (mirrored at
`.claude/skills/codex-handoff/`) generates the implementer prompt for Step 4
of `PHASE_START_PROTOCOL.md` directly from a `docs/exec-plans/active/phase-X.md`
file, instead of hand-writing it each time. Only run it once that phase's
"Trước khi giao Codex" checklist items are all resolved.

## Challenging a phase with Gemini
`.agents/skills/gemini-challenge/SKILL.md` (mirrored at
`.claude/skills/gemini-challenge/`) generates the challenge prompt for Step 3
of `PHASE_START_PROTOCOL.md` directly from a freshly-drafted
`docs/exec-plans/active/phase-X.md`, picking the 2-4 highest-risk tentative
decisions instead of hand-writing the prompt each time. Use it right after
drafting a phase's decisions, before running `codex-handoff`.

## Launch marketing skill
`.agents/skills/launch-marketing/SKILL.md` (mirrored at
`.claude/skills/launch-marketing/`) adapts the practical Go-to-Market mechanics
(CAC cap, channel strategy for VN, 30-day launch calendar, video hooks) tailored
for BaSa3D's print service, tools, and `/bao-gia` capabilities.

## BaSa3D Video & Content Marketing skill
`.agents/skills/basa3d-video-in3d/SKILL.md` (mirrored at
`.claude/skills/basa3d-video-in3d/`) quy định quy trình sản xuất video ngắn dọc
(TikTok/Reels/Shorts 30–60s) cho BaSa3D: bảng phân cảnh 4 mốc thời gian, tạo giọng AI
(`edge-tts`), đóng gói phụ đề/footage và chuẩn bị metadata đăng bài (`publish.md`).
Dùng khi lên kịch bản video quảng bá tính năng web, mẹo kỹ thuật in 3D hoặc showcase sản phẩm.

## Spec Kit & `/speckit-auto` (feature mới)
GitHub Spec Kit v1.2.2 is installed for spec-driven feature work: `.specify/` (templates,
bash scripts, constitution at `.specify/memory/constitution.md` — derived from this file;
this file wins on conflict) and `speckit-*` skills in `.claude/skills/` (copies in
`.agents/skills/` for Codex/Gemini — keep both in sync). Order: `/speckit-specify` →
`/speckit-clarify` → `/speckit-plan` → `/speckit-tasks` → `/speckit-analyze` →
`/speckit-implement` → `/speckit-converge`. Specs live in `specs/NNN-slug/`.
Project template overrides (`.specify/templates/overrides/`) add a mandatory
"BaSa3D Phase Bridge" section to plan.md, so every feature still follows
`PHASE_START_PROTOCOL.md` and gets `docs/exec-plans/active/feature-NNN-slug.md`
(closed with `close-phase`).
`/speckit-auto <mô tả>` (or `tools/swarm/speckit-auto.sh`) runs the whole flow with a
multi-provider swarm (Gemini spec → Claude plan → OpenAI/Codex code → Claude review →
Ollama lint fix) behind 2 human approval gates, in its own worktree under `../BaSa3D-swarm/`,
committing locally only — no push, no deploy. See `docs/RUNBOOK_SWARM.md`.
Never edit `tools/swarm/` through the swarm itself (blocked on purpose).

## Parallel Code & Task Management
Khi sử dụng **Parallel Code** (`johannesjo/parallel-code`) để quản lý task và chạy song song các agent CLI:
- Quản lý thẻ task tại file `KANBAN.md` ở thư mục gốc (tự động đồng bộ với Kanban board của app).
- Mọi nhánh tạo từ thẻ phải xuất phát từ `dev` (`branch: feat/...` hoặc `branch: fix/...`).
- Mỗi worktree tự động dùng `node_modules` và `.env*` qua symlink; nếu thiếu, chạy `npm run worktree:prepare`.
- Trước khi đóng task hoặc kéo sang Review, bắt buộc chạy `npm run check:agent` (`lint` + `typecheck` + `test`).
- Chi tiết xem tại `docs/RUNBOOK_PARALLEL_CODE.md`.

## Stack
- Next.js + TypeScript
- PostgreSQL / Supabase
- Tailwind CSS + shadcn/ui
- Zod for boundary validation
- Playwright for critical E2E flows

## Engineering rules
1. Database is the source of truth.
2. Money is stored as integer minor units (VND = 1 unit), never floating point.
3. Inventory changes are recorded as immutable movements; do not silently overwrite stock.
4. Orders snapshot customer-facing product/variant data at purchase time.
5. Authorization is enforced server-side; UI hiding is not security.
6. Validate external input at the boundary.
7. Every business-critical rule gets automated tests.
8. Do not add dependencies without a concrete reason.
9. Do not rewrite unrelated files.
10. Prefer small vertical slices that can be tested end-to-end.

## Before coding
- Read relevant docs.
- State the exact task and files likely to change.
- Check for an existing implementation before adding a new abstraction.

## After coding
Run the narrowest useful checks, then the full project check when appropriate:
- lint
- typecheck
- unit/integration tests
- E2E for affected critical flows
- production build

Report:
1. files changed
2. behavior changed
3. tests/checks run
4. known risks
5. follow-up work, if any

## Git
- **Branching workflow (quy tắc bắt buộc)**: Mọi tính năng / bugfix / task mới **PHẢI** branch từ branch `dev` (ví dụ: `feat/...`, `fix/...`). Chỉ khi nào hoàn thành và check done (lint, typecheck, test, build xanh) mới được merge vào branch `vercel` (deploy target hiện hành — ADR-0061; `netlify` đóng băng, chỉ còn là phương án dự phòng ADR-0054). Agent chỉ merge local, không push.
Prefer small commits using Conventional Commits, e.g.:
- `chore: initialize project`
- `feat: add product catalog schema`
- `feat: add inventory movements`
- `fix: prevent inventory oversell`
- `test: cover checkout totals`

## Do not
- bypass migrations with manual DB changes in production;
- store secrets in git;
- couple UI directly to Supabase tables when a domain/service boundary is needed;
- add premature microservices;
- implement payment until order/inventory behavior is tested;
- optimize before measuring.
