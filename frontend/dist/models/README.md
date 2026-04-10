Place the custom home-page brain environment here as:

- `brain-hub.glb`

The home page is already wired to load this file with:

- `GLTFLoader`
- `DRACOLoader` using `/draco/`
- `KTX2Loader` using `/basis/`

If the asset is absent, the site falls back to the procedural stylized brain interior in `frontend/src/home/brainHome.js`.
