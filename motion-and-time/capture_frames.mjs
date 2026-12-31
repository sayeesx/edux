// Parallel headless Chromium frame capture for Motion & Time (uses Lemo-Opuscar's core/render/page.mjs)
// Run from $LIB: node "c:/Users/erebs/Desktop/Projects/edux/motion-and-time/capture_frames.mjs" --fps 24 --workers 3
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';

const LIB = process.env.LIB || 'C:/Users/erebs/lemo-opuscar';
const { openDemo, closeServer, glLost } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs')).href);

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PROJ = path.resolve(opt('--proj', path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))));
const FPS = +opt('--fps', 24);
const WK = +opt('--workers', 3);
const W = 1920, H = 1080;

const framesDir = path.join(PROJ, 'out', 'frames');
fs.mkdirSync(framesDir, { recursive: true });

const probe = await openDemo(PROJ, { w: W, h: H });
const DUR = await probe.page.evaluate(() => window.DUR);
await probe.browser.close();

const TOTAL = Math.round(DUR * FPS);
const per = Math.ceil(TOTAL / WK);
const t0 = Date.now();
console.log(`Capturing ${TOTAL} frames (${DUR}s @ ${FPS} fps) with ${WK} workers -> ${framesDir}`);

await Promise.all([...Array(WK)].map(async (_, w) => {
  const a = w * per, b = Math.min(TOTAL, a + per);
  if (a >= b) return;
  const { browser, page } = await openDemo(PROJ, { w: W, h: H });
  for (let f = a; f < b; f++) {
    await page.evaluate(t => window.render(t), f / FPS);
    const outPath = path.join(framesDir, `f_${String(f).padStart(5, '0')}.jpg`);
    await page.screenshot({ path: outPath, type: 'jpeg', quality: 95 });
    if ((f - a) % 100 === 0 || f === b - 1) {
      const lost = await glLost(page);
      if (lost) throw new Error(`WebGL context lost (${lost}) on worker ${w} frame ${f}`);
      console.log(`w${w}: ${f - a + 1}/${b - a} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
  }
  await browser.close();
}));

closeServer();
console.log(`Captured ${TOTAL} frames in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
