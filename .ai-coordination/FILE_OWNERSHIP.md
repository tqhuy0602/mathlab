# FILE OWNERSHIP

Rule: one owner per path at a time. Anything not listed is **frozen** (read-only for agents). Ownership changes only via Claude, recorded here.

| Path | Owner | Task | Window |
|---|---|---|---|
| `.ai-coordination/DESIGN_SYSTEM.md`, `.ai-coordination/specs/**` | Antigravity | T1 | Phase 2 |
| `apps/web/src/assets/**` (SVG brand + illustrations) | Antigravity | T1 | Phase 2 |
| `packages/ui/src/**` | Codex | T2 | Phase 4 |
| `apps/web/src/styles/**`, `apps/web/src/ui/**` (new primitives) | Codex | T2 | Phase 4 |
| `apps/web/src/components/{AppShell,AuthGuard,Button,Feedback,ProblemBadges,ThemeToggle,ToastProvider,MarkdownView,SplitPane}.tsx`, `apps/web/src/App.tsx`, `apps/web/src/main.tsx`, `apps/web/index.html` | Codex | T2 | Phase 4 |
| `apps/web/src/pages/{LoginPage,FirstLoginPage}.tsx` | Codex | T2 | Phase 4 |
| `apps/web/src/pages/{ProblemsPage,ProfilePage,ExamPlaceholderPage,AdminUsersPage}.tsx` + `apps/web/src/pages/*.module.css` for those | Codex (session A) | T3 | Phase 5, after T2 |
| `apps/web/src/pages/ProblemWorkspacePage.tsx`, `apps/web/src/components/workspace/**`, new `apps/web/src/features/workspace/**` | Codex (session B) | T4 | Phase 5, after T2, parallel with T3 |
| `.ai-coordination/QA_REPORT.md` (findings section) , `.ai-coordination/screenshots/after/**` | Antigravity | T5 | Phase 6 |
| `.ai-coordination/{MASTER_PLAN,TASK_BOARD,FILE_OWNERSHIP,AGENT_HANDOFF,CHANGELOG}.md`, `tools/ui-snap/**` | Claude | all | always |

**Frozen for everyone:** `packages/engine/**`, `packages/checks/**`, `packages/schemas/**`, `apps/api/**`, `content/**`, `docs/**`, `apps/web/src/lib/**`, `apps/web/src/workers/**`, `apps/web/src/stores/**`, `apps/web/src/hooks/**` (business logic; read-only). Exception: T4 may move code out of `ProblemWorkspacePage.tsx` into `features/workspace/**` but must not change API calls or engine usage semantics.

**Shared-file rule during T3 ∥ T4:** neither touches `styles/**`, `ui/**`, `packages/ui/**`. Missing primitive → write it locally in own folder and report it in AGENT_HANDOFF.md; Claude promotes it after merge.
