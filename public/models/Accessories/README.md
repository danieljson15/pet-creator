# Mewii — low-poly accessories

Generated with AI-assisted Python geometry, referencing the uploaded `LongHairCat.blend`. No original cat file, frontend, transformation code or shaders were changed. Blender is not installed in the generation environment; these GLBs were generated directly, not exported by Blender. The script can additionally import each GLB and save an editable `.blend` when run in Blender's Python environment. Only the long-hair reference was provided, so other model fit and final BabylonJS integration are untested.

## Reference measurements

The saved Blender mesh `Head` contains 44 vertices. Its local bounding box in Blender units is X [-2.2081, 2.2081], Y [-2.2081, 2.2081], Z [-0.0774, 4.3388]. Head dimensions: 4.4162 × 4.4162 × 4.4162. Head object rotation is zero and scale is (1,1,1). Its local origin is near the bottom of the head. These measurements were recovered from the Blender file's serialized mesh data; evaluated rendering was not available.

## Meshes and attachments

All GLBs have one identity-transform root with directly parented, named meshes; local origin (0,0,0) is the intended attachment point. Geometry uses the Blender convention X horizontal, −Y forward, Z up, converted to standard right-handed glTF X horizontal, +Z forward, Y up. Normals and TEXCOORD_0 are included. Each mesh has its own texture, supplied externally and also embedded for standard material preview. No subdivisions or modifiers are required.

| File | Root | Mesh names | Blender width × depth × height (units) | Origin | Suggested Blender head-local placement (X,Y,Z) |
|---|---|---|---|---|---|
| sunglasses.glb | sunglassesRoot | SunglassesFrame, SunglassesLenses | 4.128 × 1.614 × 1.050 | center of bridge/lens assembly | (0, -2.25, 2.75) |
| partyHat.glb | partyHatRoot | PartyHatCone, PartyHatPomPom | 1.760 × 1.760 × 2.287 | center of cone bottom | (0, 0, 4.28) |
| orange.glb | orangeRoot | OrangeFruit, OrangeStem, OrangeLeaf | 1.440 × 1.440 × 1.472 | lowest fruit point | (0, 0, 4.28) |

Suggested **right-handed glTF / BabylonJS head-local** offsets: sunglasses (0, 2.75, 2.25); party hat and orange (0, 4.28, 0). These are initial estimates, not verified attachment transforms: if your application introduces additional root transforms, recentering or scale, adjust accordingly. Move eyewear slightly forward/back or vertically to align with each face texture; the hat and orange may need a small upward adjustment to avoid the head. Use the same import conversion as your cats.

## External shader textures

`public/textures` holds all seven PNGs. Each PNG name matches its mesh name, except `PartyHatCone` uses `PartyHatTexture.png`. Use lower specular intensity for frames, fruit and hat, and greater specular intensity for lenses. The mesh triangles already contain normals and UVs. `PartyHatTexture.png` has horizontal stripes intended for cone side UVs.

## How to view or reproduce

In Blender: File → Import → glTF 2.0, choose the accessory GLB. The root is at the origin, so move the root into position relative to your cat. Do not select or export the cat along with the accessories. Save an editable `.blend` if needed.

Run `python3 generate_accessories.py` in the package directory to recreate the assets without dependencies. To additionally make three Blender files, use Blender's command line: `blender --background --python generate_accessories.py`. This latter workflow starts empty scenes and writes new files; do not run inside an unsaved Blender session. The original source cat is never modified.

AI attribution: accessory geometry, exporter, texture generation, and documentation were generated with ChatGPT; user/team should inspect, test, and adapt as required by the course.
