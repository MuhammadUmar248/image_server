const express = require('express');
const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs').promises;

const app = express();
app.use(express.json({ limit: '50mb' }));

let templateHtml = '';
(async () => {
  templateHtml = await fs.readFile(path.join(__dirname, 'template.html'), 'utf8');
})();

// Helper: replace placeholders in template
function renderSlide(slide) {
  let html = templateHtml;
  
  // Basic placeholders
  html = html.replace('{{ICON}}', slide.icon || '🤖');
  html = html.replace('{{HEADLINE}}', slide.headline || 'AI NEWS');
  html = html.replace('{{TITLE}}', slide.title || '');
  html = html.replace('{{SUMMARY}}', slide.summary || slide.description || '');
  html = html.replace('{{FOOTER_TEXT}}', slide.footer || '🔗 Link in Bio • #AI #TechNews');

  // Conditional sections
  if (slide.bullets && slide.bullets.length > 0) {
    const bulletsList = slide.bullets.map(b => `<li>${b}</li>`).join('\n');
    html = html.replace('{{#BULLETS}}', '').replace('{{/BULLETS}}', '');
    html = html.replace('{{#each BULLETS}}{{this}}{{/each}}', bulletsList);
  } else {
    // Remove bullets section if empty
    html = html.replace(/{{#BULLETS}}[\s\S]*?{{\/BULLETS}}/g, '');
  }

  if (slide.description && slide.type === 'impact') {
    html = html.replace('{{#IMPACT}}', '').replace('{{/IMPACT}}', '');
    html = html.replace('{{IMPACT}}', slide.description);
  } else {
    html = html.replace(/{{#IMPACT}}[\s\S]*?{{\/IMPACT}}/g, '');
  }

  if (slide.type === 'follow_us') {
    html = html.replace('{{#FOLLOW}}', '').replace('{{/FOLLOW}}', '');
    html = html.replace('{{FOLLOW_ICON}}', slide.follow_icon || '📱');
    html = html.replace('{{FOLLOW_TITLE}}', slide.follow_title || slide.title || 'Follow Us');
    html = html.replace('{{FOLLOW_DESC}}', slide.follow_desc || slide.summary || '');
    html = html.replace('{{CTA}}', slide.cta || '🔗 Link in Bio');
    html = html.replace('{{HASHTAGS}}', slide.hashtags || '#AI #MachineLearning #TechNews');
  } else {
    html = html.replace(/{{#FOLLOW}}[\s\S]*?{{\/FOLLOW}}/g, '');
  }

  // Clean up any remaining placeholders
  html = html.replace(/{{[^}]+}}/g, '');

  return html;
}

app.post('/render', async (req, res) => {
  const { slides, outputFormat = 'base64' } = req.body;
  if (!slides || !slides.length) {
    return res.status(400).json({ error: 'No slides provided' });
  }

  let browser;
  try {
    browser = await puppeteer.launch({
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1080 });

    const images = [];
    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      const renderedHtml = renderSlide(slide);
      await page.setContent(renderedHtml, { waitUntil: 'networkidle0' });
      const screenshot = await page.screenshot({ type: 'png', encoding: 'base64' });
      images.push({ slideNumber: i + 1, base64: screenshot });
    }

    await browser.close();

    if (outputFormat === 'zip') {
      // optional: create zip (requires archiver)
      // for simplicity, we'll return base64 array
      res.json({ success: true, images });
    } else {
      res.json({ success: true, images });
    }
  } catch (error) {
    if (browser) await browser.close();
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Renderer running on port ${PORT}`));
