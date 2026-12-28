import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildEquipmentFromWholesaleOffer,
  buildProductFromWholesaleOffer,
  formatFirebaseWriteError,
  mergeCollectionWithSeeds,
  stripUndefinedDeep,
} from './firestoreSync';
import {
  isDataUrl,
  resolveCloudinaryConfig,
  uploadImageToCloudinary,
} from './cloudinaryMedia';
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

test('resolveCloudinaryConfig defaults to iui3wrfv / agro_connect_unsigned and respects VITE env overrides', () => {
  const defaultCfg = resolveCloudinaryConfig({});
  assert.equal(defaultCfg.cloudName, 'iui3wrfv');
  assert.equal(defaultCfg.uploadPreset, 'agro_connect_unsigned');
  assert.equal(defaultCfg.uploadUrl, 'https://api.cloudinary.com/v1_1/iui3wrfv/image/upload');

  const customCfg = resolveCloudinaryConfig({
    VITE_CLOUDINARY_CLOUD_NAME: 'customcloud',
    VITE_CLOUDINARY_UPLOAD_PRESET: 'custom_preset',
  });
  assert.equal(customCfg.uploadUrl, 'https://api.cloudinary.com/v1_1/customcloud/image/upload');
  assert.equal(customCfg.uploadPreset, 'custom_preset');

  assert.equal(isDataUrl('data:image/jpeg;base64,/9j/4AAQ'), true);
  assert.equal(isDataUrl('https://res.cloudinary.com/iui3wrfv/image/upload/v1/tractor.jpg'), false);
});

test('uploadImageToCloudinary posts FormData (file + upload_preset) and returns secure_url', async () => {
  let capturedUrl = '';
  let capturedMethod = '';
  let capturedPreset = '';
  let capturedFileName = '';

  const mockFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    capturedUrl = String(input);
    capturedMethod = init?.method || '';
    const fd = init?.body as FormData;
    capturedPreset = String(fd.get('upload_preset') || '');
    const uploadedFile = fd.get('file') as File | null;
    capturedFileName = uploadedFile?.name || '';
    return new Response(
      JSON.stringify({
        secure_url: 'https://res.cloudinary.com/iui3wrfv/image/upload/v1700000000/tractor.jpg',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  }) as typeof fetch;

  const file = new File(['fake-image-bytes'], 'tractor.jpg', { type: 'image/jpeg' });
  const secureUrl = await uploadImageToCloudinary(file, {
    fetchImpl: mockFetch,
    envOverride: {},
  });

  assert.equal(capturedUrl, 'https://api.cloudinary.com/v1_1/iui3wrfv/image/upload');
  assert.equal(capturedMethod, 'POST');
  assert.equal(capturedPreset, 'agro_connect_unsigned');
  assert.equal(capturedFileName, 'tractor.jpg');
  assert.equal(
    secureUrl,
    'https://res.cloudinary.com/iui3wrfv/image/upload/v1700000000/tractor.jpg'
  );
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
