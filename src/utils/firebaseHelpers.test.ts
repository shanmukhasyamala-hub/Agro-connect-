import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_EMAIL,
  formatIndianE164Phone,
  isAuthorizedAdminEmail,
  mapFirebaseAuthError,
  mapIntentToRoleLabel,
  mapRoleLabelToIntent,
  validateFirebaseEnvConfig,
} from './firebaseHelpers';

test('validateFirebaseEnvConfig flags missing and PASTE_YOUR placeholders cleanly', () => {
  const missing = validateFirebaseEnvConfig({
    VITE_FIREBASE_API_KEY: 'PASTE_YOUR_API_KEY',
    VITE_FIREBASE_AUTH_DOMAIN: 'PASTE_YOUR_PROJECT_ID.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: '',
    VITE_FIREBASE_STORAGE_BUCKET: undefined,
    VITE_FIREBASE_MESSAGING_SENDER_ID: 'PASTE_YOUR_SENDER_ID',
    VITE_FIREBASE_APP_ID: 'PASTE_YOUR_APP_ID',
  });
  assert.equal(missing.isConfigured, false);
  assert.equal(missing.missingKeys.length, 6);

  const valid = validateFirebaseEnvConfig({
    VITE_FIREBASE_API_KEY: 'AIzaSyRealDemoKey123456',
    VITE_FIREBASE_AUTH_DOMAIN: 'agro-connect-prod.firebaseapp.com',
    VITE_FIREBASE_PROJECT_ID: 'agro-connect-prod',
    VITE_FIREBASE_STORAGE_BUCKET: 'agro-connect-prod.appspot.com',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '9081726354',
    VITE_FIREBASE_APP_ID: '1:9081726354:web:abc123def456',
  });
  assert.equal(valid.isConfigured, true);
  assert.deepEqual(valid.missingKeys, []);
});

test('isAuthorizedAdminEmail permits only saivardhan0016@gmail.com case-insensitively', () => {
  assert.equal(ADMIN_EMAIL, 'saivardhan0016@gmail.com');
  assert.equal(isAuthorizedAdminEmail('saivardhan0016@gmail.com'), true);
  assert.equal(isAuthorizedAdminEmail('  SAIVARDHAN0016@GMAIL.COM '), true);
  assert.equal(isAuthorizedAdminEmail('farmer@example.com'), false);
  assert.equal(isAuthorizedAdminEmail(''), false);
  assert.equal(isAuthorizedAdminEmail(null), false);
});

test('formatIndianE164Phone formats +91 + 10 digits with zero spaces and rejects invalid inputs', () => {
  assert.equal(formatIndianE164Phone('98480 12345'), '+919848012345');
  assert.equal(formatIndianE164Phone('+91 98480-12345'), '+919848012345');
  assert.equal(formatIndianE164Phone('09848012345'), '+919848012345');
  assert.equal(formatIndianE164Phone('1234567890'), null); // doesn't start with 6-9
  assert.equal(formatIndianE164Phone('98480'), null);
});

test('mapIntentToRoleLabel and mapRoleLabelToIntent round-trip all four Firestore roles', () => {
  assert.equal(mapIntentToRoleLabel('buying'), 'Buying');
  assert.equal(mapIntentToRoleLabel('renting'), 'Renting');
  assert.equal(mapIntentToRoleLabel('selling_renting_out'), 'Selling');
  assert.equal(mapIntentToRoleLabel('dealer_wholesale'), 'Dealer');

  assert.equal(mapRoleLabelToIntent('Buying'), 'buying');
  assert.equal(mapRoleLabelToIntent('Renting'), 'renting');
  assert.equal(mapRoleLabelToIntent('Selling'), 'selling_renting_out');
  assert.equal(mapRoleLabelToIntent('Dealer'), 'dealer_wholesale');
});

test('mapFirebaseAuthError provides actionable messages for unauthorized-domain, popup-blocked, and popup-closed', () => {
  const unauth = mapFirebaseAuthError(
    { code: 'auth/unauthorized-domain' },
    'agro-connect.run.app'
  );
  assert.match(unauth, /agro-connect\.run\.app/);
  assert.match(unauth, /Authorized domains/);

  const blocked = mapFirebaseAuthError({ code: 'auth/popup-blocked' });
  assert.match(blocked, /blocked/i);

  const closed = mapFirebaseAuthError({ code: 'auth/popup-closed-by-user' });
  assert.match(closed, /closed/i);
});
