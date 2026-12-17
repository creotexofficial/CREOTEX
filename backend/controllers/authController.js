import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import asyncHandler from '../utils/asyncHandler.js';
import generateToken from '../utils/generateToken.js';
import User from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const sanitizeUserRecord = (u) => {
  if (!u) return null;
  const obj = typeof u.toObject === 'function' ? u.toObject() : { ...u };
  delete obj.password;
  delete obj.loginAttempts;
  delete obj.lockUntil;
  obj.id = obj._id ? obj._id.toString() : '';
  return obj;
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, phone, city } = req.body;

  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    res.status(400);
    throw new Error('Please provide valid name, email, and password');
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanName || !cleanEmail || !password) {
    res.status(400);
    throw new Error('Please provide name, email, and password');
  }

  if (!EMAIL_REGEX.test(cleanEmail)) {
    res.status(400);
    throw new Error('Please provide a valid email address');
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters long');
  }

  const userExists = await User.findOne({ email: cleanEmail });

  if (userExists) {
    res.status(400);
    throw new Error('A user with this email address already exists');
  }

  // Always enforce 'customer' role on public registration to prevent privilege escalation
  const user = await User.create({
    name: cleanName,
    email: cleanEmail,
    password,
    phone: typeof phone === 'string' ? phone.trim() : '',
    role: 'customer',
    tier: 'Hobbyist',
    city: typeof city === 'string' ? city.trim() : ''
  });

  if (user) {
    res.status(201).json({
      success: true,
      message: 'Account registered successfully',
      data: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tier: user.tier,
        phone: user.phone,
        city: user.city,
        status: user.status,
        token: generateToken(user._id, user.role)
      }
    });
  } else {
    res.status(400);
    throw new Error('Invalid user data received');
  }
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  // Find user including password, loginAttempts, and lockUntil (lean for fast auth)
  const user = await User.findOne({ email: email.trim().toLowerCase() })
    .select('+password +loginAttempts +lockUntil')
    .lean();

  if (!user) {
    res.status(401);
    throw new Error('Invalid email address or password');
  }

  const isAdmin = user.role === 'super_admin' || user.role === 'admin';

  // 1. Check Admin Panel Lockout (Applies strictly to Admin accounts only)
  if (isAdmin && user.lockUntil && new Date(user.lockUntil).getTime() > Date.now()) {
    const remainingMins = Math.ceil((new Date(user.lockUntil).getTime() - Date.now()) / (60 * 1000));
    res.status(429);
    throw new Error(`Admin Panel Lockout: Access is locked due to 10 consecutive failed attempts. Please retry in ${remainingMins} minute(s).`);
  }

  if (user.status === 'Suspended') {
    res.status(403);
    throw new Error('Account has been suspended. Please contact Creotex Support.');
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    // If it's an admin account, enforce 10-attempt 1-hour lockout
    if (isAdmin) {
      const attempts = (user.loginAttempts || 0) + 1;
      if (attempts >= 10) {
        await User.updateOne(
          { _id: user._id },
          { $set: { lockUntil: new Date(Date.now() + 60 * 60 * 1000), loginAttempts: 0 } }
        );
        res.status(429);
        throw new Error('Admin Panel Lockout: 10 failed login attempts reached. Admin panel access is locked for 1 hour.');
      } else {
        await User.updateOne(
          { _id: user._id },
          { $set: { loginAttempts: attempts } }
        );
        const remaining = 10 - attempts;
        res.status(401);
        throw new Error(`Invalid admin credentials. (${remaining} attempts remaining before 1-hour admin panel lockout)`);
      }
    }

    // Normal customer login failed - no lockouts, just standard error
    res.status(401);
    throw new Error('Invalid email address or password');
  }

  // Login successful: update lastLogin & reset admin attempts with fast atomic updateOne
  const now = new Date();
  const loginUpdate = isAdmin
    ? { loginAttempts: 0, lockUntil: null, lastLogin: now }
    : { lastLogin: now };
  await User.updateOne({ _id: user._id }, { $set: loginUpdate });

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      _id: user._id,
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      tier: user.tier,
      phone: user.phone,
      city: user.city,
      status: user.status,
      lastLogin: now,
      token: generateToken(user._id, user.role)
    }
  });
});

// @desc    Get logged in user profile
// @route   GET /api/auth/profile
// @access  Private
export const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (user) {
    res.json({
      success: true,
      data: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        tier: user.tier,
        phone: user.phone,
        city: user.city,
        state: user.state,
        pincode: user.pincode,
        address: user.address,
        status: user.status,
        lastLogin: user.lastLogin
      }
    });
  } else {
    res.status(404);
    throw new Error('User not found');
  }
});

// @desc    Update logged in user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (typeof req.body.name === 'string' && req.body.name.trim()) {
    user.name = req.body.name.trim().slice(0, 100);
  }
  if (typeof req.body.phone === 'string') user.phone = req.body.phone.trim();
  if (typeof req.body.city === 'string') user.city = req.body.city.trim();
  if (typeof req.body.state === 'string') user.state = req.body.state.trim();
  if (typeof req.body.pincode === 'string') user.pincode = req.body.pincode.trim();
  if (typeof req.body.address === 'string') user.address = req.body.address.trim();

  if (req.body.password !== undefined && req.body.password !== '') {
    if (typeof req.body.password !== 'string' || req.body.password.length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters long');
    }
    user.password = req.body.password;
  }

  const updatedUser = await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully',
    data: {
      _id: updatedUser._id,
      id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      tier: updatedUser.tier,
      phone: updatedUser.phone,
      city: updatedUser.city,
      status: updatedUser.status
    }
  });
});

// @desc    Create a new user (Admin)
// @route   POST /api/auth/users
// @access  Private/Admin
export const createUserByAdmin = asyncHandler(async (req, res) => {
  const { name, email, password, phone, city, role, tier, status } = req.body;

  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' || !name.trim() || !email.trim() || password.length < 6) {
    res.status(400);
    throw new Error('Please provide name, email, and password (min 6 characters)');
  }

  const cleanEmail = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(cleanEmail)) {
    res.status(400);
    throw new Error('Please provide a valid email address');
  }

  const userExists = await User.findOne({ email: cleanEmail });
  if (userExists) {
    res.status(400);
    throw new Error('A user with this email address already exists');
  }

  const requestedRole = role || 'customer';
  const allowedRoles = ['super_admin', 'admin', 'staff', 'customer'];
  if (!allowedRoles.includes(requestedRole)) {
    res.status(400);
    throw new Error('Invalid user role');
  }
  if (requestedRole === 'super_admin' && req.user.role !== 'super_admin') {
    res.status(403);
    throw new Error('Only a Super Admin can create a Super Admin account');
  }

  const user = await User.create({
    name: name.trim(),
    email: cleanEmail,
    password,
    phone: typeof phone === 'string' ? phone.trim() : '',
    city: typeof city === 'string' ? city.trim() : '',
    role: requestedRole,
    tier: tier || 'Maker Pro',
    status: status || 'Active'
  });

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: sanitizeUserRecord(user)
  });
});

// @desc    Get all users (Super Admin / Admin)
// @route   GET /api/auth/users
// @access  Private/Admin
export const getAllUsers = asyncHandler(async (req, res) => {
  const usersRaw = await User.find({}).select('-password -loginAttempts -lockUntil').sort({ createdAt: -1 }).lean();
  const users = usersRaw.map(sanitizeUserRecord);
  res.json({
    success: true,
    count: users.length,
    data: users
  });
});

// @desc    Get single user by ID
// @route   GET /api/auth/users/:id
// @access  Private/Admin
export const getUserById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid user ID');
  }

  const user = await User.findById(req.params.id).select('-password -loginAttempts -lockUntil').lean();

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  res.json({
    success: true,
    data: sanitizeUserRecord(user)
  });
});

// @desc    Update user by ID (Super Admin / Admin)
// @route   PUT /api/auth/users/:id
// @access  Private/Admin
export const updateUser = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid user ID');
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  // Prevent non-super_admin users from modifying a super_admin account
  if (user.role === 'super_admin' && req.user.role !== 'super_admin') {
    res.status(403);
    throw new Error('Only a Super Admin can modify a Super Admin account');
  }

  if (req.body.role !== undefined && req.body.role !== user.role) {
    const allowedRoles = ['super_admin', 'admin', 'staff', 'customer'];
    if (req.user.role !== 'super_admin') {
      res.status(403);
      throw new Error('Only a Super Admin can change user roles');
    }
    if (!allowedRoles.includes(req.body.role)) {
      res.status(400);
      throw new Error('Invalid user role');
    }
    if (user._id.toString() === req.user._id.toString()) {
      res.status(400);
      throw new Error('You cannot downgrade your own Super Admin role');
    }
    user.role = req.body.role;
  }

  if (typeof req.body.name === 'string' && req.body.name.trim()) user.name = req.body.name.trim();
  if (typeof req.body.email === 'string' && req.body.email.trim()) {
    const nextEmail = req.body.email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(nextEmail)) {
      res.status(400);
      throw new Error('Please provide a valid email address');
    }
    user.email = nextEmail;
  }
  if (typeof req.body.tier === 'string') user.tier = req.body.tier;
  if (typeof req.body.phone === 'string') user.phone = req.body.phone;
  if (typeof req.body.city === 'string') user.city = req.body.city;
  if (typeof req.body.status === 'string') user.status = req.body.status;

  if (req.body.password !== undefined && req.body.password !== '') {
    if (typeof req.body.password !== 'string' || req.body.password.length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters long');
    }
    user.password = req.body.password;
  }

  const updatedUser = await user.save();

  res.json({
    success: true,
    message: 'User updated successfully',
    data: sanitizeUserRecord(updatedUser)
  });
});

// @desc    Delete user by ID
// @route   DELETE /api/auth/users/:id
// @access  Private/SuperAdmin
export const deleteUser = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid user ID');
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  if (user._id.toString() === req.user._id.toString()) {
    res.status(400);
    throw new Error('You cannot delete your own admin account');
  }

  await User.deleteOne({ _id: user._id });

  res.json({
    success: true,
    message: 'User removed successfully'
  });
});
