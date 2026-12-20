import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import generateHandler from './api/generate.js';
import mcpHandler from './api/mcp.js';
import v1GenerateHandler from './api/v1/generate.js';
import v1SpecHandler from './api/v1/spec.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use('/api/generate', express.json({ limit: '7mb' }));
  app.all('/api/generate', async (req, res) => {
    try {
      await generateHandler(req, res);
    } catch (error) {
      if (!res.headersSent) {
        res.status(500).json({
          error: error instanceof Error ? error.message : 'Internal server error.',
        });
      }
    }
  });

  app.all('/api/mcp', async (req, res) => {
    try {
      await mcpHandler(req, res);
    } catch {
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          id: null,
          error: { code: -32603, message: 'Internal server error.' },
        });
      }
    }
  });

  app.all('/api/v1/spec', async (req, res) => {
    try {
      await v1SpecHandler(req, res);
    } catch {
      if (!res.headersSent) {
        res.status(500).json({
          ok: false,
          error: { code: 'INTERNAL_ERROR', message: 'Internal server error.' },
        });
      }
    }
  });

  app.all('/api/v1/generate', async (req, res) => {
    try {
      await v1GenerateHandler(req, res);
    } catch {
      if (!res.headersSent) {
        res.status(500).json({
          ok: false,
          error: { code: 'INTERNAL_ERROR', message: 'Internal server error.' },
        });
      }
    }
  });

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
