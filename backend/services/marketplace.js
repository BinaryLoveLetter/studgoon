import { readDb, updateDb } from './store.js';

export function listMarketplaceItems() {
  return readDb().marketplaceItems;
}

export async function publishMarketplaceItem(userId, item) {
  const next = {
    id: `mk_${Date.now()}`,
    userId,
    type: item.type || 'template',
    title: item.title || 'Untitled',
    description: item.description || '',
    price: Number(item.price || 0),
    revenueShare: Number(item.revenueShare || 0.7),
    payload: item.payload || {},
    createdAt: Date.now(),
  };
  await updateDb(db => db.marketplaceItems.push(next));
  return next;
}
