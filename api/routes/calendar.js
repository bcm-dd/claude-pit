import express from 'express';

const router = express.Router();

// GET /api/calendar?month=YYYY-MM
router.get('/', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const { month } = req.query;

    // Parse month or default to current
    let startDate, endDate;
    if (month) {
      const [year, monthNum] = month.split('-').map(Number);
      startDate = new Date(year, monthNum - 1, 1);
      endDate = new Date(year, monthNum, 0, 23, 59, 59);
    } else {
      const now = new Date();
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    }

    // Get subscriptions with expected charges in this month
    const subscriptions = await req.prisma.subscription.findMany({
      where: {
        userId: req.userId,
        status: { not: 'hidden' },
        nextExpectedAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        merchant: true
      }
    });

    // Get receipts (past charges) in this month
    const receipts = await req.prisma.receipt.findMany({
      where: {
        userId: req.userId,
        billingDate: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        subscription: true
      }
    });

    // Build calendar data
    const days = {};

    // Add expected charges
    for (const sub of subscriptions) {
      if (sub.nextExpectedAt) {
        const day = sub.nextExpectedAt.getDate();
        if (!days[day]) days[day] = { expected: [], past: [] };
        days[day].expected.push({
          id: sub.id,
          type: 'subscription',
          displayName: sub.displayName,
          amount: sub.amount,
          currency: sub.currency,
          status: sub.status,
          iconUrl: sub.iconUrl || sub.merchant?.iconUrl
        });
      }
    }

    // Add past charges
    for (const receipt of receipts) {
      if (receipt.billingDate) {
        const day = receipt.billingDate.getDate();
        if (!days[day]) days[day] = { expected: [], past: [] };
        days[day].past.push({
          id: receipt.id,
          type: 'receipt',
          displayName: receipt.merchantName,
          amount: receipt.amount,
          currency: receipt.currency,
          subscriptionId: receipt.subscriptionId
        });
      }
    }

    // Calculate totals
    const totalExpected = subscriptions.reduce((sum, s) => sum + (s.amount || 0), 0);
    const totalPast = receipts.reduce((sum, r) => sum + (r.amount || 0), 0);

    res.json({
      month: month || `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}`,
      days,
      summary: {
        totalExpected,
        totalPast,
        subscriptionCount: subscriptions.length,
        receiptCount: receipts.length
      }
    });
  } catch (error) {
    console.error('Get calendar error:', error);
    res.status(500).json({ error: 'Failed to get calendar' });
  }
});

// GET /api/calendar/day?date=YYYY-MM-DD
router.get('/day', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ error: 'Date is required' });
    }

    const targetDate = new Date(date);
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

    // Get subscriptions expected on this day
    const subscriptions = await req.prisma.subscription.findMany({
      where: {
        userId: req.userId,
        status: { not: 'hidden' },
        nextExpectedAt: {
          gte: startOfDay,
          lte: endOfDay
        }
      },
      include: {
        merchant: true,
        receipts: {
          orderBy: { billingDate: 'desc' },
          take: 1
        }
      }
    });

    // Get receipts from this day
    const receipts = await req.prisma.receipt.findMany({
      where: {
        userId: req.userId,
        billingDate: {
          gte: startOfDay,
          lte: endOfDay
        }
      },
      include: {
        subscription: true
      }
    });

    res.json({
      date,
      subscriptions,
      receipts,
      total: subscriptions.reduce((sum, s) => sum + (s.amount || 0), 0) +
             receipts.reduce((sum, r) => sum + (r.amount || 0), 0)
    });
  } catch (error) {
    console.error('Get day error:', error);
    res.status(500).json({ error: 'Failed to get day details' });
  }
});

// GET /api/calendar/upcoming
router.get('/upcoming', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const { days = 30 } = req.query;

    const now = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + parseInt(days));

    const subscriptions = await req.prisma.subscription.findMany({
      where: {
        userId: req.userId,
        status: { not: 'hidden' },
        nextExpectedAt: {
          gte: now,
          lte: endDate
        }
      },
      orderBy: { nextExpectedAt: 'asc' },
      include: {
        merchant: true
      }
    });

    res.json(subscriptions);
  } catch (error) {
    console.error('Get upcoming error:', error);
    res.status(500).json({ error: 'Failed to get upcoming' });
  }
});

export default router;
