import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileCheck2,
  Plus,
  ShieldCheck,
  X,
  AlertCircle,
} from 'lucide-react';
import type {
  BookingRecord,
  BookingStatus,
  EquipmentItem,
  OwnerOnboardingSubmission,
} from '../types/agro';
import {
  calculateAdminCommissionSummary,
  formatINR,
} from '../utils/agroLogic';
import { ResilientImage, VerifiedBadge } from './AgroLogo';

interface AdminPanelViewProps {
  submissions: OwnerOnboardingSubmission[];
  bookings: BookingRecord[];
  equipment: EquipmentItem[];
  cropCategories: string[];
  onApproveSubmission: (
    submissionId: string,
    decision: 'verified' | 'changes_requested',
    adminNote?: string
  ) => Promise<void>;
  onUpdateBooking: (
    bookingId: string,
    patch: { status?: BookingStatus; ownerConfirmedRate?: number }
  ) => Promise<void>;
  onPatchEquipment: (equipmentId: string, patch: Partial<EquipmentItem>) => Promise<void>;
  onAddCropCategory: (crop: string) => Promise<void>;
}

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  submissions,
  bookings,
  equipment,
  cropCategories,
  onApproveSubmission,
  onUpdateBooking,
  onPatchEquipment,
  onAddCropCategory,
}) => {
  const [activeTab, setActiveTab] = useState<'approvals' | 'bookings' | 'catalog'>('approvals');
  const [inspectSub, setInspectSub] = useState<OwnerOnboardingSubmission | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [newCrop, setNewCrop] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const commissionSummary = useMemo(
    () => calculateAdminCommissionSummary(bookings),
    [bookings]
  );

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;

  const handleDecision = async (
    id: string,
    decision: 'verified' | 'changes_requested',
    note?: string
  ) => {
    setBusyId(id);
    try {
      await onApproveSubmission(id, decision, note);
      if (inspectSub?.id === id) setInspectSub(null);
      setChangeNote('');
    } finally {
      setBusyId(null);
    }
  };

  const handleBookingAction = async (
    id: string,
    patch: { status?: BookingStatus; ownerConfirmedRate?: number }
  ) => {
    setBusyId(id);
    try {
      await onUpdateBooking(id, patch);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCrop.trim()) return;
    await onAddCropCategory(newCrop.trim());
    setNewCrop('');
  };

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-8">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E5E3DC]">
          <div>
            <h1 className="text-[28px] font-bold text-[#143A28] tracking-[-0.02em]">
              Admin Verification & Operations Panel
            </h1>
            <p className="mt-1 text-[14px] text-[#55635B]">
              Verify Tractor RC submissions, audit fuel & operator booking terms, and track completed-booking commissions.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Admin sections"
            className="flex items-center gap-1 bg-[#F2F0E8] p-1 rounded-lg border border-[#E5E3DC] overflow-x-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'approvals'}
              onClick={() => setActiveTab('approvals')}
              className={`px-3.5 py-2 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                activeTab === 'approvals'
                  ? 'bg-[#143A28] text-white'
                  : 'text-[#2B3A32] hover:text-[#143A28]'
              }`}
            >
              Owner Approvals ({pendingCount} Pending)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bookings'}
              onClick={() => setActiveTab('bookings')}
              className={`px-3.5 py-2 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                activeTab === 'bookings'
                  ? 'bg-[#143A28] text-white'
                  : 'text-[#2B3A32] hover:text-[#143A28]'
              }`}
            >
              Bookings & Commissions ({bookings.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'catalog'}
              onClick={() => setActiveTab('catalog')}
              className={`px-3.5 py-2 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                activeTab === 'catalog'
                  ? 'bg-[#143A28] text-white'
                  : 'text-[#2B3A32] hover:text-[#143A28]'
              }`}
            >
              Catalog Management
            </button>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">Pending RC Approvals</div>
            <div className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
              {pendingCount}
            </div>
            <div className="text-[12px] text-[#6B7870] mt-0.5">
              {submissions.filter((s) => s.status === 'verified').length} approved via onboarding
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">Completed Bookings</div>
            <div className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
              {commissionSummary.completedBookingsCount}
            </div>
            <div className="text-[12px] text-[#6B7870] mt-0.5">
              {commissionSummary.activeBookingsCount} active · {commissionSummary.cancelledBookingsCount} cancelled
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">
              Earned Commission (Completed Only)
            </div>
            <div
              className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]"
              data-testid="admin-earned-commission"
            >
              {formatINR(commissionSummary.earnedCommissionTotal)}
            </div>
            <div className="text-[12px] text-[#2D5A43] mt-0.5">
              5% strictly on completed field work
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">
              Completed Gross Volume
            </div>
            <div className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
              {formatINR(commissionSummary.completedGrossVolume)}
            </div>
            <div className="text-[12px] text-[#6B7870] mt-0.5">
              Projected pending: {formatINR(commissionSummary.pendingProjectedCommission)}
            </div>
          </div>
        </section>

        {/* TAB 1: PENDING OWNER APPROVALS TABLE */}
        {activeTab === 'approvals' && (
          <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-[16px] font-bold text-[#143A28]">
                  Tractor Owner RC & Agreement Verification Queue
                </h2>
                <p className="text-[12.5px] text-[#55635B]">
                  Approving an application immediately issues the gold Verified Owner badge and publishes the tractor live.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                    <th className="py-3 px-5">Owner & Village</th>
                    <th className="py-3 px-4">Machinery & HP</th>
                    <th className="py-3 px-4">RC & Photos</th>
                    <th className="py-3 px-4">Signed Agreement</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-[13.5px]">
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-[#FAF9F5]/60">
                      <td className="py-4 px-5">
                        <div className="font-bold text-[#143A28]">{sub.ownerName}</div>
                        <div className="text-[12px] text-[#55635B]">
                          {sub.village}, {sub.mandal} · <span className="font-mono">{sub.phone}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-[#1A241E]">
                          {sub.tractorMakeModel} ({sub.horsepower} HP)
                        </div>
                        <div className="text-[12px] text-[#55635B] font-mono tabular-nums">
                          {sub.registrationNo} · {formatINR(sub.dailyRate)}/day
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setInspectSub(sub)}
                          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2D5A43] hover:text-[#143A28] underline underline-offset-2 whitespace-nowrap cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          Inspect RC & Photo
                        </button>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#143A28]">
                          <FileCheck2 className="w-4 h-4 text-[#2D5A43] shrink-0" />
                          Signed ({sub.digitalSignature})
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        {sub.status === 'verified' ? (
                          <VerifiedBadge label="Verified Owner" />
                        ) : sub.status === 'changes_requested' ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#9B2C2C] whitespace-nowrap">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Changes Requested
                          </span>
                        ) : (
                          <span className="text-[12px] font-semibold text-[#9A6B12] whitespace-nowrap">
                            Pending Review
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          {sub.status !== 'verified' && (
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() => handleDecision(sub.id, 'verified')}
                              className="px-3 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              Approve & Issue Verified Badge
                            </button>
                          )}
                          {sub.status !== 'changes_requested' && (
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() =>
                                handleDecision(
                                  sub.id,
                                  'changes_requested',
                                  'Please upload a clearer photograph of the RC number plate.'
                                )
                              }
                              className="px-3 py-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#45534B] hover:text-[#9B2C2C] text-[12px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              Request Changes
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 2: BOOKING & AVAILABILITY MONITOR */}
        {activeTab === 'bookings' && (
          <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC]">
              <h2 className="text-[16px] font-bold text-[#143A28]">
                Booking Monitor, Price Confirmation & Commission Ledger
              </h2>
              <p className="text-[12.5px] text-[#55635B]">
                Platform commission (5% of base rental) is recorded strictly once a booking reaches Completed status.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                    <th className="py-3 px-5">Booking & Machinery</th>
                    <th className="py-3 px-4">Farmer & Owner</th>
                    <th className="py-3 px-4">Fuel & Operator Terms</th>
                    <th className="py-3 px-4 text-right">Total Payable</th>
                    <th className="py-3 px-4 text-right">Commission (5%)</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-[13px]">
                  {bookings.map((bk) => {
                    const earned = bk.status === 'completed';
                    return (
                      <tr key={bk.id} className="hover:bg-[#FAF9F5]/60">
                        <td className="py-3.5 px-5">
                          <div className="font-mono text-[11.5px] text-[#6B7870]">{bk.id}</div>
                          <div className="font-bold text-[#143A28]">{bk.equipmentTitle}</div>
                          <div className="text-[12px] text-[#55635B]">
                            {bk.startDate} · {bk.quantity} {bk.durationUnit}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#1A241E]">
                            Farmer: {bk.farmerName} ({bk.village})
                          </div>
                          <div className="text-[12px] text-[#55635B]">
                            Owner: {bk.ownerName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[12px] text-[#45534B]">
                          <div>
                            Fuel:{' '}
                            <strong>
                              {bk.fuelPolicy === 'included' ? 'Included' : 'Excluded (Renter)'}
                            </strong>
                          </div>
                          <div>
                            Driver:{' '}
                            <strong>
                              {bk.operatorPolicy === 'with_operator' ? 'With Operator' : 'Self-Drive'}
                            </strong>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#143A28]">
                          {formatINR(bk.breakdown.totalPayable)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          {earned ? (
                            <span className="font-bold text-[#143A28]">
                              {formatINR(bk.breakdown.ownerCommissionOnCompletion)}
                            </span>
                          ) : bk.status === 'cancelled' ? (
                            <span className="text-[#6B7870]">₹0 (Waived)</span>
                          ) : (
                            <span className="text-[#9A6B12]">
                              ₹0 ({formatINR(bk.breakdown.ownerCommissionOnCompletion)} on done)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-[12px] font-semibold capitalize text-[#143A28]">
                            {bk.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {bk.status === 'pending_owner' && (
                              <button
                                type="button"
                                disabled={busyId === bk.id}
                                onClick={() =>
                                  handleBookingAction(bk.id, { status: 'owner_confirmed' })
                                }
                                className="px-2.5 py-1 rounded-md border border-[#143A28] text-[#143A28] hover:bg-[#143A28] hover:text-white text-[12px] font-semibold cursor-pointer"
                              >
                                Confirm Rate
                              </button>
                            )}
                            {bk.status !== 'completed' && bk.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={busyId === bk.id}
                                onClick={() => handleBookingAction(bk.id, { status: 'completed' })}
                                className="px-2.5 py-1 rounded-md bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Complete
                              </button>
                            )}
                            {bk.status !== 'completed' && bk.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={busyId === bk.id}
                                onClick={() => handleBookingAction(bk.id, { status: 'cancelled' })}
                                className="px-2.5 py-1 rounded-md border border-[#E5E3DC] text-[#9B2C2C] hover:bg-[#FDF2F2] text-[12px] font-semibold cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 3: CATALOG MANAGEMENT */}
        {activeTab === 'catalog' && (
          <div className="space-y-6">
            {/* Crop Categories Manager */}
            <section className="bg-white border border-[#E5E3DC] rounded-[12px] p-6 space-y-4">
              <div>
                <h2 className="text-[16px] font-bold text-[#143A28]">
                  Active Crop Categories
                </h2>
                <p className="text-[12.5px] text-[#55635B]">
                  Manage supported seasonal crops used for machinery search and farmer profiles.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {cropCategories.map((crop) => (
                  <span
                    key={crop}
                    className="px-3 py-1.5 rounded-md bg-[#FAF9F5] border border-[#E5E3DC] text-[13px] font-medium text-[#143A28]"
                  >
                    {crop}
                  </span>
                ))}
              </div>
              <form onSubmit={handleAddCrop} className="flex gap-2 max-w-md">
                <input
                  type="text"
                  value={newCrop}
                  onChange={(e) => setNewCrop(e.target.value)}
                  placeholder="Add crop category (e.g. Groundnut, Chilli)..."
                  aria-label="New crop category"
                  className="flex-1 px-3.5 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Crop
                </button>
              </form>
            </section>

            {/* Live Equipment & Verification Controls */}
            <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E3DC]">
                <h2 className="text-[16px] font-bold text-[#143A28]">
                  Live Catalog & Verified Badge Controls ({equipment.length} Listings)
                </h2>
                <p className="text-[12.5px] text-[#55635B]">
                  Toggle live Verified Owner badges or equipment availability across the storefront and map.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                      <th className="py-3 px-5">Listing</th>
                      <th className="py-3 px-4">Owner / Dealer</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Availability</th>
                      <th className="py-3 px-4">Badge Status</th>
                      <th className="py-3 px-5 text-right">Toggle Controls</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] text-[13px]">
                    {equipment.map((eq) => (
                      <tr key={eq.id} className="hover:bg-[#FAF9F5]/60">
                        <td className="py-3 px-5">
                          <div className="font-bold text-[#143A28]">{eq.title}</div>
                          <div className="text-[12px] text-[#55635B]">
                            {eq.village}, {eq.mandal} · {eq.horsepower} HP
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[#1A241E]">{eq.ownerName}</td>
                        <td className="py-3 px-4 capitalize text-[#45534B]">
                          {eq.mode === 'buy' ? 'Dealer Sale' : 'Rental'}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#2D5A43]">{eq.availability}</td>
                        <td className="py-3 px-4">
                          {eq.ownerVerified ? (
                            <VerifiedBadge label="Verified" />
                          ) : (
                            <span className="text-[12px] text-[#6B7870]">Unverified</span>
                          )}
                        </td>
                        <td className="py-3 px-5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onPatchEquipment(eq.id, { ownerVerified: !eq.ownerVerified })
                              }
                              className="px-2.5 py-1 rounded-md border border-[#E5E3DC] hover:border-[#143A28] text-[12px] font-semibold text-[#143A28] cursor-pointer"
                            >
                              {eq.ownerVerified ? 'Revoke Badge' : 'Issue Verified'}
                            </button>
                            {eq.mode === 'rent' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onPatchEquipment(eq.id, {
                                    availability:
                                      eq.availability === 'Available Today'
                                        ? 'Booked'
                                        : 'Available Today',
                                  })
                                }
                                className="px-2.5 py-1 rounded-md bg-[#FAF9F5] border border-[#E5E3DC] text-[12px] font-medium text-[#45534B] cursor-pointer"
                              >
                                {eq.availability === 'Available Today'
                                  ? 'Mark Booked'
                                  : 'Mark Available'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </div>

      {/* RC Document & Photo Inspection Modal */}
      {inspectSub && (
        <div
          className="fixed inset-0 z-50 bg-[#143A28]/45 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rc-inspect-title"
        >
          <div className="bg-white border border-[#E5E3DC] rounded-[14px] max-w-2xl w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC] flex items-center justify-between">
              <div>
                <h3 id="rc-inspect-title" className="text-[18px] font-bold text-[#143A28]">
                  RC & Tractor Inspection — {inspectSub.ownerName}
                </h3>
                <p className="text-[12.5px] text-[#55635B]">
                  {inspectSub.tractorMakeModel} · {inspectSub.registrationNo} · {inspectSub.village}, {inspectSub.mandal}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectSub(null)}
                aria-label="Close RC inspection modal"
                className="w-8 h-8 rounded-lg border border-[#E5E3DC] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-[12.5px] font-semibold text-[#143A28] mb-1.5">
                    Submitted RC Document ({inspectSub.rcDocumentName})
                  </div>
                  <div className="h-44 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3]">
                    <ResilientImage
                      src={inspectSub.rcDocumentPreview}
                      alt="Tractor RC document scan"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold text-[#143A28] mb-1.5">
                    Tractor & Implement Photo ({inspectSub.tractorPhotoName})
                  </div>
                  <div className="h-44 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3]">
                    <ResilientImage
                      src={inspectSub.tractorPhotoPreview}
                      alt="Tractor and implement photo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] text-[13px] text-[#2B3A32] space-y-1">
                <div>
                  <strong>Implements:</strong> {inspectSub.implements.join(', ')}
                </div>
                <div>
                  <strong>Rates:</strong> {formatINR(inspectSub.hourlyRate)}/hr ·{' '}
                  {formatINR(inspectSub.dailyRate)}/day · Operator {formatINR(inspectSub.operatorDailyRate)}/day
                </div>
                <div>
                  <strong>Digital Agreement:</strong> All 5 clauses signed by{' '}
                  <em>{inspectSub.digitalSignature}</em> on {inspectSub.submittedAt}
                </div>
              </div>

              <div>
                <label htmlFor="admin-note-input" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                  Admin Review Note (optional if requesting changes)
                </label>
                <input
                  id="admin-note-input"
                  type="text"
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder="e.g. Verified RC chassis number and implement condition."
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E3DC] text-[13.5px]"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() =>
                    handleDecision(
                      inspectSub.id,
                      'changes_requested',
                      changeNote || 'Please re-upload a clearer RC photo.'
                    )
                  }
                  className="px-4 py-2 rounded-lg border border-[#E5E3DC] text-[#9B2C2C] text-[13px] font-semibold cursor-pointer"
                >
                  Request Changes
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(inspectSub.id, 'verified', changeNote)}
                  className="px-5 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#D99B26]" />
                  Approve & Issue Verified Badge
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
