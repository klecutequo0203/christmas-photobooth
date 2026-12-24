import cors from 'cors';
import express from 'express';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCatalogRouter } from './routes/catalog.js';
import { createPrintsRouter } from './routes/prints.js';
import { createPrintStore } from './storage/printStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultDataDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'christmas-photobooth-data')
  : path.resolve(__dirname, '../data');
const defaultStickersDir = path.resolve(__dirname, '../assets/stickers');

export interface AppOptions {
  dataDir?: string;
  stickersDir?: string;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  const dataDir = options.dataDir ?? defaultDataDir;
  const stickersDir = options.stickersDir ?? defaultStickersDir;
  const printStore = createPrintStore(dataDir);

  app.use(cors());
  app.use(express.json({ limit: '20mb' }));

  // Serve extracted transparent Y2K sticker PNGs with CORS so Canvas export never taints
  app.use(
    '/api/assets/stickers',
    express.static(stickersDir, {
      maxAge: '7d',
      immutable: true,
    })
  );

  app.use('/api', createCatalogRouter());
  app.use('/api', createPrintsRouter(printStore));

  return app;
}
