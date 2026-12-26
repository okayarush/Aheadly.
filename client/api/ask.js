// Ask CUE endpoint on Vercel. Same handler as the Netlify function.
const { handle } = require('../netlify/lib/askCore');

module.exports = async (req, res) => {
  let body = ''; try { body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}); } catch { /* invalid JSON: the handler answers 400 */ }
  const r = await handle({ method: req.method, headers: req.headers, body, ip: req.headers['x-real-ip'] });
  res.writeHead(r.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(r.body);
};
