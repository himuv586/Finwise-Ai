# 🌿 FinWise AI — AI-Powered Personal Finance Website

A production-ready, full-stack personal finance web application with AI-driven insights, ML-based transaction categorization, anomaly detection, spending prediction, and an OpenAI-powered financial advisor chatbot.

---

## 📸 Features

| Feature | Description |
|---|---|
| 🔐 **Auth** | JWT-based secure registration & login |
| 📊 **Dashboard** | Real-time income/expense summary, charts |
| 💳 **Transactions** | Add, edit, delete with auto-categorization |
| 📋 **Budgets** | Set per-category monthly spending limits |
| 🎯 **Goals** | Visual savings goal tracker with monthly targets |
| 🤖 **AI Chatbot** | GPT-4 powered financial advisor with your data context |
| 📈 **Analytics** | ML predictions, anomaly detection, recurring detection |
| 📂 **CSV Import** | Upload bank statements, auto-parse & categorize |
| 🏆 **Health Score** | Composite financial health score (0–100) |

---

## 🗂 Project Structure

```
finwise-ai/
├── backend/
│   ├── config/
│   │   ├── database.js           # PostgreSQL connection pool
│   │   └── initDB.js             # Database schema initialization
│   ├── controllers/
│   │   ├── authController.js     # Register, login, profile
│   │   ├── transactionController.js
│   │   ├── budgetController.js
│   │   ├── goalController.js
│   │   ├── analyticsController.js # Dashboard + financial score
│   │   ├── chatController.js     # OpenAI GPT integration
│   │   ├── mlController.js       # Predictions, anomalies, recurring
│   │   └── uploadController.js   # CSV parsing + import
│   ├── middleware/
│   │   └── auth.js               # JWT verification middleware
│   ├── ml/
│   │   ├── categorizer.js        # Naive Bayes-style categorization
│   │   ├── anomalyDetection.js   # Z-score + isolation forest
│   │   ├── spendingPredictor.js  # Linear regression + WMA
│   │   └── recurringDetection.js # Subscription/recurring detection
│   ├── routes/
│   │   ├── auth.js
│   │   ├── transactions.js
│   │   ├── budgets.js
│   │   ├── goals.js
│   │   ├── analytics.js
│   │   ├── chat.js
│   │   ├── ml.js
│   │   └── upload.js
│   ├── uploads/                  # Temp CSV uploads
│   ├── server.js                 # Express app entry point
│   ├── package.json
│   ├── .env.example
│   └── Dockerfile
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── dashboard/
│   │   │   │   └── FinancialScoreCard.jsx
│   │   │   └── ui/
│   │   │       ├── Layout.jsx    # Sidebar + routing shell
│   │   │       ├── LoadingSpinner.jsx
│   │   │       └── Toast.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── DashboardPage.jsx
│   │   │   ├── TransactionsPage.jsx
│   │   │   ├── BudgetsPage.jsx
│   │   │   ├── GoalsPage.jsx
│   │   │   ├── AnalyticsPage.jsx
│   │   │   ├── ChatPage.jsx
│   │   │   └── UploadPage.jsx
│   │   ├── utils/
│   │   │   ├── api.js            # Axios instance
│   │   │   └── formatters.js     # Currency, date, color helpers
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css             # Tailwind + custom styles
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── nginx.conf
│   └── Dockerfile
│
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## ⚙️ Prerequisites

| Requirement | Version |
|---|---|
| Node.js | v18+ (v20 recommended) |
| PostgreSQL | v14+ |
| npm | v9+ |
| Docker & Docker Compose | Latest (optional) |

---

## 🚀 Quick Start (Local Development)

### 1. Clone the Repository

```bash
git clone https://github.com/yourname/finwise-ai.git
cd finwise-ai
```

---

### 2. PostgreSQL Setup

Create the database:

```sql
-- In psql or pgAdmin:
CREATE DATABASE finwise_db;
CREATE USER finwise_user WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE finwise_db TO finwise_user;
```

The app auto-creates all tables on first startup via `initDB.js`.

---

### 3. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Create environment file
cp .env.example .env
```

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development

# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=finwise_db
DB_USER=postgres
DB_PASSWORD=yourpassword

# JWT — use a long random string (min 32 chars)
JWT_SECRET=your_super_secret_jwt_key_change_in_production
JWT_EXPIRES_IN=7d

# OpenAI (required for AI chatbot)
OPENAI_API_KEY=sk-your-openai-api-key-here

# Frontend URL for CORS
FRONTEND_URL=http://localhost:5173
```

Start the backend:

```bash
# Development (with auto-restart)
npm run dev

# Production
npm start
```

Backend runs at: `http://localhost:5000`

---

### 4. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

### 5. Set Your OpenAI API Key

1. Go to [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
2. Create a new API key
3. Add to `backend/.env`:
   ```
   OPENAI_API_KEY=sk-proj-xxxxxxxxxxxx
   ```
4. Restart the backend

> **Note:** The app works without an OpenAI key — all features except the AI chatbot will function normally.

---

## 🐳 Docker Setup (Recommended)

### 1. Configure Environment

```bash
# In project root
cp .env.example .env
```

Edit `.env`:

```env
JWT_SECRET=your_very_long_random_secret_here_min_32_chars
OPENAI_API_KEY=sk-your-openai-api-key-here
```

### 2. Build and Run

```bash
# Build and start all services
docker-compose up --build

# Run in background
docker-compose up --build -d
```

### 3. Access the App

| Service | URL |
|---|---|
| **Website** | http://localhost |
| **API** | http://localhost:5000 |
| **Health Check** | http://localhost:5000/api/health |

### 4. Stop Services

```bash
docker-compose down

# Remove volumes (clears all data)
docker-compose down -v
```

---

## 🌐 API Endpoints

### Authentication
```
POST /api/auth/register    Register new user
POST /api/auth/login       Login
GET  /api/auth/profile     Get current user (protected)
```

### Transactions
```
GET    /api/transactions        List (pagination + filters)
POST   /api/transactions        Create
PUT    /api/transactions/:id    Update
DELETE /api/transactions/:id    Delete
```

### Budgets
```
GET    /api/budgets          List with current spending
POST   /api/budgets          Create/update budget
DELETE /api/budgets/:id      Delete
```

### Goals
```
GET    /api/goals          List with progress
POST   /api/goals          Create
PUT    /api/goals/:id      Update
DELETE /api/goals/:id      Delete
```

### Analytics
```
GET /api/analytics/dashboard      Dashboard summary
GET /api/analytics/score          Financial health score
GET /api/analytics/score-history  Score over time
```

### ML / AI
```
GET  /api/ml/predict     Next month spending prediction
GET  /api/ml/anomalies   Anomaly detection report
GET  /api/ml/recurring   Recurring transactions
POST /api/chat           AI chatbot (requires OpenAI key)
POST /api/upload         CSV import
```

---

## 📊 Financial Health Score

```
Score = (SavingsRatio × 40) + (BudgetDiscipline × 30) + (EmergencyFund × 20) + (DebtRatio × 10)

0  – 40  → 🔴 High Risk
41 – 70  → 🟡 Moderate
71 – 100 → 🟢 Stable
```

---

## 📁 CSV Import Format

```csv
date,amount,type,description
2024-01-15,2500.00,income,Monthly Salary
2024-01-16,85.50,expense,Netflix Subscription
2024-01-17,234.10,expense,Grocery run at Walmart
```

Supported column aliases: `date/Date/DATE`, `amount/Amount/AMOUNT`, `description/Description/memo/Memo`

---

## 🎨 Design System

| Token | Value |
|---|---|
| Background dark | `#0B1E16` |
| Background mid | `#0F2A1F` |
| Background light | `#122E22` |
| Accent green | `#7DFF9B` |
| Button gradient | `#66E38A → #A3FF6B` |
| Card glass | `rgba(255,255,255,0.05)` |
| Glow | `0 0 20px rgba(125,255,155,0.4)` |

---

## 🔒 Security

- Passwords hashed with **bcrypt** (12 salt rounds)
- **JWT** tokens with expiry
- **CORS** restricted to frontend origin
- **Input validation** via express-validator
- All routes (except auth) require Bearer token
- Environment variables for all secrets

---

## 🛠 Tech Stack

**Frontend:** React 18 + Vite, Tailwind CSS, Recharts, Framer Motion, React Router v6

**Backend:** Node.js, Express.js, PostgreSQL, JWT, bcrypt, Multer, csv-parser

**AI/ML:** OpenAI GPT-4, Naive Bayes categorization, Linear Regression prediction, Z-score anomaly detection

**Infrastructure:** Docker, Docker Compose, Nginx

---

## 📄 License

MIT License — free for personal and commercial use.
