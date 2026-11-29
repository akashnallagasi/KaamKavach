# KaamKavach

**Every Workday Counts. Every Rupee Matters.**  
*Your Work. Your Wages. Your Voice.*

KaamKavach is a voice-first digital work and wage diary built for daily-wage workers, construction crews, housekeeping staff, domestic workers, and small contractors. Built for the **Scaler × Wispr Flow "Build for Bharat" Hackathon**.

---

## Key Features

- **Multilingual Voice Assistant**: Speak naturally in **Telugu (`te-IN`)**, **Hindi (`hi-IN`)**, or **English (`en-IN`)** using the Web Speech API, with editable transcripts, action confirmation, and spoken responses via SpeechSynthesis.
- **Wage Calculation Engine**: Automatically computes confirmed attendance earnings, half-days, overtime hours, advances, deductions, and partial payments.
- **Worker Management**: Add, edit, search, filter, and view detailed profiles for workers.
- **Attendance & Overtime**: Large tap-target daily check-ins (Present, Half-day, Absent) with working & overtime hours.
- **Payments, Advances & Deductions**: Record UPI, Cash, or Bank Transfer payments, track advances and deductions with reasons, and view live balances.
- **Reports & Dashboard**: Live financial summaries, 7-day earnings bar chart, pending dues, and printable worker-wise reports.
- **Authentication & Security**: JWT-based authentication, bcrypt password hashing, ownership-scoped queries, and rate-limited auth endpoints.

---

## Technology Stack

- **Frontend**: React, Vite, Tailwind CSS, React Router, Axios
- **Backend**: Node.js, Express.js
- **Database**: MongoDB Atlas & Mongoose (with automatic local fallback mode if `MONGODB_URI` is not yet configured)
- **Voice**: Browser Web Speech API (`SpeechRecognition` & `SpeechSynthesis`)

---

## Setup & Run Instructions

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in the project root and set your MongoDB Atlas connection string:

```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/kaamkavach?retryWrites=true&w=majority
JWT_SECRET=your_random_secret_key
PORT=5000
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

### 2. Install Dependencies

```bash
npm run install:all
```

### 3. Start Backend & Frontend

Open two terminals:

**Terminal 1 (Backend API):**
```bash
npm run server
```

**Terminal 2 (Frontend Vite Dev Server):**
```bash
npm run client
```

Open `http://localhost:5173` in your browser.

---

## Hackathon Demo Flow

1. Open `http://localhost:5173` and click **Launch Instant Demo** (or log in via **Instant Demo Login**).
2. The database is seeded with **Ravi Kumar** (`₹700/day`, `10` confirmed workdays = `₹7,000` earned, `₹2,000` paid, `₹5,000` outstanding).
3. Go to **Voice Assistant** (or click **Tap to Speak** on the Dashboard).
4. Ask or click: **"How much money do I still owe Ravi?"** (also works in Hindi & Telugu!).
5. KaamKavach queries the database, calculates the live breakdown (`₹7,000 earned - ₹2,000 paid = ₹5,000 remaining`), displays the summary card, and speaks the answer aloud.
