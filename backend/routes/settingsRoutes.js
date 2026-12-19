import express from 'express';
import { getSettings, getSettingsVersion, updateSettings } from '../controllers/settingsController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/version', getSettingsVersion);

router
  .route('/')
  .get(getSettings)
  .put(protect, adminOnly, updateSettings);

export default router;
