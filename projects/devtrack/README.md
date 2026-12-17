# DevTrack — Project & Client Management App

DevTrack is a portfolio project exploring project and client management workflows through a REST API and a React dashboard.

> **Repository note:** This directory contains an earlier Node.js/Express/MongoDB implementation. A separate Floot-based DevTrack rebuild is being developed; its source has not been synced into this directory. The two implementations should not be confused.

## Implemented in this version

- Member registration and login with bcrypt password hashing and JWT authentication
- Separate administrator bootstrap script; public registration cannot grant administrator privileges
- Project creation, visibility-aware listing, detail lookup, editing, deletion, pagination, and search
- Project membership and task assignment restricted to project participants
- Task creation, assignment, status/priority updates, and access checks
- Client create/list/update and administrator delete endpoints
- React dashboard with login/register and project, task, and client views
- Security headers, configurable CORS, JSON request-size limit, and authentication rate limiting
- Model tests and authenticated API integration tests using an isolated in-memory MongoDB

## Technology

- **Backend:** Node.js 20+, Express 4, MongoDB, Mongoose
- **Authentication:** JSON Web Tokens and bcrypt
- **Frontend:** React 18, Vite
- **Testing:** Node.js test runner, Supertest, mongodb-memory-server

## Local setup

### Backend

1. Install Node.js 20+ and run MongoDB locally, or use a MongoDB connection string.
2. Copy \`.env.example\` to \`.env\`.
3. Set \`MONGODB_URI\` and a unique \`JWT_SECRET\` (at least 32 characters).
4. Install dependencies with \`npm install\`.
5. Create the first administrator using temporary environment variables:
   - \`ADMIN_NAME\`
   - \`ADMIN_EMAIL\`
   - \`ADMIN_PASSWORD\` (at least 12 characters)
6. Run \`npm run admin:setup\`, then remove the temporary admin variables from your shell.
7. Start the API with \`npm run dev\`.

Never commit real credentials or your \`.env\` file.

### Frontend

1. Open \`frontend/\`.
2. Install dependencies with \`npm install\`.
3. Set \`VITE_API_URL\` to the API URL plus \`/api\`, or use the configured local default.
4. Start the frontend with \`npm run dev\`.

## Tests

Run \`npm test\` from the backend directory. The suite covers model validation and API behavior using an isolated in-memory MongoDB instance. The project also includes frontend and API container build checks.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | \`/api/health\` | Public | Health check |
| POST | \`/api/auth/register\` | Public | Create a member account |
| POST | \`/api/auth/login\` | Public | Sign in |
| GET | \`/api/auth/me\` | Signed in | Current account |
| GET/POST | \`/api/projects\` | Signed in / Admin for create | List or create projects |
| GET/PATCH/DELETE | \`/api/projects/:id\` | Role and membership restricted | Read, update, or delete a project |
| GET/POST | \`/api/tasks\` | Signed in | List or create tasks |
| PATCH | \`/api/tasks/:id\` | Creator/admin; assignee status-only | Update a task |
| GET | \`/api/users\` | Admin | List workspace members |
| GET/POST | \`/api/clients\` | Signed in | List or create clients |
| PATCH/DELETE | \`/api/clients/:id\` | Owner/admin | Update or delete a client |

Protected endpoints expect an \`Authorization: Bearer <token>\` header.

## Known limitations

- Project deletion and task cleanup are separate database operations, not an atomic transaction.
- Email verification, password reset, and refresh-token rotation are not implemented.
- The browser stores its access token in \`localStorage\`; this is a portfolio-demo trade-off, not the preferred production session design.
- Browser-based end-to-end tests and a production security review are not available.
- No verified live deployment or screenshots are included in this repository yet.

## Project status

**Portfolio project — earlier implementation.** Core API and React workflows are implemented with automated checks. Review the limitations above before using this as anything beyond a learning/demo project.

## License

MIT
