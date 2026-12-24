import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Fuel,
  ShieldAlert,
  UserCheck,
  X,
  Smartphone,
  Landmark,
} from 'lucide-react';
import type {
  DurationUnit,
  EquipmentItem,
  FuelPolicy,
  OperatorPolicy,
  PaymentMethod,
  UserProfile,
} from '../types/agro';
import { calculateBookingCost, formatINR } from '../utils/agroLogic';
import { VerifiedBadge } from './AgroLogo';

export interface CreateBookingPayload {
  equipmentId: string;
  farmerName: string;
  farmerPhone: string;
  village: string;
  mandal: string;
  startDate: string;
  endDate: string;
  durationUnit: DurationUnit;
  quantity: number;
  fuelPolicy: FuelPolicy;
  operatorPolicy: OperatorPolicy;
  paymentMethod: PaymentMethod;
  agreedDamageTerms: boolean;
  notes: string;
}

interface BookingModalProps {
  item: EquipmentItem | null;
  currentUser: UserProfile;
  defaultDate: string;
  onClose: () => void;
  onViewRequests?: () => void;
  onSubmitBooking: (payload: CreateBookingPayload) => Promise<void>;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  item,
  currentUser,
  defaultDate,
  onClose,
  onViewRequests,
  onSubmitBooking,
}) => {
  const [unit, setUnit] = useState<DurationUnit>('days');
  const [quantity, setQuantity] = useState<number>(2);
  const [startDate, setStartDate] = useState<string>(defaultDate || '2026-12-26');
  const [endDate, setEndDate] = useState<string>(defaultDate || '2026-12-27');
  const [fuelPolicy, setFuelPolicy] = useState<FuelPolicy>(
    item?.fuelIncludedDefault ? 'included' : 'excluded'
  );
  const [operatorPolicy, setOperatorPolicy] = useState<OperatorPolicy>('with_operator');
  const [farmerName, setFarmerName] = useState<string>(currentUser.name);
  const [farmerPhone, setFarmerPhone] = useState<string>(currentUser.phone);
  const [village, setVillage] = useState<string>(currentUser.village);
  const [notes, setNotes] = useState<string>('');
  const [agreedTerms, setAgreedTerms] = useState<boolean>(false);
  const [paymentMode, setPaymentMode] = useState<'request' | 'online'>('request');
  const [onlineMethod, setOnlineMethod] = useState<'upi' | 'card' | 'netbanking'>('upi');
  const [upiId, setUpiId] = useState<string>('farmer@upi');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [confirmedSuccess, setConfirmedSuccess] = useState<boolean>(false);

  const breakdown = useMemo(() => {
    if (!item) return null;
    return calculateBookingCost({
      hourlyRate: item.hourlyRate ?? 450,
      dailyRate: item.dailyRate ?? 1200,
      acreRate: item.acreRate ?? 750,
      unit,
      quantity,
      fuelPolicy,
      estimatedFuelPerHour: item.estimatedFuelPerHour,
      operatorPolicy,
      operatorHourlyRate: item.operatorHourlyRate,
      operatorDailyRate: item.operatorDailyRate,
    });
  }, [item, unit, quantity, fuelPolicy, operatorPolicy]);

  if (!item || !breakdown) return null;

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!farmerName.trim() || farmerPhone.replace(/\D/g, '').length < 10) {
      setErrorMsg('Please enter your full name and a valid 10-digit mobile number.');
      return;
    }
    if (!agreedTerms) {
      setErrorMsg('You must accept the damage, field accident, and cancellation terms before continuing.');
      return;
    }
    if (paymentMode === 'online' && onlineMethod === 'upi' && !upiId.includes('@')) {
      setErrorMsg('Enter a valid UPI ID (for example, name@upi).');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitBooking({
        equipmentId: item.id,
        farmerName,
        farmerPhone,
        village: village.trim() || item.village,
        mandal: item.mandal,
        startDate,
        endDate,
        durationUnit: unit,
        quantity,
        fuelPolicy,
        operatorPolicy,
        paymentMethod: paymentMode === 'request' ? 'request_only' : onlineMethod,
        agreedDamageTerms: agreedTerms,
        notes,
      });
      setConfirmedSuccess(true);
    } catch {
      setErrorMsg('Could not submit booking request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#143A28]/45 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="bg-white border border-[#E5E3DC] rounded-[14px] max-w-3xl w-full max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#E5E3DC] px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 id="booking-modal-title" className="text-[19px] font-bold text-[#143A28] truncate">
              Book {item.title}
            </h2>
            <div className="mt-0.5 flex items-center gap-2 text-[13px] text-[#55635B] flex-wrap">
              <span>
                {item.ownerName} · {item.village}, {item.mandal}
              </span>
              {item.ownerVerified && <VerifiedBadge label="Verified Owner" />}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking form"
            className="w-9 h-9 rounded-lg border border-[#E5E3DC] flex items-center justify-center text-[#4F5D55] hover:text-[#143A28] hover:bg-[#FAF9F5] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {confirmedSuccess ? (
          <div className="p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-[#143A28] mx-auto" />
            <h3 className="text-[22px] font-bold text-[#143A28]">
              {paymentMode === 'online'
                ? 'Payment Confirmed & Machinery Booked'
                : 'Booking Request Sent to Owner'}
            </h3>
            <p className="text-[14.5px] text-[#45534B] max-w-md mx-auto leading-relaxed">
              <strong>{item.ownerName}</strong> has received your request for{' '}
              <strong>{item.title}</strong> ({quantity} {unit}) starting {startDate}. Estimated
              total:{' '}
              <strong className="font-mono tabular-nums text-[#143A28]">
                {formatINR(breakdown.totalPayable)}
              </strong>
              .
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewRequests?.();
                }}
                className="px-6 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer"
              >
                View in Active Requests
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleConfirm} className="p-6 space-y-6">
            {/* Step 1: Duration & Dates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <span className="block text-[13px] font-semibold text-[#143A28] mb-2">
                  Rental Basis
                </span>
                <div className="grid grid-cols-3 gap-1.5 bg-[#FAF9F5] p-1 rounded-lg border border-[#E5E3DC]">
                  {(['hours', 'days', 'acres'] as DurationUnit[]).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => {
                        setUnit(u);
                        setQuantity(u === 'hours' ? 4 : u === 'days' ? 2 : 3);
                      }}
                      className={`py-2 rounded-md text-[12.5px] font-semibold capitalize cursor-pointer ${
                        unit === u
                          ? 'bg-[#143A28] text-white'
                          : 'text-[#45534B] hover:text-[#143A28]'
                      }`}
                    >
                      {u}
                    </button>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between bg-[#FAF9F5] border border-[#E5E3DC] rounded-lg px-3.5 py-2.5">
                  <label htmlFor="booking-qty" className="text-[13px] font-medium text-[#2B3A32]">
                    Quantity ({unit})
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Decrease quantity"
                      className="w-7 h-7 rounded border border-[#E5E3DC] bg-white text-[#143A28] font-bold cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      id="booking-qty"
                      type="number"
                      min={1}
                      max={60}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                      className="w-12 text-center font-mono tabular-nums text-[14px] font-semibold text-[#143A28] bg-transparent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(60, q + 1))}
                      aria-label="Increase quantity"
                      className="w-7 h-7 rounded border border-[#E5E3DC] bg-white text-[#143A28] font-bold cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label
                    htmlFor="booking-start-date"
                    className="block text-[13px] font-semibold text-[#143A28] mb-1.5"
                  >
                    Start Date
                  </label>
                  <input
                    id="booking-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-medium text-[#1A241E] focus:outline-none focus:border-[#143A28]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="booking-end-date"
                    className="block text-[13px] font-semibold text-[#143A28] mb-1.5"
                  >
                    End Date
                  </label>
                  <input
                    id="booking-end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-medium text-[#1A241E] focus:outline-none focus:border-[#143A28]"
                  />
                </div>
              </div>
            </div>

            {/* Step 2: Explicit Fuel & Operator Terms */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#EFECE4]">
              <div>
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#143A28] mb-2">
                  <Fuel className="w-4 h-4 text-[#2D5A43]" aria-hidden="true" />
                  <span>Fuel (Diesel) Responsibility</span>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setFuelPolicy('excluded')}
                    className={`w-full text-left p-3 rounded-lg border cursor-pointer ${
                      fuelPolicy === 'excluded'
                        ? 'border-[#143A28] bg-[#FAF9F5]'
                        : 'border-[#E5E3DC] bg-white hover:border-[#2D5A43]/50'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#143A28]">
                      Excluded — Borne by Renter
                    </div>
                    <div className="text-[12px] text-[#55635B]">
                      Farmer fills diesel on field as consumed (₹0 upfront fuel fee)
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFuelPolicy('included')}
                    className={`w-full text-left p-3 rounded-lg border cursor-pointer ${
                      fuelPolicy === 'included'
                        ? 'border-[#143A28] bg-[#FAF9F5]'
                        : 'border-[#E5E3DC] bg-white hover:border-[#2D5A43]/50'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#143A28]">
                      Included in Owner Quote
                    </div>
                    <div className="text-[12px] text-[#55635B]">
                      Owner supplies diesel (~{formatINR(item.estimatedFuelPerHour)}/hr est.)
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#143A28] mb-2">
                  <UserCheck className="w-4 h-4 text-[#2D5A43]" aria-hidden="true" />
                  <span>Operator / Driver Charges</span>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setOperatorPolicy('with_operator')}
                    className={`w-full text-left p-3 rounded-lg border cursor-pointer ${
                      operatorPolicy === 'with_operator'
                        ? 'border-[#143A28] bg-[#FAF9F5]'
                        : 'border-[#E5E3DC] bg-white hover:border-[#2D5A43]/50'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#143A28]">
                      With Operator (+{formatINR(item.operatorDailyRate)}/day)
                    </div>
                    <div className="text-[12px] text-[#55635B]">
                      Trained local driver accompanies tractor and implements
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOperatorPolicy('self_drive')}
                    className={`w-full text-left p-3 rounded-lg border cursor-pointer ${
                      operatorPolicy === 'self_drive'
                        ? 'border-[#143A28] bg-[#FAF9F5]'
                        : 'border-[#E5E3DC] bg-white hover:border-[#2D5A43]/50'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#143A28]">
                      Self-Drive (₹0 driver fee)
                    </div>
                    <div className="text-[12px] text-[#55635B]">
                      Renter operates machinery (valid tractor driving license needed)
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Clear Cost Breakdown Card */}
            <div
              className="bg-[#FAF9F5] border border-[#E5E3DC] rounded-[12px] p-5 space-y-2.5"
              data-testid="booking-cost-breakdown"
            >
              <div className="text-[13.5px] font-bold text-[#143A28]">
                Transparent Cost Breakdown
              </div>

              <div className="flex items-center justify-between text-[13.5px] text-[#2B3A32]">
                <span>
                  Base Rental Rate ({quantity} {unit} × {formatINR(breakdown.unitRate)})
                </span>
                <span className="font-mono tabular-nums font-semibold">
                  {formatINR(breakdown.baseAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[13.5px] text-[#2B3A32]">
                <div>
                  <span>Fuel Charges</span>
                  <span className="block text-[11.5px] text-[#55635B]">{breakdown.fuelNote}</span>
                </div>
                <span className="font-mono tabular-nums font-semibold">
                  {breakdown.fuelCharge > 0 ? formatINR(breakdown.fuelCharge) : '₹0 (Excluded)'}
                </span>
              </div>

              <div className="flex items-center justify-between text-[13.5px] text-[#2B3A32]">
                <div>
                  <span>Operator / Driver Charges</span>
                  <span className="block text-[11.5px] text-[#55635B]">
                    {breakdown.operatorNote}
                  </span>
                </div>
                <span className="font-mono tabular-nums font-semibold">
                  {breakdown.operatorCharge > 0 ? `+${formatINR(breakdown.operatorCharge)}` : '₹0 (Self-Drive)'}
                </span>
              </div>

              <div className="pt-3 border-t border-[#E5E3DC] flex items-center justify-between">
                <div>
                  <div className="text-[15px] font-bold text-[#143A28]">Estimated Total</div>
                  <div className="text-[11.5px] text-[#55635B]">
                    Final rate confirmed by owner · Platform commission ({breakdown.agreedCommissionPercent}%) paid by owner strictly on completed booking
                  </div>
                </div>
                <div
                  className="text-[22px] font-bold font-mono tabular-nums text-[#143A28]"
                  data-testid="booking-total-amount"
                >
                  {formatINR(breakdown.totalPayable)}
                </div>
              </div>
            </div>

            {/* Farmer Contact & Field Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="bk-farmer-name" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                  Farmer Name
                </label>
                <input
                  id="bk-farmer-name"
                  type="text"
                  value={farmerName}
                  onChange={(e) => setFarmerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] text-[13.5px] focus:outline-none focus:border-[#143A28]"
                />
              </div>
              <div>
                <label htmlFor="bk-farmer-phone" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                  Mobile Number
                </label>
                <input
                  id="bk-farmer-phone"
                  type="tel"
                  value={farmerPhone}
                  onChange={(e) => setFarmerPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] font-mono text-[13px] focus:outline-none focus:border-[#143A28]"
                />
              </div>
              <div>
                <label htmlFor="bk-village" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                  Field Village
                </label>
                <input
                  id="bk-village"
                  type="text"
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] text-[13.5px] focus:outline-none focus:border-[#143A28]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bk-notes" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                Crop & Implement Notes (Optional)
              </label>
              <input
                id="bk-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. 3 acres wet paddy puddling, please bring cage wheels..."
                className="w-full px-3.5 py-2 rounded-lg border border-[#E5E3DC] text-[13.5px] focus:outline-none focus:border-[#143A28]"
              />
            </div>

            {/* Payment Option Toggle: Request Only vs Pay Online (UPI / Card / NetBanking) */}
            <div className="pt-4 border-t border-[#EFECE4] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMode('request')}
                  className={`p-3 rounded-lg border text-left cursor-pointer ${
                    paymentMode === 'request'
                      ? 'border-[#143A28] bg-[#FAF9F5]'
                      : 'border-[#E5E3DC] bg-white'
                  }`}
                >
                  <div className="text-[13.5px] font-bold text-[#143A28]">
                    Send Booking Request
                  </div>
                  <div className="text-[12px] text-[#55635B]">
                    Owner confirms final price & availability before work starts
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMode('online')}
                  className={`p-3 rounded-lg border text-left cursor-pointer ${
                    paymentMode === 'online'
                      ? 'border-[#143A28] bg-[#FAF9F5]'
                      : 'border-[#E5E3DC] bg-white'
                  }`}
                >
                  <div className="text-[13.5px] font-bold text-[#143A28]">
                    Pay Online Now (Instant Lock)
                  </div>
                  <div className="text-[12px] text-[#55635B]">
                    UPI / RuPay & Debit Card / NetBanking escrow flow
                  </div>
                </button>
              </div>

              {paymentMode === 'online' && (
                <div className="p-4 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setOnlineMethod('upi')}
                      className={`px-3 py-1.5 rounded-md text-[12.5px] font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                        onlineMethod === 'upi'
                          ? 'bg-[#143A28] text-white border-[#143A28]'
                          : 'bg-white text-[#1A241E] border-[#E5E3DC]'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      UPI
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlineMethod('card')}
                      className={`px-3 py-1.5 rounded-md text-[12.5px] font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                        onlineMethod === 'card'
                          ? 'bg-[#143A28] text-white border-[#143A28]'
                          : 'bg-white text-[#1A241E] border-[#E5E3DC]'
                      }`}
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      Card
                    </button>
                    <button
                      type="button"
                      onClick={() => setOnlineMethod('netbanking')}
                      className={`px-3 py-1.5 rounded-md text-[12.5px] font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                        onlineMethod === 'netbanking'
                          ? 'bg-[#143A28] text-white border-[#143A28]'
                          : 'bg-white text-[#1A241E] border-[#E5E3DC]'
                      }`}
                    >
                      <Landmark className="w-3.5 h-3.5" />
                      NetBanking
                    </button>
                  </div>

                  {onlineMethod === 'upi' && (
                    <div>
                      <label htmlFor="upi-input" className="block text-[12px] font-medium text-[#45534B] mb-1">
                        Enter UPI ID (PhonePe / GPay / BHIM)
                      </label>
                      <input
                        id="upi-input"
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        className="w-full sm:w-72 px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px] font-mono"
                      />
                    </div>
                  )}
                  {onlineMethod === 'card' && (
                    <p className="text-[12.5px] text-[#45534B]">
                      RuPay / Visa / Mastercard test payment will authorize {formatINR(breakdown.totalPayable)} immediately.
                    </p>
                  )}
                  {onlineMethod === 'netbanking' && (
                    <p className="text-[12.5px] text-[#45534B]">
                      SBI / Union Bank / Telangana Grameena Bank instant transfer simulation.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Mandatory Damage, Accident & Cancellation Agreement Checkbox */}
            <label className="flex items-start gap-3 p-3.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] cursor-pointer">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-1 w-4 h-4 accent-[#143A28] shrink-0"
              />
              <span className="text-[12.5px] text-[#2B3A32] leading-relaxed">
                <strong className="text-[#143A28] inline-flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-[#D99B26]" aria-hidden="true" />
                  Mandatory Field Responsibility & Cancellation Terms:
                </strong>{' '}
                I agree to the fuel & operator terms stated above, understand responsibility for
                misuse-related equipment damage or field accidents during self-drive, and
                acknowledge the cancellation policy (free cancellation up to 12 hours before field
                dispatch; full refund if owner fails to arrive).
              </span>
            </label>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-[#FDF2F2] border border-[#F5C6C6] text-[#9B2C2C] text-[13px] font-medium"
              >
                {errorMsg}
              </div>
            )}

            {/* Submit Actions */}
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-lg border border-[#E5E3DC] text-[#45534B] hover:text-[#143A28] text-[13.5px] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-50"
              >
                {submitting
                  ? 'Processing...'
                  : paymentMode === 'online'
                    ? `Pay ${formatINR(breakdown.totalPayable)} & Book`
                    : 'Send Booking Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
