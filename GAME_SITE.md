# GTA: TOMSK — standalone browser site

The game is a static browser application. It runs in modern desktop and mobile browsers; it does not require the GTA2 executable, a native launcher, Electron, or a desktop installation.

## Build

```bash
npm install
npm run build
```

The production site is generated in `dist/`. The Vite base path is `/`, so this build is intended for a dedicated site root (for example `https://play.example.com/`) rather than a nested path inside another website. The Tomsk map is loaded from `${BASE_URL}tomsk-map.json`, and therefore follows the same root deployment.

## Hosting

Publish the contents of `dist/` to a static host such as Cloudflare Pages, Netlify, Vercel, or a dedicated GitHub Pages repository. Configure the host to serve `index.html` at `/` and enable HTTPS. No server runtime is required for the current single-player build.

A custom domain and hosting account must be selected and connected before a public separate-site URL can be activated. The existing project Pages URL and the `main` branch are intentionally left untouched by the experiment build.

## Browser support

- Desktop: keyboard (WASD / arrows, Shift, E / Space).
- Mobile: touch movement pad and action button.
- Progress: browser local storage on the current device/browser.
