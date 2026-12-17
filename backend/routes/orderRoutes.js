import express from 'express';
import {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  trackOrderPublic,
  updateOrderStatus,
  deleteOrder
} from '../controllers/orderController.js';
import { protect, adminOnly } from '../middleware/authMiddleware.js';
import { orderLimiter, trackLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/', orderLimiter, protect, createOrder);
router.get('/track/:query', trackLimiter, trackOrderPublic);
router.get('/my-orders', protect, getMyOrders);
router.get('/', protect, adminOnly, getAllOrders);

router
  .route('/:id')
  .get(protect, getOrderById)
  .delete(protect, adminOnly, deleteOrder);

router.put('/:id/status', protect, adminOnly, updateOrderStatus);

export default router;
