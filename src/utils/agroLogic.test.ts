import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateBookingCost,
  filterMachinery,
  validateOwnerOnboardingStep,
  calculateAdminCommissionSummary,
  formatINR,
  calculateCartSummary,
  filterAgriProducts,
  resolveIntentRoute,
  validateIndianPhoneOtp,
} from './agroLogic';
import type { BookingRecord, EquipmentItem } from '../types/agro';
import { AGRI_PRODUCTS } from '../data/agriCatalogData';

const sampleTractor: EquipmentItem = {
  id: 'eq-1',
  title: 'Mahindra 575 DI',
  brand: 'Mahindra',
  model: '575 DI',
  horsepower: 45,
  year: 2022,
  mode: 'rent',
  category: 'Utility Tractors',
  hourlyRate: 450,
  dailyRate: 1200,
  acreRate: 700,
  operatorDailyRate: 500,
  operatorHourlyRate: 80,
  fuelIncludedDefault: false,
  estimatedFuelPerHour: 220,
  ownerId: 'own-1',
  ownerName: 'Ramesh Reddy',
  ownerPhone: '9848011223',
  ownerType: 'owner',
  ownerVerified: true,
  rating: 4.9,
  completedRentals: 112,
  village: 'Chinnakodur',
  mandal: 'Siddipet Mandal',
  district: 'Siddipet',
  distanceKm: 1.8,
  deliveryAvailable: true,
  availability: 'Available Today',
  availableDates: ['Today'],
  crops: ['Paddy', 'Cotton'],
  implements: ['Rotavator', 'Cultivator'],
  useTags: ['Paddy & Cotton', 'Heavy Tillage'],
  images: ['/src/assets/images/mahindra_red_tractor_1798126544845.jpg'],
  description: 'Reliable tractor',
  registrationNo: 'TS-36-AG-4410',
  mapCoords: { x: 42, y: 38 },
};

const sampleSaleItem: EquipmentItem = {
  ...sampleTractor,
  id: 'eq-2',
  title: 'Shaktiman Champion Rotavator 6ft',
  brand: 'Shaktiman',
  model: 'Champion 6ft',
  mode: 'buy',
  category: 'Tillage',
  salePrice: 118000,
  distanceKm: 14.5,
  mandal: 'Gajwel Mandal',
  crops: ['Sugarcane', 'Wheat'],
  implements: ['6ft Rotavator'],
  useTags: ['Sugarcane Tillage'],
};

test('formatINR renders Indian rupee currency formatting', () => {
  assert.equal(formatINR(1200), '₹1,200');
  assert.equal(formatINR(785000), '₹7,85,000');
});

test('calculateBookingCost computes daily rate with fuel excluded and operator included', () => {
  const res = calculateBookingCost({
    hourlyRate: 450,
    dailyRate: 1200,
    acreRate: 700,
    unit: 'days',
    quantity: 2,
    fuelPolicy: 'excluded',
    estimatedFuelPerHour: 220,
    operatorPolicy: 'with_operator',
    operatorHourlyRate: 80,
    operatorDailyRate: 500,
  });

  assert.equal(res.baseAmount, 2400);
  assert.equal(res.fuelCharge, 0);
  assert.equal(res.operatorCharge, 1000);
  assert.equal(res.totalPayable, 3400);
  assert.equal(res.ownerCommissionOnCompletion, 120); // 5% of 2400
});

test('calculateBookingCost computes hourly rate with fuel included and self-drive', () => {
  const res = calculateBookingCost({
    hourlyRate: 450,
    dailyRate: 1200,
    unit: 'hours',
    quantity: 4,
    fuelPolicy: 'included',
    estimatedFuelPerHour: 200,
    operatorPolicy: 'self_drive',
    operatorHourlyRate: 80,
    operatorDailyRate: 500,
  });

  assert.equal(res.baseAmount, 1800);
  assert.equal(res.fuelCharge, 800);
  assert.equal(res.operatorCharge, 0);
  assert.equal(res.totalPayable, 2600);
});

test('filterMachinery filters accurately by crop, mode, mandal, and radius', () => {
  const list = [sampleTractor, sampleSaleItem];

  assert.equal(filterMachinery(list, { query: 'paddy' }).length, 1);
  assert.equal(filterMachinery(list, { mode: 'buy' }).length, 1);
  assert.equal(filterMachinery(list, { mandal: 'Siddipet Mandal' }).length, 1);
  assert.equal(filterMachinery(list, { maxDistanceKm: 5 }).length, 1);
  assert.equal(filterMachinery(list, { maxDistanceKm: 25 }).length, 2);
});

test('validateOwnerOnboardingStep enforces all required fields and agreement clauses', () => {
  const emptyDraft = {
    ownerName: '',
    phone: '123',
    village: '',
    mandal: '',
    district: '',
    tractorMakeModel: '',
    horsepower: '0',
    year: '1900',
    registrationNo: '',
    implements: [],
    hourlyRate: '',
    dailyRate: '',
    fuelIncludedDefault: false,
    operatorDailyRate: '500',
    rcDocumentName: '',
    rcDocumentPreview: '',
    tractorPhotoName: '',
    tractorPhotoPreview: '',
    agreementClauses: {
      priceAndAvailability: true,
      fuelAndOperatorUpfront: true,
      damageAndAccidents: false,
      cancellationAndRefund: true,
      commissionOnlyOnCompletion: true,
    },
    digitalSignature: '',
  };

  assert.equal(validateOwnerOnboardingStep(1, emptyDraft).length, 5);
  assert.ok(validateOwnerOnboardingStep(2, emptyDraft).length >= 5);
  assert.equal(validateOwnerOnboardingStep(3, emptyDraft).length, 2);
  assert.equal(validateOwnerOnboardingStep(4, emptyDraft).length, 2);
});

test('calculateAdminCommissionSummary counts earned commission strictly from completed bookings', () => {
  const baseBreakdown = calculateBookingCost({
    hourlyRate: 450,
    dailyRate: 1200,
    unit: 'days',
    quantity: 1,
    fuelPolicy: 'excluded',
    estimatedFuelPerHour: 200,
    operatorPolicy: 'with_operator',
    operatorHourlyRate: 80,
    operatorDailyRate: 500,
  });

  const makeBooking = (id: string, status: BookingRecord['status']): BookingRecord => ({
    id,
    equipmentId: 'eq-1',
    equipmentTitle: 'Mahindra 575 DI',
    equipmentImage: '',
    ownerName: 'Ramesh Reddy',
    ownerVerified: true,
    farmerName: 'Srinivas Rao',
    farmerPhone: '9848000001',
    village: 'Chinnakodur',
    mandal: 'Siddipet Mandal',
    startDate: '2026-12-25',
    endDate: '2026-12-25',
    durationUnit: 'days',
    quantity: 1,
    fuelPolicy: 'excluded',
    operatorPolicy: 'with_operator',
    paymentMethod: 'upi',
    agreedDamageTerms: true,
    breakdown: baseBreakdown,
    ownerConfirmedRate: 1200,
    status,
    createdAt: '2026-12-24',
  });

  const summary = calculateAdminCommissionSummary([
    makeBooking('b1', 'completed'),
    makeBooking('b2', 'pending_owner'),
    makeBooking('b3', 'cancelled'),
  ]);

  assert.equal(summary.completedBookingsCount, 1);
  assert.equal(summary.activeBookingsCount, 1);
  assert.equal(summary.cancelledBookingsCount, 1);
  assert.equal(summary.earnedCommissionTotal, 60); // strictly from b1
  assert.equal(summary.pendingProjectedCommission, 60); // b2 only, not b3
});

test('calculateCartSummary computes subtotal, free delivery threshold, and total', () => {
  const below = calculateCartSummary([{ product: { price: 1000 }, quantity: 2 }]);
  assert.equal(below.subtotal, 2000);
  assert.equal(below.deliveryFee, 95);
  assert.equal(below.amountToFreeDelivery, 500);
  assert.equal(below.total, 2095);

  const free = calculateCartSummary([{ product: { price: 1300 }, quantity: 2 }]);
  assert.equal(free.subtotal, 2600);
  assert.equal(free.deliveryFee, 0);
  assert.equal(free.total, 2600);
});

test('filterAgriProducts filters by vertical, crop, and keyword query', () => {
  const seeds = filterAgriProducts(AGRI_PRODUCTS, { vertical: 'seeds', crop: 'Paddy' });
  assert.equal(seeds.length, 1);
  assert.ok(seeds[0].name.includes('Telangana Sona'));

  const organic = filterAgriProducts(AGRI_PRODUCTS, { vertical: 'organic', query: 'neem' });
  assert.equal(organic.length, 1);
  assert.ok(organic[0].name.includes('Neem Oil'));
});

test('resolveIntentRoute maps pre-sign-in intents to exact destination pages and roles', () => {
  assert.equal(resolveIntentRoute('buying').view, 'seeds');
  assert.equal(resolveIntentRoute('renting').view, 'equipment');
  assert.equal(resolveIntentRoute('selling_renting_out').view, 'become-dealer');
  assert.equal(resolveIntentRoute('dealer_wholesale').view, 'wholesale');
});

test('validateIndianPhoneOtp validates +91 10-digit mobile numbers and 6-digit OTPs', () => {
  assert.deepEqual(validateIndianPhoneOtp('9848012345', '123456'), {
    validPhone: true,
    validOtp: true,
  });
  assert.deepEqual(validateIndianPhoneOtp('12345', '1234'), {
    validPhone: false,
    validOtp: false,
  });
});

