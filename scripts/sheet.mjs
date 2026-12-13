// Contact sheet: node scripts/sheet.mjs out.jpg cols cellWidth files...
import sharp from "sharp";
const [out, cols, cw, ...files] = process.argv.slice(2);
const ims = await Promise.all(files.map(async (f) => { const b = await sharp(f).resize({ width: +cw }).toBuffer({ resolveWithObject: true }); return b; }));
const rh = Math.max(...ims.map((i) => i.info.height)) + 8, rows = Math.ceil(ims.length / +cols);
await sharp({ create: { width: +cols * (+cw + 8), height: rows * rh, channels: 3, background: "#f0f" } })
  .composite(ims.map((im, i) => ({ input: im.data, left: (i % +cols) * (+cw + 8), top: Math.floor(i / +cols) * rh }))).jpeg({ quality: 80 }).toFile(out);
