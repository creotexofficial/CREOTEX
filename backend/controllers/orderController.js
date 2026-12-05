import mongoose from 'mongoose';
import asyncHandler from '../utils/asyncHandler.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import Coupon from '../models/Coupon.js';
import StoreSettings from '../models/StoreSettings.js';
import { escapeRegex } from '../utils/escapeRegex.js';

// @desc    Create a new order
// @route   POST /api/orders
// @access  Public / Private (supports guests and authenticated users)
export const createOrder = asyncHandler(async (req, res) => {
  const {
    customer,
    items,
    couponApplied,
    paymentMethod
  } = req.body;

  if (!Array.isArray(items) || items.length === 0) {
    res.status(400);
    throw new Error('Order must contain at least one item');
  }

  if (!customer || !customer.name || !customer.email || !customer.phone || !customer.address) {
    res.status(400);
    throw new Error('Customer information (name, email, phone, address, pincode) is required');
  }

  // Load StoreSettings once for filament option multipliers, shipping & tax
  const settings = await StoreSettings.findOne().lean();
  const fSec = settings?.filamentSectionSettings || {};

  // Recompute item unit prices & subtotal server-side to prevent price/total tampering
  const verifiedItems = [];
  let computedSubtotal = 0;
  const stockUpdates = [];

  for (const rawItem of items) {
    const qty = parseInt(rawItem?.quantity, 10);
    if (!Number.isFinite(qty) || qty < 1 || qty > 1000) {
      res.status(400);
      throw new Error('Invalid item quantity in order');
    }

    const lookupConditions = [];
    if (rawItem.id) lookupConditions.push({ customId: String(rawItem.id) });
    if (rawItem.sku) lookupConditions.push({ sku: String(rawItem.sku).toUpperCase() });
    if (rawItem.product && mongoose.Types.ObjectId.isValid(rawItem.product)) {
      lookupConditions.push({ _id: rawItem.product });
    }

    const dbProduct = lookupConditions.length > 0
      ? await Product.findOne({ $or: lookupConditions }).lean()
      : null;

    let unitPrice = 0;
    let resolvedName = rawItem.name || 'Item';
    let resolvedSku = rawItem.sku || '';
    let resolvedImage = rawItem.image || '';
    let resolvedProductId = dbProduct?._id;

    if (dbProduct) {
      unitPrice = Number(dbProduct.price) || 0;
      if (dbProduct.category === 'filaments' && rawItem.customConfig) {
        const chosenType = rawItem.customConfig.type;
        const chosenWeight = rawItem.customConfig.weight;
        const matchedCustomType = Array.isArray(fSec.customTypeOptions)
          ? fSec.customTypeOptions.find((t) => t?.label === chosenType && t?.enabled !== false)
          : null;
        if (matchedCustomType && Number(matchedCustomType.multiplier) > 0) {
          unitPrice = Math.round(unitPrice * Number(matchedCustomType.multiplier));
        } else if (chosenType === 'Refill') {
          unitPrice = Math.round(unitPrice * 0.9);
        }

        const matchedWeight = Array.isArray(fSec.netWeightOptions)
          ? fSec.netWeightOptions.find((w) => w?.label === chosenWeight && w?.enabled !== false)
          : null;
        if (matchedWeight && Number(matchedWeight.multiplier) > 0) {
          unitPrice = Math.round(unitPrice * Number(matchedWeight.multiplier));
        } else if (chosenWeight === '3 kg') {
          unitPrice = Math.round(unitPrice * 2.7);
        }
      }
      resolvedName = dbProduct.name || resolvedName;
      resolvedSku = dbProduct.sku || resolvedSku;
      resolvedImage = rawItem.image || dbProduct.image || resolvedImage;
      stockUpdates.push({ productId: dbProduct._id, qty });
    } else if (rawItem.customConfig && (String(rawItem.id || '').startsWith('custom-3d-') || rawItem.customConfig.fileName)) {
      const customUnit = Number(rawItem.customConfig.customPrice ?? rawItem.price);
      if (!Number.isFinite(customUnit) || customUnit < 49) {
        res.status(400);
        throw new Error('Invalid custom 3D print item pricing');
      }
      unitPrice = Math.round(customUnit);
    } else {
      res.status(400);
      throw new Error(`Product not found in catalog: ${rawItem.name || rawItem.id || 'unknown'}`);
    }

    computedSubtotal += unitPrice * qty;
    verifiedItems.push({
      ...(resolvedProductId ? { product: resolvedProductId } : {}),
      id: rawItem.id ? String(rawItem.id) : (dbProduct?.customId || ''),
      name: resolvedName,
      price: unitPrice,
      quantity: qty,
      sku: resolvedSku,
      image: resolvedImage,
      customConfig: rawItem.customConfig || null
    });
  }

  // Recompute coupon discount server-side if coupon code supplied
  let computedDiscount = 0;
  let validatedCouponCode = null;
  if (couponApplied && typeof couponApplied === 'string' && couponApplied.trim()) {
    const coupon = await Coupon.findOne({
      code: couponApplied.trim().toUpperCase(),
      isActive: true
    });

    const notExpired = !coupon?.expiryDate || new Date(coupon.expiryDate) >= new Date();
    const withinLimit = !coupon?.usageLimit || coupon.usedCount < coupon.usageLimit;
    const meetsMin = !coupon?.minOrderValue || computedSubtotal >= coupon.minOrderValue;

    if (coupon && notExpired && withinLimit && meetsMin) {
      if (coupon.discountType === 'percentage') {
        computedDiscount = Math.round((computedSubtotal * coupon.discountValue) / 100);
        if (coupon.maxDiscount && computedDiscount > coupon.maxDiscount) {
          computedDiscount = coupon.maxDiscount;
        }
      } else {
        computedDiscount = coupon.discountValue;
      }
      computedDiscount = Math.min(Math.max(0, computedDiscount), computedSubtotal);
      validatedCouponCode = coupon.code;
      await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: 1 } });
    }
  }

  // Recompute shipping, totalAmount, and GST breakdown from StoreSettings
  const freeThreshold = settings?.freeShippingThreshold ?? 999;
  const stdShipping = settings?.standardShippingCost ?? 79;
  const gstRateVal = (settings?.gstRate ?? 18) / 100;

  const computedShipping = (computedSubtotal === 0 || computedSubtotal >= freeThreshold) ? 0 : stdShipping;
  const computedTotal = Math.max(0, computedSubtotal - computedDiscount + computedShipping);
  const basePrice = Math.round(computedTotal / (1 + gstRateVal));
  const computedTax = computedTotal - basePrice;

  // Never trust client paymentStatus; all new unverified checkouts start as Pending
  const pmLower = String(paymentMethod || '').toLowerCase();
  const isCod = pmLower.includes('cash on delivery') || pmLower.includes('cod');
  const safePaymentMethod = paymentMethod || (isCod ? 'Cash on Delivery' : 'UPI (Google Pay)');

  // Create Order in DB
  const order = new Order({
    user: req.user ? req.user._id : null,
    customer,
    items: verifiedItems,
    subtotal: computedSubtotal,
    discount: computedDiscount,
    shipping: computedShipping,
    tax: computedTax,
    totalAmount: computedTotal,
    couponApplied: validatedCouponCode,
    paymentMethod: safePaymentMethod,
    paymentStatus: 'Pending',
    orderStatus: 'Processing',
    timeline: [
      {
        status: 'Order Placed',
        note: `Order received via ${safePaymentMethod}`
      }
    ]
  });

  const createdOrder = await order.save();

  // Deduct product stock & increment sales asynchronously using verified items/totals
  try {
    for (const sUpdate of stockUpdates) {
      await Product.findOneAndUpdate(
        { _id: sUpdate.productId, stock: { $gte: sUpdate.qty } },
        { $inc: { stock: -sUpdate.qty } }
      );
    }

    // Update or create Customer CRM entry
    if (customer.email) {
      await Customer.findOneAndUpdate(
        { email: String(customer.email).toLowerCase() },
        {
          $set: {
            name: customer.name,
            phone: customer.phone,
            city: customer.city || '',
            address: customer.address,
            pincode: customer.pincode
          },
          $inc: {
            totalOrders: 1,
            totalSpent: Math.round(computedTotal)
          }
        },
        { upsert: true, new: true }
      );
    }
  } catch (err) {
    console.error('Non-critical inventory/customer update warning:', err.message);
  }

  res.status(201).json({
    success: true,
    message: 'Order created successfully',
    data: createdOrder
  });
});

// @desc    Get logged in user orders
// @route   GET /api/orders/my-orders
// @access  Private
export const getMyOrders = asyncHandler(async (req, res) => {
  const ordersRaw = await Order.find({
    $or: [
      { user: req.user._id },
      { 'customer.email': req.user.email.toLowerCase() }
    ]
  }).sort({ createdAt: -1 }).lean();

  const orders = ordersRaw.map(o => ({
    ...o,
    id: o.orderId || (o._id ? o._id.toString() : '')
  }));

  res.json({
    success: true,
    count: orders.length,
    data: orders
  });
});

// @desc    Get all orders (Admin)
// @route   GET /api/orders
// @access  Private/Admin
export const getAllOrders = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};

  if (status && status !== 'all') {
    filter.orderStatus = status;
  }

  if (search && search.trim() !== '') {
    const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { orderId: safeRegex },
      { 'customer.name': safeRegex },
      { 'customer.email': safeRegex },
      { trackingNumber: safeRegex }
    ];
  }

  const ordersRaw = await Order.find(filter).sort({ createdAt: -1 }).lean();

  const orders = ordersRaw.map(o => ({
    ...o,
    id: o.orderId || (o._id ? o._id.toString() : '')
  }));

  res.json({
    success: true,
    count: orders.length,
    data: orders
  });
});

// @desc    Get order by ID or orderId (e.g. 'ORD-9482')
// @route   GET /api/orders/:id
// @access  Private (Admin or Order Owner)
export const getOrderById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  let order;
  if (mongoose.Types.ObjectId.isValid(id)) {
    order = await Order.findById(id).lean();
  }

  if (!order) {
    order = await Order.findOne({ orderId: id.toUpperCase() }).lean();
  }

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  const isPrivileged = ['super_admin', 'admin', 'staff'].includes(req.user?.role);
  const ownsByUserId = order.user && req.user?._id && order.user.toString() === req.user._id.toString();
  const ownsByEmail =
    order.customer?.email &&
    req.user?.email &&
    order.customer.email.toLowerCase() === req.user.email.toLowerCase();

  if (!isPrivileged && !ownsByUserId && !ownsByEmail) {
    res.status(403);
    throw new Error('Not authorized to access this order');
  }

  order.id = order.orderId || (order._id ? order._id.toString() : '');

  res.json({
    success: true,
    data: order
  });
});

// @desc    Update order status, shipping & tracking
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { orderStatus, trackingNumber, trackingCarrier, note, paymentStatus } = req.body;

  let order;
  if (mongoose.Types.ObjectId.isValid(id)) {
    order = await Order.findById(id);
  }
  if (!order) {
    order = await Order.findOne({ orderId: id.toUpperCase() });
  }

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  if (orderStatus) order.orderStatus = orderStatus;
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  if (trackingCarrier !== undefined) order.trackingCarrier = trackingCarrier;
  if (paymentStatus !== undefined) order.paymentStatus = paymentStatus;

  if (orderStatus || note) {
    order.timeline.push({
      status: orderStatus || order.orderStatus,
      timestamp: new Date(),
      note: note || `Status updated to ${orderStatus}`
    });
  }

  const updatedOrder = await order.save();

  res.json({
    success: true,
    message: 'Order status updated successfully',
    data: updatedOrder
  });
});

// @desc    Delete order
// @route   DELETE /api/orders/:id
// @access  Private/Admin
export const deleteOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;

  let order;
  if (mongoose.Types.ObjectId.isValid(id)) {
    order = await Order.findById(id);
  }
  if (!order) {
    order = await Order.findOne({ orderId: id.toUpperCase() });
  }

  if (!order) {
    res.status(404);
    throw new Error('Order not found');
  }

  await Order.deleteOne({ _id: order._id });

  res.json({
    success: true,
    message: 'Order deleted successfully'
  });
});
