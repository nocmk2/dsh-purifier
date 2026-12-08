/**
 * Two-phase offline renderer:
 *   Phase 1: Capture 3x DPR HTML Twin PNGs sequentially in a dedicated foreground tab.
 *   Phase 2: Upload each twin frame into a dedicated WebGL2 RGBA16F Mipmap compositor tab
 *            and extract composited PNGs via POST /__write-rgba + fast-png.mjs.
 *
 * Modes:
 *   --mode=test  -> 4 keyframe stills @ 1440x900 (out/test-frames/)
 *   --mode=bench -> 1 frame @ 2880x1800 with per-step timing (build/bench-comp-frames/)
 *   --mode=full  -> 288 frames (12s @ 24fps) @ 2880x1800 + AV1/H.264/WebP encoding
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { HeadlessChromeSession, startStaticServer } from './cdp.mjs';
import {
  FPS,
  TOTAL_FRAMES,
  SCREEN_W,
  SCREEN_H,
  TEST_KEYFRAMES,
  shotAt,
  seamAt,
} from '../src/story.js';

const execFileAsync = promisify(execFile);
const FILM_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function parseMode() {
  const arg = process.argv.find((a) => a.startsWith('--mode='));
  return arg ? arg.split('=')[1] : 'test';
}

function buildJobs(mode, twinFramesDir, twinUrlPrefix, compFramesDir) {
  if (mode === 'test') {
    return TEST_KEYFRAMES.map((kf, idx) => {
      const name = `frame-${String(idx + 1).padStart(2, '0')}.png`;
      return {
        index: idx,
        t: kf.t,
        twinPath: path.join(twinFramesDir, name),
        twinUrlRel: `${twinUrlPrefix}/${name}`,
        compPath: path.join(compFramesDir, name),
      };
    });
  }
  if (mode === 'bench') {
    const t = TEST_KEYFRAMES[0].t;
    const name = 'bench-0000.png';
    return [
      {
        index: 0,
        t,
        twinPath: path.join(twinFramesDir, name),
        twinUrlRel: `${twinUrlPrefix}/${name}`,
        compPath: path.join(compFramesDir, name),
      },
    ];
  }
  return Array.from({ length: TOTAL_FRAMES }, (_, idx) => {
    const pad = String(idx).padStart(4, '0');
    const name = `frame-${pad}.png`;
    return {
      index: idx,
      t: idx / FPS,
      twinPath: path.join(twinFramesDir, name),
      twinUrlRel: `${twinUrlPrefix}/${name}`,
      compPath: path.join(compFramesDir, name),
    };
  });
}

async function main() {
  const mode = parseMode();
  const isTest = mode === 'test';
  const isBench = mode === 'bench';
  const outW = isTest ? 1440 : 2880;
  const outH = isTest ? 900 : 1800;

  const twinSubdir = isTest ? 'test-twin-frames' : isBench ? 'bench-twin-frames' : 'twin-frames';
  const twinFramesDir = path.join(FILM_ROOT, 'build', twinSubdir);
  const compFramesDir = isTest
    ? path.join(FILM_ROOT, 'out', 'test-frames')
    : isBench
      ? path.join(FILM_ROOT, 'build', 'bench-comp-frames')
      : path.join(FILM_ROOT, 'build', 'comp-frames');

  await fs.mkdir(twinFramesDir, { recursive: true });
  await fs.mkdir(compFramesDir, { recursive: true });

  const jobs = buildJobs(mode, twinFramesDir, `/build/${twinSubdir}`, compFramesDir);
  console.log(`[film] Mode=${mode} (${jobs.length} frames @ ${outW}x${outH}, twin 3x DPR=${SCREEN_W * 3}x${SCREEN_H * 3})`);

  const { server, baseUrl } = await startStaticServer(FILM_ROOT);
  const chrome = new HeadlessChromeSession();
  const tStart = performance.now();

  try {
    await chrome.launch();

    // Phase 1: HTML Twin capture
    const p1Start = performance.now();
    const twinPage = await chrome.openPage(`${baseUrl}/src/twin.html`, SCREEN_W, SCREEN_H, 3);
    await twinPage.bringToFront();

    for (const job of jobs) {
      const a0 = performance.now();
      await twinPage.evaluate(
        `(() => { window.renderAt(${job.t.toFixed(6)}); document.body.getBoundingClientRect(); return true; })()`
      );
      const a1 = performance.now();
      await twinPage.captureViewportPng(job.twinPath);
      const a2 = performance.now();

      if (job.index === 0) {
        console.log(
          `[phase 1 frame 0] renderAt=${(a1 - a0).toFixed(0)}ms, capturePng=${(a2 - a1).toFixed(0)}ms`
        );
      } else if (!isTest && (job.index % 24 === 0 || job.index === jobs.length - 1)) {
        console.log(`  [twin ${job.index + 1}/${jobs.length}] t=${job.t.toFixed(2)}s`);
      }
    }
    await twinPage.close();
    console.log(`[film] Phase 1 (HTML twin) done in ${((performance.now() - p1Start) / 1000).toFixed(1)}s`);

    // Phase 2: WebGL2 RGBA16F 3-pass composite
    const p2Start = performance.now();
    const compPage = await chrome.openPage(`${baseUrl}/src/compositor.html`, outW, outH, 1);
    await compPage.bringToFront();
    const info = await compPage.evaluate(`window.initCompositor(${outW}, ${outH})`);
    console.log(`[compositor] WebGL2 RGBA16F Mipmap: ${info.width}x${info.height}, maxAniso=${info.maxAniso}`);

    for (const job of jobs) {
      const b0 = performance.now();
      const shot = shotAt(job.t);
      const seam = seamAt(job.t);
      await compPage.evaluate(`window.uploadScreenTexture(${JSON.stringify(baseUrl + job.twinUrlRel)})`);
      const b1 = performance.now();
      await compPage.evaluate(
        `window.renderComposite(${JSON.stringify(shot)}, ${JSON.stringify(seam)}, ${job.index})`
      );
      const b2 = performance.now();
      const relOut = path.relative(FILM_ROOT, job.compPath).replaceAll(path.sep, '/');
      const uploadUrl = `${baseUrl}/__write-rgba?path=${encodeURIComponent(relOut)}&w=${outW}&h=${outH}`;
      const bytes = await compPage.evaluate(`window.exportRawRgbaToServer(${JSON.stringify(uploadUrl)})`);
      const b3 = performance.now();

      if (job.index === 0) {
        console.log(
          `[phase 2 frame 0] upload=${(b1 - b0).toFixed(0)}ms, webgl=${(b2 - b1).toFixed(0)}ms, readPixels+fastPng=${(b3 - b2).toFixed(0)}ms (${(bytes / 1024).toFixed(0)} KB)`
        );
      }
      if (isTest || isBench || job.index % 24 === 0 || job.index === jobs.length - 1) {
        console.log(
          `  [comp ${job.index + 1}/${jobs.length}] t=${job.t.toFixed(2)}s -> ${path.basename(job.compPath)} (${(bytes / 1024).toFixed(0)} KB, ${((b3 - b0) / 1000).toFixed(2)}s)`
        );
      }
    }
    await compPage.close();
    console.log(`[film] Phase 2 (WebGL2 composite) done in ${((performance.now() - p2Start) / 1000).toFixed(1)}s`);
  } finally {
    await chrome.close();
    server.close();
  }

  console.log(`[film] Total render time for ${jobs.length} frames: ${((performance.now() - tStart) / 1000).toFixed(1)}s`);

  if (mode === 'full') {
    console.log('[film] Starting video & README WebP encoding...');
    const encodeScript = path.join(FILM_ROOT, 'scripts', 'encode-film.mjs');
    const { stdout, stderr } = await execFileAsync('node', [encodeScript], { cwd: FILM_ROOT });
    if (stdout) console.log(stdout.trim());
    if (stderr) console.error(stderr.trim());
  }
}

main().catch((err) => {
  console.error('[film ERROR]', err);
  process.exit(1);
});
