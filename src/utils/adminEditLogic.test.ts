import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canShowInlineAdminControls,
  mergeSiteContent,
  normalizeDisplayName,
} from './adminEditLogic';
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

test('normalizeDisplayName collapses duplicated names like Sai Sai while preserving real names', () => {
  assert.equal(normalizeDisplayName('Sai Sai'), 'Sai');
  assert.equal(normalizeDisplayName('  sai   SAI  '), 'sai');
  assert.equal(normalizeDisplayName('Sai Vardhan'), 'Sai Vardhan');
  assert.equal(normalizeDisplayName('Ramesh Reddy K.'), 'Ramesh Reddy K.');
  assert.equal(normalizeDisplayName(''), '');
  assert.equal(normalizeDisplayName(null), '');
});

test('mergeSiteContent merges hero, contactInfo, aboutContent, wholesaleContent, and deletedSeedIds safely', () => {
  const next = mergeSiteContent(DEFAULT_SITE_CONTENT, {
    homeHero: {
      ...DEFAULT_SITE_CONTENT.homeHero,
      headline: 'Updated Telangana Farm Equipment & Seeds Network',
      heroImage: '/src/assets/images/mahindra_red_tractor_1798126544845.jpg',
    },
    contactInfo: {
      ...DEFAULT_SITE_CONTENT.contactInfo,
      helplinePhone: '+91 91234 56789',
      supportEmail: 'saivardhan0016@gmail.com',
    },
    aboutContent: {
      ...DEFAULT_SITE_CONTENT.aboutContent,
      headline: 'Updated About Story',
    },
    wholesaleContent: {
      ...DEFAULT_SITE_CONTENT.wholesaleContent,
      headline: 'Updated B2B Supply Hub',
    },
    deletedSeedIds: ['seed-paddy-telangana-sona'],
  });

  assert.equal(next.homeHero.headline, 'Updated Telangana Farm Equipment & Seeds Network');
  assert.equal(next.contactInfo.helplinePhone, '+91 91234 56789');
  assert.equal(next.contactInfo.supportEmail, 'saivardhan0016@gmail.com');
  assert.equal(next.aboutContent.headline, 'Updated About Story');
  assert.equal(next.aboutContent.stats.length, 4);
  assert.equal(next.wholesaleContent.headline, 'Updated B2B Supply Hub');
  assert.equal(next.wholesaleContent.tiers.length, 3);
  assert.deepEqual(next.deletedSeedIds, ['seed-paddy-telangana-sona']);
});

test('DEFAULT_SITE_CONTENT contact info uses saivardhan0016@gmail.com with zero placeholder numbers/emails', () => {
  const serialized = JSON.stringify(DEFAULT_SITE_CONTENT.contactInfo);
  assert.equal(DEFAULT_SITE_CONTENT.contactInfo.supportEmail, 'saivardhan0016@gmail.com');
  assert.equal(serialized.includes('1800-419-2026'), false);
  assert.equal(serialized.includes('helpdesk@agroconnect.in'), false);
  assert.equal(serialized.includes('b2b@agroconnect.in'), false);
  assert.equal(serialized.includes('+91 8457 224 890'), false);
  assert.equal(serialized.includes('+91 98480 20260'), false);
});
