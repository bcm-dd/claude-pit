/**
 * Receipt Parser - Main orchestrator for parsing email receipts
 * Coordinates merchant matching, amount extraction, date extraction, and cadence detection
 */

import { matchMerchant } from './merchantMatcher.js';
import { extractAmount } from './amountExtractor.js';
import { extractDates } from './dateExtractor.js';
import { detectCadence, calculateNextBillDate, CADENCES } from './cadenceDetector.js';

/**
 * Parse status values
 */
export const PARSE_STATUS = {
  PENDING: 'pending',
  PARSED: 'parsed',
  FAILED: 'failed',
  NEEDS_REVIEW: 'needs_review'
};

/**
 * Extract plan name from receipt text
 * @param {string} text - Receipt text
 * @param {string} merchantName - Merchant name for context
 * @returns {Object} Plan info
 */
function extractPlanName(text, merchantName) {
  if (!text) return { planName: null, confidence: 0 };

  const normalizedText = text.toLowerCase();

  // Common plan tier patterns
  const planPatterns = [
    // Explicit plan labels
    /(?:plan|tier|subscription|membership)[\s:]+([A-Za-z]+(?:\s+[A-Za-z]+)?)/gi,

    // Common plan names as standalone
    /\b(premium|pro|plus|basic|starter|business|enterprise|family|individual|team|personal|professional|standard|ultimate|essential)\b/gi,

    // Product-specific patterns
    /(?:spotify|netflix|hulu|disney\+?|youtube|adobe|microsoft|google)\s+(premium|pro|plus|family|individual|standard|basic)/gi
  ];

  for (const pattern of planPatterns) {
    pattern.lastIndex = 0;
    const match = pattern.exec(text);
    if (match && match[1]) {
      const planName = match[1].trim();
      // Filter out common false positives
      if (!['the', 'your', 'our', 'for', 'and', 'with'].includes(planName.toLowerCase())) {
        return {
          planName: capitalizeFirst(planName),
          confidence: 0.7
        };
      }
    }
  }

  return { planName: null, confidence: 0 };
}

/**
 * Capitalize first letter of string
 * @param {string} str - String to capitalize
 * @returns {string}
 */
function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

/**
 * Strip HTML tags and clean text
 * @param {string} html - HTML content
 * @returns {string} Plain text
 */
function stripHtml(html) {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Calculate overall confidence score
 * @param {Object} result - Parse result
 * @param {Object} merchantResult - Merchant match result
 * @returns {number} Confidence score (0-1)
 */
function calculateConfidence(result, merchantResult) {
  let score = 0;

  // Merchant recognition (30% weight)
  score += (merchantResult.confidence || 0) * 0.3;

  // Amount found (25% weight)
  if (result.amount !== null) {
    score += 0.25;
  }

  // Billing date found (15% weight)
  if (result.billingDate !== null) {
    score += 0.15;
  }

  // Cadence detected (15% weight)
  if (result.cadence && result.cadence !== CADENCES.UNKNOWN) {
    score += 0.15;
  }

  // Next date found (15% weight - bonus)
  if (result.nextBillDate !== null) {
    score += 0.15;
  }

  return Math.min(score, 1);
}

/**
 * Determine parse status based on results
 * @param {Object} result - Parse result
 * @returns {string} Parse status
 */
function determineParseStatus(result) {
  if (result.confidence >= 0.7) {
    return PARSE_STATUS.PARSED;
  }

  if (result.confidence >= 0.3) {
    // Parseable but needs confirmation
    if (!result.amount) {
      return PARSE_STATUS.NEEDS_REVIEW;
    }
    return PARSE_STATUS.PARSED;
  }

  // Low confidence
  return PARSE_STATUS.NEEDS_REVIEW;
}

/**
 * Parse an email receipt to extract subscription data
 * @param {Object} email - Email object
 * @param {string} email.from - From address
 * @param {string} email.fromName - Display name
 * @param {string} email.subject - Email subject
 * @param {string} email.textBody - Plain text body
 * @param {string} email.htmlBody - HTML body
 * @param {Date} email.receivedAt - When email was received
 * @returns {Object} Parsed receipt data
 */
export async function parseReceipt(email) {
  const {
    from,
    fromName,
    subject,
    textBody,
    htmlBody,
    receivedAt
  } = email;

  // Initialize result
  const result = {
    merchantName: null,
    merchantDomain: null,
    amount: null,
    currency: 'AUD',
    billingDate: null,
    nextBillDate: null,
    cadence: CADENCES.UNKNOWN,
    planName: null,
    confidence: 0,
    parseStatus: PARSE_STATUS.PENDING,
    parseError: null,
    parsedData: {}
  };

  try {
    // Get searchable text (prefer plain text, fall back to stripped HTML)
    const searchText = textBody || stripHtml(htmlBody) || '';
    const fullContext = `${subject || ''} ${searchText}`;

    // 1. Match merchant
    const merchantResult = matchMerchant(from);
    result.merchantName = merchantResult.displayName || merchantResult.name;
    result.merchantDomain = merchantResult.domain || extractDomain(from);
    result.parsedData.merchant = merchantResult;

    // 2. Extract amount
    const amountResult = extractAmount(fullContext);
    if (amountResult.amount !== null) {
      result.amount = amountResult.amount;
      // Default to AUD for this app, but could be detected
      result.currency = 'AUD';
      result.parsedData.amount = amountResult;
    }

    // 3. Extract dates
    const dateResult = extractDates(fullContext);
    result.billingDate = dateResult.billingDate || receivedAt;
    result.nextBillDate = dateResult.nextBillDate;
    result.parsedData.dates = dateResult;

    // 4. Detect cadence
    const cadenceResult = detectCadence({
      text: fullContext,
      amount: result.amount,
      billingDate: result.billingDate,
      nextBillDate: result.nextBillDate
    });
    result.cadence = cadenceResult.cadence;
    result.parsedData.cadence = cadenceResult;

    // 5. If we have billing date and cadence but no next date, calculate it
    if (result.billingDate && result.cadence !== CADENCES.UNKNOWN && !result.nextBillDate) {
      result.nextBillDate = calculateNextBillDate(result.billingDate, result.cadence);
    }

    // 6. Extract plan name
    const planResult = extractPlanName(fullContext, result.merchantName);
    result.planName = planResult.planName;
    result.parsedData.plan = planResult;

    // 7. Calculate overall confidence
    result.confidence = calculateConfidence(result, merchantResult);

    // 8. Determine parse status
    result.parseStatus = determineParseStatus(result);

  } catch (error) {
    result.parseStatus = PARSE_STATUS.FAILED;
    result.parseError = error.message;
    result.confidence = 0;
  }

  return result;
}

/**
 * Extract domain from email address
 * @param {string} email - Email address
 * @returns {string} Domain
 */
function extractDomain(email) {
  if (!email) return '';
  const match = email.match(/@([^>]+)/);
  return match ? match[1].toLowerCase() : '';
}

/**
 * Reparse a receipt with updated merchant data
 * @param {Object} receipt - Existing receipt from database
 * @returns {Object} Updated parse result
 */
export async function reparseReceipt(receipt) {
  return parseReceipt({
    from: receipt.fromAddress,
    fromName: receipt.fromName,
    subject: receipt.subject,
    textBody: receipt.rawText,
    htmlBody: receipt.rawHtml,
    receivedAt: receipt.receivedAt
  });
}

/**
 * Check if text likely contains a receipt
 * @param {string} text - Text to check
 * @param {string} subject - Email subject
 * @returns {boolean} True if likely a receipt
 */
export function isLikelyReceipt(text, subject = '') {
  const fullText = `${subject} ${text}`.toLowerCase();

  // Positive signals
  const receiptSignals = [
    'receipt', 'invoice', 'billing', 'payment',
    'subscription', 'charged', 'renewal', 'transaction',
    'order confirmation', 'payment confirmation',
    'your payment', 'payment processed'
  ];

  // Check for receipt signals
  const hasReceiptSignal = receiptSignals.some(signal => fullText.includes(signal));

  // Check for amount pattern
  const hasAmount = /\$[\d,.]+|\d+\.\d{2}/.test(text);

  return hasReceiptSignal && hasAmount;
}

export default {
  parseReceipt,
  reparseReceipt,
  isLikelyReceipt,
  PARSE_STATUS
};
