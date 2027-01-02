// Vẽ hình cho thẻ lời thoại và thẻ công sở vẽ lại: node tools/ve/ve.mjs <thư mục ra> [số thẻ…]. Cần Chromium của Playwright.
// Ra file cỡ 900×600, cùng tên với hình trong app (151.png, hình vẽ lại là 153-2.png);
// sau đó tools/ve/nen.py nén sang img/ và lấy màu nền cho js/data/mau.js.
import { mkdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const [out, ...only] = process.argv.slice(2);
const HERE = new URL('.', import.meta.url);
const SCENES = { ...(await import(new URL('canh.mjs', HERE))).SCENES, ...(await import(new URL('canh-2.mjs', HERE))).SCENES };
const { imgOf } = await import(new URL('../../js/cards.js', HERE));
const { chromium } = createRequire(import.meta.url)('playwright');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
const font = pathToFileURL(resolve(new URL('../../fonts/ja-700.woff2', HERE).pathname)).href;
await page.goto(pathToFileURL(new URL('../../index.html', HERE).pathname).href).catch(() => {});
const list = Object.keys(SCENES).map(Number).filter((n) => !only.length || only.includes(String(n)));
for (const n of list) {
  await page.setContent(`<style>@font-face{font-family:'Zen Maru Gothic';font-weight:700;src:url('${font}')}body{margin:0}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">${SCENES[n]()}</svg>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(out, `${basename(imgOf(n), '.webp')}.png`) });
}
await browser.close();
console.log(`${list.length} hình → ${out}`);
