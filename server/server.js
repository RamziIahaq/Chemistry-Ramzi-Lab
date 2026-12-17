/* ---------------------------------------------------------------------------
 * server.js — static file server + protected Gemini API route.
 *   POST /api/explain { a, b, lang }      -> { text } (Gemini, educational summary)
 * API keys are read from .env on the SERVER only and never sent to the browser.
 * No npm packages needed (Node 18+).  Run:  npm start
 * ------------------------------------------------------------------------- */
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

// --- tiny .env loader (KEY=VALUE per line) ---------------------------------
try {
  fs.readFileSync(path.join(ROOT, '.env'), 'utf8').split(/\r?\n/).forEach(function (l) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch (e) { /* .env is optional */ }

const PORT = +process.env.PORT || 8755;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';
const MAX_TEXT = 1200;

// --- simple per-IP rate limit (protects your paid quota) -------------------
const hits = {};
function limited(ip) {
  const now = Date.now(), w = (hits[ip] = (hits[ip] || []).filter(function (t) { return now - t < 60000; }));
  w.push(now);
  return w.length > 20; // 20 API calls / minute / visitor
}

const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const PUBLIC = /^\/(index\.html|css\/|js\/|data\/elements\.js|data\/arabic\.js)/;

function readBody(req) {
  return new Promise(function (ok, bad) {
    let b = '';
    req.on('data', function (c) { b += c; if (b.length > 10000) { req.destroy(); bad(new Error('big')); } });
    req.on('end', function () { try { ok(JSON.parse(b || '{}')); } catch (e) { bad(e); } });
  });
}
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); }

// --- Gemini: short educational explanation of a pair of substances ----------
const SYSTEM = 'أنت معلم كيمياء دقيق لطلاب المدارس. اشرح ماذا يحدث نظريًا عند وضع المادتين معًا. ' +
  'التزم بالقوانين الكيميائية الموثوقة؛ إن كانت المادتان لا تتفاعلان في الظروف العادية فقل ذلك صراحة ولا تخترع تفاعلًا. ' +
  'اذكر المعادلة الموزونة إن وُجدت، والمشاهدات (لون، غاز، حرارة)، وسبب حدوثها، وتنبيه سلامة. ' +
  'ممنوع ذكر كميات أو خطوات تحضير أو تجريب عملي، خصوصًا للمواد الخطرة. ' +
  'اكتب بالعربية الفصحى المبسطة في أقل من 90 كلمة بدون تنسيق markdown.';
async function explain(a, b, lang, res) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return json(res, 503, { error: 'gemini_not_configured' });
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent', {
    method: 'POST', headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM + (lang === 'en' ? ' Answer in English instead.' : '') }] },
      contents: [{ role: 'user', parts: [{ text: 'المادة الأولى: ' + a + '\nالمادة الثانية: ' + b }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 400 }
    })
  });
  if (!r.ok) return json(res, 502, { error: 'gemini_' + r.status });
  const d = await r.json();
  const t = d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('').trim();
  if (!t) return json(res, 502, { error: 'gemini_empty' });
  json(res, 200, { text: t });
}

http.createServer(async function (req, res) {
  const url = req.url.split('?')[0];
  try {
    if (req.method === 'POST' && url === '/api/explain') {
      if (limited(req.socket.remoteAddress)) return json(res, 429, { error: 'slow_down' });
      const b = await readBody(req);
      const clean = function (s) { return String(s || '').slice(0, MAX_TEXT).trim(); };
      const lang = b.lang === 'en' ? 'en' : 'ar';
      const a = clean(b.a).slice(0, 80), c = clean(b.b).slice(0, 80);
      return a && c ? await explain(a, c, lang, res) : json(res, 400, { error: 'empty' });
    }
    const p = url === '/' ? '/index.html' : decodeURIComponent(url);
    if (!PUBLIC.test(p) || p.includes('..')) { res.writeHead(404); return res.end('Not found'); }
    const f = path.join(ROOT, p);
    fs.readFile(f, function (e, data) {
      if (e) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(data);
    });
  } catch (e) { json(res, 500, { error: 'server_error' }); }
}).listen(PORT, '127.0.0.1', function () { console.log('Open http://127.0.0.1:' + PORT); });
