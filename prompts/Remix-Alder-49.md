# Give one apartment block a new identity

I have a checkout of Small Town Defense 2030. Make a small local change and show me how to verify it. Keep unrelated edits intact. Do not push, deploy or change the license.

Find Alder Apartments by its stable template number 49 in foundry.py and assets/layout.json. It has five floors and 326,908 occupied cells in the reference version. The runtime array index may differ. Confirm you found the correct lot before editing. Preserve a copy of the current layout.json, city-faces.gz and solids.gz in a scratch folder for comparison, outside the output path.

Change only the opaque façade color of template 49 to teal 0x247C80 and its metal accents to copper 0xD08B47. In Plot.highrise, use a self.id == 49 override after the default stone and metal selections and before the building boxes use them. Preserve all glass and window colors, geometry, support rules, shadows, footprint, balance and other sites. Avoid changing a shared palette entry, editing a generated mesh by hand or modifying a built HTML file.

Use the project's documented tool versions. Regenerate with python foundry.py, then python build.py, or follow the equivalent tasks if the project has since changed. Do not introduce a network dependency at runtime. In the reference version, the city bake prints 55, 206700 and 27614560. Inspect the Impact demo. The teal façade should appear behind the east depot.

Prove the change is local. Compare the decompressed occupancy bytes and parsed layout against your baseline. In the current face stream, read a little-endian pair of 32-bit integers for template ID and quad count, then seven little-endian 16-bit fields per quad. The first 11 bytes of each quad describe its geometry and orientation. The last three bytes carry the packed color. Only template 49 may change, and only in color. The reference edit changes 429 of its 2,403 quads. If the baseline has changed, report the observed differences. Do not change assertions to force a pass.

If available run the supplied compare-alder.py with before and after asset directories. In a fresh test build opened with ?test&manual run verify-skyline.js. Verify that partial damage, collapse, repair and whole-town replay still work. If you lack a browser, run available offline checks and list visual checks separately.

Return the minimal source diff, regenerated assets, change counts, what you verified and the three steps I can follow to make a different building my own. Never include generated HTML, local scores or unrelated changes in a suggested pull request.
