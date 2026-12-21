const express = require('express');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

// Block direct static access to server/config files
const BLOCKED_PATHS = new Set([
  '/server.js',
  '/package.json',
  '/package-lock.json',
]);

app.use((req, res, next) => {
  const reqPath = req.path.toLowerCase();
  if (BLOCKED_PATHS.has(reqPath) || reqPath.startsWith('/node_modules')) {
    return res.status(404).send('Not Found');
  }
  next();
});

// Serve static portfolio files directly from workspace root
app.use(
  express.static(__dirname, {
    dotfiles: 'ignore',
    index: 'index.html',
    etag: false,
    lastModified: false,
    setHeaders: (res) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    },
  })
);

app.listen(PORT, HOST, () => {
  console.log(`Server running at http://${HOST}:${PORT}`);
});
