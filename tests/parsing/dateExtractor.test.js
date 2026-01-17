import { describe, it, expect, beforeEach, vi } from 'vitest';
import { extractDates, formatDate, daysUntil } from '../../src/lib/parsing/dateExtractor.js';

describe('dateExtractor', () => {
  describe('extractDates', () => {
    it('extracts dates in MM/DD/YYYY format', () => {
      const result = extractDates('Payment date: 01/15/2024');
      expect(result.billingDate).toBeInstanceOf(Date);
      expect(result.billingDate.getMonth()).toBe(0); // January
      expect(result.billingDate.getDate()).toBe(15);
      expect(result.billingDate.getFullYear()).toBe(2024);
    });

    it('extracts dates in YYYY-MM-DD format', () => {
      const result = extractDates('Charged on 2024-03-20');
      expect(result.billingDate).toBeInstanceOf(Date);
      expect(result.billingDate.getMonth()).toBe(2); // March
      expect(result.billingDate.getDate()).toBe(20);
    });

    it('extracts dates in "Month DD, YYYY" format', () => {
      const result = extractDates('Invoice date: January 15, 2024');
      expect(result.billingDate).toBeInstanceOf(Date);
      expect(result.billingDate.getMonth()).toBe(0);
      expect(result.billingDate.getDate()).toBe(15);
    });

    it('extracts dates with ordinal suffixes', () => {
      const result = extractDates('Charged on March 3rd, 2024');
      expect(result.billingDate.getMonth()).toBe(2);
      expect(result.billingDate.getDate()).toBe(3);
    });

    it('extracts next billing date from renewal context', () => {
      const text = 'Payment date: January 15, 2024. Next renewal: February 15, 2024';
      const result = extractDates(text);
      expect(result.billingDate.getMonth()).toBe(0); // January
      expect(result.nextBillDate.getMonth()).toBe(1); // February
    });

    it('extracts next date from "auto-renews" context', () => {
      const text = 'Charged today. Auto-renews on March 1, 2024';
      const result = extractDates(text);
      expect(result.nextBillDate).not.toBeNull();
      expect(result.nextBillDate.getMonth()).toBe(2);
    });

    it('extracts next date from "valid until" context', () => {
      const text = 'Subscription valid until December 31, 2024';
      const result = extractDates(text);
      expect(result.nextBillDate).not.toBeNull();
      expect(result.nextBillDate.getMonth()).toBe(11);
    });

    it('handles "DD Month YYYY" format', () => {
      const result = extractDates('Paid on 15 January 2024');
      expect(result.billingDate.getMonth()).toBe(0);
      expect(result.billingDate.getDate()).toBe(15);
    });

    it('handles abbreviated month names', () => {
      const result = extractDates('Date: Feb 28, 2024');
      expect(result.billingDate.getMonth()).toBe(1);
      expect(result.billingDate.getDate()).toBe(28);
    });

    it('returns null for text without dates', () => {
      const result = extractDates('Thank you for your subscription');
      expect(result.billingDate).toBeNull();
      expect(result.nextBillDate).toBeNull();
    });

    it('returns null for empty input', () => {
      const result = extractDates('');
      expect(result.billingDate).toBeNull();
    });

    it('returns null for null input', () => {
      const result = extractDates(null);
      expect(result.billingDate).toBeNull();
    });

    it('identifies billing date from payment context', () => {
      const text = 'Transaction date: 02/15/2024. Thank you!';
      const result = extractDates(text);
      expect(result.billingDate).not.toBeNull();
    });

    it('handles multiple dates and picks appropriately', () => {
      const text = `
        Invoice created: January 1, 2024
        Payment processed: January 5, 2024
        Next payment: February 5, 2024
      `;
      const result = extractDates(text);
      expect(result.nextBillDate.getMonth()).toBe(1); // February
    });
  });

  describe('formatDate', () => {
    it('formats date in short format', () => {
      const date = new Date(2024, 0, 15); // January 15, 2024
      const formatted = formatDate(date, 'short');
      expect(formatted).toMatch(/Jan/);
      expect(formatted).toMatch(/15/);
      expect(formatted).toMatch(/2024/);
    });

    it('formats date in long format', () => {
      const date = new Date(2024, 0, 15);
      const formatted = formatDate(date, 'long');
      expect(formatted).toMatch(/January/);
      expect(formatted).toMatch(/15/);
    });

    it('formats date in ISO format', () => {
      const date = new Date(2024, 0, 15);
      const formatted = formatDate(date, 'iso');
      expect(formatted).toBe('2024-01-15');
    });

    it('returns empty string for null input', () => {
      expect(formatDate(null)).toBe('');
    });

    it('uses short format by default', () => {
      const date = new Date(2024, 5, 20);
      const formatted = formatDate(date);
      expect(formatted).toMatch(/Jun/);
    });
  });

  describe('daysUntil', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2024, 0, 15)); // January 15, 2024
    });

    it('calculates positive days for future dates', () => {
      const futureDate = new Date(2024, 0, 20); // January 20
      expect(daysUntil(futureDate)).toBe(5);
    });

    it('calculates negative days for past dates', () => {
      const pastDate = new Date(2024, 0, 10); // January 10
      expect(daysUntil(pastDate)).toBe(-5);
    });

    it('returns 0 for today', () => {
      const today = new Date(2024, 0, 15);
      const days = daysUntil(today);
      expect(days).toBeLessThanOrEqual(1);
      expect(days).toBeGreaterThanOrEqual(0);
    });

    it('returns null for null input', () => {
      expect(daysUntil(null)).toBeNull();
    });

    vi.useRealTimers();
  });
});
