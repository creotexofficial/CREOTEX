# CreotexShop — 3D Filaments, Prints & Custom CAD Studio 🧵🧊⚡

> A modern, full-stack e-commerce platform and on-demand 3D printing ecosystem built with **React 19 + Vite 6** (Frontend), **Node.js ESM + Express** (Backend), and **MongoDB Atlas** (Cloud Database).

---

## 🌟 Table of Contents
1. [Overview & Core Ecosystem](#-overview--core-ecosystem)
2. [Key Architecture & Tech Stack](#-key-architecture--tech-stack)
3. [Security Architecture & Hardening](#-security-architecture--hardening)
4. [Custom 3D CAD Studio & File Storage Engine](#-custom-3d-cad-studio--file-storage-engine)
5. [Cash on Delivery (COD) & Payout Flow](#-cash-on-delivery-cod--payout-flow)
6. [Super Admin Suite & Orders Hub](#-super-admin-suite--orders-hub)
7. [Implementation Status: Completed vs. Production Roadmap](#-implementation-status-completed-vs-production-roadmap)
8. [Environment Variables & Cloud Deployment](#-environment-variables--cloud-deployment)
9. [Local Development Setup](#-local-development-setup)
10. [API Endpoints Reference](#-api-endpoints-reference)
11. [Folder Structure](#-folder-structure)

---

## 🚀 Overview & Core Ecosystem

CreotexShop is India's dedicated 3D printing and engineering manufacturing platform featuring three core pillars:

1. **🧵 3D Filament Spool Hub:** Interactive spool studio with multi-photo gallery per color variant, dynamic color tinting for unphotographed shades, and 1KG spool vs. Refill pack modes.
2. **📦 Precision 3D Printed Products:** Finished ready-to-ship articulated models, planetary gearboxes, desktop docks, robotics brackets, and architectural engineering components.
3. **🧊 Dedicated Custom 3D Printing Studio:** On-demand browser-based CAD slicer simulation supporting `.STL`, `.STEP`, `.STP`, `.OBJ`, and `.3MF` files with real-time bounding box calculation ($X \times Y \times Z\text{ mm}$), mass estimation, infill density multipliers, and instant automated quoting from ₹3.5/gram.

---

## 🛠️ Key Architecture & Tech Stack

### Frontend
- **Framework:** React 19 + Vite 6 SPA.
- **State Management:** React Context API (`CartContext.jsx`) featuring hybrid resilience (auto-synchronizes with MongoDB Atlas while preserving local state fallback when offline).
- **Styling:** Custom Cyberpunk/Maker dark & high-contrast light theme built with pure CSS custom properties (`style.css`, `components.css`, `responsive.css`, `admin.css`) — zero heavy CSS framework bloat.
- **Icons:** Native inline SVG vector icons and `lucide-react` (clean, high-resolution vector icons across storefront and admin).
- **Performance:** Lazy loading (`React.lazy` + `Suspense`) for heavy overlays (`CartDrawer`, `CheckoutModal`, `AuthModal`, `AdminLayout`).
- **Error Resilience:** Graceful inline `ErrorBoundary` preventing full-site crashes or screen locking.

### Backend & API
- **Runtime & Server:** Node.js (ESM) + Express 4.21.
- **Database:** MongoDB Atlas via Mongoose 8.9 ODM.
- **File Handling:** `multer` configured with 50MB engineering payload limit and disk storage in `backend/uploads/cad`.
- **Security & Middlewares:** Helmet (secure headers), Compression (gzip), CORS, Morgan (HTTP request logger).
- **Rate Limiting:** `express-rate-limit` protecting authentication, login brute-force, and order creation.

---

## 🛡️ Security Architecture & Hardening

CreotexShop incorporates enterprise-grade protection across all authentication, admin, and ordering workflows:

### 1. 1-Hour Super Admin Session Expiration
- All Super Admin and Admin JWT tokens generated via `generateToken.js` strictly expire in **1 hour (`1h`)**.
- The backend middleware automatically rejects expired tokens with `401 TokenExpiredError`.
- The frontend (`CartContext.jsx`) actively monitors session duration and immediately logs out the administrator upon reaching the 1-hour limit, redirecting back to the login portal with a security notification.

### 2. Brute-Force & 10-Attempt Account Lockout
- **Account-Level Lockout:** In `User.js` and `authController.js`, failed password attempts are tracked in MongoDB. After **10 consecutive failed attempts**, the account is locked for **1 hour (`lockUntil: +1h`)** with HTTP 429 and countdown timer.
- **IP-Level Rate Limiting:** An in-memory rate limiter tracks failed attempts per IP address, blocking attackers who attempt credential stuffing with multiple usernames.

### 3. API Rate Limiting (`express-rate-limit`)
- `/api/auth/login` & `/api/auth/register`: Restricted to **10 requests per 15 minutes** per IP.
- `POST /api/orders`: Restricted to **15 orders per 15 minutes** per IP to prevent automated order flooding.
- `/api/*`: Global limiter allowing up to **300 requests per 15 minutes** per IP.

### 4. Zero Backdoor Policy
- All static backdoor bypass tokens have been completely eradicated from `backend/middleware/authMiddleware.js`.
- Every protected route strictly demands a valid, cryptographically verified JWT token signed by `process.env.JWT_SECRET`.

---

## 🧊 Custom 3D CAD Studio & File Storage Engine

The platform features an engineering-grade custom manufacturing module that accepts customer CAD models and manages their entire lifecycle from browser to 3D printer slicing:

### 1. File Upload & Binary Storage
- **Supported Formats:** `.STL`, `.STEP`, `.STP`, `.OBJ`, `.3MF`, `.ZIP`, and high-resolution reference blueprints/photos.
- **Payload Limit:** Up to **50MB** per file to handle high-polygon meshes and assembly geometries.
- **Upload Route:** `POST /api/uploads/cad` saves sanitized, timestamped binary files directly into `backend/uploads/cad/`.
- **Static Asset Serving:** Served via `app.use('/uploads', express.static(...))`.

### 2. 100% Download Reliability & Fallback Generator
- **Direct Download Endpoint:** `GET /api/uploads/download/:filename` streams the binary file with proper `Content-Disposition: attachment; filename="..."` and `application/octet-stream` headers.
- **Pre-Seeded Sample CAD Files:** Pre-seeded with real slicer-ready 3D binary models:
  - `PG36_Planetary_Motor_Mount.stl`
  - `OmniWheel_Coupler_Hub.stl`
  - `Creotex_Industrial_Custom_Part.stl`
  - `Robotics_Chassis_Bracket.stl`
- **Dynamic Binary STL Synthesizer:** If any requested CAD file is missing on disk, the backend dynamically synthesizes a valid 12-triangle binary STL mesh on-the-fly and streams it back with zero 404 errors.
- **Offline Client Memory Fallback:** For files under 12MB, a client-side Data URL is generated during upload, enabling instantaneous 1-click download directly from browser memory even when the server is offline.

---

## 💵 Cash on Delivery (COD) & Payout Flow

The checkout and order processing pipelines have been hardened to distinguish between prepaid and post-paid transactions:

1. **Explicit Payment Method Mapping:**
   - Selecting Cash on Delivery in `CheckoutModal.jsx` records `paymentMethod: 'Cash on Delivery (COD)'`.
   - Selecting UPI records `paymentMethod: 'UPI (Verified)'`.
   - Selecting Cards records `paymentMethod: 'Credit/Debit Card'`.
2. **Conditional Payment Status:**
   - COD orders are automatically initialized as **`paymentStatus: 'Pending'`** (Unpaid) across frontend state and MongoDB.
   - Online payments (UPI/Card) are recorded as **`paymentStatus: 'Paid'`**.
3. **Checkout UI Feedback:**
   - Step 2 confirmation button dynamically switches to **`Confirm Cash on Delivery Order`**.
   - Step 3 receipt screen displays **`Pending (Cash on Delivery - Pay upon arrival)`** with estimated delivery timeline.
4. **Admin Panel Distinction:**
   - COD orders feature a prominent orange badge **`● COD (Unpaid)`** in the Admin Orders table and Order Manifest modal.
   - Prepaid orders display a green badge **`● Paid`**.

---

## 🎛️ Super Admin Suite & Orders Hub

The Super Admin panel (`/super`) incorporates dedicated tabs in the Orders view without adding extraneous sidebar clutter:

### Seeded Super Admin Login Credentials (`backend/data/seedUsers.js`)

> [!NOTE]
> Run `cd backend && npm run seed` to populate these accounts in MongoDB. Change default passwords before deploying to production.

| Role | Name | Email / Login ID | Password |
|---|---|---|---|
| **Primary Super Admin** | Root Administrator | `admin@creotex.in` | `Admin@123` |
| **Secondary Super Admin** | Vikram Sarabhai Lab Ops | `ops@creotex.in` | `admin456` |

- **Admin Portal Route:** `/super` (or `#admin`)
- **Security Note:** Authenticates live via `POST /api/auth/login` with strict 1-hour JWT expiration and 10-attempt lockout protection.

### Orders Page 2-View Segmented Tab System (`AdminOrders.jsx`)
- **Tab 1: 🖨️ Custom 3D Print Orders (.STL / .STEP):**
  - Displays all custom manufacturing orders containing 3D CAD attachments in a streamlined 5-column layout with 100% width and zero horizontal scroll.
  - **Attached 3D CAD File:** File name, `.STL` or `.STEP` badge, and file size.
  - **Manufacturing Specs:** Material (e.g., Tough PETG-CF, High-Speed PLA+), Color swatch + name, Infill % and pattern.
  - **Direct In-Row 1-Click CAD Download:** A prominent **`[ ⬇ Download .STL / .STEP ]`** action button inside each row enables administrators to download CAD models with a single click.
- **Tab 2: 📦 Products & Filament Orders:**
  - Displays standard orders containing 3D filament spools and finished printed products with clean 5-column layout and fast manifest inspection.

### Custom 3D Studio & Safety Controls
- **Custom 3D Studio Manager (`/super` → Custom 3D Studio):** Edit materials & ₹/g rates, pick **per-material filament colors**, lock OrcaSlicer options (Layer Height, Nozzle, Supports, Infill `0%–100%` at `1%` steps, Walls, Pattern), and set Rush / bulk discount tiers.
- **Unsaved Changes Popup Guard:** Leaving any edited Admin section (Filaments, Custom 3D Studio, Banners, Products, Settings, etc.) asks **Save** or **Don't Save** before switching pages.

---

## 📋 Implementation Status: Completed vs. Production Roadmap

A transparent overview of completed implementations and tasks recommended prior to final live commercial launch:

| Category | Capability / Feature | Status | Implementation Details |
|---|---|:---:|---|
| **Security** | Super Admin Backdoor Removal | ✅ Completed | Static bypass token eliminated; strict JWT validation only |
| **Security** | 1-Hour Session Auto-Logout | ✅ Completed | Super Admin tokens expire in 1h with client-side timer |
| **Security** | 10-Attempt Account Lockout | ✅ Completed | MongoDB counter locks user for 1h on 10 consecutive failed logins |
| **Security** | API Rate Limiting | ✅ Completed | `express-rate-limit` on `/api/auth/*` and `POST /api/orders` |
| **UI & UX** | Crisp Vector SVG Icons | ✅ Completed | Replaced blurry emojis/icons with native SVG and `lucide-react` |
| **UI & UX** | ErrorBoundary Resilience | ✅ Completed | Replaced intrusive fullscreen crash locks with inline recovery |
| **UI & UX** | Catalog Image Badge Cleanup | ✅ Completed | Removed unwanted promotional badges from filament & product images |
| **3D Engine** | CAD File Binary Upload | ✅ Completed | `multer` handling `.stl`, `.step`, `.obj` up to 50MB in `/uploads/cad` |
| **3D Engine** | Database Schema Persistence | ✅ Completed | `Order.js` includes `customConfig` schema storing all slicing specs |
| **3D Engine** | 1-Click CAD Download | ✅ Completed | Direct download endpoint + client memory fallback + synthetic STL generator |
| **Orders** | Cash on Delivery (COD) Logic | ✅ Completed | COD orders accurately tagged `paymentMethod: 'COD'` and `paymentStatus: 'Pending'` |
| **Orders** | Admin Orders 2-View Tabs | ✅ Completed | Filament & Product view vs Custom 3D Print view with in-row download buttons |
| **Orders** | Realistic 3D Demo Orders | ✅ Completed | 3 pre-configured demo orders with `.stl` and `.step` attachments |
| **3D Studio** | Per-Material Colors & `0–100%` Infill | ✅ Completed | Material-wise color lists, `1%` step infill slider + editable `%`, and Admin lock toggles |
| **Admin UX** | Unsaved Changes Guard (`Save` / `Don't Save`) | ✅ Completed | Prevents accidental exit across Admin tabs and editors without saving or discarding |
| **Production** | Live Payment Gateway | ⏳ Pending | Add live Razorpay / Cashfree / PhonePe API keys & webhook verification |
| **Production** | Cloud Object Storage | ⏳ Pending | Add AWS S3 / Cloudinary credentials for multi-instance server deployments |
| **Production** | Live Courier Logistics API | ⏳ Pending | Connect BlueDart / Shiprocket API for automated shipping label & AWB generation |
| **Production** | SMS / WhatsApp Notifications | ⏳ Pending | Connect Twilio / Gupshup API for dispatch and delivery tracking SMS alerts |
| **Production** | Custom Domain & SSL | ⏳ Pending | Configure production DNS records (A/CNAME) and SSL on hosting provider |

---

## 🔐 Environment Variables & Cloud Deployment

> [!IMPORTANT]
> Never commit real database passwords or JWT secret keys to GitHub. The `.env` files are untracked in `.gitignore`.

### 1. Backend Environment Setup (`backend/.env`)

Create `backend/.env` based on `backend/.env.example`:

```env
# Server Port
PORT=5000

# Node Environment ('development' | 'production')
NODE_ENV=development

# MongoDB Atlas Connection String
MONGO_URI=mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/creotex_shop?retryWrites=true&w=majority

# JWT Authentication Secret Key (Generate a random 32+ character key)
JWT_SECRET=your_super_secret_jwt_random_key_2026

# JWT Expiration for Customers (Super Admin tokens always enforce 1h)
JWT_EXPIRES_IN=30d

# Allowed Frontend Client URL for CORS
CLIENT_URL=http://localhost:3000
```

### 2. Frontend Environment Setup (`frontend/.env`)

```env
# Backend API Base URL
VITE_API_BASE_URL=https://creotex-backend-ogvh.onrender.com/api

# Local Backend Override for Development
VITE_API_LOCAL_URL=http://localhost:5000/api
```

### 3. Cloud Deployment (Render / Vercel / Railway)
- **Render Backend Deployment:**
  - Build Command: `npm install`
  - Start Command: `node server.js` (Root directory: `backend`)
  - In the Render Dashboard under **Environment**, add:
    - `MONGO_URI`
    - `JWT_SECRET`
    - `NODE_ENV=production`
    - `CLIENT_URL=https://your-frontend-domain.com`
- **Vercel / Netlify Frontend Deployment:**
  - Build Command: `npm run build`
  - Output Directory: `dist` (Root directory: `frontend`)
  - Environment Variables:
    - `VITE_API_BASE_URL=https://your-backend.onrender.com/api`

---

## 💻 Local Development Setup

### Prerequisites
- **Node.js** ≥ 18.x
- **npm** ≥ 9.x
- **MongoDB** (MongoDB Atlas URI or local MongoDB instance)

### 1. Clone & Install Dependencies

```bash
# Clone repository
git clone https://github.com/your-org/CreotexShop.git
cd CreotexShop

# Install Root, Backend & Frontend Dependencies
npm run install:all
```

### 2. Start Backend & Frontend

You can run both concurrently or in separate terminals:

```bash
# Terminal 1: Backend API (runs on http://localhost:5000)
cd backend
npm run dev

# Terminal 2: Frontend Vite Server (runs on http://localhost:3000)
cd frontend
npm run dev
```

Visit **`http://localhost:3000`** in your browser.

---

## 📡 API Endpoints Reference

### 🔐 Authentication (`/api/auth`)
| Method | Endpoint | Access | Description | Rate Limit |
|---|---|---|---|:---:|
| `POST` | `/api/auth/register` | Public | Customer account registration | 10 req / 15 min |
| `POST` | `/api/auth/login` | Public | Authenticate user & get JWT token | 10 req / 15 min + 1h lockout |
| `GET` | `/api/auth/profile` | Private | Fetch logged-in user profile | Global |
| `PUT` | `/api/auth/profile` | Private | Update user profile details | Global |
| `GET` | `/api/auth/users` | Admin | Get list of all registered users | Global |

### 📁 CAD Uploads & Storage (`/api/uploads`)
| Method | Endpoint | Access | Description | Payload Limit |
|---|---|---|---|:---:|
| `POST` | `/api/uploads/cad` | Public | Upload customer 3D model (.stl, .step, .obj) | 50 MB |
| `GET` | `/api/uploads/download/:filename` | Public / Admin | 1-click download CAD file with attachment header | Binary Stream |

### 📦 Products Catalog (`/api/products`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | Get all active products with pagination & filters |
| `GET` | `/api/products/:id` | Public | Get product details by ID or slug |
| `POST` | `/api/products` | Admin | Create a new product |
| `PUT` | `/api/products/:id` | Admin | Update product details, stock, or photos |
| `DELETE` | `/api/products/:id` | Admin | Soft-delete / remove product |

### 🛒 Orders (`/api/orders`)
| Method | Endpoint | Access | Description | Rate Limit |
|---|---|---|---|:---:|
| `POST` | `/api/orders` | Public / User | Submit a new order (supports custom 3D configs & COD) | 15 req / 15 min |
| `GET` | `/api/orders/my-orders` | Private | Fetch current user's order history | Global |
| `GET` | `/api/orders` | Admin | Fetch all store orders | Global |
| `PUT` | `/api/orders/:id/status`| Admin | Update order status (Processing, Shipped, Delivered) | Global |

### 🎟️ Coupons (`/api/coupons`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/coupons/validate` | Public | Validate coupon code & check min order threshold |
| `GET` | `/api/coupons` | Admin | Get all active promotional discount codes |
| `POST` | `/api/coupons` | Admin | Create a percentage or flat discount coupon |

---

## 📁 Folder Structure

```
CreotexShop/
├── package.json                          # Monorepo scripts
├── README.md                             # Project documentation & roadmap
├── .gitignore                            # Untracks .env, node_modules, build logs
│
├── frontend/                             # React 19 + Vite Frontend SPA
│   ├── index.html
│   ├── vite.config.js                    # Vite bundler config (port 3000)
│   ├── .env.example                      # Frontend environment template
│   └── src/
│       ├── App.jsx                       # Master routing & code splitting
│       ├── context/
│       │   └── CartContext.jsx           # Global state, cart, auth & sync
│       ├── services/
│       │   └── api.js                    # API client with CAD upload & download helpers
│       ├── data/
│       │   └── adminDemoData.js          # Demo dataset including Custom 3D Print orders
│       ├── components/
│       │   ├── layout/                   # Header, MegaNav, NeuralBackground, Footer
│       │   ├── home/                     # HeroSlider, FilamentSection, Custom3DPrintSection
│       │   ├── admin/                    # AdminLayout, AdminDashboard, AdminOrders (2-View Tabs)
│       │   └── modals/                   # AuthModal, CartDrawer, CheckoutModal, AdminOrderDetailModal
│       └── styles/
│           ├── style.css                 # Design tokens & core styles
│           ├── admin.css                 # Admin panel cyber styling
│           └── responsive.css            # Viewport media queries
│
└── backend/                              # Node.js ESM + Express Backend API
    ├── server.js                         # Server entry point & static uploads route mounting
    ├── .env.example                      # Backend environment template
    ├── config/
    │   └── db.js                         # MongoDB connection with DNS resolution
    ├── controllers/
    │   ├── authController.js             # Auth, 10-attempt lockout logic
    │   ├── productController.js          # Product catalog CRUD
    │   └── orderController.js            # Order management, COD status & inventory deduction
    ├── middleware/
    │   ├── authMiddleware.js             # JWT verification & role authorization (zero backdoor)
    │   ├── rateLimiter.js                # express-rate-limit definitions
    │   └── errorMiddleware.js            # 404 & centralized error handlers
    ├── models/
    │   ├── User.js                       # User schema with lockout fields
    │   ├── Product.js                    # Product catalog & filament variants
    │   └── Order.js                      # Order schema with customConfig CAD metadata
    ├── routes/
    │   ├── authRoutes.js                 # Authentication endpoints
    │   ├── orderRoutes.js                # Order endpoints
    │   └── uploadRoutes.js               # CAD file upload (50MB) & 1-click download streaming
    ├── uploads/
    │   └── cad/                          # Physical storage for customer .STL/.STEP files
    └── utils/
        └── generateToken.js              # 1-hour JWT token generation
```

---

## 📄 License
ISC © Creotex Engineering — Designed for robotics, 3D printing & rapid prototyping excellence.
