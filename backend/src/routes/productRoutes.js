const express = require('express');
const {
  listProducts,
  getCategories,
  getMyProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

// Public product endpoints
router.get('/', listProducts);
router.get('/categories', getCategories);

// Protected seller/admin endpoints (must come before /:id)
router.get('/my', authenticate, authorizeRoles('ADMIN', 'SALES_PERSON'), getMyProducts);
router.post(
  '/',
  authenticate,
  authorizeRoles('ADMIN', 'SALES_PERSON'),
  upload.single('image'),
  createProduct
);
router.put(
  '/:id',
  authenticate,
  authorizeRoles('ADMIN', 'SALES_PERSON'),
  upload.single('image'),
  updateProduct
);
router.delete(
  '/:id',
  authenticate,
  authorizeRoles('ADMIN', 'SALES_PERSON'),
  deleteProduct
);

// Public single product endpoint
router.get('/:id', getProductById);

module.exports = router;
