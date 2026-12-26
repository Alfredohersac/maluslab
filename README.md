# MALUS — Programmable Reality Laboratory

**One Apple. Infinite Discoveries.**

## Production

The homepage is at [maluslab.tech](https://maluslab.tech/) and the laboratory is at [maluslab.tech/lab.html](https://maluslab.tech/lab.html).
Run `npm test` and `npm run build` before pushing to `main`. Vercel uses `npm ci` and publishes the generated `dist` directory. Keep credentials in local environment files.

MALUS is a local, browser-based rigid-body laboratory. It opens with a glass cup 10 m above a horizontal platform in Earth gravity. No account, backend or external API key is required.

## Run locally

Use Node.js 24 with npm and a WebGL 2 browser with WebAssembly enabled.

```sh
npm ci
npm run dev
```

Open [localhost on port 5175](http://127.0.0.1:5175). If the port is occupied, use the URL printed by Vite. Optionally copy .env.example to .env and set VITE_PORT.

The production command `npm run build` type-checks the source and writes a static site to dist. Serve dist over HTTP. Opening index.html as a file will not load the modules. The bundled WASM and 3D libraries make the initial download substantial.

For an optional container build, run these commands in the project directory with Docker installed.

```sh
docker build -t malus .
docker run --rm -p 127.0.0.1:8080:80 malus
```

## First experiments

- **Free fall** — Press Play. The dotted vertical line shows the ideal path before playback. Graphs switch from the dashed vacuum preview to sampled values. Open Console to compare the first contact with the analytical estimate. Set World → Planet to Moon and repeat.
- **Projectile motion** — Choose the preset on the left. The initial velocity is (7, 10, 0) m/s from a height of 1 m. Set the angle and speed in the inspector for a launch in the XY plane. Console shows sampled peak height and horizontal displacement up to first contact.
- **Collision** — Two identical 0.2 m rubber spheres approach at 0.5 m/s each. Their initial restitution is 1 and friction is zero. Reduce restitution on both spheres to study energy loss. Compare system momentum along X and translational kinetic energy in Console. The preset uses true scale.

## Controls and data

- Drag the view to orbit, use the wheel or pinch to zoom, and right-drag or use two fingers to pan. Select a body in the viewport or explorer. The four-arrow tool moves the body in the camera plane when released. Use numerical position fields for precise placement.
- Settings can disable visual magnification, the grid, trajectories, height labels, shadows and velocity arrows. Magnification enlarges small bodies by up to 25× about their base. It never changes collisions. For multi-body contact studies use true scale. The cyan floor marker denotes the origin.
- Select Object to edit initial conditions. Material selection assigns nominal density, friction, restitution and appearance. Geometry edits recompute mass from density times material volume. Entering mass locks it until you clear **Keep mass constant**. A wall of zero denotes a solid.
- World controls uniform downward gravity and optional air resistance. Presets set gravity only. Gas giants use a reference level and an artificial platform.
- Play or pause with the central cyan button. Space works when focus is outside controls. Step through snapshots at 60 Hz or scrub recorded time. Restart rewinds to zero. Replaying cached states gives the same results. The recording limit is 60 simulated seconds. Edits start a fresh recording. Undo and redo restore project inputs.
- Use the experiment name to rename or open a project. Save stores initial conditions in this browser's local storage by name. Saving the same name replaces its previous data. Use a distinct name for a copy. Export JSON for a portable project. CSV contains the selected body's simulation samples through the displayed time. Hidden bodies still simulate.
- On narrow screens, use Objects and Inspector at the bottom of the viewport. Use ×, Escape or a tap outside to dismiss panels. Opening Add object closes the Objects sheet. Portrait mode includes plots. Short landscape screens prioritize the scene and transport.

## Scientific assumptions

All internal quantities use SI units. Rapier WASM steps rigid bodies at 240 Hz independently of rendering. Rendering may slow under heavy load. Each recorded frame represents four steps. Separate RK4 states drive pendulum, spring, buoyancy and predicted projectile trajectories. They do not advance the same Rapier state.

Height is center Y minus half the initial upright height, clipped at zero for the readout. This reference is suitable for upright drops and spheres. Rotation can change the actual lowest point. Energies use translational speed and this height, with KE = mv²/2 and PE = mgh. Graph momentum is magnitude, while the collision console reports signed total X momentum. Rotational energy, internal energy, fracture and deformation are excluded.

For uniform gravity and no drag, the preview uses y(t) = h + vᵧt − gt²/2 until ground intercept. It ignores other objects. The ideal 10 m drop at 9.81 m/s² gives 1.428 s and 14.007 m/s. The collision log uses the solver event time and speed at the start of that step. Discrete collision detection and solver tolerances can shift the reported result by several milliseconds. Peak height and range use 60 Hz samples. Very slow contacts below 0.05 m/s are filtered. The optional drag model uses uniform X wind, a fixed drag coefficient of 0.47 and projected area approximated by width times depth. A step cannot reverse velocity through drag alone.

The library is procedural. Spheres, cylinders and boxes are collision proxies. The cup is an open hollow cylinder for mass and a closed cylinder for contact. Its visible taper is illustrative. Other shells subtract an inner primitive. Complex objects use simplified envelopes. In open scenes the pendulum and spring library entries are free bodies. Select the dedicated experiments to apply constraints. Water is a rigid density proxy outside thermal and buoyancy models. Material densities are rounded teaching assumptions for generic variants. Friction and rebound are editable illustrative pair parameters, not measured constants. Contact combines the smaller friction and larger restitution. These models are unsuitable for engineering certification.

## Verification

```sh
npm test
npm run build
# Start npm run dev on port 5175 in another terminal before the browser suite.
npm run e2e
```

The browser suite uses installed Google Chrome in headless mode. It checks the drop, playback, edits, save and restore, collision, selection and mobile controls. Screenshots go to ../work. The panel regression test covers adding objects, closing overlays and resizing from compact to desktop. The numerical suite checks the vacuum drop, impact speed, energy, mass independence, elastic collision, projectile trajectory, RK4 convergence and invalid input rejection.

## Project structure

| Path | Responsibility |
| --- | --- |
| src/data.ts | Project types, validation, materials, geometry and example presets |
| src/physics.ts | Rapier world, contacts, analytical estimates and recorded states |
| src/Scene.tsx | Three.js scene, glass shader, controls and instruments |
| src/Inspector.tsx | Object explorer, world and physical property editors |
| src/Telemetry.tsx | Time series, console, measurements and CSV |
| src/main.tsx | Zustand history, playback, project storage and application shell |
| src/style.css | Responsive layout and instrument styling |
| tests/ | Physics tests and Playwright workflow |


## Advanced workbench

Use the flask button in the top bar. The three open experiments (free fall, projectile, collision) support adding bodies, file import and laws. The additional experiments use a single constrained body. Switching presets starts a new experiment. Settings → Language offers English, Azerbaijani, Russian and Turkish.

- **Incline** uses a 5 m track with a stop. Static friction holds below the threshold. When sliding, acceleration is g(sin θ − μ cos θ), clamped at zero. Keep kinetic friction at or below the static coefficient.
- **Pendulum** uses the nonlinear sine equation and angular damping. **Spring** models linear oscillations relative to equilibrium. The displayed periods are undamped references and assume a small pendulum angle.
- **Thermal** uses lumped Newton cooling with a constant heater. Ice and water share an approximate enthalpy curve with fusion at 273.15 K and latent heat 333.5 kJ/kg. No boiling or flow. Other solids use fixed specific heat and isotropic linear expansion. Material profiles can override heat capacity, expansion, density, friction, rebound, colour and failure threshold.
- **Buoyancy** integrates vertical motion of an upright box with a waterline at 1 m, linear damping and a floor. The liquid density is editable. No waves or fluid solver.
- **Fracture** compares pre-contact energy divided by stopping distance and area to an illustrative material threshold. The intact body is disabled at rupture. Independently simulated convex shell segments conserve total mass and share a prescribed fraction of the remaining energy. Readouts use their center of mass and summed translational energy. No failure probabilities or validated engineering predictions. Contact impulses are approximate momentum changes over a solver step. Graph acceleration and force use sampled velocity differences. Nonthermal readouts use 293 K as a default.
- **Analysis** supports pan and zoom, vector momentum, change in kinetic energy and a separate numerical error benchmark against exp(−t). The PDF and PNG actions generate raster reports with a viewport snapshot and history up to the selected frame. Run before exporting for populated charts.
- **Scanning** uses local image processing and an assumed plain background. Capture up to eight silhouettes, adjust their masks and angles, enter reference width and export the reconstructed visual hull as STL in mm. Single images use assumed depth. Scans use convex contact geometry. No mass, internal structure or strength is measured. Imported static GLB, self-contained GLTF, OBJ and STL files use a bounding box for contact. Up to 12 MB and 30,000 triangles per import. Mesh textures, animations and external dependencies are omitted. Browser storage quotas may require JSON export.
- **Newton** uses only openrouter/free for internet chat, with zero maximum input, output and request prices. In Tools → Newton choose Free chat. Create a key at https://openrouter.ai/settings/keys and enter it in the masked field. The key is kept in memory until Newton closes or you forget it. The browser sends the question and up to eight previous exchanges to OpenRouter and its selected model provider. Measurements are optional. Avoid sensitive content. Availability and language quality vary. On a quota error, Newton switches to offline physics. Send again to use local explanations. Local physics needs no key or model downloads.
- **Parallel realities** compares two to four scenes. Change gravity per scene, drag horizontally to rotate all cameras and use the zoom control. **Timelines** stores named branches in IndexedDB. Choose a pre-rupture frame, fork, edit and save, then compare up to four versions. Solver contact caches are omitted.
- **AR** supports manual placement, magenta marker tracking or immersive WebXR with surface hit testing and optional anchors. Camera access requires permission and HTTPS or localhost.

## Offline use

Build with npm run build then serve dist from the origin root via HTTPS or localhost. For local preview use `npm exec vite preview -- --host 127.0.0.1 --port 5187`. The production service worker caches the app and model loaders on first successful load. Use browser install or Add to Home Screen where supported. Development mode skips service worker registration. No account or cloud storage is used.

For offline verification after building, run `npm run e2e -- --config=offline.config.ts`. This suite starts a temporary preview server, uses Chrome's synthetic camera, disconnects the test context and verifies reload, AR playback and offline OBJ import. It does not verify a physical phone.





### Optional local server key

For local Vite dev or preview, put OPENROUTER_API_KEY in .env.local and restart. Never add a VITE_ prefix. The server route accepts loopback clients only, validates POST origins and always chooses the free router. Keep the server private. Static hosting uses the session key or offline physics.

