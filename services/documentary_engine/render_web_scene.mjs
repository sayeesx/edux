#!/usr/bin/env node
/**
 * Deterministic frame-by-frame Chromium renderer for EduX Documentary Scenes.
 * Usage: node render_web_scene.mjs <config.json>
 *
 * Serves the scene workspace & public assets over a local loopback HTTP server,
 * opens headless Playwright Chromium, steps `window.__DOC_SET_TIME__(t, frameIndex)`
 * deterministically for every frame, and captures crisp PNG screenshots.
 */
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright-core");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".json": "application/json",
};

function startStaticServer(roots) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const rawUrl = (req.url || "/").split("?")[0];
      const decoded = decodeURIComponent(rawUrl).replace(/^\/+/, "");
      for (const root of roots) {
        const candidate = path.resolve(root, decoded);
        if (!candidate.startsWith(path.resolve(root))) continue;
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          const ext = path.extname(candidate).toLowerCase();
          res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
          fs.createReadStream(candidate).pipe(res);
          return;
        }
      }
      res.writeHead(404);
      res.end("Not found");
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

async function main() {
  const cfgPath = process.argv[2];
  if (!cfgPath) {
    console.error("Usage: node render_web_scene.mjs <config.json>");
    process.exit(1);
  }
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  const {
    htmlFile,
    sceneDir,
    publicDir,
    outputDir,
    width = 1280,
    height = 720,
    fps = 24,
    totalFrames = 120,
  } = cfg;

  fs.mkdirSync(outputDir, { recursive: true });
  const { server, port } = await startStaticServer([sceneDir, publicDir]);

  let browser;
  const errors = [];
  try {
    browser = await chromium.launch({
      headless: true,
      args: [
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--font-render-hinting=none",
        "--force-color-profile=srgb",
      ],
    });
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(`console.error: ${msg.text()}`);
    });

    const htmlName = path.basename(htmlFile);
    await page.goto(`http://127.0.0.1:${port}/${htmlName}`, {
      waitUntil: "networkidle",
      timeout: 30000,
    });
    await page.waitForFunction(() => window.__DOC_READY__ === true, { timeout: 20000 });

    for (let i = 0; i < totalFrames; i++) {
      const t = i / fps;
      await page.evaluate(
        async ([timeSec, frameIdx]) => {
          await window.__DOC_SET_TIME__(timeSec, frameIdx);
        },
        [t, i]
      );
      const outFile = path.join(outputDir, `frame_${String(i).padStart(4, "0")}.png`);
      await page.screenshot({ path: outFile, type: "png" });
    }

    if (errors.length > 0) {
      console.error("RENDER_WARNINGS:", errors.slice(0, 5).join(" | "));
    }
    console.log(`WEB_SCENE_RENDER_COMPLETE:${totalFrames}`);
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error("RENDER_FATAL:", err?.stack || err);
  process.exit(1);
});
