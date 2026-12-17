# DevTrack — Client & Project Management API

DevTrack is a portfolio-grade full-stack project management application. Development is staged: the REST API is being built first, followed by a React client.

## Capabilities implemented so far

- Account registration and login with bcrypt password hashing
- JWT authentication and role middleware
- Admin bootstrap script (public registration cannot assign admin privileges)
- Project creation and visibility-aware listing/detail endpoints
- Task creation, listing, and status/priority updates
- Pagination and status/search filtering for projects
- Basic security headers, CORS configuration, and authentication rate limiting

## Planned next

- Client management
- Project editing and deletion
- Task assignment and dashboard summaries
- React frontend with responsive layouts
- Automated API tests, CI checks, and deployment guide

## Technology

- **Backend:** Node.js 20+, Express 4, MongoDB, Mongoose
- **Authentication:** JSON Web Tokens and bcrypt
- **Frontend (planned):** React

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
| POST | `/api/tasks` | Signed in | Create a task in a visible project |
| PATCH | `/api/tasks/:id` | Task creator/assignee or admin | Update task details/status |

Protected endpoints expect an authorization header:

```http
Authorization: Bearer <token>
```

## Project status

**In progress — backend foundation.** The frontend, client module, assignment workflow, and automated API test suite are not complete yet. No live deployment is claimed.

## License

MIT
