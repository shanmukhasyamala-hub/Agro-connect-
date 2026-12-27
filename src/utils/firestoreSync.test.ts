import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEquipmentFromWholesaleOffer,
  buildProductFromWholesaleOffer,
  formatFirebaseWriteError,
  mergeCollectionWithSeeds,
  stripUndefinedDeep,
} from './firestoreSync';
import { buildStorageMediaPath, isDataUrl } from './firebaseMedia';
import type { WholesaleOfferRecord } from '../types/agro';

test('stripUndefinedDeep removes undefined properties recursively without mutating valid values', () => {
  const cleaned = stripUndefinedDeep({
    id: 'p1',
    name: 'Seed Pack',
    optional: undefined,
    nested: { keep: 123, drop: undefined },
    arr: [1, undefined, { a: 'ok', b: undefined }],
  });

  assert.deepEqual(cleaned, {
    id: 'p1',
    name: 'Seed Pack',
    nested: { keep: 123 },
    arr: [1, { a: 'ok' }],
  });
});

test('mergeCollectionWithSeeds overlays remote docs, prepends new remote docs, and removes deleted IDs', () => {
  const seeds = [
    { id: 's1', name: 'Seed 1', price: 100 },
    { id: 's2', name: 'Seed 2', price: 200 },
    { id: 's3', name: 'Seed 3', price: 300 },
  ];
  const remote = [
    { id: 's2', name: 'Seed 2 Updated', price: 240 },
    { id: 'new-1', name: 'Brand New Seed', price: 500 },
  ];
  const merged = mergeCollectionWithSeeds(seeds, remote, ['s1']);
  assert.deepEqual(
    merged.map((x) => `${x.id}:${x.name}:${x.price}`),
    ['new-1:Brand New Seed:500', 's2:Seed 2 Updated:240', 's3:Seed 3:300']
  );
});

test('buildStorageMediaPath produces clean agro-connect-media Storage paths and detects data URLs', () => {
  const path = buildStorageMediaPath('Products/Seeds', 'My Photo (1).PNG', 1700000000000);
  assert.equal(path, 'agro-connect-media/products/seeds/1700000000000_my_photo_1_.png');
  assert.equal(isDataUrl('data:image/jpeg;base64,/9j/4AAQ'), true);
  assert.equal(isDataUrl('https://firebasestorage.googleapis.com/v0/b/agro-connect-68954/o/test.jpg'), false);
});

test('formatFirebaseWriteError highlights permission-denied clearly', () => {
  const msg = formatFirebaseWriteError({ code: 'permission-denied' }, 'Saving product');
  assert.equal(msg.includes('permission-denied'), true);
  assert.equal(msg.includes('saivardhan0016@gmail.com'), true);
});

test('wholesale offer converts cleanly into catalog product or equipment item on Admin approval', () => {
  const baseOffer: WholesaleOfferRecord = {
    id: 'WSO-101',
    businessName: 'Deccan FPO Seeds',
    contactPerson: 'Srinivas Rao',
    phone: '+91 98480 11223',
    email: 'fpo@example.com',
    village: 'Nangnoor',
    mandal: 'Siddipet Mandal',
    category: 'Seeds',
    productName: 'Kharif Hybrid Maize 20kg',
    availableBulkQty: '250 bags',
    wholesalePrice: 950,
    unitLabel: 'per 20 kg bag',
    moq: '25 bags',
    photoUrl: 'https://example.com/maize.jpg',
    notes: '92% lab germination certified.',
    status: 'pending',
    createdAt: '2026-12-27 10:00',
  };

  const product = buildProductFromWholesaleOffer(baseOffer, 1150);
  assert.equal(product.vertical, 'seeds');
  assert.equal(product.price, 1150);
  assert.equal(product.bulkPrice, 950);
  assert.equal(product.image, 'https://example.com/maize.jpg');

  const eq = buildEquipmentFromWholesaleOffer(
    { ...baseOffer, category: 'Equipment / Implements', productName: 'Heavy 6ft Rotavator' },
    112000
  );
  assert.equal(eq.mode, 'buy');
  assert.equal(eq.salePrice, 112000);
  assert.equal(eq.title, 'Heavy 6ft Rotavator');
});
