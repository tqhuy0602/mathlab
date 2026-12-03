# TASK BOARD

Lifecycle: TODO → ASSIGNED → IN_PROGRESS → REVIEW → DONE

| ID | Agent | Title | Depends | Status |
|---|---|---|---|---|
| T0 | Claude | Audit, plan, baseline screenshots, coordination docs | — | DONE |
| T1 | Antigravity | Design system, page specs, SVG assets | T0 | ASSIGNED |
| T1R | Claude | Review/approve T1 | T1 | TODO |
| T2 | Codex | Foundation: tokens, primitives, focus/motion, AppShell, auth pages | T1R | TODO |
| T3 | Codex (A) | Problem bank, profile, exam placeholder, admin users | T2 | TODO |
| T4 | Codex (B) | Workspace, editor chrome, console, grading view; split monolith | T2 | TODO |
| T5 | Antigravity | Visual QA sweep (after screenshots) → QA_REPORT findings | T3, T4 | TODO |
| T6 | Codex | Fix QA findings | T5 | TODO |
| T7 | Claude | Integration, flow tests, acceptance, changelog | T6 | TODO |

---

## T1 — Design system, page specs, visual assets
- **Agent:** Antigravity · **Status:** ASSIGNED
- **Objective:** Turn the "engineering notebook" direction (MASTER_PLAN §2) into an implementable design system, per-page specs, and production SVG assets.
- **Context:** `docs/SPEC.md` §3–5, §12–13 (product spec, Vietnamese); `packages/ui/src/tokens.css` (current tokens); `apps/web/src/**` (current UI); `.ai-coordination/screenshots/before/*.png` (baseline); MASTER_PLAN §1 audit.
- **Allowed files:** `.ai-coordination/DESIGN_SYSTEM.md`, `.ai-coordination/specs/**`, `apps/web/src/assets/**`.
- **Dependencies:** none.
- **Deliverables:**
  1. `DESIGN_SYSTEM.md`: colour tokens (light/dark, with contrast ratios for text pairs), typography scale, spacing, radii, borders, 2 shadow levels, z-index, breakpoints, motion tokens (durations/easings + reduced-motion rules), component specs with all states (default/hover/active/focus-visible/disabled/loading/error/success) for: Button, IconButton, Input, Select, Chip/FilterChip, DifficultyBadge, StatusIcon, Tabs, Card, Table, ProgressRing, ProgressBar, Skeleton, EmptyState, Toast, Dialog, Tooltip, Kbd, Avatar menu, TopNav, MobileTabBar.
  2. `specs/<page>.md` for: nav-shell, login (+first-login), problem-bank, workspace, profile, exam-placeholder, admin-users, states (loading/empty/error/success). Each: layout grid per breakpoint (≥1280, 1024–1279, 768–1023, <768), ASCII wireframe, component mapping, copy (Vietnamese, unchanged unless improving clarity), asset usage.
  3. SVG assets in `apps/web/src/assets/`: `brand/logo-mark.svg`, `brand/logo-wordmark.svg`; `illustrations/` — surface-wireframe, sine-waveform, matrix-brackets, contour-map, empty-search, empty-submissions, exam-clock, login-hero. Line-art, `currentColor` or CSS-variable strokes so they theme; each ≤ 8 KB, `viewBox` set, no embedded raster, no text in SVG (Vietnamese text stays in HTML), `role`/title handled by the consumer.
- **Acceptance criteria:** every token has light+dark values; all body/secondary text pairs ≥ 4.5:1 listed; no new fonts beyond Be Vietnam Pro + JetBrains Mono; no glassmorphism/heavy gradients; each spec references only existing routes/features; SVGs valid (open in browser) and theme via currentColor/vars.
- **Validation:** `for f in apps/web/src/assets/**/*.svg; do xmllint --noout "$f"; done` (or open each in Chromium); `wc -c` each SVG ≤ 8192.

## T2–T7
Full task cards are written by Claude after T1R (design approval) — see AGENT_HANDOFF.md.
