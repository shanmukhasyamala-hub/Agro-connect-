import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  MapPin,
  Plus,
  Search,
  Star,
  Store,
  Tractor,
} from 'lucide-react';
import type {
  BookingRecord,
  BookingStatus,
  EquipmentItem,
  SiteContent,
  UserProfile,
} from '../types/agro';
import { MapBookingDashboard } from './MapBookingDashboard';
import { ResilientImage, VerifiedBadge } from './AgroLogo';
import { formatINR } from '../utils/agroLogic';
import type { AdminEditTarget } from './AdminEditModal';
import {
  InlineAddGridCard,
  InlineCardAdminButtons,
  InlineSectionEditButton,
} from './InlineAdminControls';

interface EquipmentHubViewProps {
  equipment: EquipmentItem[];
  bookings: BookingRecord[];
  currentUser: UserProfile;
  siteContent?: SiteContent;
  selectedMandal: string;
  initialMode?: 'rent' | 'buy';
  initialSelectedId?: string | null;
  initialTab?: 'available' | 'requests';
  onRequestRental: (item: EquipmentItem) => void;
  onInspectEquipment: (item: EquipmentItem) => void;
  onUpdateBookingStatus: (id: string, status: BookingStatus) => Promise<void>;
  onNavigateListEquipment: () => void;
  canEditInline?: boolean;
  onInlineEdit?: (target: AdminEditTarget) => void;
  onInlineDeleteEquipment?: (id: string) => Promise<void>;
}

export const EquipmentHubView: React.FC<EquipmentHubViewProps> = ({
  equipment,
  bookings,
  currentUser,
  siteContent,
  selectedMandal,
  initialMode = 'rent',
  initialSelectedId,
  initialTab = 'available',
  onRequestRental,
  onInspectEquipment,
  onUpdateBookingStatus,
  onNavigateListEquipment,
  canEditInline = false,
  onInlineEdit,
  onInlineDeleteEquipment,
}) => {
  const [mode, setMode] = useState<'rent' | 'buy'>(initialMode);
  const [buyQuery, setBuyQuery] = useState('');
  const [conditionFilter, setConditionFilter] = useState<'All' | 'New' | 'Used — Certified'>('All');

  const rentalCount = equipment.filter((e) => e.mode === 'rent').length;
  const saleItems = useMemo(() => {
    const q = buyQuery.trim().toLowerCase();
    return equipment.filter((e) => {
      if (e.mode !== 'buy') return false;
      if (conditionFilter !== 'All' && (e.condition || 'New') !== conditionFilter) {
        return false;
      }
      if (q) {
        const hay = `${e.title} ${e.brand} ${e.category} ${e.village} ${e.mandal} ${e.ownerName} ${e.implements.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [equipment, buyQuery, conditionFilter]);

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)]">
      {/* Unified Mode Toggle Bar */}
      <div className="bg-white border-b border-[#E5E3DC]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[24px] sm:text-[28px] font-bold text-[#143A28] tracking-[-0.02em]">
                {siteContent?.verticalHeaders?.equipment?.title || 'Agriculture Equipment Hub'}
              </h1>
              {canEditInline && onInlineEdit && (
                <InlineSectionEditButton
                  label="Edit Section"
                  testId="inline-edit-section-equipment"
                  onClick={() =>
                    onInlineEdit({
                      kind: 'section',
                      section: 'verticalHeader',
                      verticalKey: 'equipment',
                    })
                  }
                />
              )}
            </div>
            <p className="text-[13.5px] text-[#55635B] mt-0.5">
              {siteContent?.verticalHeaders?.equipment?.subtitle ||
                'Rent RC-verified tractors & implements on the live mandal map, or buy new & certified machinery from authorized dealers.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-nowrap items-stretch sm:items-center gap-2.5 w-full xl:w-auto">
            <div
              role="tablist"
              aria-label="Equipment mode"
              className="grid grid-cols-2 sm:inline-flex bg-[#F2F0E8] p-1 rounded-[10px] border border-[#E5E3DC] w-full sm:w-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'rent'}
                data-testid="equipment-mode-rent"
                onClick={() => setMode('rent')}
                className={`min-h-[44px] sm:min-h-0 px-2.5 sm:px-3.5 py-2 rounded-lg text-[12px] sm:text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer text-center ${
                  mode === 'rent'
                    ? 'bg-[#143A28] text-white'
                    : 'text-[#2B3A32] hover:text-[#143A28]'
                }`}
              >
                <Tractor className="w-4 h-4 shrink-0" />
                <span>Rent Equipment ({rentalCount})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'buy'}
                data-testid="equipment-mode-buy"
                onClick={() => setMode('buy')}
                className={`min-h-[44px] sm:min-h-0 px-2.5 sm:px-3.5 py-2 rounded-lg text-[12px] sm:text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer text-center ${
                  mode === 'buy'
                    ? 'bg-[#143A28] text-white'
                    : 'text-[#2B3A32] hover:text-[#143A28]'
                }`}
              >
                <Store className="w-4 h-4 shrink-0" />
                <span>Buy Equipment ({equipment.filter((e) => e.mode === 'buy').length})</span>
              </button>
            </div>

            {canEditInline && onInlineEdit && (
              <button
                type="button"
                data-testid="inline-add-equipment-header"
                onClick={() =>
                  onInlineEdit({ kind: 'equipment', item: null, defaultMode: mode })
                }
                className="min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12.5px] font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 text-[#D99B26]" aria-hidden="true" />
                Add Equipment
              </button>
            )}

            <button
              type="button"
              onClick={onNavigateListEquipment}
              className="min-h-[44px] sm:min-h-0 px-3.5 py-2.5 rounded-lg border border-[#143A28] text-[#143A28] hover:bg-[#143A28] hover:text-white text-[12.5px] font-semibold whitespace-nowrap cursor-pointer shrink-0 text-center"
            >
              List Your Tractor
            </button>
          </div>
        </div>
      </div>

      {/* MODE 1: INTERACTIVE MANDAL MAP & RENTAL BOOKING DASHBOARD */}
      {mode === 'rent' && (
        <MapBookingDashboard
          key={`hub-map-${initialTab}-${initialSelectedId ?? 'default'}`}
          equipment={equipment}
          bookings={bookings}
          currentUser={currentUser}
          selectedMandal={selectedMandal}
          initialSelectedId={initialSelectedId}
          initialTab={initialTab}
          onRequestRental={onRequestRental}
          onInspectEquipment={onInspectEquipment}
          onUpdateBookingStatus={onUpdateBookingStatus}
          canEditInline={canEditInline}
          onInlineEdit={onInlineEdit}
          onInlineDeleteEquipment={onInlineDeleteEquipment}
        />
      )}

      {/* MODE 2: BUY NEW / USED EQUIPMENT DEALER SALES CATALOG */}
      {mode === 'buy' && (
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6" data-testid="equipment-buy-catalog">
          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#6B7870] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={buyQuery}
                onChange={(e) => setBuyQuery(e.target.value)}
                placeholder="Search tractors, rotavators, harvesters, or dealer name..."
                aria-label="Search machinery for sale"
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] focus:outline-none focus:border-[#143A28]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'New', 'Used — Certified'] as const).map((cond) => (
                <button
                  key={cond}
                  type="button"
                  onClick={() => setConditionFilter(cond)}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold border whitespace-nowrap cursor-pointer ${
                    conditionFilter === cond
                      ? 'bg-[#143A28] text-white border-[#143A28]'
                      : 'bg-[#FAF9F5] text-[#2B3A32] border-[#E5E3DC] hover:border-[#143A28]'
                  }`}
                >
                  {cond}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {saleItems.map((item) => (
              <article
                key={item.id}
                className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-52 bg-[#EFECE3] border-b border-[#EFECE4]">
                    <ResilientImage
                      src={item.images[0]}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 bg-[#143A28] text-white text-[11.5px] font-semibold px-2.5 py-1 rounded-md">
                      {item.condition || 'New'} · For Sale
                    </span>
                    {canEditInline && onInlineEdit && onInlineDeleteEquipment && (
                      <InlineCardAdminButtons
                        itemLabel={item.title}
                        testIdPrefix={`buy-eq-${item.id}`}
                        onEdit={() => onInlineEdit({ kind: 'equipment', item })}
                        onDelete={() => onInlineDeleteEquipment(item.id)}
                      />
                    )}
                  </div>

                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-medium text-[#55635B] truncate">{item.ownerName}</span>
                      {item.ownerVerified && <VerifiedBadge label="Verified Dealer" />}
                    </div>

                    <h2 className="text-[17px] font-bold text-[#143A28]">
                      {item.title}{' '}
                      <span className="font-mono text-[14px] font-semibold text-[#2D5A43]">
                        · {item.horsepower} HP
                      </span>
                    </h2>

                    <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-[#45534B]">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#143A28] font-mono tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#D99B26] text-[#D99B26]" />
                        {item.rating.toFixed(1)}
                      </span>
                      <span className="text-[#C4C0B5]">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#2D5A43]" />
                        {item.village}, {item.mandal}
                      </span>
                      <span className="text-[#C4C0B5]">·</span>
                      <span>Year {item.year}</span>
                    </div>

                    <p className="text-[13px] text-[#45534B] leading-relaxed">
                      {item.description}
                    </p>

                    <div className="pt-2 border-t border-[#EFECE4] text-[12px] text-[#55635B]">
                      Includes / Compatible: {item.implements.slice(0, 3).join(' · ')}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 bg-[#FAF9F5] border-t border-[#EFECE4] flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-[11px] uppercase tracking-[0.06em] text-[#6B7870]">
                      Ex-Showroom / Dealer Price
                    </span>
                    <span className="text-[20px] font-bold font-mono text-[#143A28] tabular-nums">
                      {formatINR(item.salePrice || 0)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectEquipment(item)}
                    className="px-4 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    Inspect &amp; Inquire
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            ))}

            {canEditInline && onInlineEdit && (
              <InlineAddGridCard
                title="Add New Machinery For Sale"
                subtitle="Upload tractor photo, dealer price, HP, and publish live."
                testId="inline-add-buy-equipment"
                minHeightClass="min-h-[340px]"
                onClick={() =>
                  onInlineEdit({ kind: 'equipment', item: null, defaultMode: 'buy' })
                }
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
