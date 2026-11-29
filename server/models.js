const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, default: 'Site Contractor' },
  languagePreference: { type: String, enum: ['en-IN', 'hi-IN', 'te-IN'], default: 'en-IN' },
  createdAt: { type: Date, default: Date.now },
});

const workerSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true },
  phone: { type: String, trim: true, default: '' },
  workType: { type: String, default: 'Construction' },
  dailyWage: { type: Number, required: true, min: 0 },
  isDemo: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});
workerSchema.index({ userId: 1, name: 1 });

const attendanceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true, index: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  status: { type: String, enum: ['Present', 'Half-day', 'Absent'], default: 'Present' },
  hoursWorked: { type: Number, default: 8, min: 0, max: 24 },
  overtimeHours: { type: Number, default: 0, min: 0, max: 16 },
  confirmed: { type: Boolean, default: true },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});
attendanceSchema.index({ userId: 1, workerId: 1, date: 1 }, { unique: true });

const paymentSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  date: { type: String, required: true }, // YYYY-MM-DD
  method: { type: String, enum: ['UPI', 'Cash', 'Bank Transfer'], default: 'UPI' },
  status: { type: String, enum: ['Completed', 'Pending'], default: 'Completed' },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const advanceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  date: { type: String, required: true },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

const deductionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker', required: true, index: true },
  amount: { type: Number, required: true, min: 0 },
  date: { type: String, required: true },
  reason: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const activityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: ['payment', 'attendance', 'voice', 'worker', 'advance', 'deduction'], required: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = {
  User: mongoose.model('User', userSchema),
  Worker: mongoose.model('Worker', workerSchema),
  Attendance: mongoose.model('Attendance', attendanceSchema),
  Payment: mongoose.model('Payment', paymentSchema),
  Advance: mongoose.model('Advance', advanceSchema),
  Deduction: mongoose.model('Deduction', deductionSchema),
  ActivityLog: mongoose.model('ActivityLog', activityLogSchema),
};
