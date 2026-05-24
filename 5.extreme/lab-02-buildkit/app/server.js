const express = require('express');
const os      = require('os');

const app  = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.json({
    message:  'BuildKit demo app',
    hostname: os.hostname(),
    platform: process.platform,
    arch:     process.arch,
    node:     process.version,
    uptime:   Math.floor(process.uptime()),
  });
});

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => console.log(`Server on :${PORT}`));
