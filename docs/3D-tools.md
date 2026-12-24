# Tool review for Stick the Landing

The first trial targets beam practice in Aiken. The priorities are matching the simulation, keeping the athlete visible and preserving the browser build. These are suitability judgments. Only the tools marked used or reused were applied in this trial.

| Project | Decision | Reason or next test |
| --- | --- | --- |
| [TRELLIS.2](https://github.com/microsoft/TRELLIS.2) | GPU trial | Try on a reference photo of a chalk bowl or trophy. Microsoft specifies at least 24 GB of NVIDIA memory. No NVIDIA device here. Check silhouette and mesh cost before accepting. |
| [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) | Alternative | Compare shape and texture separately if TRELLIS loses details. Avoid generating exact contact surfaces. |
| [TripoSR](https://github.com/VAST-AI-Research/TripoSR) | Drafts | Use for quick prop silhouettes if manual modeling takes too long. |
| [stable-fast-3d](https://github.com/Stability-AI/stable-fast-3d) | Alternative | Compare its textured GLB on the same prop before committing to a generator. |
| [UniRig](https://github.com/VAST-AI-Research/UniRig) | Later | Test skinning a new spectator. The playable athlete already has a rig and custom motion. Changing it requires hand, foot and replay tests. |
| [infinigen](https://github.com/princeton-vl/infinigen) | Free roam | Generate background plants or furnishings offline. Reduce mesh detail and bake materials before use. |
| [HunyuanWorld-1.0](https://github.com/Tencent-Hunyuan/HunyuanWorld-1.0) | Concepts | Try for distant exterior layouts. Rebuild routes and collision intentionally. |
| [vggt](https://github.com/facebookresearch/vggt) | Needs photos | Estimate camera positions and geometry from overlapping gym images to guide a scaled reconstruction. |
| [nerfstudio](https://github.com/nerfstudio-project/nerfstudio) | Needs footage | Use a permitted walkthrough for reference views and lighting comparisons. |
| [supersplat](https://github.com/playcanvas/supersplat) | Needs a scan | Clean up Gaussian splats for background experiments. Gameplay still requires solid surfaces. |
| [blender](https://github.com/blender/blender) | Used | Built the beam stand, collars, braces, locks and feet. Rebuild from tools/beam.py in a fresh Blender process. |
| [mcp-for-blender](https://github.com/ahujasid/mcp-for-blender) | Used locally | Ran the add-on’s execute_code handler in Blender without starting a network listener. A persistent MCP connection is optional. |
| [BlenderGIS](https://github.com/domlysz/BlenderGIS) | Free roam | Use terrain and street references to block out Aiken if geographic accuracy becomes important. |
| [polyhavenassets](https://github.com/Poly-Haven/polyhavenassets) | Reused assets | Reuse the game’s existing Poly Haven cloth normal and packed material maps. No add-on required. |
| [Meshroom](https://github.com/alicevision/Meshroom) | Needs photos | Reconstruct stationary props from a turn around the object. Shiny steel is a poor first subject. |
| [three.js](https://github.com/mrdoob/three.js) | Used | Keep the existing renderer and load a four-material GLB with a lightweight fallback. Animate the rail separately. |
| [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) | Offline only | Consider as a reference for evaluating light. Accumulation is a poor match for fast tumbling. |
| [postprocessing](https://github.com/pmndrs/postprocessing) | Defer | The current post.js already implements bloom, depth shading, focus and reflections. Compare replacements one effect at a time on the same replay. |
| [theatre](https://github.com/theatre-js/theatre) | Replays | Useful for authoring an opening camera move. Keep interactive tracking and landings driven by simulation time. |
| [Babylon.js](https://github.com/BabylonJS/Babylon.js) | Skip | Replacing the existing engine would require reworking materials, rigging and camera code without a demonstrated benefit. |

## Rebuild and verify

Use Blender 4.3 in a fresh background process. The script clears the current scene.

```sh
blender -b --factory-startup -t 2 --python-exit-code 1 -P tools/beam.py
npm test
npm start
```

Open beam practice and check the rail during a landing. Block the request for `models/beam.glb` and reload to see the basic support fallback. The normal build needs neither Blender nor a model server.

## Aiken beam practice

Both captures use the same fixed camera in the game's practice mode.

| Original | Updated |
| --- | --- |
| ![Original beam](studio/beam-side-before.jpg) | ![New beam](studio/beam-side.jpg) |
| ![Original support](studio/beam-detail-before.jpg) | ![New support](studio/beam-detail.jpg) |
