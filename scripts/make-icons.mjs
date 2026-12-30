// Renders public/icon.svg to the PNG sizes the PWA manifest needs (uses Playwright).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'node:fs';
const svg = readFileSync(new URL('../public/icon.svg', import.meta.url), 'utf8');
const b = await chromium.launch();
const out = [['icon-192.png', 192, 1], ['icon-512.png', 512, 1], ['icon-maskable-512.png', 512, 0.78], ['apple-touch-icon.png', 180, 1]];
for (const [name, size, scale] of out) {
  const p = await b.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<body style="margin:0;background:#3fb2fa;display:grid;place-items:center;height:100vh"><div style="width:${size * scale}px;height:${size * scale}px">${svg}</div></body>`);
  await p.screenshot({ path: new URL('../public/' + name, import.meta.url).pathname });
  await p.close();
}
await b.close();
