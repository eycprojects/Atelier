# Make a cup GLB for Atelier

## Tripo AI (recommended)

1. In Tripo Studio, choose **Clean Topology → Triangle** and set the polycount to **50,000 or less**. Upload a well-lit photo of the empty cup on a plain background. If you have multiple photos, use **Multi-view** with a front and side view. Generate the model and inspect the rim, interior, handle and base. [Tripo Image to 3D guide](https://www.tripo3d.ai/product-doc/model-generation/image-to-3d)
2. Open **Export & DCC** and select **GLB** with embedded textures. Set the texture resolution to **1K (1024 px)** for Atelier. [Tripo export guide](https://www.tripo3d.ai/product-doc/export-and-integration/export-dcc)
3. Check the file size and triangle count. Lowering texture resolution reduces the image sizes. The mesh has its own polycount and can still make the GLB too large. Keep the file under **12 MB** and the textures embedded as PNG or JPEG. [Atelier upload requirements](README.md#upload-a-glb-cup)

For an existing HD model, use **Retopo → Triangle → 50,000**. Reapply the textures after retopology, then check the rim and handle before exporting. [Tripo Retopo guide](https://www.tripo3d.ai/product-doc/module-post-processing/retopo)

## RealityScan Mobile

Use Epic Games’ free RealityScan Mobile app to turn photos of a real cup into a textured 3D model. Android saves a `.glb` directly. Epic’s iPhone workflow saves an `.obj` that you can convert to `.glb` in free Blender. RealityScan requires a compatible phone, an Epic account and an internet connection to process the photos. [RealityScan setup](https://dev.epicgames.com/documentation/en-us/realityscan-mobile/RealityScan-System-Requirements-and-Installation) · [Project files](https://dev.epicgames.com/documentation/en-us/realityscan-mobile/RealityScan-Project-Files) · [About Blender](https://www.blender.org/about/)

In Atelier, open **Settings → Cup collection → Upload 3D cup**. Follow the [upload and sizing guide](README.md#upload-a-glb-cup) after exporting.

### Capture the cup

1. Start with an empty matte or lightly textured ceramic cup. Put it on a stable surface with space to walk around it. Use soft, even light. Clear glass and highly reflective glaze are harder to scan and can leave holes or distort the rim. [Epic’s photo capture tips](https://dev.epicgames.com/community/learning/tutorials/XmVV/realityscan-how-to-take-photos-for-realitycapture)
2. In RealityScan, start a new project and choose **AR Guidance**. Keep the cup still and move the phone slowly around it. Make one pass around the sides and another from above, keeping the cup large in the frame and overlapping consecutive views. Take extra views down into the opening and through the gap behind the handle, if it has one. [RealityScan capture guide](https://dev.epicgames.com/documentation/en-us/realityscan-mobile/realityscan-step-by-step-guide)
3. Review the scan and tighten the reconstruction region around the cup to exclude the table and surrounding objects. Process the project. Rotate the finished model and check the rim, interior, handle and base. If the opening looks sealed or the handle blends into the wall, capture more overlapping views of that area and process again. [RealityScan scan review and processing](https://dev.epicgames.com/documentation/en-us/realityscan-mobile/realityscan-step-by-step-guide)

### Save the model

**Android** — Open the processed project and use its local export or share option to save the `.glb` somewhere easy to find, such as Downloads. If you need to recover the original, Epic lists the project folders under **Android → Data → com.epicgames.realityscan**. Public posting to Sketchfab is optional. [View and export a scan](https://dev.epicgames.com/documentation/en-us/realityscan-mobile/view-and-edit-projects-in-realityscan) · [Project files](https://dev.epicgames.com/documentation/en-us/realityscan-mobile/RealityScan-Project-Files)

**iPhone** — Find the processed scan under **Files → On My iPhone → RealityScan → Captures**. Copy the `.obj`, matching `.mtl` and texture images together to your computer. In Blender, delete the starter cube, then choose **File → Import → Wavefront (.obj)**. Check the glaze in Material Preview. Select the cup, choose **File → Export → glTF 2.0**, set **Format** to **glTF Binary (.glb)** and enable **Selected Objects** to export just the cup. The GLB bundles the mesh and its textures into one file. [RealityScan files](https://dev.epicgames.com/documentation/en-us/realityscan-mobile/RealityScan-Project-Files) · [Blender OBJ import](https://docs.blender.org/manual/en/5.0/files/import_export/obj.html) · [Blender GLB export](https://docs.blender.org/manual/en/5.1/addons/import_export/scene_gltf2.html)

## Keep these with your GLB

- **Measured height in millimetres.** Measure from the base to the rim so you can size the model against the drip tray.
- **Optional gallery photo.** Take a clean three-quarter photo with the whole cup and handle visible. Atelier makes a transparent gallery preview automatically. You can also choose your own transparent PNG or WebP, or try Remove plain background on a photo with an even backdrop.
