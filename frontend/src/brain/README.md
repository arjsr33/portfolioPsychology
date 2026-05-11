# Brain Module

This folder owns every Three.js brain scene in the portfolio.

- `homeStage.js` loads the anatomical shell and reveals a fiber field generated from that shell's own mesh.
- `corticalFiberField.js` creates the home-page internal fibers from the biological GLB vertex positions, so it does not render a second imported brain silhouette.
- `cutawayStage.js` renders the synapse cutaway used by the Visual and Responsive pages, with a faint full-map context and a bright region-specific quarter.
- `rig.js` contains scene-neutral positioning, sizing, and disposal helpers.
- `assets/` stores the GLB shell and the synapse path JSON used by the brain scenes.
- `synapseField.js` builds the animated neural-pathway geometry from `assets/brain-paths.json`.
- `entries/` contains small browser entry points for the non-React pages.

The important rule is that the synapse field no longer calculates its own PCA or yaw fit against the shell. It is centered and scaled inside the brain model's local coordinate space with identity orientation, so the home shell and the inner field cannot silently rotate from separate orientation systems.
