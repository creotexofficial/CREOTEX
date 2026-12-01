import express from 'express';
import {
  validateCoupon,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon
} from '../controllers/couponController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { couponLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/validate', couponLimiter, validateCoupon);

router
  .route('/')
  .get(protect, adminOnly, getAllCoupons)
  .post(protect, adminOnly, createCoupon);

router
  .route('/:id')
  .put(protect, adminOnly, updateCoupon)
  .delete(protect, adminOnly, deleteCoupon);

export default router;
