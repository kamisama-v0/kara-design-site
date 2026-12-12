import { writeFileSync } from "node:fs";

// Encode directly from the freshly captured PNG, never from a smaller WebP.
export async function saveScreen(page, png, key, variants) {
  const source = "data:image/png;base64," + png.toString("base64");
  const results = [];
  for (const {suffix = "", width, budget} of variants) {
    const result = await page.evaluate(async ({source, width, budget}) => {
      const img = new Image();
      img.src = source;
      await img.decode();
      if (img.naturalWidth < width) throw new Error("Capture resolution too low");
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = Math.round(img.naturalHeight / img.naturalWidth * width);
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      let url;
      for (const quality of [.96, .93, .9, .87, .84]) {
        url = canvas.toDataURL("image/webp", quality);
        if ((url.length - url.indexOf(",") - 1) * .75 <= budget) break;
      }
      return {url, width: canvas.width, height: canvas.height};
    }, {source, width, budget});
    const bytes = Buffer.from(result.url.split(",")[1], "base64");
    if (bytes.length > budget || bytes.toString("ascii", 8, 12) !== "WEBP") {
      throw new Error("Invalid or oversized capture: " + key + suffix + " (" + bytes.length + " bytes)");
    }
    writeFileSync("public/art/screen-" + key + suffix + ".webp", bytes);
    results.push({width: result.width, height: result.height, bytes: bytes.length});
  }
  return results;
}
export const landscapeVariants = [{width: 720, budget: 80000}, {suffix: "-hd", width: 1320, budget: 160000}];
export const portraitVariants = [{width: 416, budget: 60000}, {suffix: "-hd", width: 832, budget: 135000}];
