# Portfolio Psychology Backend

Node.js, Express, and MongoDB services for the psychology-themed portfolio.

## Module Responsibilities

- `app.js` creates the Express app, applies security, CORS, rate limiting, parsing, logging, health checks, and route mounting.
- `server.js` connects to MongoDB and starts the HTTP listener.
- `config/database.js` owns MongoDB connection, health, and database statistics helpers.
- `middleware/validation.js` validates API inputs at request boundaries with Joi.
- `middleware/errors.js` centralizes async errors, 404 handling, and error responses.
- `models/` contains the Mongoose data models for sessions, consciousness snapshots, and psychology test results.
- `routes/api.js` provides API metadata, combined analytics, demo-data generation, endpoint checks, and documentation.
- `routes/consciousness.js` manages consciousness sessions, mental-state updates, brainwaves, records, and analytics.
- `routes/psychology.js` records reaction, memory, and color-perception tests and exposes test analytics.
- `routes/demo.js` serves demo pages and demo-oriented JSON views.
- `utils/logger.js` configures application logging.

## Application Flow

1. `server.js` loads environment variables, connects to MongoDB, and starts `app.js`.
2. `app.js` applies cross-cutting middleware before routing: Helmet, CORS, rate limiting, JSON parsing, compression, and request logging.
3. Request validation runs before handlers for routes that accept user input.
4. Route handlers read and write through Mongoose models.
5. Errors are passed to the shared error middleware for consistent responses.

## Setup

Prerequisites:

- Node.js 20+
- npm 8+
- MongoDB locally or a MongoDB Atlas connection string

Install and run:

```bash
npm install
cp env.example .env
npm run dev
```

The backend listens on `PORT` or `3001` by default.

## Environment

```bash
NODE_ENV=development
PORT=3001
MONGODB_URI=mongodb://localhost:27017/psychology_portfolio
ALLOWED_ORIGINS=http://localhost:5173
```

In production, set `NODE_ENV=production`, configure `MONGODB_URI`, and provide explicit comma-separated `ALLOWED_ORIGINS`.

## Main Endpoints

| Method | Endpoint | Responsibility |
| --- | --- | --- |
| `GET` | `/` | Backend metadata |
| `GET` | `/health` | Service and database health |
| `GET` | `/api` | API overview |
| `GET` | `/api/status` | API and database status |
| `GET` | `/api/summary` | Capability summary |
| `GET` | `/api/analytics` | Combined analytics |
| `POST` | `/api/demo-data` | Generate limited demo data |
| `GET` | `/api/documentation` | JSON API documentation |
| `POST` | `/api/consciousness/session` | Create a consciousness session |
| `GET` | `/api/consciousness/session/:sessionId` | Read a session and recent consciousness records |
| `PUT` | `/api/consciousness/session/:sessionId/state` | Update mental state |
| `POST` | `/api/consciousness/session/:sessionId/end` | End a session |
| `GET` | `/api/consciousness/session/:sessionId/brainwaves` | Read brainwave history |
| `POST` | `/api/consciousness/record` | Create a consciousness record |
| `GET` | `/api/consciousness/analytics` | Consciousness analytics |
| `POST` | `/api/psychology/tests/reaction` | Record a reaction-time test |
| `POST` | `/api/psychology/tests/memory` | Record a memory-sequence test |
| `POST` | `/api/psychology/tests/color` | Record a color-perception test |
| `GET` | `/api/psychology/tests/:testType` | List tests by type |
| `GET` | `/api/psychology/session/:sessionId/tests` | List tests for a session |
| `GET` | `/api/psychology/analytics` | Psychology test analytics |
| `GET` | `/api/psychology/stats/overview` | Psychology overview |

Demo views are available under `/demo`.

## Scripts

```bash
npm start          # Start the production server
npm run dev        # Start with nodemon
npm test           # Run node:test suite
npm run lint       # Run ESLint
npm run format     # Format JavaScript with Prettier
```

## Architectural Notes

- Routes stay focused on request handling and delegate persistence to models.
- Validation happens at API boundaries before database writes.
- Shared middleware keeps error handling and validation behavior consistent.
- The backend is a portfolio/demo service, so authentication is intentionally out of scope.
