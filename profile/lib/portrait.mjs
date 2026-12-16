import path from "node:path";
import sharp from "sharp";

export async function portraitLevels(profileDir, portrait) {
  const file = path.join(profileDir, portrait.file);
  const size = portrait.size;
  const { data, info } = await sharp(file)
    .extract({
      left: portrait.left,
      top: portrait.top,
      width: size,
      height: size,
    })
    .resize(40, 40, { fit: "fill" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const background = portrait.background ?? 0.84;
  const levels = [];
  for (let i = 0; i < 40 * 40; i += 1) {
    const offset = i * info.channels;
    const lum =
      (data[offset] * 0.2126 + data[offset + 1] * 0.7152 + data[offset + 2] * 0.0722) / 255;
    if (lum > background) {
      levels.push(0);
    } else {
      const shaded = 6 - Math.round((lum / background) * 5);
      levels.push(Math.max(1, Math.min(6, shaded)));
    }
  }
  return levels;
}
