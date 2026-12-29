# DPG-Connect

**An IT service portal that replaces paper request forms: employees fill in a form online, each approver signs their part, and the result is archived as a PDF.**

![React](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![Ant Design](https://img.shields.io/badge/Ant_Design-6-0170FE?logo=antdesign&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-5FA04E?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Prisma-4169E1?logo=postgresql&logoColor=white)
![LDAP](https://img.shields.io/badge/Active_Directory-LDAP-0B5D99)
![Redis](https://img.shields.io/badge/Redis-cache-FF4438?logo=redis&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

![Administrator dashboard with request statistics](docs/images/dashboard.png)

Built during an internship at Dick, a subsidiary of Poulina Group Holding, for requests such as VPN access, laptops, email accounts and internet access.

## Highlights

- **Form engine:** administrators design request forms in a rich-text editor and choose who fills in each field: the employee, their manager or IT.
- **Approval chains:** each request type follows its own path, from direct processing by IT to four successive approvals, with a signature at every step.
- **Live document preview:** the form becomes the final document as it is filled in. The same rendering produces the PDF, so both always match.
- **Automatic routing:** each request is assigned to the right IT administrator on submission, based on the employee's subsidiary and site.
- **Company accounts:** employees sign in with their Active Directory account, and the application never stores a password.
- **Full traceability:** every login, approval and change is written to an audit log.
- **French and English** interface.

## How a request moves

1. **Submit:** an employee picks a request type, fills in the form and signs it.
2. **Approve:** each approver completes the fields they own, signs, and approves or rejects.
3. **Archive:** the approved document is saved as a PDF that no longer changes.
4. **Process:** the assigned IT administrator carries out the request and records the outcome.

| Chain | Approvers |
|---|---|
| None | goes straight to IT |
| Standard | manager → general director |
| Standard with IT | manager → general director → head of IT |
| Extended | manager → general director → head of IT → group head of IT |
| Executive only | general director |

## Architecture

![Architecture: a React app calls a Node.js API connected to Active Directory, PostgreSQL, Redis and MinIO](docs/images/architecture.svg)

The API is split into layers with one job each: routes, controllers, services and database models. Every permission is checked again on the server, even when the interface already hides the action.

## Screenshots

**Filling in a request, with the final document updating live**
![VPN request form next to its live document preview](docs/images/request-form.png)

**Designing a form: each tag is a field, with the role that fills it in**
![Form template editor](docs/images/template-editor.png)

**The IT queue, where late requests are highlighted**
![Request queue with filters](docs/images/request-queue.png)

<details>
<summary><b>More: request timeline, user management</b></summary>

**The full history of a request**
![Timeline of an approved request](docs/images/request-detail.png)

**Managing users, roles and access**
![User list](docs/images/users.png)

</details>

## Run it

Requires Node.js 20 or later and Docker.

```bash
npm install
npm run infra:up                 # PostgreSQL, LDAP, Redis, MinIO

cp apps/backend/.env.example apps/backend/.env
cp apps/frontend/.env.example apps/frontend/.env

cd apps/backend
npm run db:reset                 # create the database
npm run dev                      # API on http://localhost:3000, keep it running
```

In a second terminal, load the demo data and start the web app:

```bash
cd apps/backend && npm run seed:all
cd ../frontend && npm run dev    # http://localhost:5173
```

The company directory is simulated by a local LDAP server with fictional employees:

| Role | ID | Password |
|---|---|---|
| Employee | `12345678` | `Employee@123` |
| Manager | `87654321` | `Manager@123` |
| IT administrator | `11223344` | `ITAdmin@123` |
| Head of IT (manages forms and routing) | `15000002` | `ItDick@123` |

## Project structure

```
├── apps/
│   ├── backend/      Express API, Prisma schema, demo data and check scripts
│   └── frontend/     React application
├── docs/images/      screenshots and architecture diagram
├── infra/            simulated company directory (LDAP)
└── docker-compose.yml
```

The local services, their addresses and logins are described in [infra/README.md](infra/README.md).

## Scope

Sign-in, user management, the request workflow and the dashboard are complete. The menu entries for teams, workstations, access management, the knowledge base and notifications are placeholders for later phases.
