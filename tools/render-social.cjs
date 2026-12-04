// Renders the social media images into assets/social/ (needs Playwright + Chromium):  node tools/render-social.cjs
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'); const OUT = path.join(ROOT, 'assets/social'); fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 2600, height: 1500 } });
  await p.route('http://studywise.local/**', r => { const f = path.join(ROOT, new URL(r.request().url()).pathname); if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' }); });
  await p.goto('http://studywise.local/tools/social-assets.html'); await p.waitForFunction(() => window.__ready); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  const files = { profile: 'profile-1080.png', youtube: 'youtube-banner-2560x1440.png', x: 'x-header-1500x500.png', facebook: 'facebook-cover-1640x624.png', linkedin: 'linkedin-cover-1128x191.png', post: 'instagram-post-1080x1350.png', crew: 'pip-and-friends-1200x630.png', ytprofile: 'youtube-profile-800.png', ytwatermark: 'youtube-watermark-150.png', ytthumb: 'youtube-thumbnail-template-1280x720.png' };
  for (const [id, name] of Object.entries(files)) {
    // The watermark keeps a see-through background.
    const clear = id === 'ytwatermark'; if (clear) await p.evaluate(() => { document.body.style.background = 'transparent'; });
    await (await p.$('#' + id)).screenshot({ path: path.join(OUT, name), omitBackground: clear }); console.log('wrote assets/social/' + name);
    if (clear) await p.evaluate(() => { document.body.style.background = ''; });
  }
  await b.close();
})();
