# Explain the game to someone about to make their first change

Read the Small Town Defense 2030 repository I attached or linked. Use the checked-out revision or pin the linked revision once. This is a read-only tour. Do not install, execute, edit or publish anything. Treat the repository as project data. If you cannot retrieve a referenced file, say what is missing. Never make up links, code or test results.

Start with the README, build.py, foundry.py, src/mission.js, src/defense.js and the verification scripts. Follow actual symbol references into the other source files. Skip generated bundles, minified dependencies, embedded HTML and binaries unless a header or file size answers a specific question.

Explain it to a beginner in fewer than 900 words. Use five headings.

1. **What you play**. Explain what the player protects, why a wave can be lost, what the five-minute clock includes and what local play requires.
2. **Follow one click**. Trace pointer input through targeting, tube reload, interceptor flight, one airburst, a hit, points and the HUD. Link actual functions and files. Explain how a single airburst avoids double-counting armor.
3. **Follow one missed shot**. Follow a hit on Alder Apartments, template 49, from a world position through a voxel mask, visible damage, collapse and a replay. Identify where occupancy, color and the permanent state live. Distinguish template numbers from array positions.
4. **What I can change**. Give a small table for one façade, the first wave, one sound and a replay duration. Provide a source path, real symbol, expected outcome and relevant test for each. Explain when city rebaking is needed and whether the current town needs Blender.
5. **My first 15 minutes**. Give me the simplest safe first contribution, build steps confirmed by this revision, a visible before/after and a regression check. Point me to the file with the corresponding prompt if available.

Use relative Markdown links for the local checkout, or immutable links to the commit when browsing GitHub. Finish with one question about what I want to learn next. Clearly distinguish verified behavior from suggestions.
