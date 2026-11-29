const store = require('./dataStore');
const { hashPassword } = require('./auth');

function formatDateOffset(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

async function seedDemoDataForUser(userId) {
  // Check if user already has workers
  const existing = await store.find('workers', { userId });
  if (existing.length > 0) {
    return { message: 'Demo data already exists for this user', workers: existing };
  }

  // 1. Create Ravi Kumar (Exact hackathon demo worker)
  const ravi = await store.create('workers', {
    userId,
    name: 'Ravi Kumar',
    phone: '+91 98480 12345',
    workType: 'Construction',
    dailyWage: 700,
    isDemo: true,
  });

  // 10 confirmed workdays for Ravi => ₹7,000 total earnings
  for (let i = 0; i < 10; i++) {
    await store.upsertAttendance(userId, ravi._id, formatDateOffset(i), {
      status: 'Present',
      hoursWorked: 8,
      overtimeHours: 0,
      confirmed: true,
      notes: 'Demo confirmed workday',
    });
  }

  // ₹2,000 payment to Ravi => ₹5,000 outstanding balance
  await store.create('payments', {
    userId,
    workerId: ravi._id,
    amount: 2000,
    date: formatDateOffset(0),
    method: 'UPI',
    status: 'Completed',
    notes: 'Partial wage settlement #KK9042',
  });

  // 2. Create Suresh Babu
  const suresh = await store.create('workers', {
    userId,
    name: 'Suresh Babu',
    phone: '+91 98480 23456',
    workType: 'Housekeeping',
    dailyWage: 600,
    isDemo: true,
  });

  // 8 days, 1 with +2 hrs overtime (+150) => 4800 + 150 = 4950 earned
  for (let i = 0; i < 8; i++) {
    await store.upsertAttendance(userId, suresh._id, formatDateOffset(i), {
      status: 'Present',
      hoursWorked: 8,
      overtimeHours: i === 1 ? 2 : 0,
      confirmed: true,
      notes: i === 1 ? 'Overtime 2 hours' : 'Demo workday',
    });
  }
  await store.create('payments', {
    userId,
    workerId: suresh._id,
    amount: 1750,
    date: formatDateOffset(2),
    method: 'Cash',
    status: 'Completed',
    notes: 'Weekly cash payment',
  });

  // 3. Create Lakshmi Devi
  const lakshmi = await store.create('workers', {
    userId,
    name: 'Lakshmi Devi',
    phone: '+91 98480 34567',
    workType: 'Domestic work',
    dailyWage: 500,
    isDemo: true,
  });

  // 6 full days + 1 half-day today => 3000 + 250 = 3250 earned
  for (let i = 1; i <= 6; i++) {
    await store.upsertAttendance(userId, lakshmi._id, formatDateOffset(i), {
      status: 'Present',
      hoursWorked: 8,
      overtimeHours: 0,
      confirmed: true,
    });
  }
  await store.upsertAttendance(userId, lakshmi._id, formatDateOffset(0), {
    status: 'Half-day',
    hoursWorked: 4,
    overtimeHours: 0,
    confirmed: true,
  });
  await store.create('payments', {
    userId,
    workerId: lakshmi._id,
    amount: 1250,
    date: formatDateOffset(3),
    method: 'UPI',
    status: 'Completed',
    notes: 'UPI advance settlement',
  });

  // 4. Create Mahesh Verma
  const mahesh = await store.create('workers', {
    userId,
    name: 'Mahesh Verma',
    phone: '+91 98480 45678',
    workType: 'Construction',
    dailyWage: 750,
    isDemo: true,
  });
  await store.upsertAttendance(userId, mahesh._id, formatDateOffset(2), {
    status: 'Present',
    hoursWorked: 8,
    overtimeHours: 0,
    confirmed: true,
  });
  await store.upsertAttendance(userId, mahesh._id, formatDateOffset(1), {
    status: 'Present',
    hoursWorked: 8,
    overtimeHours: 0,
    confirmed: true,
  });
  await store.upsertAttendance(userId, mahesh._id, formatDateOffset(0), {
    status: 'Absent',
    hoursWorked: 0,
    overtimeHours: 0,
    confirmed: true,
  });
  await store.create('payments', {
    userId,
    workerId: mahesh._id,
    amount: 1500,
    date: formatDateOffset(1),
    method: 'Bank Transfer',
    status: 'Completed',
    notes: 'Full settlement',
  });

  // Activity Logs
  await store.create('activities', {
    userId,
    type: 'payment',
    title: 'Paid ₹2,000 to Ravi Kumar via UPI',
    description: 'Partial wage settlement',
    workerId: ravi._id,
  });
  await store.create('activities', {
    userId,
    type: 'voice',
    title: 'Voice command recorded attendance',
    description: '"Mark Ravi and Suresh present"',
    workerId: ravi._id,
  });
  await store.create('activities', {
    userId,
    type: 'attendance',
    title: 'Overtime logged for Suresh Babu',
    description: '+2 hours (₹150 extra)',
    workerId: suresh._id,
  });

  return { message: 'Demo data seeded successfully', count: 4 };
}

async function ensureDemoAccount() {
  const email = 'rajesh@kaamkavach.in';
  let user = await store.findOne('users', { email });
  if (!user) {
    const hashedPassword = await hashPassword('demo1234');
    user = await store.create('users', {
      name: 'Rajesh Kumar',
      email,
      password: hashedPassword,
      role: 'Site Contractor',
      languagePreference: 'en-IN',
    });
    await seedDemoDataForUser(user._id);
  }
  return user;
}

module.exports = { seedDemoDataForUser, ensureDemoAccount };
