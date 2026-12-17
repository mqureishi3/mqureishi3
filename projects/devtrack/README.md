# DevTrack — Client & Project Management API

DevTrack is a portfolio-grade project management application. The REST API is being developed first; the React client will follow.

## Implemented

- Account registration and login with bcrypt password hashing
- JWT authentication and role-based middleware
- Separate admin bootstrap script; public registration cannot assign admin privileges
- Project creation, visibility-aware listing, detail lookup, editing, admin deletion, pagination and search
- Client create/list/update and admin delete endpoints
- Task creation, listing, status/priority updates and project-member assignment
- Security headers, configurable CORS, JSON request-size limit and authentication rate limiting
- Automated Mongoose model validation tests for users, projects and tasks

## Next milestones

- Dashboard summary endpoint
- React frontend with responsive layouts
- Integration tests for authenticated API flows
- Deployment guide and hosted demo

## Technology

- **Backend:** Node.js 20+, Express 4, MongoDB, Mongoose
- **Authentication:** JSON Web Tokens and bcrypt
- **Frontend:** React 18, Vite

## Local setup

1. Install Node.js 20+ and run a local MongoDB instance, or obtain a MongoDB connection string.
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

## Tests

Run `npm test` from this directory. The current suite checks Mongoose model validation and defaults without requiring a running database. Authenticated route integration tests are a future milestone.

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
| GET | `/api/tasks` | Signed in | List visible tasks |
| PATCH | `/api/projects/:id` | Project creator/admin | Update project |
| DELETE | `/api/projects/:id` | Admin | Delete project and its tasks |
| GET | `/api/clients` | Signed in | List clients |
| POST | `/api/clients` | Signed in | Create client |
| PATCH | `/api/clients/:id` | Owner/admin | Update client |
| DELETE | `/api/clients/:id` | Admin | Delete client |
| POST | `/api/tasks` | Signed in | Create a task in a visible project |
| PATCH | `/api/tasks/:id` | Task creator/assignee or admin | Update task details/status/assignee |

Protected endpoints expect an authorization header:

```http
Authorization: Bearer <token>
```

## Project status

**In progress — backend foundation.** The frontend has an initial working UI; automated browser tests, authenticated API integration tests, deployment configuration and a hosted demo are still outstanding. No live deployment is claimed.

## License

MIT
