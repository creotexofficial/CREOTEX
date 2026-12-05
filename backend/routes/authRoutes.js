import express from 'express';
import {
  registerUser,
  loginUser,
  getUserProfile,
  updateUserProfile,
  getAllUsers,
  getUserById,
  createUserByAdmin,
  updateUser,
  deleteUser
} from '../controllers/authController.js';
import { protect, adminOnly, superAdminOnly } from '../middleware/authMiddleware.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Public routes (rate-limited against brute-force attacks)
router.post('/register', authLimiter, registerUser);
router.post('/login', authLimiter, loginUser);

// User profile routes
router
  .route('/profile')
  .get(protect, getUserProfile)
  .put(protect, updateUserProfile);

// Admin user management routes
router
  .route('/users')
  .get(protect, adminOnly, getAllUsers)
  .post(protect, adminOnly, createUserByAdmin);

router
  .route('/users/:id')
  .get(protect, adminOnly, getUserById)
  .put(protect, adminOnly, updateUser)
  .delete(protect, superAdminOnly, deleteUser);

export default router;
