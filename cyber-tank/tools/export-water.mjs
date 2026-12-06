// Export Arduino artwork and palette; the firmware remains the visual source.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'CyberTank_Opening/Assets.h'), 'utf8');
const config = fs.readFileSync(path.join(root, 'CyberTank_Opening/Config.h'), 'utf8');
const art = {};
for (const [, name, width, height] of source.matchAll(/PixelAsset (\w+) = \{(\d+), (\d+),/g)) {
  const body = source.match(new RegExp(`${name}Pixels\\[\\] PROGMEM = \\{([\\s\\S]*?)\\};`))[1];
  const pixels = [...body.matchAll(/0x[\dA-F]+/g)].map(m => Number(m[0]));
  if (pixels.length !== Number(width) * Number(height)) throw Error(`Invalid asset: ${name}`);
  art[name] = { width: Number(width), height: Number(height), pixels };
}
const settings = {};
for (const name of ['WATER_SURFACE_COLOR','WATER_DEPTH_COLOR','GRASS_COLOR','GRASS_HIGHLIGHT_COLOR','BUBBLE_COLOR','BUBBLE_COUNT','BUBBLE_SPEED','GRASS_SWAY','WATER_ENTRY_MS']) {
  settings[name] = Number(config.match(new RegExp(`${name} = ([\\dxA-Fa-f.]+)`))[1]);
}
const out = path.join(root,'web/cyber-tank-pwa-share/cyber-tank-pwa/src/hardware/water-assets.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ art, settings }));
console.log('Exported Arduino sprites and water settings');
