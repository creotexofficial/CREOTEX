import mongoose from 'mongoose';
import asyncHandler from '../utils/asyncHandler.js';
import Product from '../models/Product.js';
import StoreSettings from '../models/StoreSettings.js';
import { escapeRegex } from '../utils/escapeRegex.js';

// @desc    Fetch all products with filtering, search & sorting
// @route   GET /api/products
// @access  Public
export const getProducts = asyncHandler(async (req, res) => {
  const {
    category,
    tag,
    search,
    minPrice,
    maxPrice,
    sort,
    featured,
    deal,
    page = 1,
    limit = 100
  } = req.query;

  const query = { isActive: true };

  // Category filter
  if (typeof category === 'string' && category && category !== 'all') {
    query.category = category;
  }

  // Tag filter
  if (typeof tag === 'string' && tag && tag !== 'all') {
    query.tags = { $in: [tag] };
  }

  // Featured or Deal flags
  if (featured === 'true') {
    query.isFeatured = true;
  }
  if (deal === 'true') {
    query.isDeal = true;
  }

  // Price range
  const minVal = minPrice !== undefined ? Number(minPrice) : NaN;
  const maxVal = maxPrice !== undefined ? Number(maxPrice) : NaN;
  if (Number.isFinite(minVal) || Number.isFinite(maxVal)) {
    query.price = {};
    if (Number.isFinite(minVal)) query.price.$gte = minVal;
    if (Number.isFinite(maxVal)) query.price.$lte = maxVal;
  }

  // Search keyword (matches name, shortDesc, sku, or tags)
  if (typeof search === 'string' && search.trim() !== '') {
    const searchRegex = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [
      { name: searchRegex },
      { shortDesc: searchRegex },
      { sku: searchRegex },
      { category: searchRegex },
      { categoryLabel: searchRegex },
      { tags: { $in: [searchRegex] } }
    ];
  }

  // Sorting
  let sortOption = { createdAt: -1 };
  if (sort === 'price-low') {
    sortOption = { price: 1 };
  } else if (sort === 'price-high') {
    sortOption = { price: -1 };
  } else if (sort === 'rating') {
    sortOption = { rating: -1, reviewsCount: -1 };
  } else if (sort === 'featured') {
    sortOption = { isFeatured: -1, rating: -1 };
  }

  const parsedPage = parseInt(page, 10);
  const parsedLimit = parseInt(limit, 10);
  const pageNum = Number.isFinite(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
  const limitNum = Number.isFinite(parsedLimit) && parsedLimit >= 1 ? Math.min(parsedLimit, 200) : 100;
  const skip = (pageNum - 1) * limitNum;

  const total = await Product.countDocuments(query);
  const productsRaw = await Product.find(query)
    .sort(sortOption)
    .skip(skip)
    .limit(limitNum)
    .lean();

  const products = productsRaw.map(p => ({
    ...p,
    id: p.customId || (p._id ? p._id.toString() : '')
  }));

  res.set('Cache-Control', 'public, max-age=0, must-revalidate');
  res.json({
    success: true,
    count: products.length,
    total,
    totalPages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    data: products
  });
});

const findProductByIdentifier = async (id, lean = false) => {
  const queries = [
    ...(mongoose.Types.ObjectId.isValid(id) ? [{ _id: id }] : []),
    { customId: id },
    { sku: String(id || '').toUpperCase() }
  ];
  for (const filter of queries) {
    const q = Product.findOne(filter);
    const doc = await (lean ? q.lean() : q);
    if (doc) return doc;
  }
  return null;
};

// @desc    Fetch single product by ID or customId (e.g. 'fast-001')
// @route   GET /api/products/:id
// @access  Public
export const getProductById = asyncHandler(async (req, res) => {
  const product = await findProductByIdentifier(req.params.id, true);

  if (!product) {
    res.status(404);
    throw new Error('Product not found in catalog');
  }

  product.id = product.customId || (product._id ? product._id.toString() : '');

  res.json({
    success: true,
    data: product
  });
});

// @desc    Create a new product
// @route   POST /api/products
// @access  Private/Admin
export const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    sku,
    category,
    categoryLabel,
    price,
    originalPrice,
    discount,
    stock,
    isBestSeller,
    isFeatured,
    isDeal,
    badge,
    shortDesc,
    specs,
    tags,
    image,
    datasheetSku,
    subCategory,
    colors,
    spoolTypes,
    weights
  } = req.body;

  if (!name || !sku || !category || price === undefined) {
    res.status(400);
    throw new Error('Please provide name, sku, category, and price');
  }

  const customId = req.body.customId || req.body.id || `ctx-${Date.now()}`;
  const normalizedSku = sku.toUpperCase().trim();

  // Check if SKU already exists
  const existingProduct = await Product.findOne({ sku: normalizedSku });
  if (existingProduct) {
    res.status(400);
    throw new Error(`A product with SKU "${normalizedSku}" already exists in catalog.`);
  }

  const product = await Product.create({
    customId,
    name,
    sku: normalizedSku,
    category,
    categoryLabel: categoryLabel || category,
    price: Number(price),
    originalPrice: originalPrice ? Number(originalPrice) : Number(price),
    discount: discount || '',
    stock: Number(stock) || 0,
    rating: req.body.rating ? Number(req.body.rating) : 4.8,
    reviewsCount: req.body.reviewsCount ? Number(req.body.reviewsCount) : 1,
    isBestSeller: Boolean(isBestSeller),
    isFeatured: Boolean(isFeatured),
    isDeal: Boolean(isDeal),
    badge: badge || '',
    shortDesc: shortDesc || '',
    specs: specs || {},
    tags: Array.isArray(tags) ? tags : [],
    image: image || 'default-component',
    datasheetSku: datasheetSku || '',
    subCategory: subCategory || '',
    colors: Array.isArray(colors) ? colors : [],
    spoolTypes: Array.isArray(spoolTypes) ? spoolTypes : ['Filament with Spool', 'Refill'],
    weights: Array.isArray(weights) ? weights : ['1 kg', '3 kg']
  });

  const productObj = product.toObject ? product.toObject() : product;
  productObj.id = product.customId || product._id.toString();

  const storefrontVersion = await StoreSettings.bumpStorefrontVersion().catch(() => null);

  res.status(201).json({
    success: true,
    message: 'Product added successfully to catalog',
    ...(storefrontVersion != null ? { storefrontVersion } : {}),
    data: productObj
  });
});

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private/Admin
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await findProductByIdentifier(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const fieldsToUpdate = [
    'name', 'sku', 'category', 'categoryLabel', 'price', 'originalPrice',
    'discount', 'rating', 'reviewsCount', 'stock', 'isBestSeller',
    'isFeatured', 'isDeal', 'badge', 'shortDesc', 'fullDescription',
    'specs', 'tags', 'image', 'datasheetSku', 'isActive',
    'subCategory', 'colors', 'spoolTypes', 'weights'
  ];

  fieldsToUpdate.forEach((field) => {
    if (req.body[field] !== undefined) {
      if (field === 'sku') {
        product[field] = req.body[field].toUpperCase();
      } else {
        product[field] = req.body[field];
      }
    }
  });

  const updatedProduct = await product.save();
  const storefrontVersion = await StoreSettings.bumpStorefrontVersion().catch(() => null);

  res.json({
    success: true,
    message: 'Product updated successfully',
    ...(storefrontVersion != null ? { storefrontVersion } : {}),
    data: updatedProduct
  });
});

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private/Admin
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await findProductByIdentifier(req.params.id);

  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  await Product.deleteOne({ _id: product._id });
  const storefrontVersion = await StoreSettings.bumpStorefrontVersion().catch(() => null);

  res.json({
    success: true,
    message: 'Product removed from catalog',
    ...(storefrontVersion != null ? { storefrontVersion } : {})
  });
});

// @desc    Delete every product in a filament subcategory
// @route   DELETE /api/products/subcategory/:subCategory
// @access  Private/Admin
export const deleteProductsBySubcategory = asyncHandler(async (req, res) => {
  const result = await Product.deleteMany({
    subCategory: {
      $regex: `^${escapeRegex(req.params.subCategory)}$`,
      $options: 'i'
    }
  });
  const storefrontVersion = await StoreSettings.bumpStorefrontVersion().catch(() => null);

  res.json({
    success: true,
    message: `${result.deletedCount} product(s) removed from subcategory`,
    ...(storefrontVersion != null ? { storefrontVersion } : {})
  });
});

// @desc    Get product categories with counts
// @route   GET /api/products/categories/all
// @access  Public
export const getCategories = asyncHandler(async (req, res) => {
  const categories = await Product.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$category',
        label: { $first: '$categoryLabel' },
        count: { $sum: 1 }
      }
    },
    { $sort: { count: -1 } }
  ]);

  res.json({
    success: true,
    data: categories
  });
});
