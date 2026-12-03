const prisma = require('../config/prisma');

async function getFormattedWishlist(userId) {
  const wishlist = await prisma.wishlist.upsert({
    where: { userId },
    update: {},
    create: { userId },
    include: {
      items: {
        orderBy: { createdAt: 'desc' },
        include: {
          product: {
            include: {
              seller: { select: { id: true, name: true } },
            },
          },
        },
      },
    },
  });

  return {
    items: wishlist.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      addedAt: item.createdAt,
      product: item.product,
    })),
    count: wishlist.items.length,
  };
}

async function getWishlist(req, res, next) {
  try {
    const data = await getFormattedWishlist(req.user.id);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function addToWishlist(req, res, next) {
  try {
    const { productId } = req.params;
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const wishlist = await prisma.wishlist.upsert({
      where: { userId: req.user.id },
      update: {},
      create: { userId: req.user.id },
    });

    await prisma.wishlistItem.upsert({
      where: {
        wishlistId_productId: {
          wishlistId: wishlist.id,
          productId,
        },
      },
      update: {},
      create: {
        wishlistId: wishlist.id,
        productId,
      },
    });

    const data = await getFormattedWishlist(req.user.id);
    res.status(201).json({ message: 'Added to wishlist', ...data });
  } catch (err) {
    next(err);
  }
}

async function removeFromWishlist(req, res, next) {
  try {
    const { productId } = req.params;
    const wishlist = await prisma.wishlist.findUnique({
      where: { userId: req.user.id },
    });

    if (wishlist) {
      await prisma.wishlistItem.deleteMany({
        where: { wishlistId: wishlist.id, productId },
      });
    }

    const data = await getFormattedWishlist(req.user.id);
    res.json({ message: 'Removed from wishlist', ...data });
  } catch (err) {
    next(err);
  }
}

module.exports = { getWishlist, addToWishlist, removeFromWishlist };
