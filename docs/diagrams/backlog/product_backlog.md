# Product Backlog — Internal IT Service Portal

## Proposed Product Backlog

| # | Product Backlog | Priority | Estimation | Planification |
|---|---|---|---|---|
| 1 | As an Employee, I can authenticate using company credentials so that I can securely access IT services. | 1 | Medium | Sprint 1 |
| 2 | As an IT Administrator, I can manage users so that I can control access and roles within the portal. | 1 | Medium | Sprint 1 |
| 3 | As an IT Administrator, I can manage guides so that employees have access to up-to-date IT documentation. | 2 | Medium | Sprint 1 |
| 4 | As an Employee, I can consult guides so that I can resolve common IT issues autonomously. | 2 | Low | Sprint 1 |
| 5 | As an IT Administrator, I can manage checklists so that workstation verification criteria stay current per role. | 2 | Medium | Sprint 1 |
| 6 | As an Employee, I can submit a request so that I can obtain IT services without direct contact. | 1 | High | Sprint 2 |
| 7 | As a Manager, I can approve or reject requests so that only authorized services are provisioned. | 1 | High | Sprint 2 |
| 8 | As an IT Administrator, I can manage requests so that I can process, assign, and resolve IT service requests. | 1 | High | Sprint 2 |
| 9 | As an Employee, I can track requests so that I can monitor the progress of my IT service requests. | 1 | Medium | Sprint 2 |
| 10 | As an Employee, I can set up the verification agent so that my workstation can be automatically verified. | 1 | High | Sprint 3 |
| 11 | As an Employee, I can have my workstation automatically verified and its status reported to the portal so that configuration issues are detected without manual intervention. | 1 | High | Sprint 3 |
| 12 | As an Employee, I can receive notifications about request updates, workstation issues, and access expirations so that I stay informed without manually checking the portal. | 2 | Medium | Sprint 3 |
| 13 | As an Employee, I can view and renew my expiring access permissions so that I maintain uninterrupted access to IT resources. | 3 | Medium | Sprint 4 |
| 14 | As an Employee, I can consult an AI assistant backed by our real IT knowledge base so that I get accurate, specific answers instead of generic ones. | 3 | High | Sprint 4 |
| 15 | As an IT Administrator, I can update a user's profile fields (department, job title, subsidiary, site, manager) so that I can correct gaps the directory doesn't reliably supply. | 2 | Low | Sprint 1 |
| 16 | As an IT Administrator, I can configure routing rules and track full assignment/fulfillment history so that requests reach the right person and stay auditable. | 2 | Medium | Sprint 2 |
| 17 | As an IT Administrator, I can view a dashboard of request and user statistics so that I can monitor overall system activity. | 2 | Medium | Sprint 2 |
| 18 | As an Employee, I can sign a request digitally (on submit or approval) with a reusable saved signature so that there's a genuine, attributable approval trail. | 1 | Medium | Sprint 2 |
| 19 | As an Employee, I can download my completed request as an archived PDF so that I have an official record. | 2 | Low | Sprint 2 |

---

## Sprint Backlogs

### Sprint 1 — "Authentication & Platform Setup"

| User Story | Task | Estimation | Complexity |
|---|---|:---:|:---:|
| As an Employee, I can authenticate using company credentials. | Design login interface | 1 | Low |
| | Implement LDAP/AD authentication API | 3 | High |
| | Handle authentication errors and session management | 1 | Medium |
| | Synchronize employee info from Active Directory | 2 | High |
| As an IT Administrator, I can manage users. | Design user management interface | 2 | Medium |
| | Implement CRUD API for users | 2 | Medium |
| | Implement role assignment (Employee, Manager, IT Admin) | 1 | Medium |
| | Add search and filtering functionality | 1 | Low |
| As an IT Administrator, I can update a user's profile fields. | Design profile-fields edit UI (admin-facing) | 1 | Low |
| | Implement profile-update API (department, job title, subsidiary, site, manager) | 1 | Medium |
| | Preserve LDAP-sync precedence so admin edits survive until LDAP supplies a real value | 2 | High |
| As an IT Administrator, I can manage guides. | Design guide management interface | 2 | Medium |
| | Implement CRUD API for articles | 2 | Medium |
| | Implement category and tag management | 1 | Medium |
| | Add publish/unpublish functionality | 1 | Low |
| As an Employee, I can consult guides. | Design guide browsing interface | 1 | Low |
| | Implement search and filter functionality | 1 | Medium |
| | Display article content with categories | 1 | Low |
| As an IT Administrator, I can manage checklists. | Design checklist template management interface | 2 | Medium |
| | Implement CRUD API for checklist templates | 2 | Medium |
| | Implement checklist item management (add, reorder, delete) | 2 | Medium |
| | Add role-based checklist assignment | 1 | Medium |

---

### Sprint 2 — "Request Management & Approval Workflow"

| User Story | Task | Estimation | Complexity |
|---|---|:---:|:---:|
| As an Employee, I can submit a request. | Design dynamic request form interface | 2 | Medium |
| | Implement request type selection and form rendering | 2 | High |
| | Implement request submission API | 2 | Medium |
| | Add form validation and draft saving | 1 | Medium |
| As an Employee, I can sign a request digitally. | Design signature capture pad component | 1 | Low |
| | Implement reusable default signature storage per user | 1 | Medium |
| | Snapshot the signature immutably at submit/approve time | 2 | High |
| As a Manager, I can approve or reject requests. | Design approval dashboard interface | 2 | Medium |
| | Implement approval/rejection API with comments | 2 | Medium |
| | Add pending request notifications | 1 | Medium |
| As an IT Administrator, I can manage requests. | Design admin request management interface | 2 | Medium |
| | Implement request processing API (assign, update status) | 3 | High |
| | Implement request type configuration (form templates) | 2 | High |
| | Add bulk operations and filtering | 1 | Medium |
| As an IT Administrator, I can configure routing rules and track assignment history. | Design assignment-rule management interface (subsidiary/site → IT admin) | 2 | Medium |
| | Implement routing-rule CRUD API | 1 | Medium |
| | Implement automatic assignment at submission from matching rules | 2 | High |
| | Implement assignment/reassignment and fulfillment-progress history tracking | 2 | High |
| As an IT Administrator, I can view a dashboard of statistics. | Design dashboard interface (user + request stats) | 2 | Medium |
| | Implement stats aggregation API (by status, by role, aging buckets, trends) | 2 | Medium |
| | Add charts and drill-through navigation to filtered lists | 1 | Medium |
| As an Employee, I can track requests. | Design request tracking dashboard | 2 | Medium |
| | Implement request history and status timeline API | 2 | Medium |
| | Add real-time status updates | 1 | Medium |
| As an Employee, I can download my completed request as a PDF. | Implement server-side PDF rendering from the request document | 3 | High |
| | Implement PDF archival storage and lazy (re)generation on request | 2 | Medium |
| | Add download action to the request tracking UI | 1 | Low |

---

### Sprint 3 — "Notifications & Workstation Verification"

| User Story | Task | Estimation | Complexity |
|---|---|:---:|:---:|
| As an Employee, I can set up the verification agent. | Design agent download and setup interface | 1 | Low |
| | Implement agent download endpoint | 1 | Low |
| | Develop desktop agent installer | 3 | High |
| | Implement agent registration and portal pairing API | 2 | High |
| As an Employee, I can have my workstation automatically verified. | Implement workstation check execution engine | 3 | High |
| | Implement status reporting API (agent → portal) | 2 | High |
| | Design workstation status dashboard | 2 | Medium |
| | Implement periodic verification scheduling | 2 | Medium |
| As an Employee, I can receive notifications. | Design notification center interface | 2 | Medium |
| | Implement notification service (create, send, mark as read) | 2 | Medium |
| | Implement email notification delivery | 2 | Medium |
| | Add notification triggers for request and verification events | 1 | Low |

---

### Sprint 4 — "Access Lifecycle & AI Assistant"

| User Story | Task | Estimation | Complexity |
|---|---|:---:|:---:|
| As an Employee, I can view and renew my expiring access permissions. | Design access permissions dashboard | 2 | Medium |
| | Implement access expiration tracking API | 2 | Medium |
| | Implement renewal request workflow (via request system) | 2 | Medium |
| | Add automatic expiration reminders | 1 | Low |
| As an Employee, I can consult an AI assistant backed by our knowledge base. | Design AI chat interface (conversation history, portal-wide floating access) | 2 | Medium |
| | Integrate a local LLM (Ollama) for question answering | 3 | High |
| | Curate and ingest a structured knowledge base (procedures, workflows, per-request-type guides, troubleshooting, glossary) with embeddings | 3 | High |
| | Implement retrieval-augmented context injection and conversation persistence | 2 | High |

---