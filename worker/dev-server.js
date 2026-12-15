// Runs the proxy on your own computer: `npm run proxy`, then it listens on http://localhost:8787.
import http from 'node:http';
import worker from './index.js';

const port = Number(process.env.PORT) || 8787;
http.createServer(async (req, res) => {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const headers = {};
  if (req.headers.origin) headers.Origin = req.headers.origin;
  if (req.headers['content-type']) headers['Content-Type'] = req.headers['content-type'];
  const hasBody = !['GET', 'HEAD', 'OPTIONS'].includes(req.method);
  const r = await worker.fetch(
    new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers, body: hasBody ? Buffer.concat(chunks) : undefined }),
    { ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || '*' },
  );
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(port, () => console.log(`Spellbook proxy on http://localhost:${port}`));
