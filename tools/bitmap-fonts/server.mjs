// Bitmap font generator: serves generate.html and saves what it makes into
// public/assets/fonts/bitmap. Dev tool only, not part of the game build.
//
//   node tools/bitmap-fonts/server.mjs   ->  open http://localhost:5190
//
// Only listens on localhost, and only writes *.webp / *.png / *.fnt into that folder.
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, "../../public/assets/fonts/bitmap");
const PORT = 5190;

http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      if (req.method === "GET" && (url.pathname === "/" || url.pathname === "/generate.html")) {
        res.setHeader("content-type", "text/html; charset=utf-8");
        res.end(await fs.readFile(path.join(here, "generate.html")));
        return;
      }
      // (the currency symbols are built by the game-currency package:
      // npm run currency-font)
      if (req.method === "POST" && url.pathname === "/save") {
        const name = url.searchParams.get("name") ?? "";
        if (!/^[\w-]+\.(png|webp|fnt)$/.test(name)) {
          res.statusCode = 400;
          res.end("bad file name");
          return;
        }
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        await fs.mkdir(OUT, { recursive: true });
        // Windows: a virus scanner or the dev server can hold the file for a
        // moment ("UNKNOWN: unknown error, open"); try again a few times
        for (let attempt = 1; ; attempt++) {
          try {
            await fs.writeFile(path.join(OUT, name), Buffer.concat(chunks));
            break;
          } catch (error) {
            if (attempt >= 6) throw error;
            await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
          }
        }
        console.log("saved", name);
        res.end("ok");
        return;
      }
      res.statusCode = 404;
      res.end("not found");
    } catch (error) {
      res.statusCode = 500;
      res.end(String(error));
    }
  })
  .listen(PORT, "127.0.0.1", () => {
    console.log(`bitmap font generator: http://localhost:${PORT}`);
  });
