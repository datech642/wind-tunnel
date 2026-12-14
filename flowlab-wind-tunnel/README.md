# FlowLab — 3D Wind Tunnel

A browser-based wind-tunnel sandbox. Import a 3D design, position it in the tunnel, and explore a simplified airflow visualization with adjustable speed, yaw, particle density, and drag assumptions.

## Supported model formats

- `.glb` and `.gltf`
- `.obj`
- `.stl`

For `.gltf`, keep its `.bin` and texture files alongside it and import the model as a `.glb` if you want a single-file upload. The current importer reads a single file, so external `.gltf` assets may not load.

## Run locally

Requires Node.js 20+.

```bash
npm install
npm run dev
```

Open the local URL Vite prints.

## Build

```bash
npm run build
```

The production site is written to `dist/`.

## Deploy to GitHub + Render

1. Create a new GitHub repository.
2. Unzip this project and upload the contents to the repository root (the `package.json` must be at the root).
3. In Render, choose **New → Static Site** and connect the GitHub repository.
4. Render should detect `render.yaml`. If it asks for settings, use:
   - Build command: `npm install && npm run build`
   - Publish directory: `dist`
5. Deploy. Future pushes to the connected branch trigger a new deployment.

## Important scientific limitation

This is an educational visualization, not validated CFD. The particle field is a lightweight illustrative flow approximation around a bounding volume. The drag estimate uses the user-entered drag coefficient and a bounding-box frontal-area estimate. It does not solve the Navier–Stokes equations, model turbulence accurately, or replace a physical wind tunnel or professional CFD package. Treat results as comparative learning aids, not engineering certification.
