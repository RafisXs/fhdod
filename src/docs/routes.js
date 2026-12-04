const path = require('node:path');
const spec = require('./openapi');

module.exports = app => {
  app.get('/openapi.json', (req, res) => res.json(spec));
  app.get(['/api-docs', '/api-docs/'], (req, res) => res.sendFile(path.join(__dirname, 'ui.html')));
  app.get('/api-docs/init.js', (req, res) => res.sendFile(path.join(__dirname, 'init.js')));
  const assets = require('swagger-ui-dist').getAbsoluteFSPath();
  for (const name of ['swagger-ui.css', 'swagger-ui-bundle.js']) {
    app.get('/api-docs/assets/' + name, (req, res) => res.sendFile(path.join(assets, name)));
  }
};
