import { inferFromHistory, calculateNextBillDate, CADENCES } from '../../src/lib/parsing/cadenceDetector.js';

/**
 * Match a receipt to an existing subscription or create a new one
 */
export async function matchOrCreateSubscription(prisma, userId, receipt) {
  // Find existing subscription for this merchant
  const existing = await prisma.subscription.findFirst({
    where: {
      userId,
      OR: [
        { displayName: { contains: receipt.merchantName || '' } },
        { merchant: { domain: receipt.merchantDomain } }
      ],
      status: { not: 'hidden' }
    },
    include: { receipts: true }
  });

  if (existing) {
    // Update existing subscription
    await updateSubscription(prisma, existing, receipt);

    // Link receipt to subscription
    await prisma.receipt.update({
      where: { id: receipt.id },
      data: { subscriptionId: existing.id }
    });

    return existing;
  }

  // Find or create merchant
  let merchant = null;
  if (receipt.merchantDomain) {
    merchant = await prisma.merchant.findFirst({
      where: {
        OR: [
          { domain: receipt.merchantDomain },
          { canonicalName: receipt.merchantName || '' }
        ]
      }
    });

    if (!merchant) {
      merchant = await prisma.merchant.create({
        data: {
          canonicalName: receipt.merchantName || receipt.merchantDomain,
          displayName: receipt.merchantName || receipt.merchantDomain,
          domain: receipt.merchantDomain,
          knownSenders: JSON.stringify([receipt.fromAddress])
        }
      });
    }
  }

  // Create new subscription
  const subscription = await prisma.subscription.create({
    data: {
      userId,
      merchantId: merchant?.id,
      displayName: receipt.merchantName || receipt.merchantDomain || 'Unknown',
      planName: receipt.planName,
      cadence: receipt.cadence || 'unknown',
      amount: receipt.amount || 0,
      currency: receipt.currency,
      lastChargedAt: receipt.billingDate,
      nextExpectedAt: receipt.nextBillDate || calculateNextDate(receipt),
      confidenceScore: receipt.confidence,
      status: 'unconfirmed',
      source: 'email'
    }
  });

  // Link receipt
  await prisma.receipt.update({
    where: { id: receipt.id },
    data: { subscriptionId: subscription.id }
  });

  // Create detection event
  await prisma.subscriptionEvent.create({
    data: {
      subscriptionId: subscription.id,
      type: 'detected',
      payload: JSON.stringify({
        fromReceipt: receipt.id,
        confidence: receipt.confidence
      })
    }
  });

  return subscription;
}

async function updateSubscription(prisma, subscription, receipt) {
  const updates = {};

  // Update amount if changed
  if (receipt.amount && receipt.amount !== subscription.amount) {
    // Check if this is a price change
    if (Math.abs(receipt.amount - subscription.amount) / subscription.amount > 0.1) {
      await prisma.subscriptionEvent.create({
        data: {
          subscriptionId: subscription.id,
          type: 'price_changed',
          payload: JSON.stringify({
            oldAmount: subscription.amount,
            newAmount: receipt.amount
          })
        }
      });
    }
    updates.amount = receipt.amount;
  }

  // Update last charged date
  if (receipt.billingDate) {
    updates.lastChargedAt = receipt.billingDate;
  }

  // Update next expected date
  if (receipt.nextBillDate) {
    updates.nextExpectedAt = receipt.nextBillDate;
  } else if (receipt.billingDate && subscription.cadence !== 'unknown') {
    updates.nextExpectedAt = calculateNextDate({
      billingDate: receipt.billingDate,
      cadence: subscription.cadence
    });
  }

  // Recalculate cadence from history
  const receipts = await prisma.receipt.findMany({
    where: { subscriptionId: subscription.id },
    orderBy: { billingDate: 'asc' }
  });

  if (receipts.length >= 2) {
    const history = receipts
      .filter(r => r.billingDate)
      .map(r => ({ date: r.billingDate, amount: r.amount }));

    const inferred = inferFromHistory(history);
    if (inferred.confidence > 0.7 && inferred.cadence !== CADENCES.UNKNOWN) {
      updates.cadence = inferred.cadence;
      updates.intervalDays = inferred.typicalInterval;
    }
  }

  // Update confidence
  updates.confidenceScore = Math.min(
    subscription.confidenceScore + 0.1,
    0.95
  );

  if (Object.keys(updates).length > 0) {
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: updates
    });
  }

  // Log renewal event
  await prisma.subscriptionEvent.create({
    data: {
      subscriptionId: subscription.id,
      type: 'renewed',
      payload: JSON.stringify({
        receiptId: receipt.id,
        amount: receipt.amount,
        date: receipt.billingDate
      })
    }
  });
}

function calculateNextDate(receipt) {
  if (!receipt.billingDate) return null;

  const billingDate = receipt.billingDate instanceof Date
    ? receipt.billingDate
    : new Date(receipt.billingDate);

  return calculateNextBillDate(billingDate, receipt.cadence);
}
