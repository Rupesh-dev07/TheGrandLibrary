// Builds the currency symbols into a game's bitmap number font(s).
// Run it from the game's folder:
//
//   node node_modules/game-currency/tools/server.mjs --fonts public/assets/fonts/bitmap --font GrandNumbers --theme currency-theme.json
//   -> open http://localhost:5191 and press Build
//
//   --fonts  folder holding the game's .fnt files (written back there)
//   --font   font name(s) to add the symbols to, comma separated
//   --theme  optional JSON with the symbols' look (see README); defaults below
//   --port   default 5191
//
// Only listens on localhost, and only writes *.webp / *.fnt into --fonts.
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const pkg = path.resolve(here, "..");
const args = Object.fromEntries(
    process.argv.slice(2).reduce((pairs, arg, i, all) => (arg.startsWith("--") ? [...pairs, [arg.slice(2), all[i + 1]]] : pairs), []),
);
const FONTS = path.resolve(args.fonts ?? "public/assets/fonts/bitmap");
const FONT_NAMES = (args.font ?? "").split(",").map((name) => name.trim()).filter(Boolean);
const THEME = args.theme ? path.resolve(args.theme) : null;
const PORT = Number(args.port ?? 5191);

if (!FONT_NAMES.length) {
    console.error("give the font(s) to build into: --font GrandNumbers");
    process.exit(1);
}

const DEFAULT_THEME = { coin: "", symbolColor: "#ffffff", symbolScale: 0.78, engrave: false };
const theme = async () => (THEME ? { ...DEFAULT_THEME, ...JSON.parse(await fs.readFile(THEME, "utf8")) } : DEFAULT_THEME);

const send = (res, type, body) => {
    res.setHeader("content-type", type);
    res.end(body);
};

http
    .createServer(async (req, res) => {
        try {
            const url = new URL(req.url, "http://localhost");
            const get = req.method === "GET";
            if (get && url.pathname === "/") return send(res, "text/html; charset=utf-8", await fs.readFile(path.join(here, "build.html")));
            if (get && url.pathname === "/config.json") return send(res, "application/json", JSON.stringify({ fonts: FONT_NAMES, fontsDir: FONTS }));
            if (get && url.pathname === "/theme.json") return send(res, "application/json", JSON.stringify(await theme()));
            if (get && url.pathname === "/currencies.js") return send(res, "text/javascript; charset=utf-8", await fs.readFile(path.join(pkg, "src/currencies.js")));
            const icon = url.pathname.match(/^\/icons\/([A-Z]+\.png)$/);
            if (get && icon) return send(res, "image/png", await fs.readFile(path.join(pkg, "icons", icon[1])));
            const coin = url.pathname.match(/^\/coin\/([\w.-]+\.(png|webp))$/);
            if (get && coin && THEME) return send(res, `image/${coin[2]}`, await fs.readFile(path.join(path.dirname(THEME), coin[1])));
            const font = url.pathname.match(/^\/fonts\/([\w-]+\.fnt)$/);
            if (get && font) return send(res, "text/plain; charset=utf-8", await fs.readFile(path.join(FONTS, font[1])));
            if (req.method === "POST" && url.pathname === "/save") {
                const name = url.searchParams.get("name") ?? "";
                if (!/^[\w-]+\.(webp|fnt)$/.test(name)) {
                    res.statusCode = 400;
                    return res.end("bad file name");
                }
                const chunks = [];
                for await (const chunk of req) chunks.push(chunk);
                // Windows: a virus scanner or the dev server can hold the file
                // for a moment ("UNKNOWN: unknown error, open"): try again
                for (let attempt = 1; ; attempt++) {
                    try {
                        await fs.writeFile(path.join(FONTS, name), Buffer.concat(chunks));
                        break;
                    } catch (error) {
                        if (attempt >= 6) throw error;
                        await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
                    }
                }
                console.log("saved", path.join(FONTS, name));
                return res.end("ok");
            }
            res.statusCode = 404;
            res.end("not found");
        } catch (error) {
            res.statusCode = 500;
            res.end(String(error));
        }
    })
    .listen(PORT, "127.0.0.1", () => {
        console.log(`currency symbols -> ${FONT_NAMES.join(", ")} in ${FONTS}`);
        console.log(`open http://localhost:${PORT} and press Build`);
    });
