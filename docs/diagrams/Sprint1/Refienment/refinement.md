# Sprint 1 — Use Case Refinement

## Refinement of «Authenticate» use case

| | |
|---|---|
| **Use Case** | Authenticate |
| **Actor** | Employee, Manager, or IT Administrator |
| **Precondition** | System is operational and the user has valid Active Directory credentials |
| **Post-Condition** | User is authenticated and redirected to their dashboard |
| **Main Scenario** | • System displays the login interface |
| | • User enters username and password, then clicks "Login" |
| | • System verifies credentials against Active Directory (LDAP bind) |
| | • System retrieves user profile (role, department, etc.) from AD |
| | • System synchronizes user data with the local database |
| | • System generates a JWT token |
| | • System redirects user to their dashboard |
| **Exceptions** | • Invalid credentials: system displays an error message |
| | • Active Directory unreachable: system displays a connectivity error |

---

## Refinement of «Manage users» use case

| | |
|---|---|
| **Use Case** | Manage users |
| **Actor** | IT Administrator |
| **Precondition** | IT Administrator is authenticated |
| **Post-Condition** | User role is updated, verification status is consulted, or user is deleted |
| **Main Scenario** | • System displays the users list |
| | • The IT Administrator can: |
| | — **Update role**: select a user, assign a new role, and confirm the change |
| | — **Consult verification status**: select a user and view their workstation verification results |
| | — **Delete user**: select a user, confirm deletion, and the system removes the user |
| | • System confirms the action and refreshes the list |
| **Exceptions** | • User not found: system displays an error message |
| | • Cannot delete user with active requests: system prevents deletion |

---

## Refinement of «Manage guides» use case

| | |
|---|---|
| **Use Case** | Manage guides |
| **Actor** | IT Administrator |
| **Precondition** | IT Administrator is authenticated |
| **Post-Condition** | Article or category is created, updated, or deleted |
| **Main Scenario** | • System displays the articles list and categories |
| | • The IT Administrator can: |
| | — **Add article**: fill the article form (title, content, tags, category) and submit |
| | — **Update article**: select an article, modify its fields, and save changes |
| | — **Delete article**: select an article, confirm deletion |
| | — **Add category**: fill the category form (name, description) and submit |
| | — **Update category**: select a category, modify its fields, and save changes |
| | — **Delete category**: select a category, confirm deletion |
| | • System validates input, updates the database, and confirms the action |
| **Exceptions** | • Missing or invalid fields: system displays validation errors |
| | • Cannot delete category with associated articles: system prevents deletion |

---

## Refinement of «Consult guides» use case

| | |
|---|---|
| **Use Case** | Consult guides |
| **Actor** | Employee |
| **Precondition** | Employee is authenticated |
| **Post-Condition** | Guide article is consulted |
| **Main Scenario** | • System displays the list of published articles with category filter and search bar |
| | • Employee selects and reads an article |
| | • Employee can search articles by keyword |
| | • Employee can filter articles by category |
| **Exceptions** | • No articles found matching search or filter criteria: system displays an empty state message |

---

## Refinement of «Manage checklists» use case

| | |
|---|---|
| **Use Case** | Manage checklists |
| **Actor** | IT Administrator |
| **Precondition** | IT Administrator is authenticated |
| **Post-Condition** | Checklist template or its items are created, updated, or deleted |
| **Main Scenario** | • System displays the list of checklist templates |
| | • The IT Administrator can: |
| | — **Add template**: fill the template form (name, target role, description) and submit |
| | — **Update template**: select a template, modify its fields and manage its items (add, update, remove), and save changes |
| | — **Delete template**: select a template, confirm deletion |
| | • System validates input, updates the database, and confirms the action |
| **Exceptions** | • Missing or invalid fields: system displays validation errors |
| | • Cannot delete template assigned to active workstations: system prevents deletion |
