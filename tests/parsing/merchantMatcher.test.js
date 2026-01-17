import { describe, it, expect } from 'vitest';
import { matchMerchant, addMerchant, isKnownMerchant, getAllMerchants } from '../../src/lib/parsing/merchantMatcher.js';

describe('merchantMatcher', () => {
  describe('matchMerchant', () => {
    it('matches exact sender addresses', () => {
      const result = matchMerchant('no-reply@spotify.com');
      expect(result.name).toBe('Spotify');
      expect(result.confidence).toBe(1.0);
      expect(result.matchType).toBe('exact_sender');
    });

    it('handles email addresses with display names', () => {
      const result = matchMerchant('Spotify <no-reply@spotify.com>');
      expect(result.name).toBe('Spotify');
      expect(result.confidence).toBe(1.0);
    });

    it('matches by domain when sender not in list', () => {
      const result = matchMerchant('unknown-sender@netflix.com');
      expect(result.name).toBe('Netflix');
      expect(result.confidence).toBe(0.8);
      expect(result.matchType).toBe('domain');
    });

    it('matches Netflix known sender', () => {
      const result = matchMerchant('info@account.netflix.com');
      expect(result.name).toBe('Netflix');
      expect(result.confidence).toBe(1.0);
    });

    it('matches Apple sender', () => {
      const result = matchMerchant('no_reply@email.apple.com');
      expect(result.name).toBe('Apple');
    });

    it('matches Adobe sender', () => {
      const result = matchMerchant('mail@mail.adobe.com');
      expect(result.name).toBe('Adobe');
    });

    it('returns unknown merchant for unrecognized senders', () => {
      const result = matchMerchant('billing@unknownservice.xyz');
      expect(result.matchType).toBe('unknown');
      expect(result.confidence).toBe(0.3);
      expect(result.category).toBe('unknown');
    });

    it('formats unknown domain as display name', () => {
      const result = matchMerchant('noreply@coolservice.com');
      expect(result.displayName).toBe('Coolservice');
    });

    it('handles empty input', () => {
      const result = matchMerchant('');
      expect(result.matchType).toBe('unknown');
      expect(result.displayName).toBe('Unknown');
    });

    it('handles null input', () => {
      const result = matchMerchant(null);
      expect(result.matchType).toBe('unknown');
    });

    it('matches GitHub sender', () => {
      const result = matchMerchant('noreply@github.com');
      expect(result.name).toBe('GitHub');
      expect(result.category).toBe('software');
    });

    it('matches OpenAI/ChatGPT sender', () => {
      const result = matchMerchant('noreply@tm.openai.com');
      expect(result.name).toBe('OpenAI');
      expect(result.displayName).toBe('ChatGPT Plus');
    });

    it('is case insensitive', () => {
      const result = matchMerchant('NO-REPLY@SPOTIFY.COM');
      expect(result.name).toBe('Spotify');
    });
  });

  describe('isKnownMerchant', () => {
    it('returns true for known domains', () => {
      expect(isKnownMerchant('spotify.com')).toBe(true);
      expect(isKnownMerchant('netflix.com')).toBe(true);
    });

    it('returns false for unknown domains', () => {
      expect(isKnownMerchant('unknownservice.com')).toBe(false);
    });
  });

  describe('addMerchant', () => {
    it('adds new merchants that can be matched', () => {
      addMerchant({
        domain: 'newservice.io',
        name: 'New Service',
        displayName: 'New Service Pro',
        category: 'software',
        senders: ['billing@newservice.io']
      });

      const result = matchMerchant('billing@newservice.io');
      expect(result.name).toBe('New Service');
      expect(result.displayName).toBe('New Service Pro');
    });
  });

  describe('getAllMerchants', () => {
    it('returns all known merchants', () => {
      const merchants = getAllMerchants();
      expect(merchants).toHaveProperty('spotify.com');
      expect(merchants).toHaveProperty('netflix.com');
      expect(merchants['spotify.com'].name).toBe('Spotify');
    });
  });
});
