const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { isConnected } = require('./db');
const { User, Worker, Attendance, Payment, Advance, Deduction, ActivityLog } = require('./models');

const FALLBACK_FILE = path.join(__dirname, '.fallback_db.json');

function genId() {
  return crypto.randomBytes(12).toString('hex');
}

function loadFallback() {
  try {
    if (fs.existsSync(FALLBACK_FILE)) {
      return JSON.parse(fs.readFileSync(FALLBACK_FILE, 'utf8'));
    }
  } catch (e) {
    console.warn('Error reading fallback DB:', e.message);
  }
  return {
    users: [],
    workers: [],
    attendance: [],
    payments: [],
    advances: [],
    deductions: [],
    activities: [],
  };
}

function saveFallback(data) {
  try {
    fs.writeFileSync(FALLBACK_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.warn('Error writing fallback DB:', e.message);
  }
}

const MODELS = {
  users: User,
  workers: Worker,
  attendance: Attendance,
  payments: Payment,
  advances: Advance,
  deductions: Deduction,
  activities: ActivityLog,
};

function matchesFilter(doc, filter) {
  for (const [k, v] of Object.entries(filter)) {
    if (String(doc[k]) !== String(v)) return false;
  }
  return true;
}

const store = {
  async find(col, filter = {}, sortObj = null) {
    if (isConnected()) {
      let q = MODELS[col].find(filter);
      if (sortObj) q = q.sort(sortObj);
      return q.lean();
    }
    const data = loadFallback();
    let results = (data[col] || []).filter((d) => matchesFilter(d, filter));
    if (sortObj) {
      const [key, dir] = Object.entries(sortObj)[0];
      results.sort((a, b) => {
        if (a[key] < b[key]) return dir === -1 ? 1 : -1;
        if (a[key] > b[key]) return dir === -1 ? -1 : 1;
        return 0;
      });
    }
    return results;
  },

  async findOne(col, filter = {}) {
    if (isConnected()) {
      return MODELS[col].findOne(filter).lean();
    }
    const data = loadFallback();
    return (data[col] || []).find((d) => matchesFilter(d, filter)) || null;
  },

  async create(col, docData) {
    if (isConnected()) {
      const created = await MODELS[col].create(docData);
      return created.toObject();
    }
    const data = loadFallback();
    const doc = {
      _id: genId(),
      createdAt: new Date().toISOString(),
      ...docData,
    };
    data[col] = data[col] || [];
    data[col].push(doc);
    saveFallback(data);
    return doc;
  },

  async updateOne(col, filter, update) {
    if (isConnected()) {
      return MODELS[col].findOneAndUpdate(filter, { $set: update }, { new: true }).lean();
    }
    const data = loadFallback();
    const idx = (data[col] || []).findIndex((d) => matchesFilter(d, filter));
    if (idx === -1) return null;
    data[col][idx] = { ...data[col][idx], ...update };
    saveFallback(data);
    return data[col][idx];
  },

  async upsertAttendance(userId, workerId, date, update) {
    if (isConnected()) {
      return Attendance.findOneAndUpdate(
        { userId, workerId, date },
        { $set: { ...update, userId, workerId, date } },
        { new: true, upsert: true }
      ).lean();
    }
    const data = loadFallback();
    data.attendance = data.attendance || [];
    const idx = data.attendance.findIndex(
      (a) => String(a.userId) === String(userId) && String(a.workerId) === String(workerId) && a.date === date
    );
    if (idx !== -1) {
      data.attendance[idx] = { ...data.attendance[idx], ...update };
      saveFallback(data);
      return data.attendance[idx];
    }
    const doc = { _id: genId(), userId, workerId, date, createdAt: new Date().toISOString(), ...update };
    data.attendance.push(doc);
    saveFallback(data);
    return doc;
  },

  async deleteOne(col, filter) {
    if (isConnected()) {
      return MODELS[col].findOneAndDelete(filter).lean();
    }
    const data = loadFallback();
    const idx = (data[col] || []).findIndex((d) => matchesFilter(d, filter));
    if (idx === -1) return null;
    const deleted = data[col].splice(idx, 1)[0];
    saveFallback(data);
    return deleted;
  },

  async deleteMany(col, filter) {
    if (isConnected()) {
      return MODELS[col].deleteMany(filter);
    }
    const data = loadFallback();
    data[col] = (data[col] || []).filter((d) => !matchesFilter(d, filter));
    saveFallback(data);
    return { deleted: true };
  },
};

module.exports = store;
