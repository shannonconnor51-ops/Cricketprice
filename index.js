const express = require('express');
const chromium = require('chrome-aws-lambda');

const app = express();
app.use(express.json());

async function scrape(url) {
  const browser = await chromium.puppeteer.launch({
    args: chromium.args,
    executablePath: await chromium.executablePath,
    headless: chromium.headless
  });
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: 'networkidle2' });
  const price = await page.evaluate(() => {
    const candidates = [...document.querySelectorAll('*')]
      .map(n => n.textContent?.trim())
      .filter(t => t && t.match(/\$\d+/));
    return candidates[0] || null;
  });
  await browser.close();
  return price;
}

app.post('/api/scrapeBatch', async (req, res) => {
  const { urls } = req.body;
  const out = [];
  for (const u of urls) {
    try {
      const price = await scrape(u);
      out.push({ url: u, price });
    } catch (e) {
      out.push({ url: u, price: null, error: e.message });
    }
  }
  res.json(out);
});

app.get('/api/ping', (req, res) => res.json({ ok: true }));

app.listen(3000);