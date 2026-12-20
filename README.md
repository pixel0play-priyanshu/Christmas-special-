# Christmas Greetings

A casual, mobile-friendly Christmas + New Year greeting for friends, new acquaintances, and anyone who could use a friendly holiday hello, told through lightweight, layered CSS paper-cut illustrations. Each chapter has its own shareable link; the 2D layers use shadows, perspective, and gentle motion for depth without WebGL.

## Personalize a link
After publishing to GitHub Pages, share the welcome page or link directly to a chapter:

`https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/?to=Riya&from=Priyanshu`

`?scene=christmas`, `?scene=letter`, `?scene=message`, `?scene=new-year`, and `?scene=finale` open the other chapters. Add `&to=Riya` to personalize the recipient and `&from=Priyanshu` (or `&sender=Priyanshu`) to personalize the sender sign-off on any link. Chapter navigation updates in place, so the music continues between scenes.

The separate edits-branch preview is available at `https://pixel0play-priyanshu.github.io/Christmas-special-/priyanshu-edits/`.

## Add Snowman
1. Obtain your own authorized copy of the song.
2. Upload it to `assets/snowman.mp3` (use the lowercase `.mp3` extension).
3. Playback is set to 40% volume. The page attempts autoplay when opened, but browsers may block audible autoplay until the visitor interacts; the music button and first gesture retry playback. The page respects the device's mute and volume settings.

The song is not included in this project.

## Publish with GitHub Pages
1. Create a GitHub repository, for example `december-magic`.
2. Upload `index.html`, `style.css`, `script.js`, and the `assets` folder.
3. Open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**.
5. Choose `main` and `/ (root)`, then Save.
6. Wait for the Pages URL to appear.

## Notes
- No WebGL or animation library is required. The illustrations are built from CSS layers; snow, lights, and parallax are kept deliberately subtle for phones.
- Google Fonts are loaded online; system fallbacks are included.
- Test the published link on a phone before sharing.
