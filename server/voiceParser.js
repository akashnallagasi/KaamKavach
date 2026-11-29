/**
 * Multilingual Voice Command Parser (English, Hindi, Telugu)
 * Extracts intent, target worker(s), numeric values (amount, hours, wage), and attendance status.
 */

const NAME_ALIASES = {
  'రవి': 'ravi',
  'रवि': 'ravi',
  'లక్ష్మి': 'lakshmi',
  'लक्ष्मी': 'lakshmi',
  'సురేష్': 'suresh',
  'सुरेश': 'suresh',
  'మహేష్': 'mahesh',
  'महेश': 'mahesh',
  'కిరణ్': 'kiran',
  'किरण': 'kiran',
};

const WORD_NUMBERS = {
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12,
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, आठ: 8, दस: 10,
  ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఎనిమిది: 8, పది: 10,
};

function normalizeText(text = '') {
  let normalized = text.trim();
  for (const [nativeName, latinName] of Object.entries(NAME_ALIASES)) {
    normalized = normalized.replaceAll(nativeName, latinName);
  }
  return normalized;
}

function extractNumbers(text) {
  const cleaned = text.replace(/₹|,/g, ' ');
  const digitMatches = cleaned.match(/\d+(\.\d+)?/g);
  if (digitMatches && digitMatches.length > 0) {
    return digitMatches.map(Number);
  }
  const lower = cleaned.toLowerCase();
  for (const [word, num] of Object.entries(WORD_NUMBERS)) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(lower)) {
      return [num];
    }
  }
  return [];
}

function findMatchingWorkers(normalizedText, workers = []) {
  const lower = normalizedText.toLowerCase();
  const matched = [];
  for (const w of workers) {
    const fullName = w.name.toLowerCase();
    const firstName = fullName.split(/\s+/)[0];
    if (lower.includes(fullName) || (firstName.length >= 2 && new RegExp(`\\b${firstName}`, 'i').test(lower))) {
      matched.push(w);
    }
  }
  return matched;
}

function parseVoiceCommand(rawText, workers = [], language = 'en-IN') {
  const normalized = normalizeText(rawText);
  const lower = normalized.toLowerCase();
  const numbers = extractNumbers(normalized);
  const matchedWorkers = findMatchingWorkers(normalized, workers);
  const primaryWorker = matchedWorkers[0] || null;

  // 1. Check Worker Creation: "Add Kiran as a worker" / "Add Ravi" / "daily wage is 700"
  if (
    (/\badd\b.*\bworker\b/i.test(lower) || /\bnew worker\b/i.test(lower) || /\badd\s+[a-z]+/i.test(lower)) &&
    !lower.includes('attendance') &&
    !lower.includes('overtime') &&
    !lower.includes('advance') &&
    !lower.includes('payment')
  ) {
    const nameMatch = normalized.match(/add\s+([A-Za-z\s]+?)(?:\s+as|\s+with|\s+daily|\s*$)/i);
    const extractedName = nameMatch ? nameMatch[1].trim() : '';
    const wage = numbers[0] || 600;
    if (extractedName && extractedName.toLowerCase() !== 'a') {
      return {
        intent: 'ADD_WORKER',
        requiresConfirmation: true,
        workerName: extractedName,
        dailyWage: wage,
        summary: `Add new worker "${extractedName}" with daily wage ₹${wage}`,
        language,
      };
    }
  }

  // Update daily wage: "Ravi's daily wage is 700 rupees"
  if (/\bdaily wage\b/i.test(lower) || /\bwage is\b/i.test(lower)) {
    const amount = numbers[0];
    if (primaryWorker && amount) {
      return {
        intent: 'UPDATE_WAGE',
        requiresConfirmation: true,
        worker: primaryWorker,
        dailyWage: amount,
        summary: `Update ${primaryWorker.name}'s daily wage to ₹${amount}/day`,
        language,
      };
    }
  }

  // 2. Show Workers
  if (/\bshow\b.*\bworkers\b/i.test(lower) || /\blist\b.*\bworkers\b/i.test(lower)) {
    return {
      intent: 'SHOW_WORKERS',
      requiresConfirmation: false,
      summary: `Showing all ${workers.length} registered workers`,
      language,
    };
  }

  // 3. Payment / Advance recording
  const isAdvance = /\badvance\b|\bఅడ్వాన్స్\b|\bअग्रिम\b|\bपेशगी\b/i.test(lower);
  const isPaid =
    /\bpaid\b|\bpay\b|\bgive\b|\bచెల్లించిన\b|\bఇచ్చాను\b|\bदिए\b|\bदेना\b|\bभुगतान\b/i.test(lower) &&
    !(/\bhow much\b|\bowe\b|\bఎంత\b|\bकितने\b|\bhistory\b/i.test(lower));

  if (isAdvance && primaryWorker && numbers[0]) {
    return {
      intent: 'RECORD_ADVANCE',
      requiresConfirmation: true,
      worker: primaryWorker,
      amount: numbers[0],
      summary: `Record advance of ₹${numbers[0].toLocaleString('en-IN')} for ${primaryWorker.name}`,
      language,
    };
  }

  if (isPaid && primaryWorker && numbers[0]) {
    return {
      intent: 'RECORD_PAYMENT',
      requiresConfirmation: true,
      worker: primaryWorker,
      amount: numbers[0],
      method: lower.includes('cash') ? 'Cash' : 'UPI',
      summary: `Record payment of ₹${numbers[0].toLocaleString('en-IN')} to ${primaryWorker.name}`,
      language,
    };
  }

  // 4. Attendance / Overtime
  const isOvertime = /\bovertime\b|\bot\b|\bओवरटाइम\b/i.test(lower);
  const isAttendance =
    /\bpresent\b|\babsent\b|\bhalf[\s-]?day\b|\bmark\b|\bworked\b|\bहाज़िरी\b|\bహాజరు\b/i.test(lower);

  if (isOvertime && primaryWorker) {
    const otHours = numbers[0] || 2;
    return {
      intent: 'MARK_ATTENDANCE',
      requiresConfirmation: true,
      workers: matchedWorkers,
      status: 'Present',
      hoursWorked: 8,
      overtimeHours: otHours,
      summary: `Log ${otHours} hours overtime for ${primaryWorker.name} today`,
      language,
    };
  }

  if (isAttendance && matchedWorkers.length > 0) {
    let status = 'Present';
    let hoursWorked = numbers[0] || 8;
    if (/\babsent\b/i.test(lower)) {
      status = 'Absent';
      hoursWorked = 0;
    } else if (/\bhalf[\s-]?day\b/i.test(lower)) {
      status = 'Half-day';
      hoursWorked = 4;
    }
    const names = matchedWorkers.map((w) => w.name).join(' and ');
    return {
      intent: 'MARK_ATTENDANCE',
      requiresConfirmation: true,
      workers: matchedWorkers,
      status,
      hoursWorked,
      overtimeHours: 0,
      summary: `Mark ${names} as ${status} (${hoursWorked} hrs) for today`,
      language,
    };
  }

  // 5. Payment history query
  if (/\bpayment history\b|\bpayments\b/i.test(lower) && primaryWorker) {
    return {
      intent: 'QUERY_PAYMENT_HISTORY',
      requiresConfirmation: false,
      worker: primaryWorker,
      summary: `Fetching payment history for ${primaryWorker.name}`,
      language,
    };
  }

  // 6. Wage / Balance / Days worked questions (Default for queries mentioning a worker)
  if (
    primaryWorker &&
    (/\bowe\b|\bearned\b|\bbalance\b|\bhow much\b|\bhow many\b|\bdays\b|\bpaid\b|\bఎంత\b|\bడబ్బులు\b|\bఎన్ని రోజులు\b|\bकितने\b|\bपैसे\b|\bदिन\b/i.test(lower) ||
      matchedWorkers.length > 0)
  ) {
    let queryType = 'balance';
    if (/\bhow many days\b|\bఎన్ని రోజులు\b|\bकितने दिन\b/i.test(lower)) {
      queryType = 'days';
    } else if (/\bearned\b/i.test(lower)) {
      queryType = 'earned';
    } else if (/\balready paid\b|\bhave i paid\b/i.test(lower)) {
      queryType = 'paid';
    }
    return {
      intent: 'QUERY_WAGE',
      requiresConfirmation: false,
      worker: primaryWorker,
      queryType,
      summary: `Check ${primaryWorker.name}'s wage & balance from database`,
      language,
    };
  }

  // Unknown or ambiguous
  return {
    intent: 'UNKNOWN',
    requiresConfirmation: false,
    summary: 'Could not clearly understand the command. Please edit the text or try asking about a worker.',
    language,
  };
}

module.exports = { parseVoiceCommand };
