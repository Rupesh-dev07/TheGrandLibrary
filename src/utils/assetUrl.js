// Every file under public/ is requested through assetUrl(). Assets are served
// with the game itself, from the build's base path (vite.config.js `base`):
//   npm run dev            -> /assets/...
//   npm run build          -> /S0008/assets/...
//   GitHub Pages demo      -> ./assets/...  (relative, works under any folder)
const ASSET_BASE = import.meta.env.BASE_URL.replace(/\/+$/, "");

/** assetUrl("/assets/fonts/Roboto-Bold.ttf") -> "<base>/assets/fonts/Roboto-Bold.ttf" */
export const assetUrl = (path) => `${ASSET_BASE}/${path.replace(/^\/+/, "")}`;
