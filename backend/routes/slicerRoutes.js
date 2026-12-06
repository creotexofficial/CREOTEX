import express from 'express';
import multer from 'multer';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import { uploadLimiter } from '../middleware/rateLimiter.js';
import { analyzeCadWithOrcaHybrid, getSlicerCapabilities } from '../utils/orcaSlicerEngine.js';

const router = express.Router();

const slicerTempDir = path.join(os.tmpdir(), 'creotex-orca-slicer');
if (!fs.existsSync(slicerTempDir)) {
  fs.mkdirSync(slicerTempDir, { recursive: true });
}

const allowedExtensions = ['.stl', '.3mf', '.step', '.stp', '.obj'];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, slicerTempDir),
  filename: (req, file, cb) => {
    const clean = path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `orca-${Date.now()}-${Math.floor(Math.random() * 100000)}-${clean}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 35 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExtensions.includes(ext)) return cb(null, true);
    return cb(new Error(`Unsupported CAD format for slicer analysis: ${ext}`), false);
  },
});

/**
 * @route   GET /api/slicer/status
 * @desc    Return active OrcaSlicer Hybrid capabilities and supported machine/process presets
 * @access  Public
 */
router.get('/status', (req, res) => {
  res.json({
    success: true,
    ...getSlicerCapabilities(),
  });
});

/**
 * @route   POST /api/slicer/analyze
 * @desc    Analyze .STL/.3MF/.STEP CAD file via Hybrid OrcaSlicer engine (no persistent disk bloat)
 * @access  Public (rate-limited)
 */
router.post('/analyze', uploadLimiter, upload.single('cadFile'), async (req, res) => {
  const tempPath = req.file?.path;
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No CAD file provided for slicer analysis.',
      });
    }

    const rawInfill = Number(req.body.infillPercent);
    const autoOrientRaw = String(req.body.autoOrient ?? 'true').trim().toLowerCase();
    const autoOrient = autoOrientRaw !== 'false' && autoOrientRaw !== '0' && autoOrientRaw !== 'off';

    const params = {
      materialId: req.body.materialId || 'pla-hyper',
      layerHeight: req.body.layerHeight || '0.20',
      nozzleDiameter: Number(req.body.nozzleDiameter) || 0.4,
      wallLoops: Number(req.body.wallLoops) || 3,
      infillPercent: Number.isFinite(rawInfill) ? Math.max(0, Math.min(100, rawInfill)) : 30,
      infillPattern: req.body.infillPattern || 'Gyroid',
      supportMode: req.body.supportMode || 'none',
      autoOrient,
      scalePercent: Number(req.body.scalePercent) || 100,
    };

    const result = await analyzeCadWithOrcaHybrid(tempPath, req.file.originalname, params);

    return res.status(200).json({
      success: true,
      fileName: req.file.originalname,
      analysis: result,
    });
  } catch (error) {
    console.error('[OrcaSlicer Hybrid Analyze Error]:', error.message);
    return res.status(422).json({
      success: false,
      message: error.message || 'Unable to analyze CAD geometry.',
    });
  } finally {
    if (tempPath && fs.existsSync(tempPath)) {
      fs.rmSync(tempPath, { force: true });
    }
  }
});

export default router;
