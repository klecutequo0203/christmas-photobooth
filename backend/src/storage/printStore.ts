import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { isValidFrameId } from '../config/frames.js';

export type PaletteId = 'winter-blue' | 'y2k-silver' | 'crimson-pine' | 'warm-gold';
export type ExportSize = 'strip' | 'square' | 'story';

const VALID_PALETTES: readonly PaletteId[] = [
  'winter-blue',
  'y2k-silver',
  'crimson-pine',
  'warm-gold',
];
const VALID_EXPORT_SIZES: readonly ExportSize[] = ['strip', 'square', 'story'];
const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PNG_DATA_URL_PREFIX = 'data:image/png;base64,';
const PNG_MAGIC_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_PNG_BYTES = 15 * 1024 * 1024;

export interface StoredPrintMetadata {
  id: string;
  frameId: string;
  paletteId: PaletteId;
  exportSize: ExportSize;
  caption: string;
  createdAt: string;
  fileName: string;
}

export interface CreatePrintInput {
  imageDataUrl: unknown;
  frameId: unknown;
  paletteId?: unknown;
  exportSize?: unknown;
  caption?: unknown;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export function isValidUuidV4(value: string): boolean {
  return UUID_V4_REGEX.test(value);
}

export function createPrintStore(dataDir: string) {
  const uploadsDir = path.join(dataDir, 'uploads');
  const indexPath = path.join(dataDir, 'prints.json');

  function ensureDirs() {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  function readIndex(): Record<string, StoredPrintMetadata> {
    if (!fs.existsSync(indexPath)) {
      return {};
    }
    try {
      const raw = fs.readFileSync(indexPath, 'utf-8');
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeIndex(index: Record<string, StoredPrintMetadata>) {
    ensureDirs();
    const tmpPath = `${indexPath}.${randomUUID()}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(index, null, 2), 'utf-8');
    fs.renameSync(tmpPath, indexPath);
  }

  function decodeAndValidatePng(imageDataUrl: unknown): Buffer {
    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith(PNG_DATA_URL_PREFIX)) {
      throw new ValidationError('imageDataUrl must be a base64 PNG data URL');
    }

    const base64Part = imageDataUrl.slice(PNG_DATA_URL_PREFIX.length);
    if (!base64Part || base64Part.length < 16) {
      throw new ValidationError('PNG image data is empty or invalid');
    }

    const buffer = Buffer.from(base64Part, 'base64');
    if (buffer.byteLength > MAX_PNG_BYTES) {
      throw new ValidationError('PNG image exceeds 15 MB limit');
    }
    if (buffer.byteLength < 8 || !buffer.subarray(0, 8).equals(PNG_MAGIC_BYTES)) {
      throw new ValidationError('Uploaded payload is not a valid PNG file');
    }
    return buffer;
  }

  function savePrint(input: CreatePrintInput): StoredPrintMetadata {
    const pngBuffer = decodeAndValidatePng(input.imageDataUrl);

    if (typeof input.frameId !== 'string' || !isValidFrameId(input.frameId)) {
      throw new ValidationError('Invalid frameId');
    }

    const paletteId =
      typeof input.paletteId === 'string' ? (input.paletteId as PaletteId) : 'winter-blue';
    if (!VALID_PALETTES.includes(paletteId)) {
      throw new ValidationError('Invalid paletteId');
    }

    const exportSize =
      typeof input.exportSize === 'string' ? (input.exportSize as ExportSize) : 'strip';
    if (!VALID_EXPORT_SIZES.includes(exportSize)) {
      throw new ValidationError('Invalid exportSize');
    }

    const caption =
      typeof input.caption === 'string' ? input.caption.trim().slice(0, 80) : '';

    ensureDirs();
    const id = randomUUID();
    const fileName = `${id}.png`;
    const filePath = path.join(uploadsDir, fileName);

    const tmpFilePath = `${filePath}.tmp`;
    fs.writeFileSync(tmpFilePath, pngBuffer);
    fs.renameSync(tmpFilePath, filePath);

    const record: StoredPrintMetadata = {
      id,
      frameId: input.frameId,
      paletteId,
      exportSize,
      caption,
      createdAt: new Date().toISOString(),
      fileName,
    };

    const index = readIndex();
    index[id] = record;
    writeIndex(index);

    return record;
  }

  function getPrint(id: string): StoredPrintMetadata | null {
    if (!isValidUuidV4(id)) {
      throw new ValidationError('Invalid print ID format');
    }
    const index = readIndex();
    return index[id] ?? null;
  }

  function getImagePath(id: string): string | null {
    const record = getPrint(id);
    if (!record) return null;
    const filePath = path.join(uploadsDir, record.fileName);
    return fs.existsSync(filePath) ? filePath : null;
  }

  return {
    savePrint,
    getPrint,
    getImagePath,
  };
}

export type PrintStore = ReturnType<typeof createPrintStore>;
