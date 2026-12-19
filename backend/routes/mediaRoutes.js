import express from 'express';
import mongoose from 'mongoose';
import asyncHandler from '../utils/asyncHandler.js';
import MediaAsset from '../models/MediaAsset.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const normalizeHexCode = (raw) => {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
  return /^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(withHash) ? withHash.toUpperCase() : '';
};

const isSafeMediaUrl = (raw) => {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return !/^javascript:/i.test(trimmed);
  }
  return false;
};

const router = express.Router();

// @desc    Get all admin media library assets (lightweight paginated/sorted fetch on demand)
// @route   GET /api/media
// @access  Private/Admin
router.get(
  '/',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    const assets = await MediaAsset.find().sort({ createdAt: -1 }).lean();
    res.json({
      success: true,
      count: assets.length,
      data: assets
    });
  })
);

// @desc    Upload single or batch (10-30+) images to media library
// @route   POST /api/media
// @access  Private/Admin
router.post(
  '/',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    const items = Array.isArray(req.body?.items)
      ? req.body.items
      : (req.body?.url ? [req.body] : []);

    if (items.length === 0) {
      res.status(400);
      throw new Error('No media image items provided');
    }

    const sanitized = items
      .filter((item) => item && isSafeMediaUrl(item.url))
      .map((item) => ({
        name: (item.name || 'Image Asset').toString().trim().slice(0, 120),
        url: item.url.trim(),
        mimeType: item.mimeType || 'image/jpeg',
        width: Number(item.width) || 0,
        height: Number(item.height) || 0,
        sizeBytes: Number(item.sizeBytes) || item.url.length,
        source: item.source || 'Library',
        colorName: (item.colorName || '').toString().trim().slice(0, 80),
        hexCode: normalizeHexCode(item.hexCode || '')
      }));

    if (sanitized.length === 0) {
      res.status(400);
      throw new Error('No valid image URLs provided');
    }

    // Deduplicate by exact URL within this batch and against existing MongoDB records
    const seenUrls = new Set();
    const uniqueBatch = [];
    for (const item of sanitized) {
      if (!seenUrls.has(item.url)) {
        seenUrls.add(item.url);
        uniqueBatch.push(item);
      }
    }

    const existingAssets = await MediaAsset.find({
      url: { $in: uniqueBatch.map((i) => i.url) }
    }).lean();
    const existingByUrl = new Map(existingAssets.map((a) => [a.url, a]));

    const toInsert = uniqueBatch.filter((i) => !existingByUrl.has(i.url));
    const inserted = toInsert.length > 0 ? await MediaAsset.insertMany(toInsert) : [];
    const insertedByUrl = new Map(inserted.map((d) => [d.url, d]));

    const result = uniqueBatch.map((i) => insertedByUrl.get(i.url) || existingByUrl.get(i.url));
    res.status(201).json({
      success: true,
      count: result.length,
      data: result
    });
  })
);

// @desc    Update an existing media asset (e.g. after crop/zoom/cut edit)
// @route   PUT /api/media/:id
// @access  Private/Admin
router.put(
  '/:id',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid media asset ID');
    }
    const asset = await MediaAsset.findById(req.params.id);
    if (!asset) {
      res.status(404);
      throw new Error('Media asset not found');
    }

    if (req.body.name !== undefined) asset.name = String(req.body.name).trim().slice(0, 120);
    if (req.body.colorName !== undefined) asset.colorName = String(req.body.colorName).trim().slice(0, 80);
    if (req.body.hexCode !== undefined) asset.hexCode = normalizeHexCode(String(req.body.hexCode));
    if (req.body.url !== undefined) {
      if (!isSafeMediaUrl(req.body.url)) {
        res.status(400);
        throw new Error('Invalid or unsafe media URL');
      }
      asset.url = req.body.url.trim();
    }
    if (req.body.width !== undefined) asset.width = Number(req.body.width) || asset.width;
    if (req.body.height !== undefined) asset.height = Number(req.body.height) || asset.height;
    if (req.body.sizeBytes !== undefined) asset.sizeBytes = Number(req.body.sizeBytes) || asset.sizeBytes;

    const updated = await asset.save();
    res.json({
      success: true,
      data: updated
    });
  })
);

// @desc    Delete media asset by ID
// @route   DELETE /api/media/:id
// @access  Private/Admin
router.delete(
  '/:id',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      res.status(400);
      throw new Error('Invalid media asset ID');
    }
    const asset = await MediaAsset.findById(req.params.id);
    if (!asset) {
      res.status(404);
      throw new Error('Media asset not found');
    }
    await asset.deleteOne();
    res.json({
      success: true,
      message: 'Media asset deleted'
    });
  })
);

// @desc    Delete any media assets matching a URL
// @route   POST /api/media/delete-by-url
// @access  Private/Admin
router.post(
  '/delete-by-url',
  protect,
  adminOnly,
  asyncHandler(async (req, res) => {
    const { url } = req.body || {};
    if (typeof url !== 'string' || !url.trim()) {
      res.status(400);
      throw new Error('Valid URL is required');
    }
    const result = await MediaAsset.deleteMany({ url: url.trim() });
    res.json({
      success: true,
      deletedCount: result.deletedCount
    });
  })
);

export default router;

