/**
 * Wage Calculation Engine for KaamKavach
 * Computes exact earnings, overtime, advances, deductions, payments, and outstanding balance.
 */

function computeAttendanceDailyEarnings(record, dailyWage) {
  if (!record || record.confirmed === false) {
    return { baseWage: 0, overtimeWage: 0, total: 0 };
  }

  let baseWage = 0;
  if (record.status === 'Present') {
    baseWage = dailyWage;
  } else if (record.status === 'Half-day') {
    baseWage = Math.round(dailyWage * 0.5);
  } else {
    baseWage = 0;
  }

  const hourlyRate = dailyWage / 8;
  const overtimeWage = record.overtimeHours > 0
    ? Math.round(record.overtimeHours * hourlyRate)
    : 0;

  return {
    baseWage,
    overtimeWage,
    total: baseWage + overtimeWage,
  };
}

function calculateWorkerBalance(worker, attendanceRecords = [], payments = [], advances = [], deductions = []) {
  const dailyWage = Number(worker.dailyWage) || 0;

  let confirmedDays = 0;
  let halfDays = 0;
  let absentDays = 0;
  let totalHours = 0;
  let totalOvertimeHours = 0;
  let attendanceEarnings = 0;
  let overtimeEarnings = 0;

  // Deduplicate by date just in case
  const seenDates = new Set();
  for (const att of attendanceRecords) {
    if (att.date && seenDates.has(att.date)) continue;
    if (att.date) seenDates.add(att.date);
    if (att.confirmed === false) continue;

    if (att.status === 'Present') confirmedDays += 1;
    else if (att.status === 'Half-day') {
      halfDays += 1;
      confirmedDays += 0.5;
    } else if (att.status === 'Absent') {
      absentDays += 1;
    }

    totalHours += Number(att.hoursWorked) || 0;
    totalOvertimeHours += Number(att.overtimeHours) || 0;

    const { baseWage, overtimeWage } = computeAttendanceDailyEarnings(att, dailyWage);
    attendanceEarnings += baseWage;
    overtimeEarnings += overtimeWage;
  }

  const totalEarnings = attendanceEarnings + overtimeEarnings;

  const totalPayments = payments
    .filter((p) => p.status !== 'Pending')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const pendingPayments = payments
    .filter((p) => p.status === 'Pending')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  const totalAdvances = advances.reduce((sum, a) => sum + (Number(a.amount) || 0), 0);
  const totalDeductions = deductions.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);

  // Outstanding balance: Total earnings minus advances, deductions, and confirmed payments
  const outstandingBalance = Math.max(0, totalEarnings - totalAdvances - totalDeductions - totalPayments);

  return {
    workerId: worker._id,
    workerName: worker.name,
    dailyWage,
    confirmedDays,
    halfDays,
    absentDays,
    totalHours,
    totalOvertimeHours,
    attendanceEarnings,
    overtimeEarnings,
    totalEarnings,
    totalPayments,
    pendingPayments,
    totalAdvances,
    totalDeductions,
    outstandingBalance,
  };
}

module.exports = {
  computeAttendanceDailyEarnings,
  calculateWorkerBalance,
};
