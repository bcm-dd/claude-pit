import express from 'express';
import { parseReceipt } from '../../src/lib/parsing/receiptParser.js';

const router = express.Router();

// GET /api/receipts
router.get('/', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const { status, limit = 50 } = req.query;

    const where = { userId: req.userId };
    if (status) where.parseStatus = status;

    const receipts = await req.prisma.receipt.findMany({
      where,
      orderBy: { receivedAt: 'desc' },
      take: parseInt(limit),
      include: {
        subscription: {
          select: { id: true, displayName: true, status: true }
        }
      }
    });

    res.json(receipts);
  } catch (error) {
    console.error('Get receipts error:', error);
    res.status(500).json({ error: 'Failed to get receipts' });
  }
});

// GET /api/receipts/:id
router.get('/:id', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const receipt = await req.prisma.receipt.findUnique({
      where: { id: req.params.id },
      include: { subscription: true }
    });

    if (!receipt || receipt.userId !== req.userId) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.json(receipt);
  } catch (error) {
    console.error('Get receipt error:', error);
    res.status(500).json({ error: 'Failed to get receipt' });
  }
});

// POST /api/receipts/:id/reparse
router.post('/:id/reparse', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const receipt = await req.prisma.receipt.findUnique({
      where: { id: req.params.id }
    });

    if (!receipt || receipt.userId !== req.userId) {
      return res.status(404).json({ error: 'Not found' });
    }

    // Re-run parser
    const parsed = await parseReceipt({
      from: receipt.fromAddress,
      fromName: receipt.fromName,
      subject: receipt.subject,
      textBody: receipt.rawText,
      htmlBody: receipt.rawHtml,
      receivedAt: receipt.receivedAt
    });

    const updated = await req.prisma.receipt.update({
      where: { id: receipt.id },
      data: {
        merchantName: parsed.merchantName,
        amount: parsed.amount,
        currency: parsed.currency,
        billingDate: parsed.billingDate,
        nextBillDate: parsed.nextBillDate,
        cadence: parsed.cadence,
        planName: parsed.planName,
        parseStatus: parsed.parseStatus,
        confidence: parsed.confidence,
        parsedData: JSON.stringify(parsed.parsedData)
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Reparse error:', error);
    res.status(500).json({ error: 'Failed to reparse receipt' });
  }
});

export default router;
