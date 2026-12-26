// Transforma os SVG da arte em PNG (usado por avesso.py)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [pasta, ...nomes] = process.argv.slice(2), b = await chromium.launch(), p = await b.newPage();
  for (const n of nomes) {
    const svg = fs.readFileSync(path.join(pasta, `${n}.svg`), 'utf8'), [, w, h] = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
    await p.setViewportSize({ width: +w, height: +h });
    await p.setContent(`<body style="margin:0">${svg}`);
    await p.screenshot({ path: path.join(pasta, `${n}.png`), timeout: 120000 });
  }
  await b.close();
})();
