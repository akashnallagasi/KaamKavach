require('dotenv').config({ path: '../.env' });
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB, isConnected } = require('./db');
const store = require('./dataStore');
const {
  hashPassword,
  comparePassword,
  generateToken,
  authMiddleware,
  authRateLimiter,
} = require('./auth');
const { calculateWorkerBalance, computeAttendanceDailyEarnings } = require('./calculation');
const { parseVoiceCommand } = require('./voiceParser');
const { seedDemoDataForUser, ensureDemoAccount } = require('./seed');

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients (curl/healthchecks) or dev mode without CLIENT_URL
      if (!origin) return callback(null, true);
      if (process.env.NODE_ENV !== 'production' && allowedOrigins.length === 0) {
        return callback(null, true);
      }
      const cleanOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json());

// Helper: get today's YYYY-MM-DD
function todayStr() {
  return new Date().toISOString().split('T')[0];
}

// Helper: compute balance for a single worker
async function getFullWorkerSummary(userId, worker) {
  const [attendance, payments, advances, deductions] = await Promise.all([
    store.find('attendance', { userId, workerId: worker._id }, { date: -1 }),
    store.find('payments', { userId, workerId: worker._id }, { date: -1 }),
    store.find('advances', { userId, workerId: worker._id }, { date: -1 }),
    store.find('deductions', { userId, workerId: worker._id }, { date: -1 }),
  ]);

  const balance = calculateWorkerBalance(worker, attendance, payments, advances, deductions);
  const todayAtt = attendance.find((a) => a.date === todayStr());

  return {
    worker,
    balance,
    todayStatus: todayAtt ? todayAtt.status : 'Not Marked',
    attendance,
    payments,
    advances,
    deductions,
  };
}

// Health check
app.get('/api/health', (req, res) => {
  const connected = isConnected();
  res.json({
    status: 'ok',
    service: 'KaamKavach API',
    mongodbConnected: connected,
    databaseMode: connected ? 'MongoDB Atlas' : 'Local JSON Fallback',
    timestamp: new Date().toISOString(),
  });
});

// ================= AUTHENTICATION =================
app.post('/api/auth/register', authRateLimiter, async (req, res) => {
  try {
    const { name, email, password, role, seedDemo } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const existing = await store.findOne('users', { email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const hashedPassword = await hashPassword(password);
    const user = await store.create('users', {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: role || 'Site Contractor',
      languagePreference: 'en-IN',
    });

    if (seedDemo !== false) {
      await seedDemoDataForUser(user._id);
    }

    const token = generateToken(user);
    const { password: _, ...safeUser } = user;
    res.status(201).json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Registration failed: ' + err.message });
  }
});

app.post('/api/auth/login', authRateLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await store.findOne('users', { email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = generateToken(user);
    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Login failed: ' + err.message });
  }
});

app.post('/api/auth/demo-login', async (req, res) => {
  try {
    const user = await ensureDemoAccount();
    const token = generateToken(user);
    const { password: _, ...safeUser } = user;
    res.json({ token, user: safeUser });
  } catch (err) {
    res.status(500).json({ error: 'Demo login failed: ' + err.message });
  }
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const user = await store.findOne('users', { _id: req.user.id });
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const { password: _, ...safeUser } = user;
    res.json({ user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/auth/me', authMiddleware, async (req, res) => {
  try {
    const { name, role, languagePreference } = req.body;
    const updates = {};
    if (name) updates.name = name.trim();
    if (role) updates.role = role.trim();
    if (languagePreference) updates.languagePreference = languagePreference;

    const updated = await store.updateOne('users', { _id: req.user.id }, updates);
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    const { password: _, ...safeUser } = updated;
    res.json({ user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ message: 'Logged out successfully.' });
});

// ================= WORKERS =================
app.get('/api/workers', authMiddleware, async (req, res) => {
  try {
    const workers = await store.find('workers', { userId: req.user.id }, { createdAt: -1 });
    const enriched = await Promise.all(
      workers.map(async (w) => {
        const summary = await getFullWorkerSummary(req.user.id, w);
        return {
          ...w,
          todayStatus: summary.todayStatus,
          confirmedDays: summary.balance.confirmedDays,
          totalEarnings: summary.balance.totalEarnings,
          totalPayments: summary.balance.totalPayments,
          outstandingBalance: summary.balance.outstandingBalance,
        };
      })
    );
    res.json({ workers: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/workers', authMiddleware, async (req, res) => {
  try {
    const { name, phone, workType, dailyWage } = req.body;
    if (!name || dailyWage === undefined || Number(dailyWage) < 0) {
      return res.status(400).json({ error: 'Worker name and valid daily wage are required.' });
    }

    const worker = await store.create('workers', {
      userId: req.user.id,
      name: name.trim(),
      phone: phone ? phone.trim() : '',
      workType: workType || 'Construction',
      dailyWage: Number(dailyWage),
      isDemo: false,
    });

    await store.create('activities', {
      userId: req.user.id,
      type: 'worker',
      title: `Added worker ${worker.name}`,
      description: `${worker.workType} · ₹${worker.dailyWage}/day`,
      workerId: worker._id,
    });

    res.status(201).json({ worker });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/workers/:id', authMiddleware, async (req, res) => {
  try {
    const worker = await store.findOne('workers', { _id: req.params.id, userId: req.user.id });
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });
    const summary = await getFullWorkerSummary(req.user.id, worker);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/workers/:id', authMiddleware, async (req, res) => {
  try {
    const { name, phone, workType, dailyWage } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (workType !== undefined) updates.workType = workType;
    if (dailyWage !== undefined) updates.dailyWage = Number(dailyWage);

    const updated = await store.updateOne('workers', { _id: req.params.id, userId: req.user.id }, updates);
    if (!updated) return res.status(404).json({ error: 'Worker not found.' });
    res.json({ worker: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/workers/:id', authMiddleware, async (req, res) => {
  try {
    const deleted = await store.deleteOne('workers', { _id: req.params.id, userId: req.user.id });
    if (!deleted) return res.status(404).json({ error: 'Worker not found.' });

    await Promise.all([
      store.deleteMany('attendance', { userId: req.user.id, workerId: req.params.id }),
      store.deleteMany('payments', { userId: req.user.id, workerId: req.params.id }),
      store.deleteMany('advances', { userId: req.user.id, workerId: req.params.id }),
      store.deleteMany('deductions', { userId: req.user.id, workerId: req.params.id }),
    ]);

    res.json({ message: 'Worker deleted successfully.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/workers/:id/balance', authMiddleware, async (req, res) => {
  try {
    const worker = await store.findOne('workers', { _id: req.params.id, userId: req.user.id });
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });
    const summary = await getFullWorkerSummary(req.user.id, worker);
    res.json({ balance: summary.balance });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/workers/:id/summary', authMiddleware, async (req, res) => {
  try {
    const worker = await store.findOne('workers', { _id: req.params.id, userId: req.user.id });
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });
    const summary = await getFullWorkerSummary(req.user.id, worker);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= ATTENDANCE =================
app.get('/api/attendance', authMiddleware, async (req, res) => {
  try {
    const [records, workers] = await Promise.all([
      store.find('attendance', { userId: req.user.id }, { date: -1 }),
      store.find('workers', { userId: req.user.id }),
    ]);
    const workerMap = Object.fromEntries(workers.map((w) => [String(w._id), w]));

    const enriched = records.map((r) => {
      const w = workerMap[String(r.workerId)];
      const calc = w ? computeAttendanceDailyEarnings(r, w.dailyWage) : { total: 0 };
      return {
        ...r,
        workerName: w ? w.name : 'Unknown Worker',
        dailyWage: w ? w.dailyWage : 0,
        wageEarned: calc.total,
      };
    });
    res.json({ attendance: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/attendance', authMiddleware, async (req, res) => {
  try {
    const { workerId, date, status, hoursWorked, overtimeHours, notes } = req.body;
    if (!workerId || !date) {
      return res.status(400).json({ error: 'Worker and date are required.' });
    }

    const worker = await store.findOne('workers', { _id: workerId, userId: req.user.id });
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    const finalStatus = status || 'Present';
    const finalHours = finalStatus === 'Absent' ? 0 : Number(hoursWorked ?? (finalStatus === 'Half-day' ? 4 : 8));
    const finalOvertime = finalStatus === 'Absent' ? 0 : Number(overtimeHours || 0);

    const record = await store.upsertAttendance(req.user.id, workerId, date, {
      status: finalStatus,
      hoursWorked: finalHours,
      overtimeHours: finalOvertime,
      confirmed: true,
      notes: notes || '',
    });

    const calc = computeAttendanceDailyEarnings(record, worker.dailyWage);

    await store.create('activities', {
      userId: req.user.id,
      type: 'attendance',
      title: `Marked ${worker.name} ${finalStatus}`,
      description: `${date}${finalOvertime > 0 ? ` · +${finalOvertime}h overtime` : ''} · ₹${calc.total} earned`,
      workerId: worker._id,
    });

    res.status(201).json({ attendance: { ...record, workerName: worker.name, wageEarned: calc.total } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/attendance/worker/:workerId', authMiddleware, async (req, res) => {
  try {
    const records = await store.find('attendance', { userId: req.user.id, workerId: req.params.workerId }, { date: -1 });
    res.json({ attendance: records });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= PAYMENTS =================
app.get('/api/payments', authMiddleware, async (req, res) => {
  try {
    const [payments, workers] = await Promise.all([
      store.find('payments', { userId: req.user.id }, { date: -1 }),
      store.find('workers', { userId: req.user.id }),
    ]);
    const workerMap = Object.fromEntries(workers.map((w) => [String(w._id), w]));

    const enriched = payments.map((p) => ({
      ...p,
      workerName: workerMap[String(p.workerId)]?.name || 'Unknown Worker',
    }));
    res.json({ payments: enriched });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/payments', authMiddleware, async (req, res) => {
  try {
    const { workerId, amount, date, method, status, notes } = req.body;
    if (!workerId || !amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Worker and positive payment amount are required.' });
    }

    const worker = await store.findOne('workers', { _id: workerId, userId: req.user.id });
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    const payment = await store.create('payments', {
      userId: req.user.id,
      workerId,
      amount: Number(amount),
      date: date || todayStr(),
      method: method || 'UPI',
      status: status || 'Completed',
      notes: notes || '',
    });

    await store.create('activities', {
      userId: req.user.id,
      type: 'payment',
      title: `Paid ₹${Number(amount).toLocaleString('en-IN')} to ${worker.name} via ${payment.method}`,
      description: notes || 'Wage payment recorded',
      workerId: worker._id,
    });

    res.status(201).json({ payment: { ...payment, workerName: worker.name } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/payments/worker/:workerId', authMiddleware, async (req, res) => {
  try {
    const payments = await store.find('payments', { userId: req.user.id, workerId: req.params.workerId }, { date: -1 });
    res.json({ payments });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= ADVANCES & DEDUCTIONS =================
app.get('/api/advances', authMiddleware, async (req, res) => {
  try {
    const [advances, workers] = await Promise.all([
      store.find('advances', { userId: req.user.id }, { date: -1 }),
      store.find('workers', { userId: req.user.id }),
    ]);
    const workerMap = Object.fromEntries(workers.map((w) => [String(w._id), w]));
    res.json({
      advances: advances.map((a) => ({ ...a, workerName: workerMap[String(a.workerId)]?.name || 'Unknown' })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/advances', authMiddleware, async (req, res) => {
  try {
    const { workerId, amount, date, notes } = req.body;
    if (!workerId || !amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'Worker and positive advance amount are required.' });
    }
    const worker = await store.findOne('workers', { _id: workerId, userId: req.user.id });
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    const advance = await store.create('advances', {
      userId: req.user.id,
      workerId,
      amount: Number(amount),
      date: date || todayStr(),
      notes: notes || 'Cash advance',
    });

    await store.create('activities', {
      userId: req.user.id,
      type: 'advance',
      title: `Gave ₹${Number(amount).toLocaleString('en-IN')} advance to ${worker.name}`,
      description: notes || 'Advance recorded',
      workerId: worker._id,
    });

    res.status(201).json({ advance: { ...advance, workerName: worker.name } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/deductions', authMiddleware, async (req, res) => {
  try {
    const [deductions, workers] = await Promise.all([
      store.find('deductions', { userId: req.user.id }, { date: -1 }),
      store.find('workers', { userId: req.user.id }),
    ]);
    const workerMap = Object.fromEntries(workers.map((w) => [String(w._id), w]));
    res.json({
      deductions: deductions.map((d) => ({ ...d, workerName: workerMap[String(d.workerId)]?.name || 'Unknown' })),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/deductions', authMiddleware, async (req, res) => {
  try {
    const { workerId, amount, date, reason } = req.body;
    if (!workerId || !amount || Number(amount) <= 0 || !reason) {
      return res.status(400).json({ error: 'Worker, positive amount, and reason are required.' });
    }
    const worker = await store.findOne('workers', { _id: workerId, userId: req.user.id });
    if (!worker) return res.status(404).json({ error: 'Worker not found.' });

    const deduction = await store.create('deductions', {
      userId: req.user.id,
      workerId,
      amount: Number(amount),
      date: date || todayStr(),
      reason: reason.trim(),
    });

    await store.create('activities', {
      userId: req.user.id,
      type: 'deduction',
      title: `Recorded ₹${Number(amount).toLocaleString('en-IN')} deduction for ${worker.name}`,
      description: reason,
      workerId: worker._id,
    });

    res.status(201).json({ deduction: { ...deduction, workerName: worker.name } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= DASHBOARD =================
app.get('/api/dashboard/summary', authMiddleware, async (req, res) => {
  try {
    const workers = await store.find('workers', { userId: req.user.id });
    const allAttendance = await store.find('attendance', { userId: req.user.id });

    const summaries = await Promise.all(workers.map((w) => getFullWorkerSummary(req.user.id, w)));

    let totalWagesEarned = 0;
    let totalPaymentsMade = 0;
    let totalOutstanding = 0;
    let presentToday = 0;
    let workersDueCount = 0;

    const workerSummaries = summaries.map((s) => {
      totalWagesEarned += s.balance.totalEarnings;
      totalPaymentsMade += s.balance.totalPayments;
      totalOutstanding += s.balance.outstandingBalance;
      if (s.todayStatus === 'Present' || s.todayStatus === 'Half-day') presentToday += 1;
      if (s.balance.outstandingBalance > 0) workersDueCount += 1;

      return {
        _id: s.worker._id,
        name: s.worker.name,
        workType: s.worker.workType,
        dailyWage: s.worker.dailyWage,
        todayStatus: s.todayStatus,
        confirmedDays: s.balance.confirmedDays,
        totalEarnings: s.balance.totalEarnings,
        totalPayments: s.balance.totalPayments,
        outstandingBalance: s.balance.outstandingBalance,
      };
    });

    // Build last 7 days earnings breakdown
    const workerMap = Object.fromEntries(workers.map((w) => [String(w._id), w]));
    const weeklyChart = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateKey = d.toISOString().split('T')[0];
      const dayRecords = allAttendance.filter((a) => a.date === dateKey && a.confirmed !== false);
      const dayEarned = dayRecords.reduce((sum, r) => {
        const w = workerMap[String(r.workerId)];
        return sum + (w ? computeAttendanceDailyEarnings(r, w.dailyWage).total : 0);
      }, 0);
      weeklyChart.push({
        day: dayNames[d.getDay()],
        date: dateKey,
        amount: dayEarned,
      });
    }

    const activities = await store.find('activities', { userId: req.user.id }, { createdAt: -1 });

    res.json({
      totalWorkers: workers.length,
      presentToday,
      totalWagesEarned,
      totalPaymentsMade,
      totalOutstanding,
      workersDueCount,
      weeklyTotal: weeklyChart.reduce((s, c) => s + c.amount, 0),
      weeklyChart,
      workerSummaries,
      recentActivity: activities.slice(0, 6),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/dashboard/activity', authMiddleware, async (req, res) => {
  try {
    const activities = await store.find('activities', { userId: req.user.id }, { createdAt: -1 });
    res.json({ activity: activities.slice(0, 20) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= VOICE ASSISTANT =================
function buildSpokenReply(language, type, data) {
  if (type === 'QUERY_WAGE') {
    const { workerName, confirmedDays, dailyWage, totalEarnings, totalPayments, totalAdvances, totalDeductions, outstandingBalance } = data;
    if (language === 'te-IN') {
      return `${workerName} ${confirmedDays} రోజులు పనిచేశారు. మొత్తం సంపాదన ₹${totalEarnings}. చెల్లించినది ₹${totalPayments}. ఇంకా ₹${outstandingBalance} ఇవ్వాలి.`;
    }
    if (language === 'hi-IN') {
      return `${workerName} ने ${confirmedDays} दिन काम किया है। कुल कमाई ₹${totalEarnings} है। आपने ₹${totalPayments} दिए हैं। बकाया राशि ₹${outstandingBalance} है।`;
    }
    return `${workerName} has worked ${confirmedDays} days at ₹${dailyWage} per day. Total earnings are ₹${totalEarnings.toLocaleString('en-IN')}. Payments made are ₹${totalPayments.toLocaleString('en-IN')}. The remaining amount you owe is ₹${outstandingBalance.toLocaleString('en-IN')}.`;
  }
  return data.message || 'Done.';
}

app.post('/api/voice/parse', authMiddleware, async (req, res) => {
  try {
    const { text, language = 'en-IN' } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Please provide speech text.' });
    }

    const workers = await store.find('workers', { userId: req.user.id });
    const parsed = parseVoiceCommand(text, workers, language);

    // If it's a read-only query, execute immediately and return the real database result!
    if (parsed.intent === 'QUERY_WAGE' && parsed.worker) {
      const summary = await getFullWorkerSummary(req.user.id, parsed.worker);
      const spokenResponse = buildSpokenReply(language, 'QUERY_WAGE', summary.balance);
      return res.json({
        parsed,
        executed: true,
        spokenResponse,
        wageSummary: summary.balance,
      });
    }

    if (parsed.intent === 'SHOW_WORKERS') {
      const spokenResponse = `You have ${workers.length} registered workers: ${workers.map((w) => w.name).join(', ')}.`;
      return res.json({ parsed, executed: true, spokenResponse, workers });
    }

    if (parsed.intent === 'QUERY_PAYMENT_HISTORY' && parsed.worker) {
      const payments = await store.find('payments', { userId: req.user.id, workerId: parsed.worker._id }, { date: -1 });
      const total = payments.reduce((s, p) => s + p.amount, 0);
      const spokenResponse = `${parsed.worker.name} has ${payments.length} recorded payments totaling ₹${total.toLocaleString('en-IN')}.`;
      return res.json({ parsed, executed: true, spokenResponse, payments });
    }

    // For mutations (attendance, payment, advance, add worker), return parsed preview for confirmation!
    res.json({
      parsed,
      executed: false,
      requiresConfirmation: parsed.requiresConfirmation,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/voice/execute', authMiddleware, async (req, res) => {
  try {
    const { parsed, language = 'en-IN' } = req.body;
    if (!parsed || !parsed.intent) {
      return res.status(400).json({ error: 'Invalid voice command payload.' });
    }

    let spokenResponse = '';
    let wageSummary = null;

    if (parsed.intent === 'ADD_WORKER') {
      const worker = await store.create('workers', {
        userId: req.user.id,
        name: parsed.workerName,
        workType: 'Construction',
        dailyWage: Number(parsed.dailyWage) || 600,
        isDemo: false,
      });
      await store.create('activities', {
        userId: req.user.id,
        type: 'voice',
        title: `Voice added worker ${worker.name}`,
        description: `₹${worker.dailyWage}/day`,
        workerId: worker._id,
      });
      spokenResponse = `Added ${worker.name} with a daily wage of ₹${worker.dailyWage}.`;
    } else if (parsed.intent === 'UPDATE_WAGE' && parsed.worker) {
      await store.updateOne('workers', { _id: parsed.worker._id, userId: req.user.id }, { dailyWage: Number(parsed.dailyWage) });
      spokenResponse = `Updated ${parsed.worker.name}'s daily wage to ₹${parsed.dailyWage}.`;
    } else if (parsed.intent === 'MARK_ATTENDANCE' && parsed.workers?.length > 0) {
      const date = todayStr();
      for (const w of parsed.workers) {
        await store.upsertAttendance(req.user.id, w._id, date, {
          status: parsed.status || 'Present',
          hoursWorked: parsed.hoursWorked ?? 8,
          overtimeHours: parsed.overtimeHours ?? 0,
          confirmed: true,
          notes: 'Logged via Voice Assistant',
        });
      }
      const names = parsed.workers.map((w) => w.name).join(' and ');
      await store.create('activities', {
        userId: req.user.id,
        type: 'voice',
        title: `Voice command recorded attendance`,
        description: `Marked ${names} ${parsed.status || 'Present'}${parsed.overtimeHours ? ` (+${parsed.overtimeHours}h OT)` : ''}`,
      });
      spokenResponse = `Attendance saved. Marked ${names} as ${parsed.status || 'Present'} for today.`;
      if (parsed.workers.length === 1) {
        const w = await store.findOne('workers', { _id: parsed.workers[0]._id, userId: req.user.id });
        if (w) wageSummary = (await getFullWorkerSummary(req.user.id, w)).balance;
      }
    } else if (parsed.intent === 'RECORD_PAYMENT' && parsed.worker) {
      await store.create('payments', {
        userId: req.user.id,
        workerId: parsed.worker._id,
        amount: Number(parsed.amount),
        date: todayStr(),
        method: parsed.method || 'UPI',
        status: 'Completed',
        notes: 'Recorded via Voice Assistant',
      });
      await store.create('activities', {
        userId: req.user.id,
        type: 'voice',
        title: `Voice logged ₹${Number(parsed.amount).toLocaleString('en-IN')} payment to ${parsed.worker.name}`,
        description: `Method: ${parsed.method || 'UPI'}`,
        workerId: parsed.worker._id,
      });
      const summary = await getFullWorkerSummary(req.user.id, parsed.worker);
      wageSummary = summary.balance;
      spokenResponse = `Recorded payment of ₹${Number(parsed.amount).toLocaleString('en-IN')} to ${parsed.worker.name}. Remaining balance is ₹${summary.balance.outstandingBalance.toLocaleString('en-IN')}.`;
    } else if (parsed.intent === 'RECORD_ADVANCE' && parsed.worker) {
      await store.create('advances', {
        userId: req.user.id,
        workerId: parsed.worker._id,
        amount: Number(parsed.amount),
        date: todayStr(),
        notes: 'Recorded via Voice Assistant',
      });
      const summary = await getFullWorkerSummary(req.user.id, parsed.worker);
      wageSummary = summary.balance;
      spokenResponse = `Recorded advance of ₹${Number(parsed.amount).toLocaleString('en-IN')} for ${parsed.worker.name}. Remaining balance is ₹${summary.balance.outstandingBalance.toLocaleString('en-IN')}.`;
    } else {
      return res.status(400).json({ error: 'Unsupported or incomplete command.' });
    }

    res.json({ executed: true, spokenResponse, wageSummary });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ================= DEMO SEED =================
app.post('/api/demo/seed', authMiddleware, async (req, res) => {
  try {
    const result = await seedDemoDataForUser(req.user.id);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Start Server
async function start() {
  try {
    await connectDB();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[KaamKavach Server] Running on http://0.0.0.0:${PORT}`);
    });
    ensureDemoAccount().catch((err) => console.error('[KaamKavach Seed] Error:', err.message));
  } catch (err) {
    console.error('[KaamKavach Server] Startup aborted:', err.message);
    process.exit(1);
  }
}

start();
