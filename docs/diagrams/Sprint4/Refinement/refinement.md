# Sprint 4 — Use Case Refinement

## Refinement of «Consult AI assistant» use case

| | |
|---|---|
| **Use Case** | Consult AI assistant |
| **Actor** | Employee |
| **Precondition** | Employee is authenticated |
| **Post-Condition** | Employee has received an AI-generated response to their question |
| **Main Scenario** | • Employee opens the AI assistant chat interface |
| | • System starts a new conversation |
| | • Employee types a question and sends it |
| | • System saves the user message |
| | • System retrieves relevant context from the knowledge base (guides, documentation) |
| | • System generates a response using the LLM with the retrieved context and conversation history |
| | • System saves the assistant response |
| | • System displays the AI response to the employee |
| | • Employee can continue asking follow-up questions within the same conversation |
| **Exceptions** | • AI service unavailable: system displays an error message and suggests consulting guides manually |
| | • No relevant context found: system generates a response based on general knowledge only |

---

## Access Permission Lifecycle (cross-cutting concern)

> The access permission lifecycle is a transversal service. Permission granting is modeled in the Sprint 2 sequence diagram (seq2-manage-requests-2, "Complete request" flow). The following describes the expiration and renewal lifecycle.

| | |
|---|---|
| **Subsystem** | Access permission lifecycle |
| **Triggering Events** | • Access permission approaching expiration date |
| | • Access permission expired |
| **Lifecycle** | • System periodically checks for expiring permissions |
| | • System sends an EXPIRATION_WARNING notification to the employee |
| | • Employee opens the access permissions dashboard |
| | • Employee views their permissions with statuses (Active, Expiring Soon, Expired) |
| | • Employee can request renewal: |
| | — System creates a renewal Request via the existing request system |
| | — Permission is renewed upon request completion |
| | • If not renewed: permission expires, status set to EXPIRED, access revoked |
| **Related Diagrams** | • seq2-manage-requests-2: "Complete request" → createPermission() |
| | • act3-notifications: expiration warning delivery |
| | • class4-view-access-permission: AccessPermission + AccessStatus entities |
