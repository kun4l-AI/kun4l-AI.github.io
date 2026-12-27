# KUN4L AI

KUN4L AI is a ChatGPT-style chatbot that runs fully in the browser.
It also has **SPACE**, a Jarvis-style voice assistant with a blue orb, camera gestures and voice input.

No server, no backend, no build step. It is a static site for GitHub Pages.

Made by **Kunal Rana**.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Main page: chat app and SPACE overlay |
| `style.css` | All styles: layout, colors, fonts, animation |
| `script.js` | All logic: chat, API calls, streaming, SPACE orb, voice, camera |
| `about.html` | Simple about page, at `username.github.io/about.html` |
| `assets/logo.svg` | Logo and favicon |
| `README.md` | This description. GitHub shows it on the repository page. |
| `CNAME` | Custom domain. Change it to your domain, or delete it. |
| `.nojekyll` | Tells GitHub Pages to serve the files as-is. |

## Publish on GitHub Pages

1. Make a new repository on GitHub, for example `kun4l-ai`.
2. Upload all files in this folder to the root of the repository.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Select branch `main` and folder `/ (root)`. Click **Save**.
6. Wait 1–2 minutes. Your site is at `https://YOUR-USERNAME.github.io/kun4l-ai/`.

For a user site (`https://YOUR-USERNAME.github.io/`), name the repository `YOUR-USERNAME.github.io` and upload the files there.

### Custom domain

1. Edit `CNAME` and put your domain in it, for example `kun4l.example.com`. Do not add `https://`.
2. In your domain provider, add a CNAME record that points to `YOUR-USERNAME.github.io`.
3. In **Settings → Pages**, set the custom domain and enable **Enforce HTTPS**.

If you do not have a custom domain, delete the `CNAME` file.

## Use the app

- Click **⚙** to set the API provider. The free provider works with no key but is slow and rate-limited.
- Add your own key (OpenAI, OpenRouter, Groq or a custom OpenAI-compatible API) for faster answers.
- The key is stored only in your browser (`localStorage`). It is not in the code.
- Click **✦ SPACE** to open the voice assistant. It needs a microphone and camera that you allow in the browser. Voice input works best in Chrome or Edge.

## Notes

- The site is fully static. All chat data stays in the visitor's browser.
- KUN4L AI answers "who are you" with its credit: made by Kunal Rana.
- `about.html` is a plain page. Edit the text to fit your project.
