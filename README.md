# Portfolio Psychology

Psychology-themed portfolio workspace with a React/Vite frontend and an Express/MongoDB backend.

## Project Structure

- `frontend/` is the main portfolio frontend. It contains the React app, static visual and responsive psychology pages, shared CSS, Three.js brain stages, and Vite build configuration.
- `backend/` is the Express API. It handles health checks, demo views, consciousness sessions, psychology tests, analytics, validation, logging, and MongoDB persistence.
- `docker-compose.yml` defines local service orchestration.

## Frontend Flow

1. `frontend/src/main.jsx` boots the React app.
2. `frontend/src/App.jsx` wires application routes.
3. `frontend/src/components/` contains reusable UI components such as navigation, psychology demos, brainwave visuals, and consciousness monitoring.
4. `frontend/src/brain/` owns reusable Three.js brain scene modules and browser entry points for non-React pages.
5. `frontend/src/lib/seasonTheme.js` owns seasonal theme state and effects for React-driven pages.
6. `frontend/public/js/season-theme.js` provides the same seasonal behavior to static pages that do not import React modules.

## Backend Flow

1. `backend/server.js` connects to MongoDB and starts the Express app.
2. `backend/app.js` applies shared middleware and mounts route modules.
3. `backend/routes/` handles request/response behavior.
4. `backend/middleware/` validates inputs and normalizes errors.
5. `backend/models/` owns persistence and model-level calculations.

## Setup

Install dependencies separately for each runnable app:

```bash
cd frontend
npm install
npm run dev
```

```bash
cd backend
npm install
cp env.example .env
npm run dev
```

The frontend uses Vite. The backend defaults to port `3001` and requires Node.js 20+.

## Verification

```bash
cd frontend
npm run lint
npm run build
```

```bash
cd backend
npm run lint
npm test
```

## Architecture Principles

- Prefer small modules with clear responsibilities.
- Reuse existing modules before adding new abstractions.
- Keep route handlers, validation, persistence, and UI components in their existing ownership boundaries.
- Document module responsibilities and setup whenever architecture changes.
