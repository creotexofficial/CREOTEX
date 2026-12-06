import bcrypt from 'bcryptjs';
import asyncHandler from '../utils/asyncHandler.js';
import generateToken from '../utils/generateToken.js';
import User from '../models/User.js';

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, phone, city } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Please provide name, email, and password');
  }

  const userExists = await User.findOne({ email: email.toLowerCase() });

  if (userExists) {
    res.status(400);
    throw new Error('A user with this email address already exists');
  }

  // Always enforce 'customer' role on public registration to prevent privilege escalation
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    phone: phone || '',
    role: 'customer',
    tier: 'Hobbyist',
    city: city || ''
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

  if (!email || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  // Find user including password, loginAttempts, and lockUntil (lean for fast auth)
  const user = await User.findOne({ email: email.toLowerCase() })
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

  user.name = req.body.name || user.name;
  user.phone = req.body.phone !== undefined ? req.body.phone : user.phone;
  user.city = req.body.city !== undefined ? req.body.city : user.city;
  user.state = req.body.state !== undefined ? req.body.state : user.state;
  user.pincode = req.body.pincode !== undefined ? req.body.pincode : user.pincode;
  user.address = req.body.address !== undefined ? req.body.address : user.address;

  if (req.body.password) {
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

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Please provide name, email, and password (min 6 characters)');
  }

  const userExists = await User.findOne({ email: String(email).toLowerCase() });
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
    name: String(name).trim(),
    email: String(email).toLowerCase().trim(),
    password,
    phone: phone || '',
    city: city || '',
    role: requestedRole,
    tier: tier || 'Maker Pro',
    status: status || 'Active'
  });

  const userObj = user.toObject();
  delete userObj.password;
  userObj.id = userObj._id ? userObj._id.toString() : '';

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: userObj
  });
});

// @desc    Get all users (Super Admin / Admin)
// @route   GET /api/auth/users
// @access  Private/Admin
export const getAllUsers = asyncHandler(async (req, res) => {
  const usersRaw = await User.find({}).sort({ createdAt: -1 }).lean();
  const users = usersRaw.map(u => ({
    ...u,
    id: u._id ? u._id.toString() : ''
  }));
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
  const user = await User.findById(req.params.id).lean();

  if (!user) {
    res.status(404);
    throw new Error('User not found');
  }

  user.id = user._id ? user._id.toString() : '';

  res.json({
    success: true,
    data: user
  });
});

// @desc    Update user by ID (Super Admin / Admin)
// @route   PUT /api/auth/users/:id
// @access  Private/Admin
export const updateUser = asyncHandler(async (req, res) => {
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

  user.name = req.body.name || user.name;
  user.email = req.body.email ? String(req.body.email).toLowerCase() : user.email;
  user.tier = req.body.tier || user.tier;
  user.phone = req.body.phone !== undefined ? req.body.phone : user.phone;
  user.city = req.body.city !== undefined ? req.body.city : user.city;
  user.status = req.body.status || user.status;

  if (req.body.password) {
    user.password = req.body.password;
  }

  const updatedUser = await user.save();

  res.json({
    success: true,
    message: 'User updated successfully',
    data: updatedUser
  });
});

// @desc    Delete user by ID
// @route   DELETE /api/auth/users/:id
// @access  Private/SuperAdmin
export const deleteUser = asyncHandler(async (req, res) => {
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
