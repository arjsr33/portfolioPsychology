# CLAUDE.md

This file is a handoff document for Claude Code or another coding agent. It explains the project, the current architecture, the design intent, the important files, and the specific unresolved Three.js brain issue that needs careful work.

## Project Intent

This is Arjun Sreedharan's psychology-themed portfolio project intended to be hosted at `arjunsreedharan.com`, likely through Vercel for the frontend and either Vercel/AWS/Docker for the backend depending on deployment needs.

The portfolio is not meant to be one generic React app. The core concept is to prove skill separation by showing the same psychology-driven design language implemented through different stacks:

- Home page: a polished portfolio shell and navigation experience.
- Visual Psychology: semantic HTML, handcrafted CSS, vanilla JavaScript, and Three.js.
- Responsive Mind: Tailwind CSS, vanilla JavaScript, and Three.js.
- Interactive Cognition: React, Tailwind/CSS, Three.js, React Helmet/SEO, live state, and API integration.
- Subconscious Systems: Node.js, Express, MongoDB, validation, security, analytics, and backend/data persistence demonstrated through the frontend.

The desired user experience is a psychology/brain themed portfolio that feels intentional, professional, vibrant, and immersive. The home page should use a biological brain as the central navigation metaphor. It should not feel like random abstract polygons, generic AI gradients, or underdeveloped 3D decoration.

## Current Architecture

Repository root:

- `frontend/`: Vite frontend project. Contains static HTML pages, React app, Three.js logic, shared assets, Tailwind build pipeline, SEO metadata, and public routes.
- `backend/`: Node.js + Express + MongoDB backend. Provides health/status/demo/psychology/consciousness APIs with security middleware.
- `Brain-main/`: downloaded reference brain project. Contains a detailed GLB brain model and reference code. Treat this as a source/reference folder unless explicitly porting assets.
- `threejs-brain-animation-main/`: downloaded reference synapse animation project. Contains the neuron/synapse line animation style that the portfolio should use. Treat this as a source/reference folder unless explicitly porting assets.
- `docker-compose.yml`: local MongoDB + backend deployment helper.
- `CLAUDE.md`: this file.

## Run Commands

Frontend:

```powershell
cd "C:\Programming Self Study\PortfolioPsychology\frontend"
npm install
npm run dev
npm run lint
npm run build
```

Frontend notes:

- `npm run dev` runs Vite with `--host`.
- `predev` and `prebuild` run Tailwind to generate `frontend/public/responsive-psychology/css/responsive.css`.
- `npm run build` will regenerate `frontend/public/responsive-psychology/css/responsive.css`; this is expected.
- After changing Three.js module code, hard-refresh the browser or restart `npm run dev` before judging visuals.

Backend:

```powershell
cd "C:\Programming Self Study\PortfolioPsychology\backend"
npm install
npm run dev
npm run lint
npm test
```

Docker:

```powershell
cd "C:\Programming Self Study\PortfolioPsychology"
docker compose up --build
```

## Key Frontend Routes And Entry Points

Home page:

- `frontend/index.html`
- `frontend/src/home/brainHome.js`
- `frontend/src/lib/brainRig.js`
- `frontend/src/lib/brainSynapseField.js`
- `frontend/public/models/brain-hub.glb`
- `frontend/public/data/brain-paths.json`

Visual Psychology static page:

- `frontend/public/visual-psychology.html`
- `frontend/public/js/visual-three.js`
- `frontend/public/js/brain-cutaway-stage.js`
- `frontend/public/js/brain-rig.js`
- `frontend/public/js/brain-synapse-field.js`

Responsive Mind static page:

- `frontend/public/responsive-psychology/responsive.html`
- `frontend/src/styles/responsive-tailwind.css`
- `frontend/public/responsive-psychology/css/responsive.css`
- `frontend/public/responsive-psychology/js/responsive-ui.js`
- `frontend/public/responsive-psychology/js/framework-three.js`
- `frontend/public/responsive-psychology/js/psychology-sim.js`
- `frontend/public/responsive-psychology/js/test-simulation.js`

Interactive Cognition React app:

- `frontend/src/main.jsx`
- `frontend/src/App.jsx`
- `frontend/src/components/ReactThreeStage.jsx`
- `frontend/src/components/BrainwaveVisualizer.jsx`
- `frontend/src/components/ConsciousnessMonitor.jsx`
- `frontend/src/components/InteractivePsychology.jsx`
- `frontend/src/components/NeuralNetwork.jsx`
- `frontend/src/seo/Seo.jsx`
- `frontend/src/services/api.js`

Shared styling and seasonal behavior:

- `frontend/public/css/season-theme.css`
- `frontend/public/js/season-theme.js`
- `frontend/public/css/unified-navbar.css`
- `frontend/src/lib/seasonTheme.js`

## Key Backend Files

- `backend/server.js`: starts Express app and database connection.
- `backend/app.js`: security middleware, CORS, rate limiting, route registration, health endpoint.
- `backend/config/database.js`: MongoDB connection and health.
- `backend/routes/*.js`: API route modules.
- `backend/models/*.js`: Mongoose models.
- `backend/middleware/errors.js`: error and not-found handlers.

Backend security already includes:

- `helmet`
- CSP nonce generation
- CORS allowlist
- rate limiting
- JSON/body size limits
- compression
- structured logging

Any future backend changes should preserve these security choices.

## Current Design Requirements

The user wants:

- A real-looking biological brain on the home page.
- The home brain should be rotatable.
- The home brain should have four selectable cortical regions:
  - Visual Psychology
  - Responsive Mind
  - Interactive Cognition
  - Subconscious Systems
- Selection should highlight the correct region on the brain and show a bubble/label.
- The home page should zoom inward from outer biological brain to synaptic/neural pathways.
- The synaptic brain should feel like the inside of the same brain, not like a smaller unrelated brain floating inside the outer shell.
- The synapse field should be about 95% of the outer brain footprint so the transition feels seamless.
- Internal pages should use quarter/region versions of the synapse field, not the older amateur symbolic portals.
- The inner page synapse visuals should resemble the `threejs-brain-animation-main` reference: black background, glowing cyan/white neural paths, particles, and visible brain-shaped pathway structure.
- The project should preserve stack separation. Do not collapse everything into React.

## Current Brain/Synapse Problem

The most important unresolved issue is the alignment between:

- The biological GLB brain shell from `frontend/public/models/brain-hub.glb`.
- The synaptic/neuron path dataset from `frontend/public/data/brain-paths.json`, derived from or inspired by `threejs-brain-animation-main`.

The biological brain and synapse field currently do not line up perfectly in orientation. Earlier attempts caused severe regressions:

- At first the synapse field appeared in a completely different vertical orientation.
- Then the vertical/up-down orientation was mostly corrected.
- A large in-plane yaw mismatch remained.
- Several guessed offsets were tried, including approximately `30`, `77.96`, `-77.96`, and `-90` degrees. These were not reliable and sometimes made the alignment worse.
- A PCA-based automatic alignment caused 90-degree swaps because the synapse dataset is too symmetric for PCA to reliably decide which in-plane axis is front/back.
- The GLB brain has a hidden Sketchfab-style parent transform, effectively a `-90deg X` wrapper, so world axes and local mesh axes do not mean the same thing.
- The shell basis must be computed in the shell parent's local coordinate frame, not directly against world up.
- The current code now tries to align the shell and synapse in a shared rig, but there is still a small orientation mismatch of a few degrees.

The user is frustrated because each visual iteration has sometimes made the brain worse. Avoid blind angle guessing.

## Current Brain Implementation

The current shared source rig is:

- `frontend/src/lib/brainRig.js`

The current static/public adapter is:

- `frontend/public/js/brain-rig.js`

The source synapse field implementation is:

- `frontend/src/lib/brainSynapseField.js`

The static/public synapse field implementation is:

- `frontend/public/js/brain-synapse-field.js`

The home page code that attaches and fits the brain is:

- `frontend/src/home/brainHome.js`

Important current home call:

```js
fitSynapseFieldToBrainShell({
    field,
    brainMesh,
    brainSpace,
    scaleMultiplier: 0.95,
    fitAxes: 'profile',
    autoYawAlignment: false,
    yawOffsetDegrees: 0
});
```

The source rig currently contains helper logic to:

- sample shell mesh points
- compute a shell basis with the parent-local up axis locked to the GLB transform instead of allowing PCA to tilt the brain's vertical axis
- use a canonical source basis for the synapse dataset
- scale the synapse field to the shell
- optionally perform `autoYawAlignment` using footprint/radial-signature matching

`autoYawAlignment` is currently disabled on the home page because the footprint solver can over-correct the anatomy. The latest fix locks the shell up axis and projects the front/back axis into that plane, which is intended to remove the remaining small drift without another magic yaw angle.

## Important Lessons From Previous Debugging

Do not assume:

- The GLB model axes are world axes.
- The synapse dataset axes match the GLB model axes.
- PCA will consistently identify front/back for the synapse data.
- A single magic angle will solve all camera views.
- The inner pages and home page should maintain independent duplicate brain alignment logic.

Do:

- Keep the outer shell and synapse field in one shared coordinate system.
- Use the GLB parent transform intentionally.
- Keep the biological brain opaque enough at zoomed-out distance so anatomy reads first.
- Fade/reveal the synapse field only as zoom increases.
- Keep the synapse footprint large enough that it feels like one brain.
- Make small, measured changes.
- Validate visually after hard refresh or dev server restart.
- Keep changes scoped and avoid re-breaking the internal pages.

## Recommended Next Step For Claude

Start by opening:

- `frontend/src/lib/brainRig.js`
- `frontend/src/home/brainHome.js`
- `frontend/src/lib/brainSynapseField.js`
- `frontend/public/data/brain-paths.json`
- `frontend/public/models/brain-hub.glb`

Then:

1. Verify the current home visual state by running the frontend and viewing `http://localhost:5173/`.
2. Confirm whether `autoYawAlignment` improves or worsens the small residual orientation mismatch.
3. If there is still mismatch, instrument the computed alignment values with temporary logs or on-screen debug axes rather than guessing.
4. Compare the shell basis axes and the synapse basis axes in the same parent-local frame.
5. If needed, create an explicit debug overlay that draws:
   - shell front/back axis
   - shell left/right axis
   - synapse front/back axis after transform
   - synapse left/right axis after transform
6. Adjust the basis or footprint logic only after seeing the actual axis mismatch.
7. Remove temporary debug UI/logs before finalizing.

Prefer a deterministic fix over another manual value. If a manual tiny trim is unavoidable, isolate it as a named constant with a clear comment, for example:

```js
const HOME_SYNAPSE_ART_DIRECTION_YAW_DEGREES = -4.5;
```

But only do this after verifying that the rig is structurally correct.

## Desired Final Brain Behavior

Home page:

- User sees a biological outer brain, zoomed out enough to read as a complete brain.
- Brain is rotatable with OrbitControls.
- As user zooms in, outer brain fades and synaptic network appears in the same position, scale, and orientation.
- The synaptic field reads as the inner structure of the same brain.
- Four selectable regions remain correct.
- Highlight overlays match the selected quarter/region.
- Label bubble appears near the selected region.
- The visuals are polished enough for a public portfolio.

Internal pages:

- Visual, Responsive, React, and Backend sections should use region-specific synapse fields.
- The synapse field should take up the right amount of space in its card/stage.
- It should not appear as a tiny icon in a corner.
- It should not look like a white light exploding from inside the brain.
- It should keep the `threejs-brain-animation-main` feel: elegant black stage, cyan/white animated tubes, points, and neural pathways.

## Reference Folders

Use these for guidance:

- `Brain-main/`: biological brain reference, GLB brain asset, and possible inside-brain/volume interaction ideas.
- `threejs-brain-animation-main/`: synapse animation reference. The desired glowing neural pathway look is closer to this project than to the earlier symbolic portal attempts.

Do not delete these reference folders unless the user explicitly asks.

## Known Non-Brain Issues To Preserve Or Continue Later

These have been discussed or partially improved:

- Navbar inconsistencies between static pages and React page.
- Static Visual Psychology page once showed Bootstrap icon/card content even though the project is moving away from Bootstrap.
- Responsive page layout and Three.js card alignment had issues.
- React page had prior HMR issue: `RefreshRuntime.register is not a function`, which was fixed previously.
- Consciousness monitor default score was changed from `67` to `73`.
- Seasonal theme exists with normal seasons, Christmas from December 20 to December 31, and New Year behavior requested with snowfall and clickable balloons.
- White overscroll/background bleed appeared on some pages; CSS/background fixes were applied earlier, but verify if it returns.
- The backend demo had white top/bottom browser overscroll/background issues before.

Do not prioritize these over the home brain alignment unless the user asks.

## Validation Checklist

After code changes:

```powershell
cd "C:\Programming Self Study\PortfolioPsychology\frontend"
npm run lint
npm run build
```

From repo root:

```powershell
git diff --check
```

If backend changes are made:

```powershell
cd "C:\Programming Self Study\PortfolioPsychology\backend"
npm run lint
npm test
```

Visual validation:

- Hard-refresh browser after Vite changes.
- If visuals do not update, restart `npm run dev`.
- Test home page at `http://localhost:5173/`.
- Test static pages:
  - `http://localhost:5173/visual-psychology.html`
  - `http://localhost:5173/responsive-psychology/responsive.html`
- Test React page:
  - `http://localhost:5173/interactive/`

## Working Style Notes

The user wants the project to feel impressive and professional. They are specifically sensitive to:

- underwhelming 3D
- random-looking abstract geometry
- obvious AI-style gradients
- loss of skill separation
- regressions caused by blind fixes
- visual mismatch between the biological brain and synapse brain

Be careful, inspect before editing, and make measured changes. The brain alignment problem has been the most frustrating part of the project, so do not make large speculative rewrites without a clear reason.
