// node design/sheet.mjs <file> <width> <ids…> — puts some frames in one picture for a quick look.
import fs from 'node:fs'; import { chromium } from '@playwright/test';
const [file, w, ...ids] = process.argv.slice(2); const b = await chromium.launch({ channel: 'chrome' }); const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.setContent(`<body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:12px;padding:12px;align-items:flex-start">${ids.map((i) => `<img width="${w}" src="data:image/png;base64,${fs.readFileSync(`design/out/png/${i}.png`, 'base64')}">`).join('')}`);
await p.screenshot({ path: file, fullPage: true }); await b.close();
