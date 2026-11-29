// Optional Passenger entry for an additional hostname sharing the same service.
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const target = process.env.ATELIER_COMPANION_SERVER;
if (!target || !path.isAbsolute(target)) {
  throw new Error('Set ATELIER_COMPANION_SERVER to the absolute path of the shared hosting/server.mjs.');
}

import(pathToFileURL(target).href).then(({createServer}) => {
  const server = createServer({proxyMode: 'apache'});
  server.listen(process.env.PORT || 3000, process.env.HOST || '127.0.0.1');
}).catch(() => {
  console.error('Atelier companion hostname adapter could not start.');
  process.exitCode = 1;
});
