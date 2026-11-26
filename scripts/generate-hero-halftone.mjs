import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();

// Color mapping for hero dark background (#154d3c)
// Softened tones so dots are distinctly mint/sage and not mistaken for white:
// - #ffffff (background) -> #154d3c (hero dark green)
// - #154d3c (strongest facade edges) -> #bfdac7 (soft mint, distinctly non-white)
// - #3f765f (facade midtones) -> #96bea8 (muted sage)
// - #77a28b (light areas) -> #437863 (deep muted green)
// - #a7c5b5 (faint background dots) -> #1d5342 (subtle dark green, close to canvas)
// Color mapping for hero dark green background (#154d3c) with MUCH DARKER GREEN dots:
// - #ffffff (background) -> #154d3c (the current green-ish background, unchanged)
// - #154d3c (original darkest facade lines & mullions) -> #02140b (deepest dark forest green, sharp and high contrast)
// - #3f765f (original facade midtones) -> #062013 (rich dark forest green)
// - #77a28b (original lighter structure) -> #0b2e1d (medium dark green)
// - #a7c5b5 (original subtle dots) -> #114532 (subtle dot close to background)

const COLOR_MAP = {
  "#ffffff": "#154d3c",
  "#154d3c": "#bfdac7",
  "#3f765f": "#96bea8",
  "#77a28b": "#437863",
  "#a7c5b5": "#1d5342",
  "#154d3c": "#02140b",
  "#3f765f": "#062013",
  "#77a28b": "#0b2e1d",
  "#a7c5b5": "#114532",
};

function transformSvg(svgContent) {
  // Replace background rect
  let transformed = svgContent.replace(
    /<rect width="100%" height="100%" fill="#ffffff"\/>/g,
    '<rect width="100%" height="100%" fill="#154d3c"/>'
  );
  let transformed = svgContent;

  // Replace each tone in the circles
  // Replace each tone in the circles first
  for (const [sourceHex, targetHex] of Object.entries(COLOR_MAP)) {
    if (sourceHex === "#ffffff") continue;
    // Replace fill="sourceHex" with fill="targetHex" (case-insensitive)
    const regex = new RegExp(`fill="${sourceHex}"`, "gi");
    transformed = transformed.replace(regex, `fill="${targetHex}"`);
  }

  // Replace background rect with hero dark green (#154d3c)
  transformed = transformed.replace(
    /<rect width="100%" height="100%" fill="#ffffff"\/>/g,
    '<rect width="100%" height="100%" fill="#154d3c"/>'
  );

  return transformed;
}

async function renderVariant(svgSourcePath, svgDestPath, pngDestPath, rasterWidth) {
  const originalSvg = fs.readFileSync(svgSourcePath, "utf8");
  const transformedSvg = transformSvg(originalSvg);

  fs.writeFileSync(svgDestPath, transformedSvg, "utf8");
  console.log(`Saved SVG to ${path.relative(ROOT, svgDestPath)}`);

  // Parse viewBox from transformed SVG to get aspect ratio
  const viewBoxMatch = transformedSvg.match(/viewBox="0 0 (\d+) (\d+)"/);
  const vbWidth = viewBoxMatch ? parseInt(viewBoxMatch[1], 10) : 1200;
  const vbHeight = viewBoxMatch ? parseInt(viewBoxMatch[2], 10) : 527;
  const rasterHeight = Math.round((rasterWidth * vbHeight) / vbWidth);

  await sharp(Buffer.from(transformedSvg), { density: Math.round((rasterWidth / vbWidth) * 72) })
    .resize(rasterWidth, rasterHeight)
    .png({ quality: 90, compressionLevel: 9 })
    .toFile(pngDestPath);

  const stats = fs.statSync(pngDestPath);
  console.log(
    `Rendered PNG (${rasterWidth}x${rasterHeight}, ${(stats.size / 1024).toFixed(1)} KB) to ${path.relative(ROOT, pngDestPath)}`
  );
}

async function main() {
  console.log("Generating hero dot art assets...");

  // Use the full 1.0 uncropped scene (phoneSvgSrc has the entire facade and reflection pool intact)
  // for both desktop and mobile so the bottom of the building is never cut off.
  const monitorSvgSrc = path.join(ROOT, "public/ivey-building-halftone-phone.svg");
  const phoneSvgSrc = path.join(ROOT, "public/ivey-building-halftone-phone.svg");

  const monitorSvgDest = path.join(ROOT, "public/ivey-building-halftone-hero-monitor.svg");
  const phoneSvgDest = path.join(ROOT, "public/ivey-building-halftone-hero-phone.svg");

  const monitorPngDest = path.join(ROOT, "public/ivey-building-halftone-hero-monitor.png");
  const phonePngDest = path.join(ROOT, "public/ivey-building-halftone-hero-phone.png");

  await renderVariant(monitorSvgSrc, monitorSvgDest, monitorPngDest, 2880);
  await renderVariant(phoneSvgSrc, phoneSvgDest, phonePngDest, 1170);

  console.log("Done generating hero dot art assets!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
