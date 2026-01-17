/**
 * Amount Extractor - Finds monetary amounts in receipt text
 */

// Common patterns for finding amounts in receipts
const AMOUNT_PATTERNS = [
  // Explicit total patterns (highest priority)
  /(?:total|amount|charge|paid|payment|price|cost|sum)[\s:]*\$?\s*(\d{1,6}(?:,\d{3})*(?:\.\d{2})?)/gi,

  // "You paid $X.XX" pattern
  /you(?:'ve)?\s+(?:paid|were charged|will be charged)[\s:]*\$?\s*(\d{1,6}(?:,\d{3})*(?:\.\d{2})?)/gi,

  // "Your payment of $X.XX" pattern
  /(?:your|a)\s+(?:payment|charge|subscription)(?:\s+of)?[\s:]*\$?\s*(\d{1,6}(?:,\d{3})*(?:\.\d{2})?)/gi,

  // Billed amount patterns
  /(?:billed|billing|charged|charging)[\s:]*\$?\s*(\d{1,6}(?:,\d{3})*(?:\.\d{2})?)/gi,

  // Renewal amount patterns
  /(?:renew|renewal|recurring)[\s\w]*\$?\s*(\d{1,6}(?:,\d{3})*(?:\.\d{2})?)/gi,

  // Currency symbol patterns
  /\$\s*(\d{1,6}(?:,\d{3})*\.\d{2})/g,

  // USD patterns
  /(\d{1,6}(?:,\d{3})*\.\d{2})\s*(?:USD|usd)/g,

  // Generic decimal number (lowest priority)
  /(\d{1,6}(?:,\d{3})*\.\d{2})/g
];

// Patterns that indicate the amount is NOT a subscription price
const NEGATIVE_PATTERNS = [
  /tax/i,
  /discount/i,
  /savings/i,
  /credit/i,
  /refund/i,
  /balance/i,
  /account.*number/i
];

/**
 * Parse amount string to float
 * @param {string} amountStr - Amount string (e.g., "1,234.56")
 * @returns {number} Parsed amount
 */
function parseAmount(amountStr) {
  if (!amountStr) return null;
  // Remove commas and parse
  return parseFloat(amountStr.replace(/,/g, ''));
}

/**
 * Check if amount is reasonable for a subscription
 * @param {number} amount - Amount to check
 * @returns {boolean}
 */
function isReasonableSubscriptionAmount(amount) {
  // Most subscriptions are between $0.99 and $500/month
  return amount >= 0.99 && amount <= 500;
}

/**
 * Check if surrounding context indicates this is NOT a subscription price
 * @param {string} text - Full text
 * @param {number} matchIndex - Index of match in text
 * @returns {boolean} True if this appears to be a valid price context
 */
function isValidPriceContext(text, matchIndex) {
  // Get surrounding context (50 chars before and after)
  const start = Math.max(0, matchIndex - 50);
  const end = Math.min(text.length, matchIndex + 50);
  const context = text.slice(start, end).toLowerCase();

  // Check for negative patterns
  for (const pattern of NEGATIVE_PATTERNS) {
    if (pattern.test(context)) {
      return false;
    }
  }

  return true;
}

/**
 * Extract amount from receipt text
 * @param {string} text - Receipt text content
 * @returns {Object} Extracted amount info
 */
export function extractAmount(text) {
  if (!text) {
    return {
      amount: null,
      confidence: 0,
      matchType: 'none'
    };
  }

  const normalizedText = text.replace(/\s+/g, ' ');
  const candidates = [];

  // Try each pattern in priority order
  for (let i = 0; i < AMOUNT_PATTERNS.length; i++) {
    const pattern = AMOUNT_PATTERNS[i];
    // Reset regex state
    pattern.lastIndex = 0;

    let match;
    while ((match = pattern.exec(normalizedText)) !== null) {
      const amountStr = match[1];
      const amount = parseAmount(amountStr);

      if (amount && isReasonableSubscriptionAmount(amount) && isValidPriceContext(normalizedText, match.index)) {
        // Calculate confidence based on pattern priority and context
        const patternConfidence = 1 - (i * 0.1); // Higher patterns = higher confidence

        candidates.push({
          amount,
          confidence: Math.max(0.3, patternConfidence),
          matchType: i < 5 ? 'explicit' : 'inferred',
          rawMatch: match[0],
          patternIndex: i
        });
      }
    }
  }

  if (candidates.length === 0) {
    return {
      amount: null,
      confidence: 0,
      matchType: 'none'
    };
  }

  // Sort by confidence, then prefer explicit matches
  candidates.sort((a, b) => {
    if (a.confidence !== b.confidence) return b.confidence - a.confidence;
    if (a.matchType !== b.matchType) return a.matchType === 'explicit' ? -1 : 1;
    return 0;
  });

  // Return best candidate
  const best = candidates[0];
  return {
    amount: best.amount,
    confidence: best.confidence,
    matchType: best.matchType,
    rawMatch: best.rawMatch,
    alternates: candidates.slice(1, 3) // Include top alternatives
  };
}

/**
 * Extract all amounts from text (for debugging/analysis)
 * @param {string} text - Receipt text
 * @returns {Array} All found amounts
 */
export function extractAllAmounts(text) {
  if (!text) return [];

  const amounts = [];
  const pattern = /\$?\s*(\d{1,6}(?:,\d{3})*\.\d{2})/g;

  let match;
  while ((match = pattern.exec(text)) !== null) {
    const amount = parseAmount(match[1]);
    if (amount) {
      amounts.push({
        amount,
        rawMatch: match[0],
        index: match.index
      });
    }
  }

  return amounts;
}

/**
 * Format amount for display
 * @param {number} amount - Amount to format
 * @param {string} currency - Currency code (default: USD)
 * @returns {string} Formatted amount
 */
export function formatAmount(amount, currency = 'USD') {
  if (amount === null || amount === undefined) return '';

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency
  }).format(amount);
}

export default {
  extractAmount,
  extractAllAmounts,
  formatAmount
};
