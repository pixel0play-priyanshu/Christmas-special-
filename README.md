# A Little December Magic

A mobile-friendly Christmas + New Year experience with a dedicated link for each scene, procedural Three.js dioramas, and a lightweight CSS fallback.

## Personalize a link
After publishing to GitHub Pages, share the welcome page or link directly to a chapter:

`https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/?to=Riya`

`?scene=christmas`, `?scene=letter`, `?scene=new-year`, and `?scene=finale` open the other chapters. Add `&to=Riya` to personalize any link. Each chapter builds only its own 3D diorama, and the Three.js renderer loads after the first paint.

## Add Snowman
1. Obtain your own authorized copy of the song.
2. Put the audio file in `assets/`.
3. Name it `snowman.mp3`.
4. The music button will play/pause it after the visitor taps it. Browsers generally block autoplay until a user interaction.

The song is not included in this project.

## Publish with GitHub Pages
1. Create a GitHub repository, for example `december-magic`.
2. Upload `index.html`, `style.css`, `script.js`, and the `assets` folder.
3. Open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**.
5. Choose `main` and `/ (root)`, then Save.
6. Wait for the Pages URL to appear.

## Notes
- Three.js (r128) is loaded from cdnjs on idle for the active scene only. CSS snowfall, a CSS-built fallback sculpture, and native page transitions keep the greeting usable without WebGL.
- All 3D sculptures (crystal snow globe, tree & gifts, wax-sealed letter, extruded 2027, and celestial armillary orb) are generated procedurally in code—no large 3D model downloads are required.
- Google Fonts are loaded online; system fallbacks are included.
- Test the published link on a phone before sharing.
