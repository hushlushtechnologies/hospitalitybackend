# HushLush Hospitality Marketplace Backend

A highly scalable, production-ready, modular REST API backend for **HushLush Hospitality**, a modern multi-vendor B2B marketplace platform for hospitality products and services.

---

## 🚀 Tech Stack & Core Features

*   **Node.js & Express.js** configured in modular ES6 import style.
*   **MongoDB & Mongoose** with optimized schema definitions, text indexing for search APIs, compound indexing for catalog filtering, and pre/post aggregation triggers.
*   **JWT Security** featuring Access Token short-life cycles (15m) and HTTP-Only Secure cookie-rotated Refresh Tokens (7d) to block session-jacking.
*   **Role-Based Access Control (RBAC)** to restrict route gates based on User roles (`Super Admin`, `Vendor`, `Customer`).
*   **Payload validation** via Zod schemas checking and sanitizing body, params, and query elements.
*   **Custom central error parser** standardizing wild, validation, or network error events to exact formats.
*   **Asynchronous media uploads** combining Multer streams with Cloudinary image optimizations.
*   **Multi-vendor Order Splitting & Transactions** with atomic Mongoose database sessions.
*   **Stripe Gateway Checkout Integration** using cryptographically validated asynchronous webhook capture.
*   **Winston Log files auditing** preserving production logs in files while formatting pretty console logs in development.
*   **Server startup validation** validating environment variables via Zod schemas before boot, preventing system launches on missing credentials.

---

## 📁 Clean Scalable Directory Structures

```
src/
├── app.js               # Express application initialization & middleware bindings
├── server.js            # Server bootstrapper, MongoDB connection, & error listeners
├── config/              # Central configurations (logger, DB connect, env schema validations)
├── constants/           # Platform static enums and configs
├── middlewares/         # Route-specific interceptors (JWT auth, RBAC, inputs validates, rate limits)
├── models/              # Normalized Mongoose data schema files
├── routes/              # Modular routing endpoints aggregated by API versions
├── controllers/         # Endpoint request & response mappings (skinny controller layer)
├── services/            # Transactional business logic operations (fat service layer)
└── utils/               # Reusable utility helpers (asyncHandler, standard API response templates)
```

---

## 🛠️ Local Installation & Development

### 1. Prerequisites
*   Node.js (v18+ recommended)
*   MongoDB Instance running locally or via Atlas.
*   Stripe / Cloudinary developer account keys.

### 2. Install Dependencies
```bash
npm install
```

### 3. Setup Configuration
Copy `.env.example` into a local environment file:
```bash
cp .env.example .env.development
```
Open `.env.development` and populate your database URI, JWT Secrets, SMTP servers, Cloudinary keys, and Stripe tokens.

### 4. Boot Server
To spin up the server with hot reloading:
```bash
npm run dev
```
The server will validate configuration variables and start running on port `5000` (http://localhost:5000).

---

## 🔒 Production Best Practices Embedded

1.  **Helmet Security Headers**: Configured to include 15 standard browser protection headers, disabling content sniffings and cross-site scripting attempts.
2.  **NoSQL Sanitizers**: Integrates `express-mongo-sanitize` to purge query bodies of potential operators (like `$` or `.`).
3.  **Strict Rate Limits**: Throttles route traffic to block DDoS and brute-force cracking attempts on authentication paths.
4.  **Graceful Termination**: Hooks on `SIGINT` and `SIGTERM` close HTTP routes first and disconnect database locks cleanly to prevent socket memory leaks.
5.  **Token rotation**: Implements automatic JWT rotations on refresh handshakes, invalidating older tokens in DB to defend against replay attempts.
