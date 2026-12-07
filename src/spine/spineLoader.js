import { Assets } from "pixi.js";
import { Spine } from "@esotericsoftware/spine-pixi-v8"; // registers the spine loaders
import { assetUrl } from "../utils/assetUrl.js";
import { SPINES, spinePath } from "./spineConfig.js";

const dataAlias = (key) => `spine-${key}-data`;
const atlasAlias = (key) => `spine-${key}-atlas`;

export async function loadSpines() {
    const aliases = [];
    for (const key of Object.keys(SPINES)) {
        Assets.add({ alias: dataAlias(key), src: assetUrl(spinePath(key, "json")) });
        Assets.add({ alias: atlasAlias(key), src: assetUrl(spinePath(key, "atlas")) });
        aliases.push(dataAlias(key), atlasAlias(key));
    }
    await Assets.load(aliases);
}

export function createSpine(key) {
    return Spine.from({ skeleton: dataAlias(key), atlas: atlasAlias(key) });
}