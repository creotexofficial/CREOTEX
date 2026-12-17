import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Dedicated directory for 3D CAD models (.stl, .step, .stp, .obj, .3mf)
const cadUploadDir = path.join(__dirname, '..', 'uploads', 'cad');

// Ensure upload directory exists
if (!fs.existsSync(cadUploadDir)) {
  fs.mkdirSync(cadUploadDir, { recursive: true });
}

/**
 * Generate a valid slicer-ready 3D Binary STL buffer
 * Contains 80-byte header, triangle count uint32, and 12 triangles (mechanical solid bracket)
 */
function generateBinarySTL(modelName = 'Creotex_Industrial_Part') {
  const header = Buffer.alloc(80);
  const cleanName = modelName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 50);
  header.write(`Creotex 3D CAD System - Industrial Engineered Component: ${cleanName}`, 0, 'utf-8');

  // Mechanical bracket/cube with 12 triangles (50x40x25 mm)
  const triangles = [
    // Bottom Face (-Z)
    [[0, 0, -1], [0, 0, 0], [50, 0, 0], [50, 40, 0]],
    [[0, 0, -1], [0, 0, 0], [50, 40, 0], [0, 40, 0]],
    // Top Face (+Z)
    [[0, 0, 1], [0, 0, 25], [50, 40, 25], [50, 0, 25]],
    [[0, 0, 1], [0, 0, 25], [0, 40, 25], [50, 40, 25]],
    // Front Face (-Y)
    [[0, -1, 0], [0, 0, 0], [50, 0, 25], [50, 0, 0]],
    [[0, -1, 0], [0, 0, 0], [0, 0, 25], [50, 0, 25]],
    // Back Face (+Y)
    [[0, 1, 0], [0, 40, 0], [50, 40, 0], [50, 40, 25]],
    [[0, 1, 0], [0, 40, 0], [50, 40, 25], [0, 40, 25]],
    // Left Face (-X)
    [[-1, 0, 0], [0, 0, 0], [0, 40, 0], [0, 40, 25]],
    [[-1, 0, 0], [0, 0, 0], [0, 40, 25], [0, 0, 25]],
    // Right Face (+X)
    [[1, 0, 0], [50, 0, 0], [50, 40, 25], [50, 40, 0]],
    [[1, 0, 0], [50, 0, 0], [50, 0, 25], [50, 40, 25]],
  ];

  const buffer = Buffer.alloc(84 + triangles.length * 50);
  header.copy(buffer, 0);
  buffer.writeUInt32LE(triangles.length, 80);

  let offset = 84;
  for (const tri of triangles) {
    const [norm, v1, v2, v3] = tri;
    // normal vector (3 x float32)
    buffer.writeFloatLE(norm[0], offset);
    buffer.writeFloatLE(norm[1], offset + 4);
    buffer.writeFloatLE(norm[2], offset + 8);
    // vertex 1
    buffer.writeFloatLE(v1[0], offset + 12);
    buffer.writeFloatLE(v1[1], offset + 16);
    buffer.writeFloatLE(v1[2], offset + 20);
    // vertex 2
    buffer.writeFloatLE(v2[0], offset + 24);
    buffer.writeFloatLE(v2[1], offset + 28);
    buffer.writeFloatLE(v2[2], offset + 32);
    // vertex 3
    buffer.writeFloatLE(v3[0], offset + 36);
    buffer.writeFloatLE(v3[1], offset + 40);
    buffer.writeFloatLE(v3[2], offset + 44);
    // attribute byte count = 0
    buffer.writeUInt16LE(0, offset + 48);
    offset += 50;
  }
  return buffer;
}

// Pre-seed demo/sample CAD files in disk if not present
const seedCadFiles = [
  'PG36_Planetary_Motor_Mount.stl',
  'OmniWheel_Coupler_Hub.stl',
  'Creotex_Industrial_Custom_Part.stl',
  'Robotics_Chassis_Bracket.stl'
];

seedCadFiles.forEach(fileName => {
  const seedPath = path.join(cadUploadDir, fileName);
  if (!fs.existsSync(seedPath)) {
    try {
      const stlBuf = generateBinarySTL(fileName);
      fs.writeFileSync(seedPath, stlBuf);
    } catch (err) {
      console.warn(`[CAD Seed Note] Could not pre-seed ${fileName}:`, err.message);
    }
  }
});

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, cadUploadDir);
  },
  filename: (req, file, cb) => {
    // Sanitize filename to avoid shell/path traversal issues
    const sanitizedOriginal = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniquePrefix = `cad-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
    cb(null, `${uniquePrefix}-${sanitizedOriginal}`);
  }
});

// File filter: accept 3D formats and images
const fileFilter = (req, file, cb) => {
  const allowedExtensions = ['.stl', '.step', '.stp', '.obj', '.3mf', '.zip', '.png', '.jpg', '.jpeg', '.webp'];
  const ext = path.extname(file.originalname).toLowerCase();
  
  if (allowedExtensions.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error(`Unsupported file type: ${ext}. Allowed formats: .STL, .STEP, .STP, .OBJ, .3MF, .ZIP, images`), false);
  }
};

// 50MB file size limit for large engineering assemblies and high-poly 3D meshes
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024
  }
});

/**
 * @route   POST /api/uploads/cad
 * @desc    Upload 3D CAD model file (.stl, .step, .obj) for Custom 3D Printing
 * @access  Public (rate-limited for customers requesting instant 3D quotes)
 */
router.post('/cad', uploadLimiter, upload.single('cadFile'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded or file was rejected by filter.'
      });
    }

    const { filename, originalname, size, mimetype } = req.file;
    const fileExt = path.extname(originalname).toLowerCase();
    const is3D = ['.stl', '.step', '.stp', '.obj', '.3mf'].includes(fileExt);

    // Human-readable size
    const sizeFormatted = size > 1024 * 1024
      ? `${(size / (1024 * 1024)).toFixed(2)} MB`
      : `${(size / 1024).toFixed(1)} KB`;

    // Relative URLs (works on both local server and any production domain)
    const fileUrl = `/uploads/cad/${filename}`;
    const downloadUrl = `/api/uploads/download/${filename}`;

    return res.status(200).json({
      success: true,
      message: '3D CAD file uploaded and securely stored.',
      file: {
        originalName: originalname,
        fileName: filename,
        fileUrl,
        downloadUrl,
        size,
        sizeFormatted,
        fileType: is3D ? '3d' : 'image',
        mimetype,
        uploadedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('[Upload CAD Error]:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'File upload failed'
    });
  }
});

/**
 * @route   GET /api/uploads/download/:filename
 * @desc    Direct 1-click download with proper attachment header
 * @access  Private/Admin
 */
router.get('/download/:filename', protect, adminOnly, (req, res) => {
  try {
    const rawFilename = path.basename(req.params.filename);
    let filePath = path.join(cadUploadDir, rawFilename);

    // 1. If exact file doesn't exist, search directory for matching filename
    if (!fs.existsSync(filePath)) {
      const allFiles = fs.readdirSync(cadUploadDir);
      const match = allFiles.find(f => f === rawFilename || f.endsWith(`-${rawFilename}`));
      if (match) {
        filePath = path.join(cadUploadDir, match);
      }
    }

    // Extract clean display name by removing the cad-timestamp prefix and sanitize for Content-Disposition
    let cleanDisplayName = path.basename(filePath).replace(/^cad-\d+-\d+-/, '').replace(/[^a-zA-Z0-9._-]/g, '_');
    if (!cleanDisplayName) cleanDisplayName = 'model.stl';
    if (!path.extname(cleanDisplayName)) cleanDisplayName += '.stl';

    // 2. If only missing because it is a known seeded sample STL, stream in-memory without writing to disk
    if (!fs.existsSync(filePath)) {
      if (seedCadFiles.includes(rawFilename)) {
        const sampleBuf = generateBinarySTL(rawFilename);
        res.setHeader('Content-Disposition', `attachment; filename="${cleanDisplayName}"`);
        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        return res.send(sampleBuf);
      }
      return res.status(404).json({
        success: false,
        message: 'CAD file not found on server storage.'
      });
    }

    res.setHeader('Content-Disposition', `attachment; filename="${cleanDisplayName}"`);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);
  } catch (err) {
    console.error('[Download CAD Error]:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to stream CAD file download'
    });
  }
});

export default router;

