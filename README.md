# LakshyaCo - Competitive Exam Preparation Platform

An AI-powered learning and mock-test platform for placement preparation, PSU recruitment, GATE, and other competitive exams.

## 🚀 Key Features

* **AI Exam Constructor (Gemini AI):** Automated generation of highly specific technical MCQs, topic notes sheets, and step-by-step wrong answer solution walkthroughs.
* **Proctored Anti-Cheating System:** Active visibility tab-switch tracking, right-click locking, clipboard blocking, and automated exam submits on violation thresholds.
* **Real-time boards (Socket.io):** Top list rankings updated instantly using WebSocket broadcasts.
* **Premium Billing (Razorpay):** Direct gateway support for mock packages purchases.
* **Fail-Safe Caching (Redis):** Caching architecture featuring dynamic in-memory fallback queues for offline operation.

---

## 🛠️ Tech Stack

* **Frontend:** React.js (Vite), Tailwind CSS, Redux Toolkit, Framer Motion, Recharts, React Hook Form
* **Backend:** Node.js, Express.js, MongoDB (Mongoose), Socket.io, BullMQ, Winston Logger
* **AI:** Google Gemini API
* **Caching & Queue:** Redis, BullMQ
* **Documentation & Build:** Swagger UI OpenAPI, Docker, GitHub Actions CI/CD

---

## 📦 Directory Structure

```text
├── backend/
│   ├── src/
│   │   ├── controllers/      # Auth, Question, Test, Payments, AI Controllers
│   │   ├── routes/           # Routing nodes
│   │   ├── models/           # Mongoose schemas (User, Question, Test, Result, Subscription)
│   │   ├── middlewares/      # Security guards, Auth & error handlers
│   │   ├── services/         # Gemini, NodeMailer, Multer, Cloudinary, Redis clients
│   │   ├── jobs/             # BullMQ task queues & workers
│   │   └── docs/             # Swagger spec
│   ├── server.js             # Express startup file
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/       # Reusable components (ToastContainer)
│   │   ├── layouts/          # Dashboard layouts
│   │   ├── pages/            # View pages (Dashboard, MockTestInterface, ResultPage, etc.)
│   │   ├── store/            # Redux store & state slices
│   │   └── services/         # Axios client configurations
│   ├── index.html
│   └── Dockerfile
└── docker-compose.yml
```

---

## ⚡ Quick Start (Local Setup)

### 1. Prerequisites
* Node.js (v18+)
* Docker Desktop (used to run local MongoDB; Redis is optional for manual development)

### 2. Configure local environment

Create local environment files only if they are missing (PowerShell):

```powershell
if (!(Test-Path 'backend\.env.development')) { Copy-Item 'backend\.env.example' 'backend\.env.development' }
if (!(Test-Path 'frontend\.env')) { Copy-Item 'frontend\.env.example' 'frontend\.env' }
```

Set local-only values for `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `SETTINGS_ENCRYPTION_KEY`. Keep existing environment files and credentials; do not commit them.

**Run using Docker Compose:**
```bash
docker compose up --build
```
Compose starts MongoDB and Redis, connects the API to those containers, and serves the frontend at `http://localhost`.

**Run the frontend/backend with hot reload:**

```bash
docker compose up -d mongodb
```

In one terminal:
```bash
cd backend
npm install
npm run dev
```
In a second terminal:
```bash
cd frontend
npm install
npm run dev
```

The Vite app runs at `http://localhost:5173`, and the API health check is at `http://localhost:5001/health`. Local mock toggles avoid calling Gemini, email, Cloudinary, OpenAI, and Razorpay. MongoDB is still required for persistent account and course data.

For Atlas, set `MONGODB_URI` in `backend/.env.development` to the Atlas connection string and include the intended database name. If Node's SRV lookup fails with `ECONNREFUSED` while system DNS works, set `MONGODB_DNS_SERVERS` to the machine's comma-separated DNS server IPs. This optional override applies to the Node process and may need updating when the network changes.

---

## 🧪 Testing

To run backend validation suites:
```bash
cd backend
npm test
```

## Deployment Notes

- Backend development server runs on `http://localhost:5001`; Docker Compose maps its API to `http://localhost:5000`
- Frontend runs on `http://localhost:5173`
- Docker Compose starts MongoDB, Redis, backend, and frontend together; the frontend is served at `http://localhost`
- Swagger documentation is available at `http://localhost:5001/api-docs` for manual development, or `http://localhost:5000/api-docs` with Docker Compose

## Features Included

- Full JWT auth with refresh token flow
- Admin and student role-based APIs
- AI-powered question generation, mock creation, notes, and explanations
- Redis caching with in-memory fallback
- BullMQ background jobs for email, CSV import, AI generation, and analytics
- Socket.io real-time leaderboard updates
- Razorpay payment checkout and subscription activation
- Cloudinary file upload support
- Swagger/OpenAPI API docs
- Docker + Docker Compose support
- GitHub Actions CI for backend and frontend validation

---

## ☁️ Deployment Guide

### Backend (Render / Heroku)
1. Link your GitHub repository.
2. Setup environment variables (`MONGODB_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, etc.) inside the Render dashboard.
3. Configure:
   * **Build Command:** `cd backend && npm install`
   * **Start Command:** `cd backend && npm start`

### Frontend (Vercel)
1. Configure project target folder: `./frontend`.
2. Add environment config: `VITE_API_URL` matching your Render domain address.
3. Deploy! Vercel handles configuration routing automatically.
