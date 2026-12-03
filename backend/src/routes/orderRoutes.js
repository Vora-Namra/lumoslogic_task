const express = require('express');
const {
  createRazorpayOrder,
  verifyPaymentAndCreateOrder,
  getMyOrders,
  getSellerOrders,
} = require('../controllers/orderController');
const { authenticate, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

router.post('/create-razorpay-order', createRazorpayOrder);
router.post('/verify-payment', verifyPaymentAndCreateOrder);
router.get('/my', getMyOrders);
router.get('/seller', authorizeRoles('ADMIN', 'SALES_PERSON'), getSellerOrders);

module.exports = router;
