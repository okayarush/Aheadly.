// Development only: serves the Ask CUE endpoint from "npm start". Not part of the browser bundle.
const { handle } = require('../netlify/lib/askCore');

module.exports = (app) => {
  app.use('/api/ask', (req, res) => {
    const parts = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > 60000) req.destroy(); else parts.push(c); });
    req.on('end', async () => {
      const r = await handle({ method: req.method, headers: req.headers, body: Buffer.concat(parts).toString(), ip: req.socket.remoteAddress });
      res.writeHead(r.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(r.body);
    });
  });
};
