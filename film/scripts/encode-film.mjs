/**
 * Encodes rendered 2880x1800 composited PNG frames (24fps, 24s) into:
 *   1. film/out/dsh-purifier-film.av1.mp4   (2880x1800, 10-bit SVT-AV1, crisp crf=32)
 *   2. film/out/dsh-purifier-film.h264.mp4  (1920x1200, H.264 High fallback, crf=18)
 *   3. film/out/dsh-purifier-film-poster.webp (2880x1800 hero still)
 *   4. docs/purifier-poster.webp            (1600x1000 hero still)
 *   5. docs/purifier-demo.webp              (24s 8fps seamless animated WebP for README)
 *   6. film/out/embed-snippet.html & film/out/showcase.html (WCAG 2.2.2 web player)
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const FILM_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = path.resolve(FILM_ROOT, '..');

async function runCmd(bin, args) {
  const { stdout, stderr } = await execFileAsync(bin, args, { maxBuffer: 32 * 1024 * 1024 });
  return { stdout, stderr };
}

async function encodeAnimatedWebp(compPattern, tmpDir, outPath, width, height, quality) {
  await fs.rm(tmpDir, { recursive: true, force: true });
  await fs.mkdir(tmpDir, { recursive: true });

  await runCmd('ffmpeg', [
    '-y',
    '-framerate', '24',
    '-i', compPattern,
    '-vf', `select='not(mod(n\\,3))',scale=${width}:${height}:flags=lanczos`,
    '-fps_mode', 'vfr',
    path.join(tmpDir, 'w-%04d.png'),
  ]);

  const files = (await fs.readdir(tmpDir))
    .filter((f) => f.endsWith('.png'))
    .sort()
    .map((f) => path.join(tmpDir, f));

  await runCmd('img2webp', [
    '-min_size',
    '-loop', '0',
    '-d', '125',
    '-lossy',
    '-q', String(quality),
    '-m', '4',
    ...files,
    '-o', outPath,
  ]);

  await fs.rm(tmpDir, { recursive: true, force: true });
  const st = await fs.stat(outPath);
  return st.size;
}

async function main() {
  const compPattern = path.join(FILM_ROOT, 'build', 'comp-frames', 'frame-%04d.png');
  const outDir = path.join(FILM_ROOT, 'out');
  const docsDir = path.join(REPO_ROOT, 'docs');
  await fs.mkdir(outDir, { recursive: true });
  await fs.mkdir(docsDir, { recursive: true });

  const av1Out = path.join(outDir, 'dsh-purifier-film.av1.mp4');
  const h264Out = path.join(outDir, 'dsh-purifier-film.h264.mp4');
  const posterSrc = path.join(FILM_ROOT, 'build', 'comp-frames', 'frame-0256.png'); // t=10.67s Beat 4 hero frame
  const filmPosterOut = path.join(outDir, 'dsh-purifier-film-poster.webp');
  const docsPosterOut = path.join(docsDir, 'purifier-poster.webp');
  const docsDemoWebpOut = path.join(docsDir, 'purifier-demo.webp');

  console.log('[encode] Encoding AV1 10-bit master (2880x1800 @ 24fps, libsvtav1 crf=32)...');
  await runCmd('ffmpeg', [
    '-y',
    '-framerate', '24',
    '-i', compPattern,
    '-c:v', 'libsvtav1',
    '-pix_fmt', 'yuv420p10le',
    '-crf', '32',
    '-preset', '6',
    '-svtav1-params', 'enable-overlays=1:tune=0',
    '-movflags', '+faststart',
    av1Out,
  ]);

  console.log('[encode] Encoding H.264 1920x1200 compatibility master...');
  await runCmd('ffmpeg', [
    '-y',
    '-framerate', '24',
    '-i', compPattern,
    '-vf', 'scale=1920:1200:flags=lanczos',
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-crf', '18',
    '-preset', 'slow',
    '-movflags', '+faststart',
    h264Out,
  ]);

  console.log('[encode] Exporting WebP hero stills...');
  await runCmd('cwebp', ['-q', '90', posterSrc, '-o', filmPosterOut]);
  await runCmd('cwebp', ['-q', '88', '-resize', '1600', '1000', posterSrc, '-o', docsPosterOut]);

  console.log('[encode] Encoding 24s looping animated WebP for README...');
  const webpTmp = path.join(FILM_ROOT, 'build', 'webp-frames');
  let demoSize = await encodeAnimatedWebp(compPattern, webpTmp, docsDemoWebpOut, 1040, 650, 76);
  if (demoSize > 4.2 * 1024 * 1024) {
    console.log(`[encode] Animated WebP ${(demoSize / 1024 / 1024).toFixed(2)} MB > 4.2 MB, re-encoding at 960x600 q=72...`);
    demoSize = await encodeAnimatedWebp(compPattern, webpTmp, docsDemoWebpOut, 960, 600, 72);
  }
  if (demoSize > 4.5 * 1024 * 1024) {
    console.log(`[encode] Animated WebP ${(demoSize / 1024 / 1024).toFixed(2)} MB > 4.5 MB, re-encoding at 880x550 q=68...`);
    demoSize = await encodeAnimatedWebp(compPattern, webpTmp, docsDemoWebpOut, 880, 550, 68);
  }

  const [av1Stat, h264Stat, filmPosterStat, docsPosterStat] = await Promise.all([
    fs.stat(av1Out),
    fs.stat(h264Out),
    fs.stat(filmPosterOut),
    fs.stat(docsPosterOut),
  ]);

  const snippetHtml = `<!-- dsh-purifier — offline macro product film embed (WCAG 2.2.2 + reduced-motion + IO) -->
<div class="purifier-film-frame" data-purifier-film>
  <img
    class="purifier-film-poster"
    src="./dsh-purifier-film-poster.webp"
    alt="dsh-purifier product demo still"
    width="2880"
    height="1800"
  />
  <video
    class="purifier-film-video"
    muted
    loop
    playsinline
    preload="metadata"
    poster="./dsh-purifier-film-poster.webp"
  >
    <source src="./dsh-purifier-film.av1.mp4" type='video/mp4; codecs="av01.0.12M.10"' />
    <source src="./dsh-purifier-film.h264.mp4" type="video/mp4" />
  </video>
  <button
    class="purifier-film-toggle"
    type="button"
    aria-label="Pause or play product demo"
    aria-pressed="false"
  >Pause</button>
</div>
<style>
  .purifier-film-frame {
    position: relative;
    width: 100%;
    max-width: 960px;
    aspect-ratio: 16 / 10;
    border-radius: 16px;
    overflow: hidden;
    background: #07090d;
  }
  .purifier-film-poster,
  .purifier-film-video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .purifier-film-video {
    opacity: 0;
    transition: opacity 280ms ease;
  }
  .purifier-film-frame.is-playing .purifier-film-video {
    opacity: 1;
  }
  .purifier-film-toggle {
    position: absolute;
    right: 12px;
    bottom: 12px;
    z-index: 2;
    padding: 5px 11px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.22);
    background: rgba(7, 9, 13, 0.72);
    color: #f8fafc;
    font-size: 12px;
    cursor: pointer;
    backdrop-filter: blur(8px);
  }
  @media (prefers-reduced-motion: reduce) {
    .purifier-film-video,
    .purifier-film-toggle {
      display: none !important;
    }
  }
</style>
<script>
  (() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelectorAll('[data-purifier-film]').forEach((root) => {
      const video = root.querySelector('video');
      const btn = root.querySelector('.purifier-film-toggle');
      let userPaused = false;

      video.addEventListener('playing', () => root.classList.add('is-playing'));

      const io = new IntersectionObserver((entries) => {
        const visible = entries[0]?.isIntersecting;
        if (visible && !userPaused) {
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }, { threshold: 0.2 });
      io.observe(root);

      btn.addEventListener('click', () => {
        userPaused = !video.paused;
        if (userPaused) {
          video.pause();
          btn.textContent = 'Play';
          btn.setAttribute('aria-pressed', 'true');
        } else {
          video.play().catch(() => {});
          btn.textContent = 'Pause';
          btn.setAttribute('aria-pressed', 'false');
        }
      });
    });
  })();
</script>
`;

  const showcaseHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>dsh-purifier — Product Film</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 32px;
      background: #05070a;
      font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;
    }
  </style>
</head>
<body>
${snippetHtml}
</body>
</html>
`;

  await fs.writeFile(path.join(outDir, 'embed-snippet.html'), snippetHtml, 'utf8');
  await fs.writeFile(path.join(outDir, 'showcase.html'), showcaseHtml, 'utf8');

  console.log(
    `[encode] Done: AV1=${(av1Stat.size / 1024 / 1024).toFixed(2)} MB | H264=${(h264Stat.size / 1024 / 1024).toFixed(2)} MB | Poster=${(filmPosterStat.size / 1024).toFixed(0)} KB / docs=${(docsPosterStat.size / 1024).toFixed(0)} KB | DemoWebP=${(demoSize / 1024 / 1024).toFixed(2)} MB`
  );
}

main().catch((err) => {
  console.error('[encode ERROR]', err);
  process.exit(1);
});
