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
        status: 'active',
        createdAt: Date.now(),
      });
    });
  }
}

export function createMockChinaCheckout({ provider = 'alipay', amount = 39, currency = 'CNY' }) {
  return {
    provider,
    amount,
    currency,
    checkoutUrl: `https://pay.example.com/${provider}/checkout/${Date.now()}`,
    orderId: `order_${Date.now()}`,
  };
}
