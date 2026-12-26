const { handle } = require('../lib/askCore');

exports.handler = async (event) => {
  const body = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString() : event.body;
  const r = await handle({ method: event.httpMethod, headers: event.headers, body, ip: event.headers['x-nf-client-connection-ip'] });
  return { statusCode: r.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, body: r.body };
};
