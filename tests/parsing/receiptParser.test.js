import { describe, it, expect } from 'vitest';
import { parseReceipt, isLikelyReceipt, PARSE_STATUS } from '../../src/lib/parsing/receiptParser.js';

describe('receiptParser', () => {
  describe('parseReceipt', () => {
    it('parses a Spotify receipt', async () => {
      const email = {
        from: 'no-reply@spotify.com',
        fromName: 'Spotify',
        subject: 'Your Spotify Premium receipt',
        textBody: `
          Your Spotify Premium subscription

          Payment date: January 15, 2024
          Amount: $12.99 AUD
          Plan: Premium Individual

          Next billing date: February 15, 2024

          Thanks for being a Premium subscriber!
        `,
        htmlBody: null,
        receivedAt: new Date('2024-01-15')
      };

      const result = await parseReceipt(email);

      expect(result.merchantName).toBe('Spotify');
      expect(result.amount).toBe(12.99);
      expect(result.planName).toBe('Premium');
      expect(result.confidence).toBeGreaterThan(0.7);
      expect(result.parseStatus).toBe(PARSE_STATUS.PARSED);
    });

    it('parses a Netflix receipt', async () => {
      const email = {
        from: 'info@account.netflix.com',
        fromName: 'Netflix',
        subject: 'Your Netflix receipt',
        textBody: `
          Netflix

          Hi there,

          Your monthly subscription payment of $22.99 was successfully processed on January 3, 2024.

          Plan: Standard
          Billing period: Monthly

          Your next payment will be on February 3, 2024.
        `,
        htmlBody: null,
        receivedAt: new Date('2024-01-03')
      };

      const result = await parseReceipt(email);

      expect(result.merchantName).toBe('Netflix');
      expect(result.amount).toBe(22.99);
      expect(result.cadence).toBe('monthly');
      expect(result.billingDate).not.toBeNull();
      expect(result.nextBillDate).not.toBeNull();
    });

    it('parses a GitHub receipt', async () => {
      const email = {
        from: 'noreply@github.com',
        fromName: 'GitHub',
        subject: 'Payment receipt for GitHub',
        textBody: `
          GitHub

          Thanks for your payment!

          GitHub Pro - $4.00 USD/month
          Date: March 20, 2024

          Next charge: April 20, 2024
        `,
        htmlBody: null,
        receivedAt: new Date('2024-03-20')
      };

      const result = await parseReceipt(email);

      expect(result.merchantName).toBe('GitHub');
      expect(result.amount).toBe(4.00);
      expect(result.cadence).toBe('monthly');
      expect(result.planName).toBe('Pro');
    });

    it('parses an annual subscription', async () => {
      const email = {
        from: 'microsoft-noreply@microsoft.com',
        fromName: 'Microsoft',
        subject: 'Microsoft 365 subscription renewed',
        textBody: `
          Microsoft

          Your Microsoft 365 Family subscription has been renewed.

          Amount: $139.00 AUD
          Subscription period: Annual
          Renewal date: February 15, 2024

          Next renewal: February 15, 2025
        `,
        htmlBody: null,
        receivedAt: new Date('2024-02-15')
      };

      const result = await parseReceipt(email);

      expect(result.merchantName).toBe('Microsoft 365');
      expect(result.amount).toBe(139.00);
      expect(result.cadence).toBe('yearly');
    });

    it('handles unknown merchants', async () => {
      const email = {
        from: 'billing@newstartup.io',
        fromName: 'New Startup',
        subject: 'Your subscription receipt',
        textBody: 'Payment of $15.99 received on January 10, 2024. Monthly plan.',
        htmlBody: null,
        receivedAt: new Date('2024-01-10')
      };

      const result = await parseReceipt(email);

      expect(result.merchantName).toBe('Newstartup');
      expect(result.amount).toBe(15.99);
      expect(result.confidence).toBeLessThan(0.7);
    });

    it('handles receipts with only HTML body', async () => {
      const email = {
        from: 'no-reply@spotify.com',
        fromName: 'Spotify',
        subject: 'Receipt',
        textBody: null,
        htmlBody: '<html><body><p>Amount: $9.99</p><p>Monthly subscription</p></body></html>',
        receivedAt: new Date()
      };

      const result = await parseReceipt(email);

      expect(result.amount).toBe(9.99);
      expect(result.merchantName).toBe('Spotify');
    });

    it('handles missing amount gracefully', async () => {
      const email = {
        from: 'no-reply@spotify.com',
        fromName: 'Spotify',
        subject: 'Account update',
        textBody: 'Your subscription has been updated. Monthly billing.',
        htmlBody: null,
        receivedAt: new Date()
      };

      const result = await parseReceipt(email);

      expect(result.amount).toBeNull();
      expect(result.parseStatus).toBe(PARSE_STATUS.NEEDS_REVIEW);
    });

    it('calculates next bill date when not provided', async () => {
      const email = {
        from: 'no-reply@spotify.com',
        fromName: 'Spotify',
        subject: 'Receipt',
        textBody: 'Payment of $12.99 on January 15, 2024. Monthly subscription.',
        htmlBody: null,
        receivedAt: new Date('2024-01-15')
      };

      const result = await parseReceipt(email);

      expect(result.nextBillDate).not.toBeNull();
      expect(result.nextBillDate.getMonth()).toBe(1); // February
    });

    it('includes parsed data for debugging', async () => {
      const email = {
        from: 'no-reply@spotify.com',
        fromName: 'Spotify',
        subject: 'Receipt',
        textBody: 'Amount: $12.99 monthly',
        htmlBody: null,
        receivedAt: new Date()
      };

      const result = await parseReceipt(email);

      expect(result.parsedData).toBeDefined();
      expect(result.parsedData.merchant).toBeDefined();
      expect(result.parsedData.amount).toBeDefined();
    });
  });

  describe('isLikelyReceipt', () => {
    it('returns true for text with receipt indicators and amount', () => {
      expect(isLikelyReceipt('Your receipt for $12.99')).toBe(true);
      expect(isLikelyReceipt('Invoice: $50.00', 'Invoice #123')).toBe(true);
      expect(isLikelyReceipt('Payment of $9.99 confirmed')).toBe(true);
    });

    it('returns true for subscription-related text with amount', () => {
      expect(isLikelyReceipt('Subscription renewed: $14.99')).toBe(true);
      expect(isLikelyReceipt('You were charged $20.00')).toBe(true);
    });

    it('returns false for text without amounts', () => {
      expect(isLikelyReceipt('Your subscription is active')).toBe(false);
      expect(isLikelyReceipt('Welcome to our service')).toBe(false);
    });

    it('returns false for non-receipt emails with amounts', () => {
      expect(isLikelyReceipt('Win $1000000 now!')).toBe(false);
    });

    it('considers subject line', () => {
      expect(isLikelyReceipt('Amount: $9.99', 'Your receipt')).toBe(true);
      expect(isLikelyReceipt('$9.99', 'Payment confirmation')).toBe(true);
    });
  });

  describe('PARSE_STATUS', () => {
    it('exports all status values', () => {
      expect(PARSE_STATUS.PENDING).toBe('pending');
      expect(PARSE_STATUS.PARSED).toBe('parsed');
      expect(PARSE_STATUS.FAILED).toBe('failed');
      expect(PARSE_STATUS.NEEDS_REVIEW).toBe('needs_review');
    });
  });
});
