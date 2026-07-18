# Modeling Update Tracker — Backlog & Global Diagrams

Tracks the pass to bring `docs/diagrams/backlog/` and `docs/diagrams/global/` up to date
with what actually got built, after the conception-phase modeling. Two goals per the
2026-07-17 kickoff:
1. Update the modeling to match reality.
2. Make sure we're not **under-representing** the work actually done.

**Working principle (corrected 2026-07-17): nothing gets removed or marked "not
implemented."** The project ends with every originally-planned feature delivered — Sprint
3 (workstation verification/notifications) and part of Sprint 4 (access lifecycle) simply
haven't been built *yet*; that's a scheduling fact, not a scope cut. So Sprint 1/3/4 stay
exactly as originally modeled wherever nothing has changed. All the actual work here is
making sure the parts that *did* get built — mainly Sprint 2, plus the AI assistant in
Sprint 4 — are represented at their real, delivered scope instead of the original
conception-phase estimate.

**Working agreement:** go one sprint at a time, in order, for the eventual `Sprint1`–
`Sprint4` per-sprint diagram folders (refinement/class/sequence/activity) — that pass
comes later. Backlog + global diagrams come first since "everything starts from there."

**Modeling convention (confirmed by reviewing every sprint's `Refienment/refinement.md` +
diagrams before touching anything):** the **global** use-case diagram stays coarse — one
bubble per real actor goal. Only genuinely multi-action CRUD epics (`Manage users`,
`Manage requests`) get broken into an `«include»`/`«extend»` tree, and only at the
**sprint refinement** level, never at the global level. Simple flows (Submit request,
Track requests, Approve or reject, Consult AI-assistant, etc.) stay a single global bubble
with all real detail living in that sprint's `refinement.md` scenario table. Sprints 3/4
also show a **cross-cutting concern** write-up (Notification Subsystem, Access Permission
Lifecycle) for services that span multiple use cases rather than belonging to one bubble —
PDF generation/archival will get the same treatment when we do the Sprint 2 refinement
pass, since it spans Submit/Approve/Track/Manage requests the same way.

---

## Status

### ✅ Done (2026-07-17)

- **Product backlog** (`backlog/product_backlog.md`): added 5 new stories reflecting real
  delivered scope — admin profile-editing (Sprint 1), routing rules + assignment history,
  dashboard/statistics, digital signature, PDF download (all Sprint 2) — plus reworded the
  AI-assistant story/tasks (Sprint 4) to reflect the real RAG/Ollama build. Sprint 1's core
  auth/user-management rows, Sprint 3 entirely, and Sprint 4's access-lifecycle row are
  untouched — still accurate as originally planned, just not yet built where applicable.
- **Global use-case diagram**: one confirmed change — add a **"Consult Dashboard"** bubble
  (IT Administrator, `«include»` Authenticate, same pattern as every other bubble). No
  source file exists behind `global-use-case.jpg` (hand-drawn, no `.puml`/`.drawio`) — the
  user draws it themselves; the exact instruction was handed off rather than the file
  edited directly.
- **Decisions locked in for later use** (so they don't need re-litigating sprint by
  sprint):
  - Request-catalog management (categories/types/templates) stays folded inside the
    existing **Manage requests** bubble — already modeled that way in `ref2-manage-requests
    .jpg` (it `«include»`s "Consult request templates" alongside "Consult submitted
    requests"), not a new global use case.
  - No "Manage own profile" use case for regular users — self-service is view-only plus a
    signature exception, not use-case-worthy. The *admin-editable* profile-fields
    capability is real and new, and ties to the existing **Manage users** bubble instead.
  - The dual-role "AdminManager" gate (recurs across Manage Users' role-change and Manage
    Requests' catalog/routing-rule editing) stays **unrepresented in the diagram itself**
    — IT Administrator stays a plain, simple actor there. It gets explained once in the
    written report's own "Actors" section instead, and each sprint refinement can just
    reference it as an already-established concept rather than re-explaining it.
  - PDF generation/archival gets a **cross-cutting concern** write-up (like Notifications/
    Access-lifecycle) during the Sprint 2 refinement pass — not a line item under one use
    case.

### 🔜 Next

- **Class diagram** (`global/class/entities-&-associations.md`): update to match the real
  schema — `Role[]` not `Role`, manager-hierarchy self-relation on `User`, `RequestCategory`,
  reworked `RequestType`/`Request`, `ApprovalStep` replacing the single `Approval` entity,
  `RequestAssignmentRule`, `RequestAssignmentEvent`, `RequestProgressEvent`, `RootTemplate`,
  and the real `KnowledgeBase`/`Conversation`/`Message` shape for the chatbot. Sprint
  1/3/4-only entities (`Article`, `Category`, `ChecklistTemplate`, `ChecklistItem`,
  `Workstation`, `WorkstationCheck`, `Notification`, `AccessPermission`) stay untouched —
  still accurate to the plan, not yet built.
- Then: start the sprint-by-sprint pass on `Sprint1`–`Sprint4` (refinement/class/sequence/
  activity diagrams), one sprint at a time, stopping for review after each.

---

## Ground-truth findings (2026-07-17 audit — Prisma schema + backend `modules/` + frontend routes)

Kept for reference — this is what drove the changes above.

**Sprint 2 (Request Management) is drastically under-represented in the original model.**
What's actually built: `RequestCategory`, a `RequestType` with versioned TipTap templates +
configurable approval-chain presets, a much richer `Request` (status lifecycle, PDF
archive, signature snapshots, template snapshotting), `ApprovalStep` (multi-step chains,
step types, per-step signatures), `RequestAssignmentRule` (subsidiary/site routing),
`RequestAssignmentEvent` + `RequestProgressEvent` (full reassignment/fulfillment history),
`RootTemplate` (admin-editable base template), a dedicated `signatures` module, an admin
dashboard with real request stats/charts, and a dual-role "AdminManager" authorization
model layered on top of `User`.

**User/roles model changed shape, not just content.** `Role` went from a single enum value
to `Role[]` (real multi-role sets). `User` also gained a manager-hierarchy self-relation
(`managerId`/`subordinates`), a reusable signature image, session-invalidation fields,
soft-delete, and CIN/subsidiary/site.

**Sprint 1's "guides" and "checklists" epics, Sprint 3 entirely, and Sprint 4's access
lifecycle have no backend module and no schema presence beyond leftover models** — still
exactly as planned, just not built yet (scheduling, not scope-cut — see the working
principle above).

**Sprint 4's AI Assistant *was* built, and undersold the other direction** — a real
RAG-based assistant: a dedicated `chatbot/` backend module, Ollama-backed local LLM, a
curated 24-document knowledge base ingested with embeddings (`pgvector`), real
`Conversation`/`Message` persistence, and globally available (a floating button in
`AuthenticatedShell`, not gated to one role or page).
