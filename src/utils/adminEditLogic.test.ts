import test from 'node:test';
import assert from 'node:assert/strict';
import { canShowInlineAdminControls, mergeSiteContent } from './adminEditLogic';
import { DEFAULT_SITE_CONTENT } from '../data/seedData';

test('canShowInlineAdminControls strictly allows only saivardhan0016@gmail.com when Edit Mode is ON', () => {
  assert.equal(canShowInlineAdminControls(null, true), false);
  assert.equal(canShowInlineAdminControls(undefined, true), false);
  assert.equal(canShowInlineAdminControls('farmer@agroconnect.in', true), false);
  assert.equal(canShowInlineAdminControls('dealer@siddipet.in', true), false);
  assert.equal(canShowInlineAdminControls('saivardhan0016@gmail.com', false), false);
  assert.equal(canShowInlineAdminControls('saivardhan0016@gmail.com', true), true);
  assert.equal(canShowInlineAdminControls('SAIVARDHAN0016@GMAIL.COM', true), true);
});

test('mergeSiteContent updates hero headline, image, and vertical header without losing untouched fields', () => {
  const next = mergeSiteContent(DEFAULT_SITE_CONTENT, {
    homeHero: {
      ...DEFAULT_SITE_CONTENT.homeHero,
      headline: 'Updated Telangana Farm Equipment & Seeds Network',
      heroImage: '/src/assets/images/mahindra_red_tractor_1798126544845.jpg',
    },
    verticalHeaders: {
      ...DEFAULT_SITE_CONTENT.verticalHeaders,
      seeds: {
        ...DEFAULT_SITE_CONTENT.verticalHeaders.seeds,
        title: 'Kharif 2026 Certified Seeds',
      },
    },
  });

  assert.equal(next.homeHero.headline, 'Updated Telangana Farm Equipment & Seeds Network');
  assert.equal(next.homeHero.heroImage, '/src/assets/images/mahindra_red_tractor_1798126544845.jpg');
  assert.equal(next.homeHero.trustStats.length, 4);
  assert.equal(next.verticalHeaders.seeds.title, 'Kharif 2026 Certified Seeds');
  assert.equal(
    next.verticalHeaders.fertilizers.title,
    DEFAULT_SITE_CONTENT.verticalHeaders.fertilizers.title
  );
});
