# Implementation Report — LumosKart Role-Based E-Commerce Platform

## 1. Completed Features

| Module | Status | Description |
| --- | --- | --- |
| **Database Schema & Seeding** | Completed | PostgreSQL relational schema via Prisma (`User`, `Product`, `Cart`, `CartItem`, `Wishlist`, `WishlistItem`, `Order`, `OrderItem`) with cascade/snapshot integrity and idempotent seed script. |
| **Authentication & RBAC** | Completed | Registration, login, JWT verification (`authenticate`), and role guards (`authorizeRoles`) enforced on all protected backend routes. |
| **Product CRUD & Cloudinary** | Completed | Public search/filter/sort endpoints; protected create/update/delete with seller ownership validation; direct memory-buffer upload to Cloudinary. |
| **Wishlist & Cart** | Completed | Persistent wishlist toggle and cart management with quantity controls, stock validation, and live header count badges. |
| **Razorpay Test Checkout** | Completed | Server-side order creation from DB cart prices, HMAC-SHA256 signature verification, atomic stock decrement, order creation, and cart clearing. |
| **Role Dashboards & Orders** | Completed | Customer Order History (`/orders`), Sales Person Seller Studio (`/seller`), and Admin Control Center (`/admin` for stats, users/roles, orders, and all products). |
| **Git Workflow & Deploy Config** | Completed | Incremental milestone commits on `main`, dedicated `feature/role-dashboards` branch for PR merge, `render.yaml`, and `vercel.json`. |

---

## 2. How Each Feature Was Implemented

### Authentication & Role-Based Access Control (RBAC)
- Passwords are hashed using `bcryptjs` (`10` salt rounds) before storing in PostgreSQL `User.passwordHash`.
- Public signup (`POST /api/auth/register`) explicitly sets `role: 'USER'`, ignoring any client-supplied role field.
- On every protected request, `authenticate` verifies the Bearer JWT and re-fetches the user from PostgreSQL so any role updates made by an Admin apply immediately without waiting for token expiry.
- `authorizeRoles(...roles)` returns HTTP `403 Forbidden` when an unauthorized role calls a restricted endpoint (e.g., `USER` calling `POST /api/products` or `SALES_PERSON` calling `/api/admin/*`).

### Product CRUD & Cloudinary Image Uploads
- `multer` is configured with `multer.memoryStorage()`, a 5MB file size limit, and MIME type filtering (`jpeg`, `png`, `webp`, `gif`).
- `uploadBufferToCloudinary` streams the in-memory `req.file.buffer` directly to Cloudinary using `cloudinary.uploader.upload_stream`. No temporary files are ever written to the server filesystem.
- On `PUT /api/products/:id` and `DELETE /api/products/:id`, the backend verifies `req.user.role === 'ADMIN' || existing.sellerId === req.user.id`, returning `403` if a Sales Person attempts to modify another seller's product.

### Wishlist, Cart & Stock Validation
- Each user has persistent `Wishlist` and `Cart` records in PostgreSQL.
- Adding or updating cart quantities validates against `product.stock` on the backend and returns HTTP `400` if the requested quantity exceeds available inventory.

### Razorpay Checkout & Payment Verification
- `POST /api/orders/create-razorpay-order` reads the user's cart directly from PostgreSQL, verifies stock for every item, computes the total amount on the server (never trusting client totals), and calls `razorpay.orders.create` in paise (`INR`).
- After the Razorpay modal completes on the frontend, `POST /api/orders/verify-payment` computes the expected HMAC-SHA256 digest of `${razorpay_order_id}|${razorpay_payment_id}` using `RAZORPAY_KEY_SECRET` and compares it with `razorpay_signature` via `crypto.timingSafeEqual`.
- Upon valid verification, a `prisma.$transaction` atomically decrements product stock (`where: { id, stock: { gte: quantity } }`), creates the `Order` and `OrderItem` snapshot records (`sellerId`, `productName`, `productImage`, `priceAtPurchase`), and clears the user's cart.

### Order History & Role Dashboards
- **User (`/orders`):** Lists all orders belonging to `req.user.id`.
- **Sales Person (`/seller`):** Manages only products where `sellerId === req.user.id` and views orders containing items with their `sellerId`, showing their item subset and `sellerSubtotal`.
- **Admin (`/admin`):** Views platform KPIs (`totalSales`, `totalOrders`, `totalProducts`, `totalUsers`), updates any order status, manages all products regardless of seller, and updates any user's role (`USER`, `SALES_PERSON`, `ADMIN`).

---

## 3. Challenges Faced & Solutions

1. **Preventing Fake Payment Callbacks & Price Tampering:**
   - *Challenge:* A malicious client could attempt to submit a forged payment callback or modify item prices on the frontend.
   - *Solution:* Order totals are calculated exclusively from PostgreSQL `Product.price` values during Razorpay order creation and transaction commit, and callbacks are verified using HMAC-SHA256 + `crypto.timingSafeEqual` before any order is persisted.
2. **Preventing Race Conditions on Stock Decrement:**
   - *Challenge:* Concurrent checkouts for the last item in stock could oversell inventory.
   - *Solution:* Stock validation and decrement run inside a Prisma interactive transaction using conditional `updateMany({ where: { id, stock: { gte: qty } }, data: { stock: { decrement: qty } } })`.
3. **Ephemeral Filesystem on Render:**
   - *Challenge:* Storing uploaded product images on Render's local disk fails across restarts/redeploys and violates the requirement to never store raw files on the server.
   - *Solution:* `multer` `memoryStorage()` streams buffers straight to Cloudinary and persists only `secure_url`.
4. **Preserving Order History When Products Are Deleted:**
   - *Challenge:* Deleting a product could break foreign-key references in historical orders.
   - *Solution:* `OrderItem` uses `onDelete: SetNull` on `productId` and stores snapshot fields (`productName`, `productImage`, `priceAtPurchase`, `sellerId`).

---

## 4. Known Limitations & Future Improvements

- **Live Deployment:** Deployment configuration (`render.yaml` and `vercel.json`) and environment templates are ready; live Render and Vercel URLs should be linked in `README.md` once deployed.
- **Email Notifications & Password Reset:** Not implemented within the one-day scope; could be added with Resend/Nodemailer.
- **Pagination UI:** Backend `GET /api/products` supports `page` and `limit`, while the storefront currently renders up to 48 filtered products per query.

---

## 5. Test Credentials

| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@example.com` | `Admin@123` |
| **Sales Person** | `sales@example.com` | `Sales@123` |
| **Sales Person 2** | `sales2@example.com` | `Sales@123` |
| **User** | `user@example.com` | `User@123` |
