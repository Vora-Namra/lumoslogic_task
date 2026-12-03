const prisma = require('../config/prisma');
const { uploadBufferToCloudinary } = require('../middleware/upload');

async function listProducts(req, res, next) {
  try {
    const {
      search,
      category,
      minPrice,
      maxPrice,
      sort = 'newest',
      page = '1',
      limit = '24',
    } = req.query;

    const where = {};

    if (search && search.trim()) {
      const term = search.trim();
      where.OR = [
        { name: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { category: { contains: term, mode: 'insensitive' } },
      ];
    }

    if (category && category !== 'ALL') {
      where.category = { equals: category, mode: 'insensitive' };
    }

    if (minPrice !== undefined && minPrice !== '') {
      const min = Number(minPrice);
      if (!Number.isNaN(min)) {
        where.price = { ...where.price, gte: min };
      }
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number(maxPrice);
      if (!Number.isNaN(max)) {
        where.price = { ...where.price, lte: max };
      }
    }

    let orderBy = { createdAt: 'desc' };
    if (sort === 'price_asc') orderBy = { price: 'asc' };
    if (sort === 'price_desc') orderBy = { price: 'desc' };
    if (sort === 'name_asc') orderBy = { name: 'asc' };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 24));
    const skip = (pageNum - 1) * limitNum;

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip,
        take: limitNum,
        include: {
          seller: { select: { id: true, name: true, email: true, role: true } },
        },
      }),
      prisma.product.count({ where }),
    ]);

    res.json({
      products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getCategories(_req, res, next) {
  try {
    const rows = await prisma.product.findMany({
      distinct: ['category'],
      select: { category: true },
      orderBy: { category: 'asc' },
    });
    res.json({ categories: rows.map((r) => r.category) });
  } catch (err) {
    next(err);
  }
}

async function getMyProducts(req, res, next) {
  try {
    const products = await prisma.product.findMany({
      where: { sellerId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        seller: { select: { id: true, name: true, email: true } },
      },
    });
    res.json({ products });
  } catch (err) {
    next(err);
  }
}

async function getProductById(req, res, next) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: {
        seller: { select: { id: true, name: true, email: true, role: true } },
      },
    });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.json({ product });
  } catch (err) {
    next(err);
  }
}

async function createProduct(req, res, next) {
  try {
    const { name, description, price, category, stock } = req.body;

    if (!name || !name.trim() || !description || !description.trim() || !category || !category.trim()) {
      return res.status(400).json({ message: 'Name, description, and category are required' });
    }

    const parsedPrice = Number(price);
    if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
      return res.status(400).json({ message: 'Price must be a valid positive number' });
    }

    const parsedStock = stock !== undefined && stock !== '' ? parseInt(stock, 10) : 10;
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ message: 'Stock must be a non-negative integer' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Product image file is required for Cloudinary upload' });
    }

    const uploaded = await uploadBufferToCloudinary(req.file.buffer);

    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        description: description.trim(),
        price: parsedPrice,
        category: category.trim(),
        stock: parsedStock,
        imageUrl: uploaded.secure_url,
        sellerId: req.user.id,
      },
      include: {
        seller: { select: { id: true, name: true, email: true } },
      },
    });

    res.status(201).json({ message: 'Product created successfully', product });
  } catch (err) {
    next(err);
  }
}

async function updateProduct(req, res, next) {
  try {
    const existing = await prisma.product.findUnique({
      where: { id: req.params.id },
    });

    if (!existing) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Enforce backend ownership: Admin can edit any; Sales Person only their own.
    if (req.user.role !== 'ADMIN' && existing.sellerId !== req.user.id) {
      return res.status(403).json({
        message: 'Forbidden: you can only edit products you own',
      });
    }

    const { name, description, price, category, stock } = req.body;
    const data = {};

    if (name !== undefined && name.trim()) data.name = name.trim();
    if (description !== undefined && description.trim()) data.description = description.trim();
    if (category !== undefined && category.trim()) data.category = category.trim();

    if (price !== undefined && price !== '') {
      const parsedPrice = Number(price);
      if (Number.isNaN(parsedPrice) || parsedPrice <= 0) {
        return res.status(400).json({ message: 'Price must be a valid positive number' });
      }
      data.price = parsedPrice;
    }

    if (stock !== undefined && stock !== '') {
      const parsedStock = parseInt(stock, 10);
      if (Number.isNaN(parsedStock) || parsedStock < 0) {
        return res.status(400).json({ message: 'Stock must be a non-negative integer' });
      }
      data.stock = parsedStock;
    }

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer);
      data.imageUrl = uploaded.secure_url;
    }

    const product = await prisma.product.update({
      where: { id: req.params.id },
      data,
      include: {
        seller: { select: { id: true, name: true, email: true } },
      },
    });

    res.json({ message: 'Product updated successfully', product });
  } catch (err) {
    next(err);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const existing = await prisma.product.findUnique({
      where: { id: req.params.id },
    });

    if (!existing) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Enforce backend ownership: Admin can delete any; Sales Person only their own.
    if (req.user.role !== 'ADMIN' && existing.sellerId !== req.user.id) {
      return res.status(403).json({
        message: 'Forbidden: you can only delete products you own',
      });
    }

    await prisma.product.delete({ where: { id: req.params.id } });
    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listProducts,
  getCategories,
  getMyProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
