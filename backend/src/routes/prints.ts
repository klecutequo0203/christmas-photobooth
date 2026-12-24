import { Router } from 'express';
import { PrintStore, ValidationError } from '../storage/printStore.js';

export function createPrintsRouter(store: PrintStore): Router {
  const router = Router();

  router.post('/prints', (req, res) => {
    try {
      const record = store.savePrint(req.body ?? {});
      res.status(201).json({
        id: record.id,
        sharePath: `/share/${record.id}`,
        imageUrl: `/api/prints/${record.id}/image`,
        createdAt: record.createdAt,
        frameId: record.frameId,
        paletteId: record.paletteId,
        exportSize: record.exportSize,
        caption: record.caption,
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to save print' });
    }
  });

  router.get('/prints/:id', (req, res) => {
    try {
      const record = store.getPrint(req.params.id);
      if (!record) {
        res.status(404).json({ error: 'Print not found' });
        return;
      }
      res.json({
        id: record.id,
        sharePath: `/share/${record.id}`,
        imageUrl: `/api/prints/${record.id}/image`,
        createdAt: record.createdAt,
        frameId: record.frameId,
        paletteId: record.paletteId,
        exportSize: record.exportSize,
        caption: record.caption,
      });
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to load print' });
    }
  });

  router.get('/prints/:id/image', (req, res) => {
    try {
      const imagePath = store.getImagePath(req.params.id);
      if (!imagePath) {
        res.status(404).json({ error: 'Print image not found' });
        return;
      }
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      if (req.query.download === '1') {
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="winter-photobooth-${req.params.id.slice(0, 8)}.png"`
        );
      }
      res.sendFile(imagePath);
    } catch (error) {
      if (error instanceof ValidationError) {
        res.status(400).json({ error: error.message });
        return;
      }
      res.status(500).json({ error: 'Failed to stream print image' });
    }
  });

  return router;
}
