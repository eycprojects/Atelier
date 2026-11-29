# Create a cup for Atelier

Atelier can build an interactive 3D cup from a small JSON definition. Blender, an AI subscription inside Atelier and changes to the Decaid app are not required. Your chosen AI interprets your photos outside Atelier; Atelier constructs the model locally from its returned data.

## Upload a GLB cup

1. Copy an upright, cup-only `.glb` to the tablet, or [make one with Tripo AI (recommended) or RealityScan](scan-a-cup.md). Aim for **50,000 triangles** and embedded **1K (1024 px)** PNG or JPEG textures. The file limit is **12 MB**. A typical single-part indexed export can contain up to **100,000 triangles**, with a cap of **200,000 total** across multiple parts. Leave Draco compression off.
2. Open **Settings → Cup collection → Upload 3D cup**, then choose the file. Drag to inspect it, or tap **Rotate** for an automatic orbit.
3. Measure the cup from base to rim and enter its height in millimetres. Atelier prefills a plausible height from the GLB when available. Tap **View on machine** to check the fit.
4. Optionally add a transparent gallery image. **Remove plain background** works best with a plain backdrop that contrasts with the cup. Check the cutout in the editor. If you skip the image or choose **Use 3D preview**, Atelier renders a transparent thumbnail.
5. Tap **Add & use cup**. Atelier stores up to 12 GLB cups on this tablet. Keep the original files for your backups. The QR companion accepts the separate JSON cup format.

GLB cups show the model and pour stream during a shot. Animated coffee filling uses a measured interior profile, which is available for the procedural cups.

## Resize a cup

Tap **Size** on any card under **Settings → Cup collection**, or next to the cup in **Edit cups**. Adjust height with the Atelier keypad and use **View on machine** to check the result. Width and depth scale in proportion, and the base stays on the tray. **Reset to original size**, then **Save size**, restores the original. Atelier saves the size on this tablet. JSON export carries the original geometry.

## From a photo to a selectable cup

1. Open **Settings → Cup collection → Create with AI**. Optionally enter the cup's name, creator, measured height, rim diameter and capacity. Measurements improve the result.
2. Press **Copy JSON prompt** to generate and copy the instructions in one tap. **Save JSON file** is also available. A ready-made [JSON brief](atelier-cup-ai-brief.json) is also included here.
3. Paste the copied prompt into your AI chat and attach a picture of the cup. Clear front, side and slightly elevated photos help it match the shape, colours, glaze and handle. The AI identifies the likely maker/model, researches official specifications when available, and returns a downloadable `my-cup.atelier-cup.json` file without routine approval steps. It preserves the visible silhouette, facets, rim and colours, estimates missing measurements, and simplifies minor or hidden details. It briefly discloses estimates outside the JSON. It asks only when essential information is missing or your explicit accuracy requirement cannot be met. The brief includes the output schema, geometry rules and a valid example.
4. Return to **Settings → Cup collection → Import cup JSON**. Choose the returned file, or paste its JSON and press **Preview cup**. Import the returned `atelier-cup` file, rather than the `atelier-cup-ai-brief` you gave to the AI.
5. Drag the live 3D preview to inspect it. Check the open rim, body, handle, colours and dimensions. **Preview coffee filling** plays a local animation; it does not operate the machine.
6. Press **Add & use cup**. The cup joins the normal collection and switcher. Use **Edit names**, **Sort cups**, held dragging and the existing cup-motion preferences as usual.

On Android, saving may open the system share sheet. If saving is unavailable in the installed WebView, use Copy JSON and ask your AI to turn the pasted brief into its downloadable cup file.

## Try it without an AI

Import [example.atelier-cup.json](example.atelier-cup.json), or press **Try an example** inside the importer. The cobalt ceramic example includes a hollow body, contrasting interior and speckled glaze.

## Share, replace and remove

Custom cups have **Export** and **Remove** controls in Cup collection. Export includes the current edited name/title and the complete geometry/material definition. Another Atelier user can import it through the same preview flow.

Each definition has a stable slug `id`. Importing an existing ID requires the **Replace the existing cup with this id** checkbox. To keep two versions, ask the AI to assign a different ID. Removing a selected custom cup returns the machine display to a built-in cup. Removing it only affects this Atelier installation.

Cups are stored locally on Atelier's browser origin, with up to 20 custom cups. They survive ordinary skin updates on that origin. Export designs you want to keep or move to another tablet; clearing the app's skin/browser data can remove local cups. No photo or cup is uploaded automatically.

## Version 2 capabilities

The format supports round, faceted, rounded-polygon and oval exteriors with a circular hollow interior, one rounded handle, ceramic or clear-glass materials, and plain, speckled, dripping or banded procedural glazes. Outer and inner profiles describe radii at ascending heights in millimetres. The inner profile also drives the existing coffee-filling renderer.

A single photo cannot establish hidden geometry, wall thickness or real capacity. The result is an approximation that you can refine by giving the AI measurements and asking for a revised JSON file. This version does not reproduce arbitrary sculpted forms, exact photographic artwork, feet, multiple handles or arbitrary non-circular interiors. JSON definitions accept procedural glazes and colours. The separate GLB importer supports embedded image textures.

The [JSON Schema](atelier-cup.schema.json) documents the fields and bounds. The importer additionally checks increasing profile heights, matching rim heights, floor thickness, wall clearance and handle position. Files must be valid JSON, at most 64 KB, without Markdown fences or extra properties. Import errors leave the saved collection intact.

## Preview before saving

Choose **Inspect** for drag/joystick rotation and tilt, **Auto-rotate** for a slow orbit, or **Shot on Decent** for a simulated pour into the draft cup on a copy of the machine model. **Reset view** restores the camera; **Preview coffee filling** fills to the recommended pour volume (85% for older v1 files) and becomes **Replay coffee filling**. Reduced Motion uses a static filled view. Arrow keys also operate the joystick. No machine commands or cup selection changes occur until your explicit **Add & use cup** action (which only saves/selects the cup).

Version 1 files remain supported. Version 2 adds `geometry.shape` and `recommendedFillMl`. `capacityMl` means maximum capacity, not the suggested pour. Facet counts inferred from photos are estimates; the brand name alone does not determine the geometry.

