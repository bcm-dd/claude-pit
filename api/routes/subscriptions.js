import express from 'express';

const router = express.Router();

// GET /api/subscriptions
router.get('/', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const { status } = req.query;

    const where = { userId: req.userId };
    if (status) {
      where.status = status;
    } else {
      where.status = { not: 'hidden' };
    }

    const subscriptions = await req.prisma.subscription.findMany({
      where,
      orderBy: { nextExpectedAt: 'asc' },
      include: {
        merchant: true,
        _count: {
          select: { receipts: true }
        }
      }
    });

    res.json(subscriptions);
  } catch (error) {
    console.error('Get subscriptions error:', error);
    res.status(500).json({ error: 'Failed to get subscriptions' });
  }
});

// GET /api/subscriptions/:id
router.get('/:id', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const subscription = await req.prisma.subscription.findUnique({
      where: { id: req.params.id },
      include: {
        merchant: true,
        receipts: {
          orderBy: { billingDate: 'desc' },
          take: 12
        },
        events: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!subscription || subscription.userId !== req.userId) {
      return res.status(404).json({ error: 'Not found' });
    }

    res.json(subscription);
  } catch (error) {
    console.error('Get subscription error:', error);
    res.status(500).json({ error: 'Failed to get subscription' });
  }
});

// POST /api/subscriptions/:id/confirm
router.post('/:id/confirm', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const subscription = await req.prisma.subscription.findUnique({
      where: { id: req.params.id }
    });

    if (!subscription || subscription.userId !== req.userId) {
      return res.status(404).json({ error: 'Not found' });
    }

    const updated = await req.prisma.subscription.update({
      where: { id: req.params.id },
      data: { status: 'confirmed' }
    });

    await req.prisma.subscriptionEvent.create({
      data: {
        subscriptionId: req.params.id,
        type: 'confirmed',
        payload: JSON.stringify({ confirmedAt: new Date() })
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Confirm subscription error:', error);
    res.status(500).json({ error: 'Failed to confirm subscription' });
  }
});

// POST /api/subscriptions/:id/hide
router.post('/:id/hide', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const subscription = await req.prisma.subscription.findUnique({
      where: { id: req.params.id }
    });

    if (!subscription || subscription.userId !== req.userId) {
      return res.status(404).json({ error: 'Not found' });
    }

    const updated = await req.prisma.subscription.update({
      where: { id: req.params.id },
      data: { status: 'hidden' }
    });

    await req.prisma.subscriptionEvent.create({
      data: {
        subscriptionId: req.params.id,
        type: 'hidden',
        payload: JSON.stringify({ hiddenAt: new Date() })
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Hide subscription error:', error);
    res.status(500).json({ error: 'Failed to hide subscription' });
  }
});

// PUT /api/subscriptions/:id
router.put('/:id', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const subscription = await req.prisma.subscription.findUnique({
      where: { id: req.params.id }
    });

    if (!subscription || subscription.userId !== req.userId) {
      return res.status(404).json({ error: 'Not found' });
    }

    const { displayName, planName, amount, cadence, nextExpectedAt } = req.body;

    const updated = await req.prisma.subscription.update({
      where: { id: req.params.id },
      data: {
        displayName,
        planName,
        amount,
        cadence,
        nextExpectedAt: nextExpectedAt ? new Date(nextExpectedAt) : undefined,
        userOverrides: JSON.stringify(req.body)
      }
    });

    res.json(updated);
  } catch (error) {
    console.error('Update subscription error:', error);
    res.status(500).json({ error: 'Failed to update subscription' });
  }
});

export default router;
