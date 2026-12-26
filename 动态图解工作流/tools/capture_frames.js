#!/usr/bin/env node
/* Capture deterministic frames from the standalone player in ?export=1 mode.
 *
 * Prerequisites: Node.js + puppeteer-core (set NODE_PATH to the node_modules
 * directory that contains it, or install it beside this workflow), plus
 * Microsoft Edge / Chromium. Example:
 *
 *   NODE_PATH=D:\learn\node_modules node tools/capture_frames.js \
 *     --html dist/lstm-cell-demo.html --out build/frames --fps 10
 */
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const puppeteer = require('puppeteer-core');

function arg(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

(async () => {
  const html = path.resolve(arg('html', 'dist/lstm-cell-demo.html'));
  const outDir = path.resolve(arg('out', 'build/frames'));
  const fps = Number(arg('fps', '10'));
  const edge = arg('edge', process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe');
  if (!fs.existsSync(html)) throw new Error('HTML not found: ' + html);
  if (!fs.existsSync(edge)) throw new Error('Edge not found: ' + edge + ' (pass --edge)');
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await puppeteer.launch({
    executablePath: edge,
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--font-render-hinting=none', '--force-color-profile=srgb'],
    defaultViewport: { width: 1000, height: 760, deviceScaleFactor: 1 }
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e).slice(0, 300)));
  await page.goto(pathToFileURL(html).href + '?export=1', { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction('window.__ready === true', { timeout: 20000 });
  const info = await page.evaluate(() => ({ duration: window.__duration, steps: window.__steps }));
  const frameMs = 1000 / fps;
  const count = Math.ceil(info.duration / frameMs) + 1;
  const app = await page.$('#app');
  if (!app) throw new Error('#app not found');
  for (let i = 0; i < count; i++) {
    const t = Math.min(info.duration, i * frameMs);
    await page.evaluate(ms => window.__seek(ms), t);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const name = 'f' + String(i).padStart(4, '0') + '.png';
    await app.screenshot({ path: path.join(outDir, name) });
  }
  fs.writeFileSync(path.join(outDir, 'frames.json'), JSON.stringify({
    fps, frame_ms: frameMs, frames: count, duration_ms: info.duration, steps: info.steps, errors
  }, null, 2));
  console.log(JSON.stringify({ frames: count, fps, duration_ms: info.duration, out: outDir, errors }, null, 2));
  await browser.close();
  if (errors.length) process.exit(2);
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });
