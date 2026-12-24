import React, { useState } from 'react';
import {
  Calendar,
  Check,
  MapPin,
  Phone,
  Star,
  Wrench,
  X,
  Building2,
  Map as MapIcon,
} from 'lucide-react';
import type { EquipmentItem } from '../types/agro';
import { formatINR } from '../utils/agroLogic';
import { ResilientImage, VerifiedBadge } from './AgroLogo';

interface EquipmentDetailModalProps {
  item: EquipmentItem | null;
  onClose: () => void;
  onBookNow: (item: EquipmentItem) => void;
  onViewOnMap: (item: EquipmentItem) => void;
}

export const EquipmentDetailModal: React.FC<EquipmentDetailModalProps> = ({
  item,
  onClose,
  onBookNow,
  onViewOnMap,
}) => {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [dealerInquirySent, setDealerInquirySent] = useState(false);

  if (!item) return null;

  const currentImage = item.images[activeImageIdx] || item.images[0];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#143A28]/40 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="equipment-detail-title"
    >
      <div className="bg-white border border-[#E5E3DC] rounded-[14px] max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Top Bar */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#E5E3DC] px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2
                id="equipment-detail-title"
                className="text-[20px] font-bold text-[#143A28] truncate"
              >
                {item.title}
              </h2>
              {item.ownerVerified && (
                <VerifiedBadge
                  label={item.ownerType === 'dealer' ? 'Verified Dealer' : 'Verified Owner'}
                  size="md"
                />
              )}
            </div>
            <p className="text-[13px] text-[#55635B] mt-0.5">
              {item.brand} · {item.horsepower} HP · {item.year} Model · Reg: {item.registrationNo}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close equipment details"
            className="w-9 h-9 rounded-lg border border-[#E5E3DC] flex items-center justify-center text-[#4F5D55] hover:text-[#143A28] hover:bg-[#FAF9F5] shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body 2-Column Split */}
        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Photo Gallery & Implements */}
          <div className="lg:col-span-7 space-y-5">
            <div className="aspect-[4/3] rounded-[10px] overflow-hidden border border-[#E5E3DC] bg-[#EFECE3]">
              <ResilientImage
                src={currentImage}
                alt={item.title}
                className="w-full h-full object-cover"
                fallbackTitle={item.title}
              />
            </div>

            {item.images.length > 1 && (
              <div className="flex items-center gap-3">
                {item.images.map((img, idx) => (
                  <button
                    key={img + idx}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    aria-label={`View photo ${idx + 1}`}
                    className={`w-20 h-16 rounded-lg overflow-hidden border-2 cursor-pointer ${
                      idx === activeImageIdx ? 'border-[#143A28]' : 'border-[#E5E3DC]'
                    }`}
                  >
                    <ResilientImage src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            <div>
              <h3 className="text-[14px] font-bold text-[#143A28]">Machine Overview</h3>
              <p className="mt-1.5 text-[14px] text-[#45534B] leading-relaxed">
                {item.description}
              </p>
            </div>

            {/* Available Implements */}
            <div className="pt-4 border-t border-[#EFECE4]">
              <h3 className="text-[14px] font-bold text-[#143A28] flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#2D5A43]" aria-hidden="true" />
                Available Implements & Attachments
              </h3>
              <ul className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {item.implements.map((imp) => (
                  <li
                    key={imp}
                    className="flex items-center gap-2 text-[13.5px] text-[#2B3A32] bg-[#FAF9F5] border border-[#E5E3DC] rounded-lg px-3 py-2"
                  >
                    <Check className="w-3.5 h-3.5 text-[#2D5A43] shrink-0" aria-hidden="true" />
                    <span>{imp}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Recommended Crops */}
            <div className="pt-4 border-t border-[#EFECE4]">
              <h3 className="text-[14px] font-bold text-[#143A28]">Vetted For Crops</h3>
              <p className="mt-1.5 text-[13.5px] text-[#45534B]">
                {item.crops.join(' · ')}
              </p>
            </div>
          </div>

          {/* Right: Pricing, Owner Card, Availability, Instant Action */}
          <div className="lg:col-span-5 space-y-5">
            {/* Transparent Pricing Card */}
            <div className="bg-[#FAF9F5] border border-[#E5E3DC] rounded-[12px] p-5">
              {item.mode === 'buy' ? (
                <div>
                  <span className="text-[12px] font-medium text-[#55635B]">
                    {item.condition || 'Verified Dealer Sale'}
                  </span>
                  <div className="mt-1 text-[28px] font-bold font-mono tabular-nums text-[#143A28]">
                    {formatINR(item.salePrice ?? 0)}
                  </div>
                  <p className="mt-1 text-[12.5px] text-[#55635B]">
                    Ex-yard price · State mechanization subsidy & rural EMI paperwork supported.
                  </p>
                </div>
              ) : (
                <div>
                  <span className="text-[12px] font-medium text-[#55635B]">
                    Transparent Rental Rates
                  </span>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    <div className="bg-white border border-[#E5E3DC] rounded-lg p-2.5">
                      <div className="text-[11px] text-[#6B7870]">Daily</div>
                      <div className="text-[15px] font-bold font-mono tabular-nums text-[#143A28]">
                        {formatINR(item.dailyRate ?? 0)}
                      </div>
                    </div>
                    <div className="bg-white border border-[#E5E3DC] rounded-lg p-2.5">
                      <div className="text-[11px] text-[#6B7870]">Hourly</div>
                      <div className="text-[15px] font-bold font-mono tabular-nums text-[#143A28]">
                        {formatINR(item.hourlyRate ?? 0)}
                      </div>
                    </div>
                    <div className="bg-white border border-[#E5E3DC] rounded-lg p-2.5">
                      <div className="text-[11px] text-[#6B7870]">Per Acre</div>
                      <div className="text-[15px] font-bold font-mono tabular-nums text-[#143A28]">
                        {formatINR(item.acreRate ?? 750)}
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1 text-[12.5px] text-[#45534B]">
                    <p>
                      <strong>Fuel:</strong>{' '}
                      {item.fuelIncludedDefault
                        ? 'Option available with diesel included or excluded'
                        : 'Excluded by default (borne by renter; toggle in booking)'}
                    </p>
                    <p>
                      <strong>Operator:</strong> Available at{' '}
                      <span className="font-mono tabular-nums">
                        {formatINR(item.operatorDailyRate)}/day
                      </span>{' '}
                      or Self-Drive
                    </p>
                  </div>
                </div>
              )}

              {/* Availability Dates */}
              <div className="mt-4 pt-4 border-t border-[#E5E3DC]">
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#143A28]">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Availability Schedule</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.availableDates.map((d) => (
                    <span
                      key={d}
                      className="px-2.5 py-1 text-[12px] font-medium bg-white border border-[#E5E3DC] rounded-md text-[#1A241E]"
                    >
                      {d}
                    </span>
                  ))}
                </div>
              </div>

              {/* Primary Action */}
              <div className="mt-5 space-y-2.5">
                {item.mode === 'buy' ? (
                  dealerInquirySent ? (
                    <div className="p-3.5 rounded-lg bg-[#143A28] text-white text-[13px] font-medium">
                      Dealer callback requested for {item.ownerName}. Expect a call on your registered mobile within 30 minutes.
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setDealerInquirySent(true)}
                      className="w-full py-3 px-4 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer"
                    >
                      Request Dealer Quote & Yard Inspection
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={() => onBookNow(item)}
                    className="w-full py-3 px-4 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer"
                  >
                    Configure & Request Rental
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onViewOnMap(item);
                  }}
                  className="w-full py-2.5 px-4 rounded-lg border border-[#143A28] text-[#143A28] bg-white hover:bg-[#FAF9F5] text-[13px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MapIcon className="w-4 h-4" aria-hidden="true" />
                  Inspect Location on Mandal Map
                </button>
              </div>
            </div>

            {/* Owner / Dealer Contact Card */}
            <div className="border border-[#E5E3DC] rounded-[12px] p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[12px] text-[#6B7870]">
                    {item.ownerType === 'dealer' ? 'Authorized Equipment Dealer' : 'Local Machinery Owner'}
                  </div>
                  <div className="text-[15px] font-bold text-[#1A241E] mt-0.5">
                    {item.ownerName}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold tabular-nums text-[#1A241E]">
                  <Star className="w-3.5 h-3.5 text-[#D99B26] fill-[#D99B26]" />
                  {item.rating.toFixed(1)}
                </span>
              </div>

              <div className="space-y-1.5 text-[13px] text-[#45534B]">
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#6B7870]" />
                  <span>
                    {item.village}, {item.mandal}, {item.district} ({item.distanceKm.toFixed(1)} km)
                  </span>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums text-[12.5px]">
                  <Phone className="w-3.5 h-3.5 text-[#6B7870]" />
                  <span>{item.ownerPhone}</span>
                </div>
                {item.dealerGst && (
                  <div className="flex items-center gap-2 font-mono text-[12px] text-[#55635B]">
                    <Building2 className="w-3.5 h-3.5 text-[#6B7870]" />
                    <span>GSTIN: {item.dealerGst}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
