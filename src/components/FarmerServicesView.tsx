import React, { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Plus,
  X,
} from 'lucide-react';
import type {
  FarmerServiceItem,
  ServiceRequestRecord,
  UserProfile,
} from '../types/agro';
import { MANDALS } from '../data/seedData';
import { normalizeDisplayName } from '../utils/adminEditLogic';
import { ResilientImage, VerifiedBadge } from './AgroLogo';
import { InlineAddGridCard, InlineCardAdminButtons } from './InlineAdminControls';
import type { AdminEditTarget } from './AdminEditModal';

interface FarmerServicesViewProps {
  services: FarmerServiceItem[];
  serviceRequests: ServiceRequestRecord[];
  currentUser: UserProfile | null;
  selectedMandal: string;
  canEditInline?: boolean;
  onInlineEdit?: (target: AdminEditTarget) => void;
  onInlineDeleteService?: (id: string) => Promise<void>;
  onBookService: (payload: {
    serviceId: string;
    serviceTitle: string;
    farmerName: string;
    phone: string;
    village: string;
    mandal: string;
    acreage: number;
    preferredDate: string;
    notes: string;
  }) => Promise<ServiceRequestRecord>;
}

const SERVICE_CATEGORIES = [
  'All',
  'Drone Spraying',
  'Soil Testing',
  'Agronomy Advisory',
  'Farm Labor',
  'Transport & Logistics',
] as const;

export const FarmerServicesView: React.FC<FarmerServicesViewProps> = ({
  services,
  serviceRequests,
  currentUser,
  selectedMandal,
  canEditInline = false,
  onInlineEdit,
  onInlineDeleteService,
  onBookService,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [selectedService, setSelectedService] = useState<FarmerServiceItem | null>(null);

  // Booking form fields
  const [farmerName, setFarmerName] = useState(() => normalizeDisplayName(currentUser?.name));
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [village, setVillage] = useState(currentUser?.village || 'Chinnakodur');
  const [mandal, setMandal] = useState(
    selectedMandal === 'All Mandals' ? 'Siddipet Mandal' : selectedMandal
  );
  const [acreage, setAcreage] = useState('4');
  const [preferredDate, setPreferredDate] = useState('2026-12-27');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<ServiceRequestRecord | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    const clean = normalizeDisplayName(currentUser.name);
    if (clean) setFarmerName((prev) => (prev.trim() ? prev : clean));
    if (currentUser.phone && currentUser.phone !== '+91 98480 00000') {
      setPhone((prev) => (prev.trim() ? prev : currentUser.phone));
    }
  }, [currentUser]);

  const visibleServices =
    categoryFilter === 'All'
      ? services
      : services.filter((s) => s.category === categoryFilter);

  const openBooking = (service: FarmerServiceItem) => {
    setSelectedService(service);
    setConfirmed(null);
    setError('');
    if (currentUser) {
      const clean = normalizeDisplayName(currentUser.name);
      if (clean) setFarmerName((prev) => prev || clean);
      if (currentUser.phone && currentUser.phone !== '+91 98480 00000') {
        setPhone((prev) => prev || currentUser.phone);
      }
      setVillage((prev) => prev || currentUser.village);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) return;
    setError('');
    if (!farmerName.trim() || phone.replace(/\D/g, '').length < 10 || !village.trim()) {
      setError('Enter your name, 10-digit mobile number, and village to schedule this service.');
      return;
    }
    setSubmitting(true);
    try {
      const record = await onBookService({
        serviceId: selectedService.id,
        serviceTitle: selectedService.title,
        farmerName: farmerName.trim(),
        phone: phone.trim(),
        village: village.trim(),
        mandal,
        acreage: Math.max(1, Number(acreage) || 1),
        preferredDate,
        notes: notes.trim(),
      });
      setConfirmed(record);
      setNotes('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not schedule service right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-9">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Heading */}
        <div className="pb-6 border-b border-[#E5E3DC] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#2D5A43]">
              On-Ground Rural Operations
            </span>
            <h1 className="mt-1 text-[28px] sm:text-[34px] font-bold text-[#143A28] tracking-[-0.02em]">
              Farmer Field Services
            </h1>
            <p className="mt-1.5 text-[15px] text-[#45534B] leading-relaxed">
              Book DGCA-licensed kisan drone spraying, 12-parameter soil lab testing, unbiased field agronomy visits, verified village labor groups, and direct mandi produce transport.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {SERVICE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold border whitespace-nowrap cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-[#143A28] text-white border-[#143A28]'
                    : 'bg-white text-[#2B3A32] border-[#E5E3DC] hover:border-[#143A28]'
                }`}
              >
                {cat}
              </button>
            ))}
            {canEditInline && onInlineEdit && (
              <button
                type="button"
                data-testid="inline-add-service-header-btn"
                onClick={() => onInlineEdit({ kind: 'service', item: null })}
                className="px-3.5 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#D99B26]" />
                Add New Service
              </button>
            )}
          </div>
        </div>

        {/* Service Directory Cards */}
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          data-testid="farmer-services-grid"
        >
          {visibleServices.map((srv) => (
            <article
              key={srv.id}
              className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-44 bg-[#EFECE3] overflow-hidden border-b border-[#EFECE4] relative">
                  <ResilientImage
                    src={srv.image}
                    alt={srv.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 bg-white/95 border border-[#E5E3DC] px-2.5 py-1 rounded-md text-[11.5px] font-semibold text-[#143A28]">
                    {srv.category}
                  </div>
                  {canEditInline && onInlineEdit && onInlineDeleteService && (
                    <InlineCardAdminButtons
                      itemLabel={srv.title}
                      testIdPrefix={`service-${srv.id}`}
                      onEdit={() => onInlineEdit({ kind: 'service', item: srv })}
                      onDelete={() => onInlineDeleteService(srv.id)}
                      compact
                    />
                  )}
                </div>
                <div className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-[#55635B] font-medium truncate">{srv.providerName}</span>
                    {srv.verified && <VerifiedBadge label="Verified Partner" />}
                  </div>

                  <h2 className="text-[17px] font-bold text-[#143A28] leading-snug">
                    {srv.title}
                  </h2>

                  <p className="text-[13px] text-[#45534B] leading-relaxed">
                    {srv.description}
                  </p>

                  <div className="space-y-1 text-[12.5px] text-[#3A4740] pt-2 border-t border-[#EFECE4]">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#2D5A43] shrink-0" />
                      <span>{srv.turnaround}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#2D5A43] shrink-0" />
                      <span className="truncate">{srv.mandalsCovered}</span>
                    </div>
                    {srv.providerPhone && (
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-[#2D5A43] shrink-0" />
                        <span className="font-mono">{srv.providerPhone}</span>
                      </div>
                    )}
                  </div>

                  <ul className="space-y-1 pt-1">
                    {srv.highlights.map((h) => (
                      <li
                        key={h}
                        className="text-[12px] text-[#2B3A32] flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#2D5A43] shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="px-5 py-4 bg-[#FAF9F5] border-t border-[#EFECE4] flex items-center justify-between gap-3">
                <div>
                  <span className="block text-[11px] uppercase tracking-[0.06em] text-[#6B7870]">
                    Transparent Rate
                  </span>
                  <span className="text-[16px] font-bold font-mono text-[#143A28] tabular-nums">
                    {srv.rateLabel}
                  </span>
                </div>
                <button
                  type="button"
                  data-testid={`book-service-${srv.id}`}
                  onClick={() => openBooking(srv)}
                  className="px-4 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Book Service
                </button>
              </div>
            </article>
          ))}

          {canEditInline && onInlineEdit && (
            <InlineAddGridCard
              title="Add New Farmer Service"
              subtitle="Publish drone spraying, soil lab testing, agronomy, labor, or transport services."
              testId="inline-add-service-card"
              onClick={() => onInlineEdit({ kind: 'service', item: null })}
            />
          )}
        </div>

        {/* Scheduled Service Requests Ledger */}
        {serviceRequests.length > 0 && (
          <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            <div className="px-5 py-4 bg-[#FAF9F5] border-b border-[#E5E3DC] flex items-center justify-between">
              <h2 className="text-[16px] font-bold text-[#143A28]">
                Your Scheduled Field Services ({serviceRequests.length})
              </h2>
              <span className="text-[12px] text-[#55635B]">Confirmed with local mandal team</span>
            </div>
            <div className="divide-y divide-[#EFECE4]">
              {serviceRequests.map((req) => (
                <div
                  key={req.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]"
                >
                  <div>
                    <p className="font-semibold text-[#143A28]">
                      {req.serviceTitle}{' '}
                      <span className="font-mono text-[12px] font-normal text-[#55635B]">
                        · {req.id}
                      </span>
                    </p>
                    <p className="text-[12.5px] text-[#55635B]">
                      {req.farmerName} · {req.village}, {req.mandal} · {req.acreage} acre(s) ·{' '}
                      <span className="font-mono">{req.preferredDate}</span>
                    </p>
                  </div>
                  <span className="text-[12px] font-semibold text-[#2D5A43] whitespace-nowrap">
                    {req.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Service Booking Modal */}
      {selectedService && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#143A28]/40 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Book ${selectedService.title}`}
        >
          <div className="absolute inset-0" onClick={() => setSelectedService(null)} />
          <div className="relative w-full max-w-lg bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden my-auto">
            <div className="px-5 py-4 bg-[#FAF9F5] border-b border-[#E5E3DC] flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-bold text-[#143A28]">{selectedService.title}</h2>
                <p className="text-[12px] text-[#55635B]">
                  {selectedService.rateLabel} · {selectedService.providerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                aria-label="Close service booking modal"
                className="w-8 h-8 rounded-lg border border-[#E5E3DC] bg-white text-[#143A28] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmed ? (
              <div className="p-6 text-center space-y-3.5" data-testid="service-booking-confirmed">
                <CheckCircle2 className="w-11 h-11 text-[#143A28] mx-auto" />
                <h3 className="text-[19px] font-bold text-[#143A28]">Service Request Scheduled</h3>
                <p className="text-[13.5px] text-[#45534B]">
                  Request <strong className="font-mono">{confirmed.id}</strong> for{' '}
                  <strong>{confirmed.serviceTitle}</strong> ({confirmed.acreage} acres) in{' '}
                  {confirmed.village}, {confirmed.mandal} is scheduled for{' '}
                  <strong className="font-mono">{confirmed.preferredDate}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="px-5 py-2.5 rounded-lg bg-[#143A28] text-white text-[13.5px] font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="srv-name"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Farmer Name
                    </label>
                    <input
                      id="srv-name"
                      type="text"
                      value={farmerName}
                      onChange={(e) => setFarmerName(e.target.value)}
                      placeholder="e.g. K. Mallesham"
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="srv-phone"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Mobile Number
                    </label>
                    <input
                      id="srv-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9848012345"
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="srv-village"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Village
                    </label>
                    <input
                      id="srv-village"
                      type="text"
                      value={village}
                      onChange={(e) => setVillage(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="srv-mandal"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Mandal
                    </label>
                    <select
                      id="srv-mandal"
                      value={mandal}
                      onChange={(e) => setMandal(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    >
                      {MANDALS.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="srv-acres"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Plot Size (Acres / Units)
                    </label>
                    <input
                      id="srv-acres"
                      type="number"
                      min={1}
                      value={acreage}
                      onChange={(e) => setAcreage(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13.5px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="srv-date"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Preferred Date
                    </label>
                    <div className="relative">
                      <Calendar className="w-3.5 h-3.5 text-[#6B7870] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="srv-date"
                        type="date"
                        value={preferredDate}
                        onChange={(e) => setPreferredDate(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13px]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="srv-notes"
                    className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                  >
                    Crop &amp; Field Notes (optional)
                  </label>
                  <textarea
                    id="srv-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. 45-day RNR Paddy plot near canal bund, prefer sunrise slot"
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="text-[12.5px] text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-3 py-2"
                  >
                    {error}
                  </p>
                )}

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedService(null)}
                    className="px-4 py-2 rounded-lg border border-[#E5E3DC] text-[#2B3A32] text-[13px] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {submitting ? 'Scheduling...' : 'Confirm Service Booking'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
