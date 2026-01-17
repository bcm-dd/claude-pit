/**
 * Cadence Detector - Detects subscription billing frequency
 */

// Cadence types
export const CADENCES = {
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  QUARTERLY: 'quarterly',
  YEARLY: 'yearly',
  UNKNOWN: 'unknown'
};

// Patterns that indicate specific cadences
const CADENCE_PATTERNS = {
  weekly: [
    /(?:weekly|per\s+week|\/\s*week|each\s+week|every\s+week)/gi,
    /(?:7[\s-]day|seven[\s-]day)/gi,
    /billed?\s+(?:every|each)\s+(?:7|seven)\s+days?/gi
  ],
  monthly: [
    /(?:monthly|per\s+month|\/\s*month|\/\s*mo|each\s+month|every\s+month)/gi,
    /(?:30[\s-]day|thirty[\s-]day)/gi,
    /billed?\s+(?:every|each)\s+month/gi,
    /(?:\$[\d.]+)\s*\/\s*mo(?:nth)?/gi
  ],
  quarterly: [
    /(?:quarterly|per\s+quarter|every\s+(?:3|three)\s+months?)/gi,
    /(?:90[\s-]day|ninety[\s-]day)/gi,
    /billed?\s+(?:every|each)\s+(?:3|three)\s+months?/gi
  ],
  yearly: [
    /(?:yearly|annual(?:ly)?|per\s+year|\/\s*year|\/\s*yr|each\s+year|every\s+year)/gi,
    /(?:365[\s-]day|one[\s-]year|1[\s-]year)/gi,
    /billed?\s+(?:every|each)\s+year/gi,
    /(?:\$[\d.]+)\s*\/\s*(?:year|yr)/gi,
    /annual\s+(?:subscription|plan|membership)/gi
  ]
};

// Amount ranges that suggest cadences (as sanity check)
const TYPICAL_AMOUNTS = {
  weekly: { min: 1, max: 50 },
  monthly: { min: 1, max: 100 },
  quarterly: { min: 10, max: 300 },
  yearly: { min: 20, max: 1000 }
};

// Plan name patterns that suggest cadences
const PLAN_NAME_PATTERNS = {
  monthly: [/monthly\s+plan/gi, /month[\s-]to[\s-]month/gi],
  yearly: [/annual\s+plan/gi, /yearly\s+plan/gi, /year\s+plan/gi]
};

/**
 * Detect cadence from text patterns
 * @param {string} text - Receipt text
 * @returns {Object} Detected cadence info
 */
function detectFromText(text) {
  if (!text) return null;

  const normalizedText = text.toLowerCase();
  const matches = {};

  for (const [cadence, patterns] of Object.entries(CADENCE_PATTERNS)) {
    matches[cadence] = 0;
    for (const pattern of patterns) {
      pattern.lastIndex = 0;
      const found = normalizedText.match(pattern);
      if (found) {
        matches[cadence] += found.length;
      }
    }
  }

  // Find cadence with most matches
  let bestCadence = null;
  let bestCount = 0;

  for (const [cadence, count] of Object.entries(matches)) {
    if (count > bestCount) {
      bestCount = count;
      bestCadence = cadence;
    }
  }

  if (bestCadence && bestCount > 0) {
    return {
      cadence: bestCadence,
      confidence: Math.min(0.9, 0.5 + (bestCount * 0.15)),
      source: 'text_pattern',
      matchCount: bestCount
    };
  }

  return null;
}

/**
 * Infer cadence from amount (rough heuristic)
 * @param {number} amount - Subscription amount
 * @returns {Object|null} Inferred cadence or null
 */
function inferFromAmount(amount) {
  if (!amount) return null;

  // Check for typical yearly amounts (usually higher)
  if (amount >= 50 && amount <= 500) {
    // Could be yearly - but low confidence
    return {
      cadence: CADENCES.YEARLY,
      confidence: 0.3,
      source: 'amount_heuristic'
    };
  }

  // Most subscriptions under $50 are monthly
  if (amount >= 1 && amount <= 50) {
    return {
      cadence: CADENCES.MONTHLY,
      confidence: 0.3,
      source: 'amount_heuristic'
    };
  }

  return null;
}

/**
 * Infer cadence from billing date interval
 * @param {Date} billingDate - Current billing date
 * @param {Date} nextBillDate - Next billing date
 * @returns {Object|null} Inferred cadence or null
 */
function inferFromDates(billingDate, nextBillDate) {
  if (!billingDate || !nextBillDate) return null;

  const diffDays = Math.round((nextBillDate - billingDate) / (1000 * 60 * 60 * 24));

  // Weekly: ~7 days
  if (diffDays >= 5 && diffDays <= 9) {
    return {
      cadence: CADENCES.WEEKLY,
      confidence: 0.85,
      source: 'date_interval',
      daysBetween: diffDays
    };
  }

  // Monthly: ~28-31 days
  if (diffDays >= 27 && diffDays <= 32) {
    return {
      cadence: CADENCES.MONTHLY,
      confidence: 0.9,
      source: 'date_interval',
      daysBetween: diffDays
    };
  }

  // Quarterly: ~90 days
  if (diffDays >= 85 && diffDays <= 95) {
    return {
      cadence: CADENCES.QUARTERLY,
      confidence: 0.85,
      source: 'date_interval',
      daysBetween: diffDays
    };
  }

  // Yearly: ~365 days
  if (diffDays >= 360 && diffDays <= 370) {
    return {
      cadence: CADENCES.YEARLY,
      confidence: 0.9,
      source: 'date_interval',
      daysBetween: diffDays
    };
  }

  return null;
}

/**
 * Detect cadence from subscription history
 * @param {Array} history - Array of {date: Date, amount: number} objects
 * @returns {Object|null} Inferred cadence or null
 */
export function inferFromHistory(history) {
  if (!history || history.length < 2) return null;

  // Sort by date
  const sorted = [...history].sort((a, b) => a.date - b.date);

  // Calculate intervals between charges
  const intervals = [];
  for (let i = 1; i < sorted.length; i++) {
    const days = Math.round((sorted[i].date - sorted[i-1].date) / (1000 * 60 * 60 * 24));
    intervals.push(days);
  }

  // Find most common interval
  const intervalCounts = {};
  for (const interval of intervals) {
    // Round to nearest typical period
    let rounded;
    if (interval <= 10) rounded = 7;
    else if (interval <= 35) rounded = 30;
    else if (interval <= 100) rounded = 90;
    else rounded = 365;

    intervalCounts[rounded] = (intervalCounts[rounded] || 0) + 1;
  }

  let bestInterval = null;
  let bestCount = 0;
  for (const [interval, count] of Object.entries(intervalCounts)) {
    if (count > bestCount) {
      bestCount = count;
      bestInterval = parseInt(interval);
    }
  }

  if (!bestInterval) return null;

  const cadenceMap = {
    7: CADENCES.WEEKLY,
    30: CADENCES.MONTHLY,
    90: CADENCES.QUARTERLY,
    365: CADENCES.YEARLY
  };

  return {
    cadence: cadenceMap[bestInterval] || CADENCES.UNKNOWN,
    confidence: Math.min(0.95, 0.6 + (bestCount * 0.1)),
    source: 'history',
    typicalInterval: bestInterval,
    sampleSize: intervals.length
  };
}

/**
 * Detect subscription cadence from all available signals
 * @param {Object} params - Detection parameters
 * @param {string} params.text - Receipt text
 * @param {number} params.amount - Subscription amount
 * @param {Date} params.billingDate - Current billing date
 * @param {Date} params.nextBillDate - Next billing date
 * @returns {Object} Detected cadence info
 */
export function detectCadence({ text, amount, billingDate, nextBillDate }) {
  const results = [];

  // Try text-based detection (highest priority)
  const textResult = detectFromText(text);
  if (textResult) results.push(textResult);

  // Try date-based detection
  const dateResult = inferFromDates(billingDate, nextBillDate);
  if (dateResult) results.push(dateResult);

  // Try amount-based heuristic (lowest priority)
  const amountResult = inferFromAmount(amount);
  if (amountResult) results.push(amountResult);

  if (results.length === 0) {
    return {
      cadence: CADENCES.UNKNOWN,
      confidence: 0,
      source: 'none'
    };
  }

  // Sort by confidence and return best
  results.sort((a, b) => b.confidence - a.confidence);
  return results[0];
}

/**
 * Calculate next billing date based on cadence
 * @param {Date} lastBillDate - Last billing date
 * @param {string} cadence - Cadence type
 * @returns {Date|null} Next billing date
 */
export function calculateNextBillDate(lastBillDate, cadence) {
  if (!lastBillDate || !cadence || cadence === CADENCES.UNKNOWN) {
    return null;
  }

  const next = new Date(lastBillDate);

  switch (cadence) {
    case CADENCES.WEEKLY:
      next.setDate(next.getDate() + 7);
      break;
    case CADENCES.MONTHLY:
      next.setMonth(next.getMonth() + 1);
      break;
    case CADENCES.QUARTERLY:
      next.setMonth(next.getMonth() + 3);
      break;
    case CADENCES.YEARLY:
      next.setFullYear(next.getFullYear() + 1);
      break;
    default:
      return null;
  }

  return next;
}

/**
 * Get human-readable cadence label
 * @param {string} cadence - Cadence type
 * @returns {string} Human-readable label
 */
export function getCadenceLabel(cadence) {
  const labels = {
    [CADENCES.WEEKLY]: 'Weekly',
    [CADENCES.MONTHLY]: 'Monthly',
    [CADENCES.QUARTERLY]: 'Quarterly',
    [CADENCES.YEARLY]: 'Yearly',
    [CADENCES.UNKNOWN]: 'Unknown'
  };
  return labels[cadence] || 'Unknown';
}

export default {
  CADENCES,
  detectCadence,
  inferFromHistory,
  calculateNextBillDate,
  getCadenceLabel
};
