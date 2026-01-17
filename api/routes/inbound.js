import express from 'express';
import { parseReceipt } from '../../src/lib/parsing/receiptParser.js';
import { matchOrCreateSubscription } from '../services/subscriptionMatcher.js';

const router = express.Router();

// POST /api/inbound/email - SendGrid webhook
router.post('/email', express.urlencoded({ extended: true }), async (req, res) => {
  try {
    const { from, to, subject, text, html, headers } = req.body;

    console.log('Inbound email received:', { from, to, subject });

    // Extract inbox address from 'to'
    const inboxMatch = to?.match(/([a-z0-9-]+)@subcal\.io/i);
    if (!inboxMatch) {
      console.log('No valid inbox address found:', to);
      return res.status(200).send('OK');
    }

    const inboxSlug = inboxMatch[1].toLowerCase();

    // Find user
    const user = await req.prisma.user.findUnique({
      where: { inboxSlug }
    });

    if (!user) {
      console.log('No user found for inbox:', inboxSlug);
      return res.status(200).send('OK');
    }

    // Extract message ID for deduplication
    const messageId = extractMessageId(headers) || `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    // Check for duplicate
    const existing = await req.prisma.receipt.findUnique({
      where: { messageId }
    });

    if (existing) {
      console.log('Duplicate receipt ignored:', messageId);
      return res.status(200).send('OK');
    }

    // Parse the from address
    const fromMatch = from?.match(/<([^>]+)>/) || [null, from];
    const fromAddress = fromMatch[1] || from || '';
    const fromName = from?.replace(/<[^>]+>/, '').trim() || '';

    // Parse receipt
    const parsed = await parseReceipt({
      from: fromAddress,
      fromName,
      subject: subject || '',
      textBody: text,
      htmlBody: html,
      receivedAt: new Date()
    });

    // Create receipt record
    const receipt = await req.prisma.receipt.create({
      data: {
        userId: user.id,
        messageId,
        fromAddress,
        fromName,
        subject: subject || '',
        receivedAt: new Date(),
        rawHtml: html,
        rawText: text,
        merchantName: parsed.merchantName,
        merchantDomain: parsed.merchantDomain,
        amount: parsed.amount,
        currency: parsed.currency,
        billingDate: parsed.billingDate,
        nextBillDate: parsed.nextBillDate,
        cadence: parsed.cadence,
        planName: parsed.planName,
        parseStatus: parsed.parseStatus,
        parseError: parsed.parseError,
        confidence: parsed.confidence,
        parsedData: JSON.stringify(parsed.parsedData)
      }
    });

    // Try to match to existing subscription or create new one
    if (parsed.parseStatus === 'parsed' && parsed.confidence > 0.3) {
      await matchOrCreateSubscription(req.prisma, user.id, receipt);
    }

    console.log('Receipt processed:', {
      user: user.email,
      merchant: parsed.merchantName,
      amount: parsed.amount,
      confidence: parsed.confidence
    });

    res.status(200).send('OK');
  } catch (error) {
    console.error('Inbound email error:', error);
    // Still return 200 to prevent SendGrid retries on our errors
    res.status(200).send('OK');
  }
});

// POST /api/inbound/test - Test endpoint for manual receipt submission
router.post('/test', async (req, res) => {
  try {
    const { from, to, subject, text, html } = req.body;

    // Use same logic as email webhook
    const inboxMatch = to?.match(/([a-z0-9-]+)@subcal\.io/i);
    if (!inboxMatch) {
      return res.status(400).json({ error: 'Invalid inbox address' });
    }

    const inboxSlug = inboxMatch[1].toLowerCase();
    const user = await req.prisma.user.findUnique({
      where: { inboxSlug }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const fromAddress = from || 'test@example.com';
    const messageId = `test-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const parsed = await parseReceipt({
      from: fromAddress,
      fromName: '',
      subject: subject || 'Test Receipt',
      textBody: text,
      htmlBody: html,
      receivedAt: new Date()
    });

    const receipt = await req.prisma.receipt.create({
      data: {
        userId: user.id,
        messageId,
        fromAddress,
        fromName: '',
        subject: subject || 'Test Receipt',
        receivedAt: new Date(),
        rawHtml: html,
        rawText: text,
        merchantName: parsed.merchantName,
        merchantDomain: parsed.merchantDomain,
        amount: parsed.amount,
        currency: parsed.currency,
        billingDate: parsed.billingDate,
        nextBillDate: parsed.nextBillDate,
        cadence: parsed.cadence,
        planName: parsed.planName,
        parseStatus: parsed.parseStatus,
        parseError: parsed.parseError,
        confidence: parsed.confidence,
        parsedData: JSON.stringify(parsed.parsedData)
      }
    });

    if (parsed.parseStatus === 'parsed' && parsed.confidence > 0.3) {
      await matchOrCreateSubscription(req.prisma, user.id, receipt);
    }

    res.json({
      receipt,
      parsed
    });
  } catch (error) {
    console.error('Test inbound error:', error);
    res.status(500).json({ error: 'Failed to process test receipt' });
  }
});

function extractMessageId(headers) {
  if (!headers) return null;
  const match = headers.match(/Message-ID:\s*<([^>]+)>/i);
  return match ? match[1] : null;
}

export default router;
