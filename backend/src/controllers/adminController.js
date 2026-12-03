const prisma = require('../config/prisma');

const VALID_ROLES = new Set(['USER', 'SALES_PERSON', 'ADMIN']);
const VALID_ORDER_STATUSES = new Set([
  'PENDING',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
]);

async function getStats(_req, res, next) {
  try {
    const [
      totalUsers,
      totalProducts,
      totalOrders,
      revenueAgg,
      ordersByStatusRaw,
      recentOrders,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.aggregate({
        where: {
          paymentStatus: 'PAID',
          status: { not: 'CANCELLED' },
        },
        _sum: { totalAmount: true },
      }),
      prisma.order.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true } },
          items: true,
        },
      }),
    ]);

    const ordersByStatus = {};
    for (const row of ordersByStatusRaw) {
      ordersByStatus[row.status] = row._count.status;
    }

    res.json({
      stats: {
        totalSales: Number((revenueAgg._sum.totalAmount || 0).toFixed(2)),
        totalOrders,
        totalProducts,
        totalUsers,
        ordersByStatus,
      },
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
}

async function getAllOrders(_req, res, next) {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: true,
      },
    });
    res.json({ orders });
  } catch (err) {
    next(err);
  }
}

async function updateOrderStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!status || !VALID_ORDER_STATUSES.has(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed: ${Array.from(VALID_ORDER_STATUSES).join(', ')}`,
      });
    }

    const order = await prisma.order.update({
      where: { id: req.params.id },
      data: { status },
      include: {
        user: { select: { id: true, name: true, email: true } },
        items: true,
      },
    });

    res.json({ message: 'Order status updated', order });
  } catch (err) {
    next(err);
  }
}

async function getAllUsers(_req, res, next) {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        _count: {
          select: {
            products: true,
            orders: true,
          },
        },
      },
    });
    res.json({ users });
  } catch (err) {
    next(err);
  }
}

async function updateUserRole(req, res, next) {
  try {
    const { role } = req.body;
    if (!role || !VALID_ROLES.has(role)) {
      return res.status(400).json({
        message: `Invalid role. Allowed: ${Array.from(VALID_ROLES).join(', ')}`,
      });
    }

    if (req.params.id === req.user.id && role !== 'ADMIN') {
      return res.status(400).json({
        message: 'You cannot demote your own Admin account',
      });
    }

    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    res.json({ message: 'User role updated', user });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getStats,
  getAllOrders,
  updateOrderStatus,
  getAllUsers,
  updateUserRole,
};
