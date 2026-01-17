import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const MOCK_RECEIPTS = [
  {
    merchant: 'Spotify',
    fromAddress: 'no-reply@spotify.com',
    subject: 'Your Spotify Premium receipt',
    amount: 12.99,
    cadence: 'monthly',
    dayOfMonth: 15,
    planName: 'Premium'
  },
  {
    merchant: 'Netflix',
    fromAddress: 'info@account.netflix.com',
    subject: 'Your Netflix receipt',
    amount: 22.99,
    cadence: 'monthly',
    dayOfMonth: 3,
    planName: 'Standard'
  },
  {
    merchant: 'GitHub',
    fromAddress: 'noreply@github.com',
    subject: 'Payment receipt for GitHub',
    amount: 4.00,
    cadence: 'monthly',
    dayOfMonth: 20,
    planName: 'Pro'
  },
  {
    merchant: 'ChatGPT Plus',
    fromAddress: 'noreply@email.openai.com',
    subject: 'Your OpenAI receipt',
    amount: 20.00,
    cadence: 'monthly',
    dayOfMonth: 12,
    planName: 'Plus'
  },
  {
    merchant: 'Figma',
    fromAddress: 'billing@figma.com',
    subject: 'Figma Professional receipt',
    amount: 15.00,
    cadence: 'monthly',
    dayOfMonth: 1,
    planName: 'Professional'
  },
  {
    merchant: 'Claude Pro',
    fromAddress: 'billing@anthropic.com',
    subject: 'Your Anthropic receipt',
    amount: 20.00,
    cadence: 'monthly',
    dayOfMonth: 8,
    planName: 'Pro'
  },
  {
    merchant: 'Microsoft 365',
    fromAddress: 'microsoft-noreply@microsoft.com',
    subject: 'Microsoft 365 subscription renewed',
    amount: 139.00,
    cadence: 'yearly',
    dayOfYear: 45,
    planName: 'Family'
  }
];

function addMonths(date, n) {
  const result = new Date(date);
  result.setMonth(result.getMonth() + n);
  return result;
}

function addYears(date, n) {
  const result = new Date(date);
  result.setFullYear(result.getFullYear() + n);
  return result;
}

function formatDate(date) {
  return date.toLocaleDateString('en-AU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

async function main() {
  console.log('Seeding database...');

  // Create demo user
  const user = await prisma.user.upsert({
    where: { email: 'demo@subcal.io' },
    update: {},
    create: {
      email: 'demo@subcal.io',
      inboxSlug: 'demo',
      inboxAddress: 'demo@subcal.io',
      onboardedAt: new Date(),
      settings: {
        create: {}
      }
    }
  });

  console.log('Created user:', user.email);

  // Generate receipts for the past 6 months
  const now = new Date();
  let receiptCount = 0;
  let subscriptionCount = 0;

  for (const mock of MOCK_RECEIPTS) {
    // Create or find merchant
    let merchant = await prisma.merchant.findFirst({
      where: { canonicalName: mock.merchant }
    });

    if (!merchant) {
      merchant = await prisma.merchant.create({
        data: {
          canonicalName: mock.merchant,
          displayName: mock.merchant,
          domain: mock.fromAddress.split('@')[1],
          knownSenders: JSON.stringify([mock.fromAddress])
        }
      });
    }

    // Create subscription
    let nextExpected;
    if (mock.cadence === 'yearly') {
      const dayOfYear = mock.dayOfYear || 1;
      nextExpected = new Date(now.getFullYear(), 0, dayOfYear);
      if (nextExpected < now) {
        nextExpected.setFullYear(nextExpected.getFullYear() + 1);
      }
    } else {
      nextExpected = new Date(now.getFullYear(), now.getMonth(), mock.dayOfMonth);
      if (nextExpected < now) {
        nextExpected = addMonths(nextExpected, 1);
      }
    }

    const subscription = await prisma.subscription.create({
      data: {
        userId: user.id,
        merchantId: merchant.id,
        displayName: mock.merchant,
        planName: mock.planName,
        cadence: mock.cadence,
        amount: mock.amount,
        currency: 'AUD',
        nextExpectedAt: nextExpected,
        confidenceScore: 0.9,
        status: subscriptionCount < 3 ? 'confirmed' : 'unconfirmed',
        source: 'email'
      }
    });
    subscriptionCount++;

    // Generate receipts for past months
    let date = new Date(now);
    date.setMonth(date.getMonth() - 6);

    while (date < now) {
      if (mock.cadence === 'yearly') {
        date = new Date(date.getFullYear(), 0, mock.dayOfYear || 1);
        if (date > now) break;
      } else {
        date.setDate(mock.dayOfMonth);
      }

      if (date > now) break;

      const text = `
        ${mock.merchant}

        Payment date: ${formatDate(date)}
        Amount: $${mock.amount.toFixed(2)} AUD
        Plan: ${mock.planName}

        Next billing date: ${formatDate(mock.cadence === 'yearly' ? addYears(date, 1) : addMonths(date, 1))}
      `;

      await prisma.receipt.create({
        data: {
          userId: user.id,
          messageId: `seed-${mock.merchant}-${date.toISOString()}`,
          fromAddress: mock.fromAddress,
          fromName: mock.merchant,
          subject: mock.subject,
          receivedAt: date,
          rawText: text,
          merchantName: mock.merchant,
          merchantDomain: mock.fromAddress.split('@')[1],
          amount: mock.amount,
          currency: 'AUD',
          billingDate: new Date(date),
          cadence: mock.cadence,
          planName: mock.planName,
          parseStatus: 'parsed',
          confidence: 0.9,
          subscriptionId: subscription.id
        }
      });
      receiptCount++;

      // Advance to next billing period
      if (mock.cadence === 'yearly') {
        date.setFullYear(date.getFullYear() + 1);
      } else {
        date.setMonth(date.getMonth() + 1);
      }
    }

    // Update subscription with last charged date
    const lastReceipt = await prisma.receipt.findFirst({
      where: { subscriptionId: subscription.id },
      orderBy: { billingDate: 'desc' }
    });

    if (lastReceipt) {
      await prisma.subscription.update({
        where: { id: subscription.id },
        data: { lastChargedAt: lastReceipt.billingDate }
      });
    }
  }

  console.log(`Created ${subscriptionCount} subscriptions`);
  console.log(`Created ${receiptCount} receipts`);
  console.log('Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
