const crypto = require('crypto');
const prisma = require('../config/prisma');
const razorpay = require('../config/razorpay');

async function createRazorpayOrder(req, res, next) {
  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: req.user.id },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty' });
    }

    for (const item of cart.items) {
      if (item.product.stock < item.quantity) {
        return res.status(400).json({
          message: `Insufficient stock for "${item.product.name}". Available: ${item.product.stock}`,
        });
      }
    }

    const totalAmount = Number(
      cart.items
        .reduce((sum, item) => sum + item.product.price * item.quantity, 0)
        .toFixed(2)
    );

    const amountInPaise = Math.round(totalAmount * 100);
    if (amountInPaise < 100) {
      return res.status(400).json({ message: 'Order total must be at least ₹1.00' });
    }

    const rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: `rcpt_${req.user.id.slice(0, 8)}_${Date.now()}`,
      notes: {
        userId: req.user.id,
        userEmail: req.user.email,
      },
    });

    res.json({
      razorpayOrderId: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      totalAmount,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    next(err);
  }
}

async function verifyPaymentAndCreateOrder(req, res, next) {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      shippingAddress,
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        message: 'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required',
      });
    }

    if (!shippingAddress || !shippingAddress.trim()) {
      return res.status(400).json({ message: 'Shipping address is required' });
    }

    // Verify Razorpay HMAC-SHA256 signature on the backend
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature, 'utf8');
    const receivedBuf = Buffer.from(String(razorpay_signature), 'utf8');

    if (
      expectedBuf.length !== receivedBuf.length ||
      !crypto.timingSafeEqual(expectedBuf, receivedBuf)
    ) {
      return res.status(400).json({
        message: 'Payment signature verification failed. Order rejected.',
      });
    }

    // Idempotency check if this Razorpay order was already processed
    const existingOrder = await prisma.order.findUnique({
      where: { razorpayOrderId: razorpay_order_id },
      include: { items: true },
    });

    if (existingOrder) {
      return res.json({
        message: 'Order already verified',
        order: existingOrder,
      });
    }

    const order = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId: req.user.id },
        include: {
          items: {
            include: { product: true },
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        const err = new Error('Cart is empty');
        err.statusCode = 400;
        throw err;
      }

      // Atomically validate and decrement stock for each item
      for (const item of cart.items) {
        const updated = await tx.product.updateMany({
          where: {
            id: item.productId,
            stock: { gte: item.quantity },
          },
          data: {
            stock: { decrement: item.quantity },
          },
        });

        if (updated.count === 0) {
          const err = new Error(
            `Insufficient stock for "${item.product.name}". Please update your cart.`
          );
          err.statusCode = 400;
          throw err;
        }
      }

      const totalAmount = Number(
        cart.items
          .reduce((sum, item) => sum + item.product.price * item.quantity, 0)
          .toFixed(2)
      );

      const createdOrder = await tx.order.create({
        data: {
          userId: req.user.id,
          totalAmount,
          status: 'PROCESSING',
          paymentStatus: 'PAID',
          razorpayOrderId: razorpay_order_id,
          razorpayPaymentId: razorpay_payment_id,
          razorpaySignature: razorpay_signature,
          shippingAddress: shippingAddress.trim(),
          items: {
            create: cart.items.map((item) => ({
              productId: item.productId,
              sellerId: item.product.sellerId,
              productName: item.product.name,
              productImage: item.product.imageUrl,
              priceAtPurchase: item.product.price,
              quantity: item.quantity,
            })),
          },
        },
        include: { items: true },
      });

      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      return createdOrder;
    });

    res.status(201).json({
      message: 'Payment verified and order placed successfully',
      order,
    });
  } catch (err) {
    next(err);
  }
}

async function getMyOrders(req, res, next) {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });

    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

async function getSellerOrders(req, res, next) {
  try {
    const orders = await prisma.order.findMany({
      where: {
        items: {
          some: { sellerId: req.user.id },
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: {
          where: { sellerId: req.user.id },
        },
      },
    });

    const formatted = orders.map((order) => {
      const sellerSubtotal = Number(
        order.items
          .reduce((sum, item) => sum + item.priceAtPurchase * item.quantity, 0)
          .toFixed(2)
      );
      return {
        ...order,
        sellerSubtotal,
      };
    });

    res.json({ orders: formatted });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createRazorpayOrder,
  verifyPaymentAndCreateOrder,
  getMyOrders,
  getSellerOrders,
};
