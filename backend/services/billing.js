import Stripe from 'stripe';
import { updateDb } from './store.js';

const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;

export async function createStripeCheckout({ customerEmail, priceId, successUrl, cancelUrl }) {
  if (!stripe) throw new Error('Stripe 未配置');
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer_email: customerEmail,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: successUrl,
    cancel_url: cancelUrl,
  });
  return session;
}

export function verifyAndParseWebhook(rawBody, sigHeader) {
  if (!stripe) throw new Error('Stripe 未配置');
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!endpointSecret) throw new Error('STRIPE_WEBHOOK_SECRET not configured');
  return stripe.webhooks.constructEvent(rawBody, sigHeader, endpointSecret);
}

export async function handleStripeWebhookEvent(event) {
  await updateDb(db => {
    db.webhooks.push({ provider: 'stripe', eventType: event.type, payload: event, createdAt: Date.now() });
  });

  if (event.type === 'checkout.session.completed') {
    const customerEmail = event.data?.object?.customer_email;
    await updateDb(db => {
      const user = db.users.find(u => u.email === customerEmail);
      if (user) user.plan = 'creator';
      db.subscriptions.push({
        id: `sub_${Date.now()}`,
        userEmail: customerEmail,
        provider: 'stripe',
        stripeCustomerId: event.data?.object?.customer,
        status: 'active',
        createdAt: Date.now(),
      });
    });
  }

  // Phase 15: Handle subscription lifecycle events
  if (event.type === 'customer.subscription.updated') {
    const subscription = event.data?.object;
    const customerId = subscription?.customer;
    const status = subscription?.status;
    if (customerId && status) {
      await updateDb(db => {
        const sub = db.subscriptions.find(s => s.stripeCustomerId === customerId);
        if (sub) {
          sub.status = status;
          sub.updatedAt = Date.now();
          // Map plan from price metadata or default to 'creator' for active subs
          if (status === 'active') {
            const user = db.users.find(u => u.email === sub.userEmail);
            if (user) user.plan = 'creator';
          }
        }
      });
    }
  }

  if (event.type === 'customer.subscription.deleted') {
    const subscription = event.data?.object;
    const customerId = subscription?.customer;
    if (customerId) {
      await updateDb(db => {
        const sub = db.subscriptions.find(s => s.stripeCustomerId === customerId);
        if (sub) {
          sub.status = 'canceled';
          sub.canceledAt = Date.now();
          const user = db.users.find(u => u.email === sub.userEmail);
          if (user) user.plan = 'free';
        }
      });
    }
  }
}

// Phase 15: Create Stripe Customer Portal session
export async function createPortalSession(userId, returnUrl) {
  if (!stripe) throw new Error('Stripe 未配置');
  const { readDb } = await import('./store.js');
  const db = readDb();
  const user = db.users.find(u => u.id === userId);
  if (!user) throw new Error('User not found');
  const sub = db.subscriptions.find(s => s.userEmail === user.email && s.stripeCustomerId);
  if (!sub?.stripeCustomerId) throw new Error('No active Stripe subscription found');

  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripeCustomerId,
    return_url: returnUrl,
  });
  return session;
}

export function createMockChinaCheckout({ provider = 'alipay', amount = 39, currency = 'CNY' }) {
  return {
    provider,
    amount,
    currency,
    status: 'coming_soon',
    message: '国内支付功能即将推出，敬请期待',
  };
}
