# A Little December Magic

A cinematic, mobile-friendly 3D WebGL Christmas + New Year greeting slideshow made with HTML, CSS, Three.js, and GSAP.

## Personalize a link
After publishing to GitHub Pages, share a link like:

`https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/?to=Riya`

The name in the opening slide changes automatically. The wishes remain universal and warm.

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
- **Three.js (r128)** and **GSAP** are loaded from cdnjs for real-time 3D dioramas, depth-of-field snow shaders, 3D fireworks, and smooth transitions. A graceful fallback orb is included if WebGL or the CDN is unavailable.
- All 3D sculptures (crystal snow globe, tree & gifts, wax-sealed letter, extruded 2027, and celestial armillary orb) are generated procedurally in code—no large 3D model downloads are required.
- Google Fonts are loaded online; system fallbacks are included.
- Test the published link on a phone before sharing.
