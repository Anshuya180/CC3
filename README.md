# 🍽️ Smart Canteen Pre-Order System — Backend

**Team SnackStack | GEHU BCA Project**

Node.js + Express + MongoDB backend for the College Canteen Pre-Order frontend.

---

## 📁 Project Structure

```
canteen-backend/
├── server.js              ← Entry point
├── .env                   ← Environment variables (edit this!)
├── script.js              ← ⭐ Updated frontend script (replace your original)
├── config/
│   └── db.js              ← MongoDB connection
├── models/
│   ├── User.js            ← Student user schema
│   ├── MenuItem.js        ← Menu item schema
│   └── Order.js           ← Order schema
├── routes/
│   ├── auth.js            ← /api/auth  (register, login, me)
│   ├── menu.js            ← /api/menu  (list, seed, update)
│   └── orders.js          ← /api/orders (place, list, status)
└── middleware/
    └── auth.js            ← JWT protect middleware
```

---

## ⚙️ Setup Instructions

### 1. Prerequisites
- Node.js v18+ → https://nodejs.org
- MongoDB (choose one):
  - **Local**: Install MongoDB Community → https://www.mongodb.com/try/download/community
  - **Cloud (recommended)**: Free Atlas cluster → https://www.mongodb.com/atlas

### 2. Install dependencies
```bash
cd canteen-backend
npm install
```

### 3. Configure environment
Open `.env` and update:

```env
# For MongoDB Atlas:
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/canteen_db

# For local MongoDB:
MONGO_URI=mongodb://localhost:27017/canteen_db

# IMPORTANT: Change this secret in production!
JWT_SECRET=your_long_random_secret_here

# URL where your index.html is served (Live Server default):
CLIENT_ORIGIN=http://127.0.0.1:5500
```

### 4. Start the backend
```bash
# Development (auto-restarts on changes):
npm run dev

# Production:
npm start
```

You should see:
```
✅  MongoDB connected: localhost
🍽️  Canteen backend running on http://localhost:5000
```

### 5. Seed the menu (one-time only)
Open your browser or use any API tool (Postman / Thunder Client):

```
POST http://localhost:5000/api/menu/seed
```

This populates MongoDB with all 15 menu items from your original script.js.

### 6. Replace your frontend script
Copy `script.js` from this folder and **replace your existing `script.js`** in the frontend folder. The new script.js is a drop-in replacement — same functionality, now connected to the API.

```
your-frontend/
├── index.html   ← unchanged
├── style.css    ← unchanged
└── script.js    ← ⭐ replace with canteen-backend/script.js
```

---

## 🔌 API Reference

### Auth — `/api/auth`

| Method | Endpoint          | Body                          | Auth | Description          |
|--------|-------------------|-------------------------------|------|----------------------|
| POST   | `/auth/register`  | `{name, username, password}`  | ✗    | Create account       |
| POST   | `/auth/login`     | `{username, password}`        | ✗    | Login → returns JWT  |
| GET    | `/auth/me`        | —                             | ✓    | Get current user     |

### Menu — `/api/menu`

| Method | Endpoint         | Query params              | Auth | Description          |
|--------|------------------|---------------------------|------|----------------------|
| GET    | `/menu`          | `cat`, `veg`, `search`    | ✗    | Get all menu items   |
| GET    | `/menu/:id`      | —                         | ✗    | Get single item      |
| POST   | `/menu/seed`     | —                         | ✗    | Seed DB (run once)   |
| PUT    | `/menu/:id`      | —                         | ✓    | Update item          |

**Example:** `GET /api/menu?cat=south&search=dosa`

### Orders — `/api/orders`

| Method | Endpoint                    | Body                            | Auth | Description          |
|--------|-----------------------------|---------------------------------|------|----------------------|
| POST   | `/orders`                   | `{items, instructions?}`        | ✓    | Place new order      |
| GET    | `/orders`                   | —                               | ✓    | My orders (newest)   |
| GET    | `/orders/:orderId`          | —                               | ✓    | Single order         |
| PATCH  | `/orders/:orderId/status`   | `{status}`                      | ✓    | Update status        |

**Status values:** `Preparing` → `Ready` → `Collected`

> All `/api/orders` routes require `Authorization: Bearer <token>` header.
> The new `script.js` handles this automatically.

### Health check
```
GET http://localhost:5000/api/health
```

---

## 🔒 How Authentication Works

1. Student clicks **Login** → frontend sends `POST /api/auth/login`
2. Backend verifies password (bcrypt) → returns a **JWT token**
3. Token is stored in `localStorage` in the browser
4. Every order request includes `Authorization: Bearer <token>`
5. Backend verifies the token using the `protect` middleware

> **First-time users:** You need to register first. You can call `POST /api/auth/register` via Postman, or add a Register form to `index.html`.

---

## 🌐 CORS

The backend allows requests from the origin set in `.env → CLIENT_ORIGIN`.  
Default is `http://127.0.0.1:5500` (VS Code Live Server).  
If you use a different port, update this value.

---

## 🚀 Future Enhancements (Pending Deliverables)

- [ ] Online payment (Razorpay / Stripe)
- [ ] Real-time order status (Socket.io)
- [ ] Admin dashboard for canteen staff
- [ ] Cloud deployment (Railway / Render / Vercel)
- [ ] Email/SMS notifications when order is ready

---

## 👥 Team SnackStack

| Member        | Student ID  | Role                  |
|---------------|-------------|-----------------------|
| Anshuya Tiwari (Lead) | 24041073 | Backend + Order System |
| Anshika Pal   | 240411080   | Auth + Frontend       |
| Aditi Nautiyal| 24042480    | UI + Cart System      |

**Graphic Era Hill University — BCA Project, Phase 3**
