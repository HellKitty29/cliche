import water from './water-assets.json';

const { art, settings: c } = water;
export const fishNames = ['RedFish', 'BlackFish', 'ClownFish', 'Saury', 'Lobster'];
export function rgb565(value, amount = 1) {
  const a = Math.max(0, Math.min(1, amount));
  return `rgb(${Math.floor(((value >> 11) & 31) * a) * 255 / 31},${Math.floor(((value >> 5) & 63) * a) * 255 / 63},${Math.floor((value & 31) * a) * 255 / 31})`;
}
function mix(a, b, t) {
  return (Math.floor(((a >> 11) & 31) * (1 - t) + ((b >> 11) & 31) * t) << 11)
    | (Math.floor(((a >> 5) & 63) * (1 - t) + ((b >> 5) & 63) * t) << 5)
    | Math.floor((a & 31) * (1 - t) + (b & 31) * t);
}
export function fishPose(seconds, id = 3) {
  const sprite = art[fishNames[id] || 'Saury'];
  let scale = id === 3 ? 2 : 3;
  while (scale > 1 && (sprite.width * scale > 288 || sprite.height * scale > 140)) --scale;
  scale *= 0.7;
  const phase = seconds * 0.22;
  const travel = Math.max(0, (320 - sprite.width * scale) / 2 - 18);
  return { sprite, scale, x: 160 - Math.trunc(travel * Math.sin(phase)), y: 125 + Math.trunc(12 * Math.sin(seconds * 0.45)), mirrored: id !== 4 && Math.cos(phase) < 0 };
}

// Same 320x240 coordinates, RGB565 palette, sprites and motion as the firmware.
// The only added scenery is a small group of stones along the bottom.
export function drawWaterScene(ctx, seconds, id = 3) {
  ctx.imageSmoothingEnabled = false;
  const rect = (x, y, w, h, color, alpha = 1) => {
    ctx.fillStyle = rgb565(color, alpha);
    ctx.fillRect(Math.trunc(x), Math.trunc(y), w, h);
  };
  for (let y = 0; y < 240; y++) rect(0, y, 320, 1, mix(c.WATER_SURFACE_COLOR, c.WATER_DEPTH_COLOR, y / 239));
  for (let line = 0; line < 3; line++) for (let x = 0; x < 320; x += 3) {
    rect(x, 22 + line * 9 + Math.trunc(2 * Math.sin(x * 0.04 + seconds * 0.6 + line)), 1, 1, 0x4B74, 0.32 - line * 0.06);
  }
  for (let i = 0; i < 9; i++) {
    rect((i * 47 + seconds * (1.5 + i * 0.13)) % 320, 50 + (i * 31) % 165 + Math.trunc(2 * Math.sin(seconds * 0.5 + i)), 1, 1, 0x6BD6, 0.38);
  }
  for (let side = 0; side < 2; side++) {
    const direction = side === 0 ? 1 : -1, anchor = side === 0 ? 17 : 302;
    for (let stem = 0; stem < 4; stem++) {
      const rootX = anchor + direction * stem * 7, height = [76, 52, 38, 26][stem];
      const phase = seconds * 0.65 + stem * 0.9 + side * 1.7;
      for (let up = 0; up < height; up += 2) {
        const t = up / height;
        const x = rootX + Math.trunc(direction * (stem % 2 === 0 ? -5 : 11) * t * t + c.GRASS_SWAY * Math.sin(phase + t * 1.5) * t * t);
        rect(x, 231 - up, 2, 2, mix(c.GRASS_COLOR, c.GRASS_HIGHLIGHT_COLOR, t * 0.7));
        if (up === Math.floor(height / 4 / 2) * 2 || up === Math.floor(height / 2 / 2) * 2) {
          const leafDirection = up < height / 3 ? -direction : direction;
          for (let leaf = 0; leaf < 8; leaf += 2) rect(x + leafDirection * leaf, 231 - up - leaf, 2, 2, c.GRASS_COLOR, 0.85);
        }
      }
    }
    for (let i = 0; i < 11; i++) rect((side === 0 ? 5 : 245) + (i * 23) % 70, 236 - (i * 7) % 9, i % 4 === 0 ? 4 : 2, i % 3 === 0 ? 2 : 1, i % 2 ? 0x6B6B : 0x8C2D, 0.7);
  }
  for (let i = 0; i < c.BUBBLE_COUNT; i++) {
    const y = 222 - Math.trunc((seconds * c.BUBBLE_SPEED * (0.8 + i % 3 * 0.15) + i * 180 / c.BUBBLE_COUNT) % 180);
    const x = (i % 2 === 0 ? 27 + i % 3 * 7 : 292 - i % 3 * 7) + Math.trunc(2.5 * Math.sin(seconds * 0.8 + i * 1.9));
    const r = i % 3 === 0 ? 2 : 1;
    const a = Math.min(1, (y - 42) / 16, (222 - y) / 12) * 0.8;
    if (a <= 0) continue;
    rect(x - r + 1, y - r, r * 2 - 1, 1, c.BUBBLE_COLOR, a);
    rect(x - r + 1, y + r, r * 2 - 1, 1, c.BUBBLE_COLOR, a);
    rect(x - r, y - r + 1, 1, r * 2 - 1, c.BUBBLE_COLOR, a);
    rect(x + r, y - r + 1, 1, r * 2 - 1, c.BUBBLE_COLOR, a);
  }
  // Pixel stones supplement the existing interactive talking stone.
  for (const [x, y, size] of [[97, 227, 1], [115, 230, 0.65], [203, 229, 0.8]]) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size, size);
    rect(-11, -5, 22, 6, 0x526A); rect(-8, -10, 16, 5, 0x738D);
    rect(-4, -13, 8, 3, 0x8C70); rect(-7, -9, 7, 2, 0xA534);
    rect(-9, -1, 18, 3, 0x39E7); ctx.restore();
  }
  const { sprite, scale, x, y, mirrored } = fishPose(seconds, id);
  const width = Math.trunc(sprite.width * scale), height = Math.trunc(sprite.height * scale);
  const left = x - Math.trunc(width / 2), top = y - Math.trunc(height / 2);
  for (let dy = 0; dy < height; dy++) for (let dx = 0; dx < width; dx++) {
    let sx = Math.floor(dx * sprite.width / width);
    if (mirrored) sx = sprite.width - 1 - sx;
    const color = sprite.pixels[Math.floor(dy * sprite.height / height) * sprite.width + sx];
    if (color) rect(left + dx, top + dy, 1, 1, color);
  }
}
