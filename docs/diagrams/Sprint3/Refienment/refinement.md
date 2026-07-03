# Sprint 3 — Use Case Refinement

## Refinement of «Set up verification agent» use case

| | |
|---|---|
| **Use Case** | Set up verification agent |
| **Actor** | Employee |
| **Precondition** | Employee is authenticated and has a workstation assigned |
| **Post-Condition** | Verification agent is installed on the workstation and registered with the portal |
| **Main Scenario** | • Employee opens the agent download page |
| | • System displays the download link and installation instructions |
| | • Employee downloads and installs the agent on their workstation |
| | • Agent starts automatically after installation |
| | • Agent sends a registration request with the workstation hostname and user ID |
| | • System registers the workstation with status PENDING |
| | • System confirms successful registration to the employee |
| **Exceptions** | • Workstation already registered: system notifies the employee that the agent is already set up |
| | • Network connectivity issue: agent retries registration |

---

## Refinement of «Verify workstation» use case

| | |
|---|---|
| **Use Case** | Verify workstation |
| **Actor** | Verification agent |
| **Precondition** | Agent is installed and the workstation is registered with the portal |
| **Post-Condition** | Workstation verification checks are completed and status is updated (VERIFIED or FAILED) |
| **Main Scenario** | • Agent is triggered on a scheduled basis |
| | • Agent collects workstation information |
| | • Agent fetches the checklist template and items for the user's role from the portal |
| | • For each checklist item: |
| | — If auto-verifiable: agent runs the automated check and records pass/fail with details |
| | — If not auto-verifiable: agent records "requires manual verification" |
| | • Agent compiles all results and sends the report to the portal |
| | • System saves the WorkstationCheck records |
| | • System determines the overall workstation status: |
| | — All checks passed → status set to VERIFIED |
| | — Any check failed → status set to FAILED, IT administrator is notified |
| **Exceptions** | • Portal unreachable: agent retries sending the report |
| | • Checklist template not found for role: agent logs error and notifies IT administrator |

---

## Notification Subsystem (cross-cutting concern)

> The notification subsystem is a transversal service whose triggers are modeled within the sequence and activity diagrams of Sprints 2 and 3. The following table describes the notification lifecycle.

| | |
|---|---|
| **Subsystem** | Notification service |
| **Triggering Events** | • Request status change (submitted, approved, rejected, completed) |
| | • Workstation verification failure |
| | • Access permission expiration approaching |
| **Notification Lifecycle** | • A triggering event occurs in the system |
| | • System creates a Notification record with the event type, recipient, and message |
| | • System determines the delivery channel based on notification type: |
| | — In-app notification: displayed in the notification center |
| | — Email notification: sent to the employee's email address |
| | • Notification is marked as delivered |
| | • Employee opens the notification center and views notifications |
| | • Employee marks notifications as read |
| **Related Diagrams** | • act2-submit-request: "Notify manager", "Notify IT admin" |
| | • act2-app-rej-request: "Notify Employee", "Notify IT Admin" |
| | • act3-verify-workstation: "Trigger VERIFICATION_ISSUE notification" |
