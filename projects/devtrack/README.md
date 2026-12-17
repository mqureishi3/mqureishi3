# DevTrack — Client & Project Management API

DevTrack is a portfolio-grade full-stack project management application. This repository is being built in stages, starting with a REST API and then adding the React client.

## Planned capabilities

- Account registration and login
- Role-aware access for administrators and team members
- Client and project management
- Task assignment and status tracking
- Dashboard summaries, search, filtering, and pagination
- Input validation, automated tests, and deployment documentation

## Technology

- **Backend:** Node.js, Express, MongoDB, Mongoose
- **Authentication:** JSON Web Tokens and bcrypt
- **Frontend (planned):** React

## Project status

**In progress — backend foundation.** The API currently includes authentication and protected project endpoints. Features will be marked complete only after implementation and testing.

## Getting started

1. Install Node.js (LTS) and MongoDB, or use a MongoDB connection string.
2. Copy `.env.example` to `.env` and set the values locally.
3. Install dependencies with `npm install`.
4. Start the development server with `npm run dev`.

Never commit your real `.env` file or credentials.

## API overview

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Health check |
| POST | `/api/auth/register` | Public | Create an account |
| POST | `/api/auth/login` | Public | Sign in |
| GET | `/api/auth/me` | Signed in | Current account |
| GET | `/api/projects` | Signed in | List projects |
| POST | `/api/projects` | Admin | Create a project |

## License

MIT
