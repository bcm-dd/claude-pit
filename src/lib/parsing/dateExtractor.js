/**
 * Date Extractor - Finds billing and renewal dates in receipt text
 */

// Month names and abbreviations
const MONTHS = {
  january: 0, jan: 0,
  february: 1, feb: 1,
  march: 2, mar: 2,
  april: 3, apr: 3,
  may: 4,
  june: 5, jun: 5,
  july: 6, jul: 6,
  august: 7, aug: 7,
  september: 8, sep: 8, sept: 8,
  october: 9, oct: 9,
  november: 10, nov: 10,
  december: 11, dec: 11
};

// Patterns for finding dates
const DATE_PATTERNS = [
  // MM/DD/YYYY or MM-DD-YYYY
  /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/g,

  // YYYY-MM-DD (ISO format)
  /(\d{4})-(\d{1,2})-(\d{1,2})/g,

  // Month DD, YYYY (e.g., "January 15, 2024")
  /([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/gi,

  // DD Month YYYY (e.g., "15 January 2024")
  /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]+),?\s+(\d{4})/gi,

  // Month DD (e.g., "January 15" - infer current/next year)
  /([A-Za-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?(?!\s*,?\s*\d{4})/gi,

  // DD/MM/YYYY (European format - lower priority)
  /(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/g
];

// Context patterns for billing date
const BILLING_DATE_PATTERNS = [
  /(?:charge|charged|billed|billing|payment|paid|transaction)(?:\s+(?:on|date))?[\s:]*(?:on\s+)?/gi,
  /(?:date|on)[\s:]+/gi,
  /(?:your\s+)?(?:subscription|renewal)[\s\w]*(?:on|date)[\s:]+/gi
];

// Context patterns for next billing date
const NEXT_DATE_PATTERNS = [
  /(?:next|upcoming|renew|renewal|expires?|valid until|through|until|ends?)[\s:]+/gi,
  /(?:will\s+(?:be\s+)?(?:charged|billed|renew)(?:ed)?|auto-?renews?)(?:\s+on)?[\s:]+/gi,
  /(?:next\s+(?:charge|payment|billing))(?:\s+(?:on|date))?[\s:]+/gi
];

/**
 * Parse a month name to month index (0-11)
 * @param {string} monthStr - Month name or abbreviation
 * @returns {number|null} Month index or null
 */
function parseMonth(monthStr) {
  if (!monthStr) return null;
  const key = monthStr.toLowerCase().trim();
  return MONTHS.hasOwnProperty(key) ? MONTHS[key] : null;
}

/**
 * Parse a date match into a Date object
 * @param {RegExpMatchArray} match - Regex match
 * @param {number} patternIndex - Which pattern matched
 * @returns {Date|null} Parsed date or null
 */
function parseMatch(match, patternIndex) {
  try {
    let year, month, day;

    switch (patternIndex) {
      case 0: // MM/DD/YYYY
        month = parseInt(match[1], 10) - 1;
        day = parseInt(match[2], 10);
        year = parseInt(match[3], 10);
        break;

      case 1: // YYYY-MM-DD
        year = parseInt(match[1], 10);
        month = parseInt(match[2], 10) - 1;
        day = parseInt(match[3], 10);
        break;

      case 2: // Month DD, YYYY
        month = parseMonth(match[1]);
        if (month === null) return null;
        day = parseInt(match[2], 10);
        year = parseInt(match[3], 10);
        break;

      case 3: // DD Month YYYY
        day = parseInt(match[1], 10);
        month = parseMonth(match[2]);
        if (month === null) return null;
        year = parseInt(match[3], 10);
        break;

      case 4: // Month DD (no year)
        month = parseMonth(match[1]);
        if (month === null) return null;
        day = parseInt(match[2], 10);
        // Infer year - if date is in past, use next year
        const now = new Date();
        year = now.getFullYear();
        const testDate = new Date(year, month, day);
        if (testDate < now) {
          year++;
        }
        break;

      case 5: // DD/MM/YYYY (European) - same as case 0 but swap day/month
        day = parseInt(match[1], 10);
        month = parseInt(match[2], 10) - 1;
        year = parseInt(match[3], 10);
        break;

      default:
        return null;
    }

    // Validate ranges
    if (month < 0 || month > 11) return null;
    if (day < 1 || day > 31) return null;
    if (year < 2000 || year > 2100) return null;

    const date = new Date(year, month, day);

    // Verify the date is valid (e.g., not Feb 31)
    if (date.getMonth() !== month) return null;

    return date;
  } catch {
    return null;
  }
}

/**
 * Find dates near context keywords
 * @param {string} text - Full text
 * @param {Array} contextPatterns - Patterns to search for context
 * @returns {Array} Found dates with context
 */
function findDatesWithContext(text, contextPatterns) {
  const results = [];

  for (const contextPattern of contextPatterns) {
    contextPattern.lastIndex = 0;
    let contextMatch;

    while ((contextMatch = contextPattern.exec(text)) !== null) {
      // Look for a date within 100 chars after the context
      const searchStart = contextMatch.index + contextMatch[0].length;
      const searchText = text.slice(searchStart, searchStart + 100);

      // Try each date pattern
      for (let i = 0; i < DATE_PATTERNS.length; i++) {
        const datePattern = new RegExp(DATE_PATTERNS[i].source, 'gi');
        const dateMatch = datePattern.exec(searchText);

        if (dateMatch) {
          const date = parseMatch(dateMatch, i);
          if (date) {
            results.push({
              date,
              context: contextMatch[0],
              confidence: 0.9 - (i * 0.05), // Higher confidence for earlier patterns
              rawMatch: dateMatch[0]
            });
            break; // Found a date for this context, move on
          }
        }
      }
    }
  }

  return results;
}

/**
 * Find all dates in text without context
 * @param {string} text - Text to search
 * @returns {Array} Found dates
 */
function findAllDates(text) {
  const results = [];

  for (let i = 0; i < DATE_PATTERNS.length; i++) {
    const pattern = new RegExp(DATE_PATTERNS[i].source, 'gi');
    let match;

    while ((match = pattern.exec(text)) !== null) {
      const date = parseMatch(match, i);
      if (date) {
        results.push({
          date,
          confidence: 0.5 - (i * 0.05),
          rawMatch: match[0],
          index: match.index
        });
      }
    }
  }

  return results;
}

/**
 * Extract billing and renewal dates from receipt text
 * @param {string} text - Receipt text content
 * @returns {Object} Extracted date info
 */
export function extractDates(text) {
  if (!text) {
    return {
      billingDate: null,
      nextBillDate: null,
      confidence: 0
    };
  }

  const normalizedText = text.replace(/\s+/g, ' ');

  // Find billing date with context
  const billingDates = findDatesWithContext(normalizedText, BILLING_DATE_PATTERNS);

  // Find next bill date with context
  const nextDates = findDatesWithContext(normalizedText, NEXT_DATE_PATTERNS);

  // Find all dates as fallback
  const allDates = findAllDates(normalizedText);

  // Select best billing date
  let billingDate = null;
  let billingConfidence = 0;

  if (billingDates.length > 0) {
    billingDates.sort((a, b) => b.confidence - a.confidence);
    billingDate = billingDates[0].date;
    billingConfidence = billingDates[0].confidence;
  } else if (allDates.length > 0) {
    // Use earliest date as billing date (usually the current charge)
    allDates.sort((a, b) => a.date - b.date);
    const now = new Date();
    const pastDates = allDates.filter(d => d.date <= now);
    if (pastDates.length > 0) {
      billingDate = pastDates[pastDates.length - 1].date; // Most recent past date
      billingConfidence = 0.4;
    }
  }

  // Select best next bill date
  let nextBillDate = null;
  let nextConfidence = 0;

  if (nextDates.length > 0) {
    nextDates.sort((a, b) => b.confidence - a.confidence);
    nextBillDate = nextDates[0].date;
    nextConfidence = nextDates[0].confidence;
  } else if (allDates.length > 0 && billingDate) {
    // Look for a future date as next bill date
    const futureDates = allDates.filter(d => d.date > billingDate);
    if (futureDates.length > 0) {
      futureDates.sort((a, b) => a.date - b.date);
      nextBillDate = futureDates[0].date;
      nextConfidence = 0.3;
    }
  }

  // Calculate overall confidence
  const overallConfidence = Math.max(billingConfidence, nextConfidence);

  return {
    billingDate,
    nextBillDate,
    billingConfidence,
    nextConfidence,
    confidence: overallConfidence,
    allDatesFound: allDates.length
  };
}

/**
 * Format date for display
 * @param {Date} date - Date to format
 * @param {string} format - Format style ('short', 'long', 'iso')
 * @returns {string} Formatted date
 */
export function formatDate(date, format = 'short') {
  if (!date) return '';

  switch (format) {
    case 'iso':
      return date.toISOString().split('T')[0];
    case 'long':
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    case 'short':
    default:
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
  }
}

/**
 * Calculate days until a date
 * @param {Date} date - Target date
 * @returns {number} Days until date (negative if past)
 */
export function daysUntil(date) {
  if (!date) return null;
  const now = new Date();
  const diffTime = date - now;
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export default {
  extractDates,
  formatDate,
  daysUntil
};
