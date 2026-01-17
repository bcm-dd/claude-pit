import { describe, it, expect } from 'vitest';
import { extractAmount, extractAllAmounts, formatAmount } from '../../src/lib/parsing/amountExtractor.js';

describe('amountExtractor', () => {
  describe('extractAmount', () => {
    it('extracts amounts with dollar sign', () => {
      const result = extractAmount('Your payment of $12.99 was processed');
      expect(result.amount).toBe(12.99);
      expect(result.matchType).toBe('explicit');
    });

    it('extracts amounts from "Total:" patterns', () => {
      const result = extractAmount('Order Summary\nTotal: $29.99');
      expect(result.amount).toBe(29.99);
    });

    it('extracts amounts from "Amount:" patterns', () => {
      const result = extractAmount('Amount: 15.00');
      expect(result.amount).toBe(15.00);
    });

    it('extracts amounts from "You paid" patterns', () => {
      const result = extractAmount("You've paid $9.99 for this month");
      expect(result.amount).toBe(9.99);
    });

    it('extracts amounts from "charged" patterns', () => {
      const result = extractAmount('Your card was charged $19.99');
      expect(result.amount).toBe(19.99);
    });

    it('handles amounts with commas', () => {
      const result = extractAmount('Total: $1,299.99');
      expect(result.amount).toBe(1299.99);
    });

    it('prefers explicit total over other amounts', () => {
      const text = `
        Line item: $5.99
        Tax: $0.50
        Total: $6.49
      `;
      const result = extractAmount(text);
      expect(result.amount).toBe(6.49);
    });

    it('returns null for text without amounts', () => {
      const result = extractAmount('Thank you for being a subscriber');
      expect(result.amount).toBeNull();
      expect(result.confidence).toBe(0);
    });

    it('returns null for empty input', () => {
      const result = extractAmount('');
      expect(result.amount).toBeNull();
    });

    it('returns null for null input', () => {
      const result = extractAmount(null);
      expect(result.amount).toBeNull();
    });

    it('filters out tax amounts', () => {
      const text = 'Tax: $1.50\nSubtotal: $10.00\nTotal: $11.50';
      const result = extractAmount(text);
      // Should prefer total, not tax
      expect(result.amount).toBe(11.50);
    });

    it('extracts amounts with USD suffix', () => {
      const result = extractAmount('Payment: 20.00 USD');
      expect(result.amount).toBe(20.00);
    });

    it('handles renewal patterns', () => {
      const result = extractAmount('Your renewal amount is $14.99');
      expect(result.amount).toBe(14.99);
    });

    it('provides alternates when multiple amounts found', () => {
      const text = 'Monthly: $9.99. Annual: $99.99';
      const result = extractAmount(text);
      expect(result.amount).not.toBeNull();
      expect(result.alternates).toBeDefined();
    });

    it('filters unreasonable subscription amounts', () => {
      const result = extractAmount('Your order #123456789.00 is confirmed');
      // Should not match order number as amount
      expect(result.amount).toBeNull();
    });
  });

  describe('extractAllAmounts', () => {
    it('finds all amounts in text', () => {
      const text = 'Item 1: $5.99, Item 2: $7.99, Total: $13.98';
      const amounts = extractAllAmounts(text);
      expect(amounts).toHaveLength(3);
      expect(amounts.map(a => a.amount)).toEqual([5.99, 7.99, 13.98]);
    });

    it('returns empty array for no amounts', () => {
      const amounts = extractAllAmounts('No prices here');
      expect(amounts).toEqual([]);
    });
  });

  describe('formatAmount', () => {
    it('formats USD amounts correctly', () => {
      expect(formatAmount(12.99, 'USD')).toBe('$12.99');
    });

    it('formats large amounts with commas', () => {
      expect(formatAmount(1234.56, 'USD')).toBe('$1,234.56');
    });

    it('handles null input', () => {
      expect(formatAmount(null)).toBe('');
    });

    it('handles undefined input', () => {
      expect(formatAmount(undefined)).toBe('');
    });

    it('formats AUD amounts', () => {
      const formatted = formatAmount(29.99, 'AUD');
      expect(formatted).toMatch(/29\.99/);
    });
  });
});
