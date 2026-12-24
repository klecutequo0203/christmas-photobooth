import { Router } from 'express';
import { FRAMES } from '../config/frames.js';
import { STICKERS } from '../config/stickers.js';

export function createCatalogRouter(): Router {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'christmas-photobooth-backend' });
  });

  router.get('/frames', (_req, res) => {
    res.json({ frames: FRAMES });
  });

  router.get('/stickers', (_req, res) => {
    res.json({ stickers: STICKERS });
  });

  return router;
}
