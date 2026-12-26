import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_SELLERS } from '../data/sellersData';
import { AGRI_PRODUCTS } from '../data/agriCatalogData';
import {
  getSellerOffersForProduct,
  getVerticalSellerStats,
  resolvePrimarySellerForProduct,
} from './sellerLogic';

test('getVerticalSellerStats dynamically counts only approved & verified sellers for a vertical', () => {
  const seedStats = getVerticalSellerStats('seeds', INITIAL_SELLERS, 'Siddipet Mandal');
  // INITIAL_SELLERS has 6 approved+verified seed sellers and 1 pending seed seller
  assert.equal(seedStats.verifiedCount, 6);
  assert.match(seedStats.summaryText, /^6 Verified Sellers & Partners selling Seeds in Siddipet & nearby mandals$/);

  // Approving the pending seller immediately updates the live count
  const updatedSellers = INITIAL_SELLERS.map((s) =>
    s.id === 'sel-pending-pullur' ? { ...s, status: 'approved' as const, verified: true } : s
  );
  const afterApproval = getVerticalSellerStats('seeds', updatedSellers, 'Siddipet Mandal');
  assert.equal(afterApproval.verifiedCount, 7);
  assert.match(afterApproval.summaryText, /^7 Verified Sellers & Partners selling Seeds/);
});

test('getSellerOffersForProduct returns live approved offers with primary seller matching product price', () => {
  const paddySeed = AGRI_PRODUCTS[0];
  const offers = getSellerOffersForProduct(paddySeed, INITIAL_SELLERS);
  assert.equal(offers.length, 6);
  assert.equal(offers[0].price, paddySeed.price);
  assert.equal(offers[0].verified, true);
  assert.ok(offers.every((o) => o.sellerName.length > 0 && o.village.length > 0));
});

test('resolvePrimarySellerForProduct reflects custom admin sellerName & village overrides immediately', () => {
  const customProduct = {
    ...AGRI_PRODUCTS[0],
    sellerId: undefined,
    sellerName: 'Chinnakodur Seed Cooperative',
    sellerVillage: 'Chinnakodur',
    sellerMandal: 'Siddipet Mandal',
    sellerVerified: true,
  };
  const resolved = resolvePrimarySellerForProduct(customProduct, INITIAL_SELLERS);
  assert.equal(resolved.sellerName, 'Chinnakodur Seed Cooperative');
  assert.equal(resolved.village, 'Chinnakodur');
  assert.equal(resolved.verified, true);
});
