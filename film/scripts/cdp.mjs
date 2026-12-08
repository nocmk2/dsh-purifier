/**
 * Zero-dependency Headless Chrome CDP driver using Node native WebSocket
 * and an ephemeral local static server for deterministic frame rendering.
 */

import http from 'node:http';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { writeRgbaBottomUpAsPng } from './fast-png.mjs';

function resolveChromeBinary() {
  if (process.env.CHROME_BIN && existsSync(process.env.CHROME_BIN)) {
    return process.env.CHROME_BIN;
  }
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }
  return candidates[0];
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
};

export function startStaticServer(rootDir) {
  const rootAbs = path.resolve(rootDir);
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const parsed = new URL(req.url || '/', 'http://127.0.0.1');
        if (req.method === 'POST' && parsed.pathname === '/__write-rgba') {
          const relPath = parsed.searchParams.get('path') || '';
          const w = Number(parsed.searchParams.get('w') || '0');
          const h = Number(parsed.searchParams.get('h') || '0');
          const fullOut = path.resolve(rootAbs, relPath.replace(/^\/+/, ''));
          if (!fullOut.startsWith(rootAbs + path.sep) || w <= 0 || h <= 0) {
            res.writeHead(400);
            return res.end('Invalid upload target or dimensions');
          }
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const rawBuf = Buffer.concat(chunks);
          if (rawBuf.length !== w * h * 4) {
            res.writeHead(400);
            return res.end(`Expected ${w * h * 4} bytes, got ${rawBuf.length}`);
          }
          const bytes = await writeRgbaBottomUpAsPng(rawBuf, w, h, fullOut);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ bytes }));
        }

        let rel = decodeURIComponent(parsed.pathname).replace(/^\/+/, '');
        if (!rel) rel = 'index.html';
        const full = path.resolve(rootAbs, rel);
        if (!full.startsWith(rootAbs)) {
          res.writeHead(403);
          return res.end('Forbidden');
        }
        const data = await fs.readFile(full);
        const ext = path.extname(full);
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store',
        });
        res.end(data);
      } catch (err) {
        const code = err && typeof err === 'object' && 'code' in err ? err.code : undefined;
        const message = err instanceof Error ? err.message : String(err);
        res.writeHead(code === 'ENOENT' ? 404 : 500);
        res.end(message);
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        reject(new Error('Unexpected server address'));
        return;
      }
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

class CdpConnection {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.events = new Map();

    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', (ev) => reject(ev.error || new Error('WebSocket error')), { once: true });
    });

    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id !== undefined) {
        const entry = this.pending.get(msg.id);
        if (entry) {
          this.pending.delete(msg.id);
          if (msg.error) {
            entry.reject(new Error(`CDP ${entry.method}: ${msg.error.message}`));
          } else {
            entry.resolve(msg.result);
          }
        }
      } else if (msg.method) {
        const list = this.events.get(msg.method);
        if (list) {
          for (const cb of list) cb(msg.params, msg.sessionId);
        }
      }
    });
  }

  on(method, cb) {
    if (!this.events.has(method)) this.events.set(method, []);
    this.events.get(method).push(cb);
  }

  send(method, params = {}, sessionId = undefined) {
    const id = this.nextId++;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(payload));
    });
  }

  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

export class HeadlessChromeSession {
  constructor() {
    this.proc = null;
    this.tmpDir = null;
    this.conn = null;
  }

  async launch() {
    this.tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-purifier-film-chrome-'));
    const chromeBin = resolveChromeBinary();
    const args = [
      '--headless=new',
      '--remote-debugging-port=0',
      '--use-gl=angle',
      '--use-angle=metal',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling',
      '--run-all-compositor-stages-before-draw',
      '--no-first-run',
      '--no-default-browser-check',
      `--user-data-dir=${this.tmpDir}`,
      'about:blank',
    ];

    this.proc = spawn(chromeBin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    const wsUrl = await new Promise((resolve, reject) => {
      let buf = '';
      const timer = setTimeout(() => reject(new Error(`Chrome DevTools timeout. stderr:\n${buf}`)), 15000);
      this.proc.stderr.on('data', (chunk) => {
        buf += chunk.toString('utf8');
        const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
        if (m) {
          clearTimeout(timer);
          resolve(m[1]);
        }
      });
      this.proc.on('exit', (code) => {
        clearTimeout(timer);
        reject(new Error(`Chrome exited prematurely (${code}). stderr:\n${buf}`));
      });
    });

    this.conn = new CdpConnection(wsUrl);
    await this.conn.ready;
  }

  async openPage(url, width, height, deviceScaleFactor = 1) {
    const { targetId } = await this.conn.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.conn.send('Target.attachToTarget', {
      targetId,
      flatten: true,
    });

    await this.conn.send('Page.enable', {}, sessionId);
    await this.conn.send('Runtime.enable', {}, sessionId);
    await this.conn.send('Log.enable', {}, sessionId);

    this.conn.on('Runtime.exceptionThrown', (params, sid) => {
      if (sid === sessionId) {
        const desc = params?.exceptionDetails?.exception?.description || params?.exceptionDetails?.text;
        console.error(`[page exception ${url}]`, desc);
      }
    });

    await this.conn.send(
      'Emulation.setDeviceMetricsOverride',
      { width, height, deviceScaleFactor, mobile: false },
      sessionId
    );

    const loaded = new Promise((resolve) => {
      const handler = (_params, sid) => {
        if (sid === sessionId) resolve();
      };
      this.conn.on('Page.loadEventFired', handler);
    });
    await this.conn.send('Page.navigate', { url }, sessionId);
    await loaded;

    return new CdpPage(this.conn, sessionId, targetId);
  }

  async close() {
    if (this.conn) this.conn.close();
    if (this.proc && !this.proc.killed) {
      this.proc.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 250));
      if (!this.proc.killed) this.proc.kill('SIGKILL');
    }
    if (this.tmpDir) {
      await fs.rm(this.tmpDir, { recursive: true, force: true });
    }
  }
}

class CdpPage {
  constructor(conn, sessionId, targetId) {
    this.conn = conn;
    this.sessionId = sessionId;
    this.targetId = targetId;
  }

  async evaluate(expression) {
    const res = await this.conn.send(
      'Runtime.evaluate',
      {
        expression,
        awaitPromise: true,
        returnByValue: true,
      },
      this.sessionId
    );
    if (res.exceptionDetails) {
      const msg = res.exceptionDetails.exception?.description || res.exceptionDetails.text;
      throw new Error(`Page eval error: ${msg}`);
    }
    return res.result?.value;
  }

  async bringToFront() {
    await this.conn.send('Page.bringToFront', {}, this.sessionId);
  }

  async captureViewportPng(outPath) {
    const { data } = await this.conn.send(
      'Page.captureScreenshot',
      { format: 'png', fromSurface: true },
      this.sessionId
    );
    await fs.writeFile(outPath, Buffer.from(data, 'base64'));
  }

  async close() {
    await this.conn.send('Target.closeTarget', { targetId: this.targetId });
  }

  async extractCanvasPng(outPath) {
    const { length } = await this.evaluate('window.prepareCanvasPngBase64()');
    const CHUNK = 4 * 1024 * 1024;
    const parts = [];
    for (let offset = 0; offset < length; offset += CHUNK) {
      const slice = await this.evaluate(`window.readFrameChunk(${offset}, ${CHUNK})`);
      parts.push(slice);
    }
    const buf = Buffer.from(parts.join(''), 'base64');
    await fs.writeFile(outPath, buf);
    return buf.length;
  }
}
