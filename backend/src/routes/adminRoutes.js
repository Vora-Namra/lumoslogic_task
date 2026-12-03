const express = require('express');
const {
  getStats,
  getAllOrders,
  updateOrderStatus,
  getAllUsers,
  updateUserRole,
} = require('../controllers/adminController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, authorizeRoles('ADMIN'));

router.get('/stats', getStats);
router.get('/orders', getAllOrders);
router.patch('/orders/:id/status', updateOrderStatus);
router.get('/users', getAllUsers);
router.patch('/users/:id/role', updateUserRole);

module.exports = router;
