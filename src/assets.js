import { Assets, Texture } from "pixi.js";
import { assetUrl } from "./utils/assetUrl.js";

export const FONT = { serif: "GrandSerif", sans: "GrandSans" };

const ATLAS = "/assets/spritesheets/Grand_Library_Json_Hash.json";
const SYMBOL_ATLAS = "/assets/spritesheets/symbols/Symbol_Json-0.json";

// const sheets = await Promise.all(
//   atlas.src.map((src) =>
//     loadWithRetry({
//       src: assetUrl(src),
//       data: { ignoreMultiPack: true, cachePrefix: atlas.prefix ?? "" },
//     }),
//   ),
// );
// Single images outside the atlas: name -> file. Get them with image(name).
const IMAGES = {
  "select-card": "/assets/sprites/box.png",
  "select-glow": "/assets/sprites/buy_spin_bg_light.png",
  coin: "/assets/sprites/coin.png", // big win coin shower
};

// BMFont files made by tools/bitmap-fonts. Use the file name as fontFamily:
// new BitmapText({ text, style: { fontFamily: "GrandGold", fontSize: 96 } })
const BITMAP_FONTS = ["GrandGold", "GrandCyan", "GrandYellow", "GrandNumbers", "GrandMegaways"];

export const BACKGROUND = {
  landscape: "/assets/sprites/background/Dbg.webp",
  portrait: "/assets/sprites/background/Mbg.webp",
};

let frames = {};
let symbolFrames = {};

// The symbol sheet has every symbol frame, sharp and " blur": the art, the
// paper ("Paper N") and the gold frame ("Frame 1a".."Frame 1f").
export async function loadAssets() {
  const [atlas, symbolSheet] = await Promise.all([
    Assets.load(assetUrl(ATLAS)),
    Assets.load(assetUrl(SYMBOL_ATLAS)),
    Assets.load(assetUrl(BACKGROUND.landscape)),
    Assets.load(assetUrl(BACKGROUND.portrait)),
    Assets.load({
      src: assetUrl("/assets/fonts/PalatinoLinotype.ttf"),
      data: { family: FONT.serif },
    }),
    Assets.load({
      src: assetUrl("/assets/fonts/Roboto-Bold.ttf"),
      data: { family: FONT.sans },
    }),
    ...Object.values(IMAGES).map((path) => Assets.load(assetUrl(path))),
    ...BITMAP_FONTS.map((name) => Assets.load(assetUrl(`/assets/fonts/bitmap/${name}.fnt`))),
  ]);
  frames = atlas.textures;
  symbolFrames = { ...symbolSheet.textures }
  for (const page of symbolSheet.linkedSheets) {
    Object.assign(symbolFrames, page.textures);
  }
}
/** tex("menu") -> UI atlas frame */
export function tex(name) {
  const frame = frames[`${name}.png`];
  if (!frame) console.warn(`[assets] missing frame: ${name}.png`);
  return frame ?? Texture.WHITE;
}
export function symTex(name) {
  const frame = symbolFrames[`${name}.png`];
  if (!frame) console.warn(`[assets] missing symbol frame: ${name}.png`);
  return frame ?? Texture.WHITE;
}

/** image("select-card") -> texture of a single image from IMAGES */
export function image(name) {
  const texture = IMAGES[name] && Assets.get(assetUrl(IMAGES[name]));
  if (!texture) console.warn(`[assets] missing image: ${name}`);
  return texture ?? Texture.WHITE;
}


export const backgroundTexture = (orientation) =>
  Assets.get(assetUrl(BACKGROUND[orientation]));
