# DevTrack — Project & Client Management App

DevTrack is a full-stack project management application with a REST API and a React dashboard. It demonstrates authentication, role-based access, CRUD workflows, data modeling and automated checks.

## Implemented

- Member registration and login with bcrypt password hashing and JWT authentication
- Separate admin bootstrap script; public registration cannot grant admin privileges
- Project creation, visibility-aware listing, detail lookup, editing, admin deletion, pagination and search
- Project membership and task assignment restricted to project participants
- Task assignees can update progress status; only the task creator or an admin can edit task details
- Task creation, project-member visibility, status/priority updates and assignment
- Client create/list/update and admin delete endpoints
- React dashboard with login/register, project/task/client views and responsive styling
- Security headers, configurable CORS, JSON request-size limit and authentication rate limiting
- Mongoose model tests plus authenticated API integration tests using an isolated in-memory MongoDB

## Technology

- **Backend:** Node.js 20+, Express 4, MongoDB, Mongoose
- **Authentication:** JSON Web Tokens and bcrypt
- **Frontend:** React 18, Vite
- **Testing:** Node test runner, Supertest, mongodb-memory-server

## Local setup

### Backend

1. Install Node.js 20+ and run MongoDB locally, or obtain a MongoDB connection string.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` and a unique `JWT_SECRET` of at least 32 characters.
4. Install dependencies: `npm install`.
5. Create the first administrator using temporary environment variables:
   - `ADMIN_NAME`
   - `ADMIN_EMAIL`
   - `ADMIN_PASSWORD` (at least 12 characters)
   - Run `npm run admin:setup`.
6. Remove the temporary admin variables from your shell, then start the API with `npm run dev`.

The admin setup script creates the account or promotes the matching existing account. Never commit real credentials or your `.env` file.

### Frontend

1. Open `frontend/`.
2. Install dependencies with `npm install`.
3. Set `VITE_API_URL` to your deployed API URL plus `/api`, or use the default local API URL.
4. Start the development server with `npm run dev`.

## Tests

Run `npm test` from the backend directory. Model validation tests run without a database; API integration tests start an isolated in-memory MongoDB instance and exercise registration, role enforcement, admin-only member listing, project visibility, project membership changes (including access revocation and invalid-member rejection), shared task visibility for project members, task assignment, assignee status-only updates and rejection of assignee task-detail edits.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Create a member account |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Signed in | Current account |
| GET | `/api/projects` | Signed in | List visible projects |
| POST | `/api/projects` | Admin | Create a project |
| GET | `/api/projects/:id` | Signed in | Get a visible project |
| PATCH | `/api/projects/:id` | Project creator/admin | Update project |
| DELETE | `/api/projects/:id` | Admin | Delete project and its tasks |
| GET | `/api/tasks` | Signed in | List tasks in projects visible to the account |
| POST | `/api/tasks` | Signed in | Create a task in a visible project |
| PATCH | `/api/tasks/:id` | Creator/admin; assignee can update status only | Update task |
| GET | `/api/users` | Admin | List workspace members for project assignment |
| GET | `/api/clients` | Signed in | List visible clients |
| POST | `/api/clients` | Signed in | Create client |
| PATCH | `/api/clients/:id` | Owner/admin | Update client |
| DELETE | `/api/clients/:id` | Admin | Delete client |

Protected endpoints expect `Authorization: Bearer <token>`.

## Access rules

- Administrators can view workspace projects and tasks, create projects, manage members, and delete projects and clients.
- Project creators can edit their projects. Project members can view the projects and all tasks inside them.
- A task creator or administrator can edit task details and assignment. An assignee can update task status, but cannot change the task's details.
- Members can only access projects they created or belong to. Client records are scoped to their creator for members; administrators can view all clients.

## Known limitations

- Project deletion and its task cleanup are separate database operations, not an atomic transaction. A cleanup failure could leave orphaned task records; use a replica-set-backed transaction before treating this as production-ready.
- There is no email verification, password-reset flow, or refresh-token rotation.
- The browser currently stores the access token in `localStorage`. This is acceptable only as a portfolio-demo trade-off; a production session design should use a carefully configured secure, HttpOnly cookie and CSRF protection.
- Automated checks cover models, API integration, the frontend production build, and the API container build. There are no browser-based end-to-end tests yet.

## Free-tier deployment (no paid services)

The repository includes a Render Blueprint at the root. The API service is explicitly pinned to Render's **Free** compute plan; the frontend is a free static site.

1. Create a free MongoDB Atlas cluster (M0) and configure its database user and network access in Atlas. The free cluster has 512 MB storage and other usage limits.
2. Create a new Blueprint on Render using this GitHub repository. Keep the API service on the Free plan.
3. In the Render dashboard, set the API service's `MONGODB_URI` to the Atlas connection string. Render generates `JWT_SECRET`.
4. Confirm the API service's `CLIENT_ORIGIN` matches the actual static-site URL and the frontend's `VITE_API_URL` matches the actual API URL. If Render assigns different service URLs, update these values and redeploy.
5. Wait for the API health check at `/api/health`, then create the first admin using the documented one-time setup process. Do not put credentials in source control.

**Free-tier trade-offs:** Render Free web services spin down after 15 minutes without inbound traffic and can take about a minute to wake. The 750 monthly free instance hours are shared across free web services in the workspace. Free services are intended for demos and hobby projects, not production workloads. Atlas M0 has 0.5 GB storage and throughput limits. These free tiers are sufficient for a portfolio demo, not a guarantee of always-on hosting or production reliability. Do not upgrade to a paid plan or add paid services.

The blueprint is deployment configuration only; it does not mean a live service has been created or tested. If free-tier limits are reached, stop and reassess rather than upgrading.

## Project status

**Portfolio project — active development.** The API and React client are implemented, and automated checks cover core model/API behavior plus frontend and container builds. A hosted deployment, browser end-to-end tests, and production security review are not yet available. Review the known limitations before any real-world use.

## License

MIT
