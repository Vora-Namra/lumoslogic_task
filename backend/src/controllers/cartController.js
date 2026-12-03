const prisma = require('../config/prisma');

async function getFormattedCart(userId) {
  const cart = await prisma.cart.upsert({
    where: { userId },
    update: {},
    create: { userId },
    include: {
      items: {
        orderBy: { product: { name: 'asc' } },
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

  const items = cart.items.map((item) => ({
    id: item.id,
    productId: item.productId,
    quantity: item.quantity,
    lineTotal: Number((item.product.price * item.quantity).toFixed(2)),
    product: item.product,
  }));

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = Number(
    items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
  );

  return { items, itemCount, subtotal };
}

async function getCart(req, res, next) {
  try {
    const data = await getFormattedCart(req.user.id);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

async function addToCart(req, res, next) {
  try {
    const { productId, quantity = 1 } = req.body;
    const qty = parseInt(quantity, 10);

    if (!productId || Number.isNaN(qty) || qty < 1) {
      return res.status(400).json({ message: 'Valid productId and positive quantity are required' });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.stock < 1) {
      return res.status(400).json({ message: 'Product is out of stock' });
    }

    const cart = await prisma.cart.upsert({
      where: { userId: req.user.id },
      update: {},
      create: { userId: req.user.id },
    });

    const existingItem = await prisma.cartItem.findUnique({
      where: { cartId_productId: { cartId: cart.id, productId } },
    });

    const newQuantity = (existingItem ? existingItem.quantity : 0) + qty;
    if (newQuantity > product.stock) {
      return res.status(400).json({
        message: `Only ${product.stock} unit(s) available in stock`,
      });
    }

    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      update: { quantity: newQuantity },
      create: { cartId: cart.id, productId, quantity: qty },
    });

    const data = await getFormattedCart(req.user.id);
    res.status(201).json({ message: 'Added to cart', ...data });
  } catch (err) {
    next(err);
  }
}

async function updateCartItem(req, res, next) {
  try {
    const { productId } = req.params;
    const qty = parseInt(req.body.quantity, 10);

    if (Number.isNaN(qty)) {
      return res.status(400).json({ message: 'Valid quantity is required' });
    }

    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (!cart) {
      return res.status(404).json({ message: 'Cart not found' });
    }

    if (qty <= 0) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id, productId },
      });
      const data = await getFormattedCart(req.user.id);
      return res.json({ message: 'Item removed from cart', ...data });
    }

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (qty > product.stock) {
      return res.status(400).json({
        message: `Only ${product.stock} unit(s) available in stock`,
      });
    }

    await prisma.cartItem.update({
      where: { cartId_productId: { cartId: cart.id, productId } },
      data: { quantity: qty },
    });

    const data = await getFormattedCart(req.user.id);
    res.json({ message: 'Cart updated', ...data });
  } catch (err) {
    next(err);
  }
}

async function removeFromCart(req, res, next) {
  try {
    const { productId } = req.params;
    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });

    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id, productId },
      });
    }

    const data = await getFormattedCart(req.user.id);
    res.json({ message: 'Removed from cart', ...data });
  } catch (err) {
    next(err);
  }
}

async function clearCart(req, res, next) {
  try {
    const cart = await prisma.cart.findUnique({ where: { userId: req.user.id } });
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    }
    res.json({ message: 'Cart cleared', items: [], itemCount: 0, subtotal: 0 });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
};
