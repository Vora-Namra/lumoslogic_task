# LumosKart — Role-Based E-Commerce Platform

A full-stack, role-based e-commerce web application built with **React (Vite + Tailwind CSS)**, **Node.js + Express**, **PostgreSQL (Prisma ORM)**, **Cloudinary** for direct cloud image uploads, and **Razorpay (Test Mode)** for payment order creation and HMAC-SHA256 signature verification.

---

## Live URLs

- **Live Frontend (Vercel):** `<Add your deployed Vercel URL here>`
- **Live Backend (Render):** `<Add your deployed Render URL here>`
- **Health Check:** `<your-render-url>/api/health`

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React 19, Vite, Tailwind CSS v4, React Router, Axios, Lucide Icons, React Hot Toast |
| **Backend** | Node.js, Express 4, Multer (`memoryStorage`), Helmet, CORS, Morgan |
| **Database** | PostgreSQL (Neon) with Prisma ORM |
| **Auth & Security** | JWT (`jsonwebtoken`), `bcryptjs` password hashing, strict backend RBAC & ownership middleware |
| **Media Storage** | Cloudinary (`cloudinary` v2 SDK via memory stream — zero local disk writes) |
| **Payments** | Razorpay Checkout (Test Mode) + backend HMAC-SHA256 signature verification |
| **Deployment** | Render (Backend + `render.yaml`), Vercel (Frontend + `vercel.json`) |

---

## Test Login Credentials

Seeded automatically via `backend/prisma/seed.js`:

| Role | Email | Password | Permissions |
| --- | --- | --- | --- |
| **Admin** | `admin@example.com` | `Admin@123` | Full control: manage all products, users & roles, view/update all orders, view sales stats |
| **Sales Person** | `sales@example.com` | `Sales@123` | Add/edit/delete only their own products; view orders containing their products |
| **Sales Person 2** | `sales2@example.com` | `Sales@123` | Second seller account for testing cross-seller ownership restrictions |
| **User (Customer)** | `user@example.com` | `User@123` | Browse, search, filter products; manage wishlist & cart; checkout & view order history |

*(Quick demo login buttons are also available directly on the `/login` page.)*

---

## Project Structure

```text
lumoslogic task/
├── .env.example                 # Combined environment variable reference
├── .gitignore                   # Excludes node_modules, .env files, and build outputs
├── render.yaml                  # Render Web Service deployment configuration
├── README.md                    # Project documentation
├── IMPLEMENTATION_REPORT.md     # Mandatory implementation & architecture report
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── prisma/
│   │   ├── schema.prisma        # User, Product, Cart, Wishlist, Order schemas
│   │   ├── seed.js              # Idempotent seed for 3 roles + 8 products
│   │   └── migrations/          # Prisma PostgreSQL migrations
│   └── src/
│       ├── app.js               # Express app, CORS, routes, error handler
│       ├── server.js            # Server entry point + Prisma connection
│       ├── config/              # prisma.js, cloudinary.js, razorpay.js
│       ├── middleware/          # auth.js (JWT + RBAC), upload.js (Multer + Cloudinary), errorHandler.js
│       ├── controllers/         # auth, product, wishlist, cart, order, admin controllers
│       └── routes/              # REST API route definitions
└── frontend/
    ├── .env.example
    ├── index.html               # Includes Razorpay Checkout SDK script
    ├── package.json
    ├── vercel.json              # SPA fallback rewrite rules for Vercel
    ├── vite.config.js
    └── src/
        ├── api/client.js        # Axios client + INR formatter
        ├── context/             # AuthContext, StoreContext (Cart + Wishlist)
        ├── components/          # Navbar, ProductCard, ProductFormModal, ProtectedRoute
        └── pages/               # Home, ProductDetail, Login, Register, Wishlist, Cart, Orders, Seller, Admin
```

---

## Environment Variables Required

See `.env.example`, `backend/.env.example`, and `frontend/.env.example`.

### Backend (`backend/.env`)
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_test_key_secret
```

### Frontend (`frontend/.env`)
```env
VITE_API_URL=http://localhost:5000/api
VITE_RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxxx
```

---

## Local Setup & Installation

### 1. Clone the repository
```bash
git clone https://github.com/Vora-Namra/lumoslogic_task.git
cd lumoslogic_task
```

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env   # Fill in PostgreSQL, JWT, Cloudinary, and Razorpay keys
npx prisma generate
npx prisma migrate deploy
node prisma/seed.js
npm run dev
```
Backend runs at `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd ../frontend
npm install
cp .env.example .env   # Set VITE_API_URL and VITE_RAZORPAY_KEY_ID
npm run dev
```
Frontend runs at `http://localhost:5173`.

---

## Deployment Guide

### Backend → Render
1. Create a **New Web Service** on [Render](https://render.com) connected to this GitHub repository (or use `render.yaml`).
2. Set **Root Directory** to `backend`.
3. **Build Command:** `npm install && npx prisma generate && npx prisma migrate deploy`
4. **Start Command:** `npm start`
5. Add all backend environment variables in Render (`DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL` pointing to your Vercel URL, `CLOUDINARY_*`, `RAZORPAY_*`).

### Frontend → Vercel
1. Import this GitHub repository in [Vercel](https://vercel.com).
2. Set **Root Directory** to `frontend`.
3. **Framework Preset:** Vite (`npm run build`, output directory `dist`).
4. Add `VITE_API_URL` (`https://<your-render-service>.onrender.com/api`) and `VITE_RAZORPAY_KEY_ID`.

---

## Screenshots

> Add 2–3 screenshots of your deployed/local application (Storefront, Seller/Admin Dashboard, Razorpay Checkout / Order History) in `docs/screenshots/` and link them below before final submission.

---

## Feature Completion Summary

| Feature | Implementation Summary |
| --- | --- |
| **Authentication** | JWT-based authentication with `bcryptjs` password hashing (`saltRounds = 10`). Public `/register` enforces `USER` role to prevent privilege escalation. |
| **Role-Based Access Control** | Backend `authenticate` and `authorizeRoles` middleware query live user roles from PostgreSQL and enforce `ADMIN`, `SALES_PERSON`, and `USER` permissions with `403` errors—not just UI hiding. |
| **Product CRUD & Cloudinary** | Full CRUD with backend ownership validation (`ADMIN` manages all; `SALES_PERSON` manages only `sellerId === req.user.id`). Images upload via `multer` `memoryStorage` buffer directly to Cloudinary (`secure_url` saved, zero local disk writes). |
| **Search & Filters** | Backend query filtering by keyword (`search`), `category`, `minPrice`, `maxPrice`, and sorting (`newest`, `price_asc`, `price_desc`, `name_asc`). |
| **Wishlist & Cart** | Authenticated persistent Wishlist & Cart backed by PostgreSQL (`WishlistItem`, `CartItem`), quantity adjustments, stock ceiling validation, and live navbar badges. |
| **Razorpay Checkout** | Backend computes cart total from DB prices, validates stock, creates Razorpay order, verifies `razorpay_signature` via HMAC-SHA256 (`crypto.timingSafeEqual`), atomically decrements stock in `prisma.$transaction`, creates order, and clears cart. |
| **Order History & Dashboards** | Customers view past orders; Sales Persons manage their products and view orders containing their items; Admins view sales KPIs, manage all orders/statuses, all products, and user roles. |

### Assumptions & Limitations
- Currency is standardized in **INR (`₹`)** for native compatibility with Razorpay Checkout.
- Razorpay runs in **Test Mode** (`rzp_test_*`); no real monetary transactions occur.
- Public registration assigns the `USER` role; `SALES_PERSON` and `ADMIN` roles are provisioned by Admin via the Admin Control Center (`/admin`) or seed script.
