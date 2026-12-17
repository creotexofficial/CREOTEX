import mongoose from 'mongoose';
import asyncHandler from '../utils/asyncHandler.js';
import Customer from '../models/Customer.js';
import { escapeRegex } from '../utils/escapeRegex.js';

// @desc    Get all customers with filtering & search
// @route   GET /api/customers
// @access  Private/Admin
export const getAllCustomers = asyncHandler(async (req, res) => {
  const { tier, status, search } = req.query;
  const filter = {};

  if (typeof tier === 'string' && tier && tier !== 'all') {
    filter.tier = tier;
  }

  if (typeof status === 'string' && status && status !== 'all') {
    filter.status = status;
  }

  if (typeof search === 'string' && search.trim() !== '') {
    const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { name: safeRegex },
      { email: safeRegex },
      { phone: safeRegex },
      { city: safeRegex }
    ];
  }

  const customersRaw = await Customer.find(filter).sort({ totalSpent: -1, createdAt: -1 }).lean();

  const customers = customersRaw.map(c => ({
    ...c,
    id: c.customId || (c._id ? c._id.toString() : '')
  }));

  res.json({
    success: true,
    count: customers.length,
    data: customers
  });
});

// @desc    Get single customer by ID
// @route   GET /api/customers/:id
// @access  Private/Admin
export const getCustomerById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid customer ID');
  }

  const customer = await Customer.findById(req.params.id).lean();

  if (!customer) {
    res.status(404);
    throw new Error('Customer not found');
  }

  customer.id = customer.customId || (customer._id ? customer._id.toString() : '');

  res.json({
    success: true,
    data: customer
  });
});

// @desc    Create a new customer
// @route   POST /api/customers
// @access  Private/Admin
export const createCustomer = asyncHandler(async (req, res) => {
  const { name, email, phone, tier, city, address, state, pincode, status } = req.body;

  if (typeof name !== 'string' || typeof email !== 'string' || !name.trim() || !email.trim()) {
    res.status(400);
    throw new Error('Customer name and email are required');
  }

  const cleanEmail = email.trim().toLowerCase();
  const existing = await Customer.findOne({ email: cleanEmail });
  if (existing) {
    res.status(400);
    throw new Error('A customer with this email already exists');
  }

  const customer = await Customer.create({
    name: name.trim(),
    email: cleanEmail,
    phone: phone || '',
    tier: tier || 'Hobbyist',
    city: city || '',
    address: address || '',
    state: state || '',
    pincode: pincode || '',
    status: status || 'Active'
  });

  res.status(201).json({
    success: true,
    message: 'Customer record created successfully',
    data: customer
  });
});

// @desc    Update customer details & status
// @route   PUT /api/customers/:id
// @access  Private/Admin
export const updateCustomer = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    res.status(400);
    throw new Error('Invalid customer ID');
  }

  const customer = await Customer.findById(req.params.id);

  if (!customer) {
    res.status(404);
    throw new Error('Customer not found');
  }

  const fields = ['name', 'email', 'phone', 'tier', 'city', 'state', 'address', 'pincode', 'status', 'totalOrders', 'totalSpent'];
  fields.forEach(f => {
    if (req.body[f] !== undefined) {
      customer[f] = req.body[f];
    }
  });

  const updatedCustomer = await customer.save();

  res.json({
    success: true,
    message: 'Customer updated successfully',
    data: updatedCustomer
  });
});

// @desc    Delete customer
// @route   DELETE /api/customers/:id
// @access  Private/Admin
export const deleteCustomer = asyncHandler(async (req, res) => {
  const identifier = req.params.id;
  let customer;

  if (mongoose.Types.ObjectId.isValid(identifier)) {
    customer = await Customer.findById(identifier);
  }
  if (!customer) {
    customer = await Customer.findOne({ customId: identifier });
  }

  if (!customer) {
    res.status(404);
    throw new Error('Customer not found');
  }

  await Customer.deleteOne({ _id: customer._id });

  res.json({
    success: true,
    message: 'Customer removed successfully'
  });
});
