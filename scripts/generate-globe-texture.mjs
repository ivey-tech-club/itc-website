import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const SRC_PATH = path.join(ROOT, "public/images/globe/earth-dark.jpg");
const DEST_PATH = path.join(ROOT, "public/images/globe/earth-green.png");

const OCEAN_RGB = [0x35, 0x63, 0x54]; // #1a4a3c
const LAND_RGB = [0x1a, 0x4a, 0x3c];  // #356354

async function main() {
  const { data, info } = await sharp(SRC_PATH)
    .raw()
    .toBuffer({ resolveWithObject: true });

  const out = Buffer.alloc(info.width * info.height * 3);

  for (let i = 0; i < data.length; i += info.channels) {
    const v = data[i];
    // Preserve smooth anti-aliased coastlines while separating dark land interiors from oceans
    let tOcean;
    if (v <= 1) tOcean = 0;
    else if (v >= 6) tOcean = 1;
    else tOcean = (v - 1) / 5;

    out[i] = Math.round(LAND_RGB[0] * (1 - tOcean) + OCEAN_RGB[0] * tOcean);
    out[i + 1] = Math.round(LAND_RGB[1] * (1 - tOcean) + OCEAN_RGB[1] * tOcean);
    out[i + 2] = Math.round(LAND_RGB[2] * (1 - tOcean) + OCEAN_RGB[2] * tOcean);
  }

  await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } })
    .png({ compressionLevel: 9, palette: true })
    .toFile(DEST_PATH);

  const stats = fs.statSync(DEST_PATH);
  console.log(`Generated ${path.relative(ROOT, DEST_PATH)} (${info.width}x${info.height}, ${(stats.size / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
