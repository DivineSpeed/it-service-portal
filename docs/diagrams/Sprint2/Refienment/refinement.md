# Sprint 2 — Use Case Refinement

## Refinement of «Submit request» use case

| | |
|---|---|
| **Use Case** | Submit request |
| **Actor** | Employee |
| **Precondition** | Employee is authenticated |
| **Post-Condition** | Request is saved as draft or submitted for processing/approval |
| **Main Scenario** | • System displays the list of available request templates |
| | • Employee selects a template |
| | • System loads the template and displays the dynamic form |
| | • Employee fills in the required fields and optionally attaches files |
| | • Employee clicks "Submit" |
| | • System validates the form data |
| | • System creates the request with status SUBMITTED |
| | • If the request type requires approval: system notifies the manager |
| | • If no approval is required: system sets status directly to APPROVED and notifies the IT administrator |
| **Exceptions** | • Invalid or missing fields: system displays validation errors |
| | • Employee chooses to save as draft: system saves the request with status DRAFT |

---

## Refinement of «Approve or reject request» use case

| | |
|---|---|
| **Use Case** | Approve or reject request |
| **Actor** | Manager |
| **Precondition** | Manager is authenticated and a request with status SUBMITTED is pending |
| **Post-Condition** | Request is approved or rejected, and relevant parties are notified |
| **Main Scenario** | • System sends a notification to the manager about the pending request |
| | • Manager opens the pending requests page |
| | • Manager selects a request and reviews its details |
| | • Manager decides to approve or reject: |
| | — **Approve**: optionally adds a comment, confirms approval |
| | — **Reject**: adds a rejection reason, confirms rejection |
| | • System updates the request status (APPROVED or REJECTED) |
| | • System creates an Approval record with the decision |
| | • System notifies the employee of the decision |
| | • If approved: system notifies the IT administrator that the request is ready to process |
| **Exceptions** | • Rejection reason is empty: system requires the manager to provide a reason |

---

## Refinement of «Manage requests» use case

| | |
|---|---|
| **Use Case** | Manage requests |
| **Actor** | IT Administrator |
| **Precondition** | IT Administrator is authenticated |
| **Post-Condition** | Request template is created/updated/deleted, or a submitted request is processed/completed/rejected |
| **Main Scenario** | • System displays the request templates and submitted requests |
| | • The IT Administrator can manage **request templates**: |
| | — **Add template**: fill the template form (name, description, form fields, approval required) and submit |
| | — **Update template**: select a template, modify its fields, and save changes |
| | — **Delete template**: select a template, confirm deletion |
| | • The IT Administrator can manage **submitted requests**: |
| | — **Process request**: select an approved request and set its status to IN_PROGRESS |
| | — **Complete request**: select an in-progress request, mark it as COMPLETED, and create the associated access permission |
| | — **Reject request**: select a request, provide a reason, and set its status to REJECTED |
| | • System validates input, updates the database, and confirms the action |
| **Exceptions** | • Missing or invalid template fields: system displays validation errors |
| | • Cannot delete template with associated requests: system prevents deletion |

---

## Refinement of «Track requests» use case

| | |
|---|---|
| **Use Case** | Track requests |
| **Actor** | Employee |
| **Precondition** | Employee is authenticated |
| **Post-Condition** | Employee has consulted the status and details of their requests |
| **Main Scenario** | • System displays the list of the employee's requests with their current statuses |
| | • Employee can view the details of a specific request, including approval information |
| | • Employee can filter requests by status (Draft, Submitted, Approved, Rejected, etc.) |
| **Exceptions** | • No requests found: system displays an empty state message |
