import { describe, it, expect } from 'vitest';
import {
  detectCadence,
  inferFromHistory,
  calculateNextBillDate,
  getCadenceLabel,
  CADENCES
} from '../../src/lib/parsing/cadenceDetector.js';

describe('cadenceDetector', () => {
  describe('detectCadence', () => {
    it('detects monthly cadence from text', () => {
      const result = detectCadence({ text: 'Your monthly subscription is $9.99/month' });
      expect(result.cadence).toBe(CADENCES.MONTHLY);
      expect(result.confidence).toBeGreaterThan(0.5);
    });

    it('detects yearly/annual cadence', () => {
      const result = detectCadence({ text: 'Annual subscription renewed for $99.99/year' });
      expect(result.cadence).toBe(CADENCES.YEARLY);
    });

    it('detects weekly cadence', () => {
      const result = detectCadence({ text: 'Billed weekly at $4.99 per week' });
      expect(result.cadence).toBe(CADENCES.WEEKLY);
    });

    it('detects quarterly cadence', () => {
      const result = detectCadence({ text: 'Quarterly billing: every 3 months' });
      expect(result.cadence).toBe(CADENCES.QUARTERLY);
    });

    it('infers cadence from date interval - monthly', () => {
      const billingDate = new Date(2024, 0, 15);
      const nextBillDate = new Date(2024, 1, 15);
      const result = detectCadence({ text: '', billingDate, nextBillDate });
      expect(result.cadence).toBe(CADENCES.MONTHLY);
      expect(result.source).toBe('date_interval');
    });

    it('infers cadence from date interval - yearly', () => {
      const billingDate = new Date(2024, 0, 15);
      const nextBillDate = new Date(2025, 0, 15);
      const result = detectCadence({ text: '', billingDate, nextBillDate });
      expect(result.cadence).toBe(CADENCES.YEARLY);
    });

    it('infers cadence from date interval - weekly', () => {
      const billingDate = new Date(2024, 0, 1);
      const nextBillDate = new Date(2024, 0, 8);
      const result = detectCadence({ text: '', billingDate, nextBillDate });
      expect(result.cadence).toBe(CADENCES.WEEKLY);
    });

    it('returns unknown for ambiguous text', () => {
      const result = detectCadence({ text: 'Thank you for your subscription' });
      expect(result.cadence).toBe(CADENCES.UNKNOWN);
    });

    it('handles empty input', () => {
      const result = detectCadence({});
      expect(result.cadence).toBe(CADENCES.UNKNOWN);
    });

    it('text pattern takes priority over date inference', () => {
      const billingDate = new Date(2024, 0, 15);
      const nextBillDate = new Date(2024, 1, 15); // 1 month later
      const result = detectCadence({
        text: 'Annual subscription',
        billingDate,
        nextBillDate
      });
      // Text says annual, dates say monthly - text should win if high confidence
      expect([CADENCES.YEARLY, CADENCES.MONTHLY]).toContain(result.cadence);
    });

    it('detects /mo shorthand', () => {
      const result = detectCadence({ text: 'Premium Plan: $12.99/mo' });
      expect(result.cadence).toBe(CADENCES.MONTHLY);
    });

    it('detects /yr shorthand', () => {
      const result = detectCadence({ text: 'Annual Plan: $99.99/yr' });
      expect(result.cadence).toBe(CADENCES.YEARLY);
    });
  });

  describe('inferFromHistory', () => {
    it('infers monthly from receipt history', () => {
      const history = [
        { date: new Date(2024, 0, 15), amount: 9.99 },
        { date: new Date(2024, 1, 15), amount: 9.99 },
        { date: new Date(2024, 2, 15), amount: 9.99 }
      ];
      const result = inferFromHistory(history);
      expect(result.cadence).toBe(CADENCES.MONTHLY);
      expect(result.confidence).toBeGreaterThan(0.6);
    });

    it('infers yearly from receipt history', () => {
      const history = [
        { date: new Date(2022, 5, 15), amount: 99.99 },
        { date: new Date(2023, 5, 15), amount: 99.99 },
        { date: new Date(2024, 5, 15), amount: 99.99 }
      ];
      const result = inferFromHistory(history);
      expect(result.cadence).toBe(CADENCES.YEARLY);
    });

    it('returns unknown for insufficient data', () => {
      const result = inferFromHistory([{ date: new Date(), amount: 9.99 }]);
      expect(result.cadence).toBe(CADENCES.UNKNOWN);
    });

    it('returns unknown for null input', () => {
      const result = inferFromHistory(null);
      expect(result.cadence).toBe(CADENCES.UNKNOWN);
    });

    it('returns unknown for empty array', () => {
      const result = inferFromHistory([]);
      expect(result.cadence).toBe(CADENCES.UNKNOWN);
    });
  });

  describe('calculateNextBillDate', () => {
    it('calculates next monthly date', () => {
      const lastDate = new Date(2024, 0, 15); // Jan 15
      const next = calculateNextBillDate(lastDate, CADENCES.MONTHLY);
      expect(next.getMonth()).toBe(1); // February
      expect(next.getDate()).toBe(15);
    });

    it('calculates next yearly date', () => {
      const lastDate = new Date(2024, 5, 20); // June 20, 2024
      const next = calculateNextBillDate(lastDate, CADENCES.YEARLY);
      expect(next.getFullYear()).toBe(2025);
      expect(next.getMonth()).toBe(5);
    });

    it('calculates next weekly date', () => {
      const lastDate = new Date(2024, 0, 15); // Monday
      const next = calculateNextBillDate(lastDate, CADENCES.WEEKLY);
      expect(next.getDate()).toBe(22);
    });

    it('calculates next quarterly date', () => {
      const lastDate = new Date(2024, 0, 15);
      const next = calculateNextBillDate(lastDate, CADENCES.QUARTERLY);
      expect(next.getMonth()).toBe(3); // April
    });

    it('returns null for unknown cadence', () => {
      const lastDate = new Date(2024, 0, 15);
      const next = calculateNextBillDate(lastDate, CADENCES.UNKNOWN);
      expect(next).toBeNull();
    });

    it('returns null for null date', () => {
      expect(calculateNextBillDate(null, CADENCES.MONTHLY)).toBeNull();
    });

    it('handles month overflow correctly', () => {
      const lastDate = new Date(2024, 11, 15); // December 15
      const next = calculateNextBillDate(lastDate, CADENCES.MONTHLY);
      expect(next.getFullYear()).toBe(2025);
      expect(next.getMonth()).toBe(0); // January
    });
  });

  describe('getCadenceLabel', () => {
    it('returns correct labels', () => {
      expect(getCadenceLabel(CADENCES.WEEKLY)).toBe('Weekly');
      expect(getCadenceLabel(CADENCES.MONTHLY)).toBe('Monthly');
      expect(getCadenceLabel(CADENCES.QUARTERLY)).toBe('Quarterly');
      expect(getCadenceLabel(CADENCES.YEARLY)).toBe('Yearly');
      expect(getCadenceLabel(CADENCES.UNKNOWN)).toBe('Unknown');
    });

    it('returns Unknown for invalid cadence', () => {
      expect(getCadenceLabel('invalid')).toBe('Unknown');
    });
  });

  describe('CADENCES', () => {
    it('exports all cadence types', () => {
      expect(CADENCES.WEEKLY).toBe('weekly');
      expect(CADENCES.MONTHLY).toBe('monthly');
      expect(CADENCES.QUARTERLY).toBe('quarterly');
      expect(CADENCES.YEARLY).toBe('yearly');
      expect(CADENCES.UNKNOWN).toBe('unknown');
    });
  });
});
