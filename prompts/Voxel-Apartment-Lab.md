# Build a destructible apartment lab in a new folder

Make an original interactive Three.js and WebGL 2 teaching demo in an empty directory. Build and test it locally. No game repository, Blender, external models, photos or online services are available. Give me a single HTML preview, readable source and rebuild instructions. Use a fixed seed and clear variable names.

Build one five-storey apartment block in a warmly lit miniature industrial mountain town. Frame it at a three-quarter angle on a sidewalk with two trees, a streetlamp and a small car. Let me orbit, zoom and switch to a cutaway. Use teal cladding, copper rails, alternating amber windows and dark windows, small balconies with planters, concrete slabs, a stair core and rooftop vents. Make the inside genuinely hollow and the floors visible through a hole.

Use a 0.1-unit voxel pitch. Start with a padded grid of 104 × 160 × 112 cells along X, Y and Z. Place a roughly 7.3 × 7.3 footprint at the center and a deck every 2.5 units. Build with colored axis-aligned boxes. Reserve zero for empty space. Store occupancy as packed bits, X fastest. Keep material color separate from occupancy, an immutable baseline and a removal mask. Display occupied cells, removed cells, visible surface quads and draw calls as live counters.

Generate meshes from exposed faces only. Greedily merge coplanar faces with like color and normal, keeping geometry grouped by small chunks. Confirm the sum of merged face areas matches exposed cell-face count. On a pick transform the intersection into the cell grid and move just inside the hit face. Clear cells in a small irregular ball. Rebuild only dirty chunks and their touching neighbors. A later click through the hole must reach a new interior surface. Cast and receive shadows using the damaged geometry.

Give me five controls. Tap to chip the wall, Shift-tap for a larger game hit, X to toggle cutaway, Space for a scripted support-loss demo and R to rebuild. Include on-screen equivalents. Keep the cutaway strictly visual. Do not change the simulation when toggling it.

Flood occupied 8-cell blocks from the base to find floating sections. Sample the retained fraction between each pair of decks, putting more load on lower levels. Show the selected level, support and failure threshold. If the level fails, break it in place, drop the upper floors under gravity, crush lower ones on contact, add dust and leave rubble. This is a stylized game approximation. Keep debris bounded. Rebuilding must cancel any pending damage callback and restore the exact starting count.

Test one window hit, identical repeated damage, an edge shared by chunks, a drilled hole, a floor failure and reset mid-collapse. Show results and explain the difference between occupied voxels and the surfaces the graphics card actually draws. Deliver a playable lab before you give me the explanation.
