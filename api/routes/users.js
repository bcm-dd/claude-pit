import express from 'express';
import { nanoid } from 'nanoid';

const router = express.Router();

// POST /api/users/signup
router.post('/signup', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Check if user already exists
    const existing = await req.prisma.user.findUnique({
      where: { email }
    });

    if (existing) {
      return res.json({
        id: existing.id,
        email: existing.email,
        inboxAddress: existing.inboxAddress
      });
    }

    // Generate unique inbox slug
    let inboxSlug;
    let attempts = 0;

    do {
      const base = email.split('@')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
      inboxSlug = attempts === 0 ? base : `${base}-${nanoid(4)}`;
      attempts++;
    } while (
      attempts < 5 &&
      await req.prisma.user.findUnique({ where: { inboxSlug } })
    );

    const inboxAddress = `${inboxSlug}@subcal.io`;

    const user = await req.prisma.user.create({
      data: {
        email,
        inboxSlug,
        inboxAddress,
        settings: {
          create: {}
        }
      },
      include: { settings: true }
    });

    res.json({
      id: user.id,
      email: user.email,
      inboxAddress: user.inboxAddress
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// GET /api/users/me
router.get('/me', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const user = await req.prisma.user.findUnique({
      where: { id: req.userId },
      include: {
        settings: true,
        _count: {
          select: {
            subscriptions: true,
            receipts: true
          }
        }
      }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

// PUT /api/users/settings
router.put('/settings', async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  try {
    const settings = await req.prisma.userSettings.upsert({
      where: { userId: req.userId },
      update: req.body,
      create: {
        userId: req.userId,
        ...req.body
      }
    });

    res.json(settings);
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

export default router;
