import React, { useEffect, useMemo, useState } from 'react';
import L from 'leaflet';
import { Circle, MapContainer, Marker, TileLayer, useMap } from 'react-leaflet';
import {
  CheckCircle2,
  Clock,
  IndianRupee,
  Star,
  Tractor,
  Navigation,
  Filter,
  Plus,
} from 'lucide-react';
import type {
  BookingRecord,
  BookingStatus,
  EquipmentItem,
  UserProfile,
} from '../types/agro';
import { filterMachinery, formatINR } from '../utils/agroLogic';
import { ResilientImage, VerifiedBadge } from './AgroLogo';
import type { AdminEditTarget } from './AdminEditModal';
import { InlineCardAdminButtons } from './InlineAdminControls';

interface MapBookingDashboardProps {
  equipment: EquipmentItem[];
  bookings: BookingRecord[];
  currentUser: UserProfile;
  selectedMandal: string;
  initialSelectedId?: string | null;
  initialTab?: 'available' | 'requests';
  onRequestRental: (item: EquipmentItem) => void;
  onInspectEquipment: (item: EquipmentItem) => void;
  onUpdateBookingStatus: (bookingId: string, status: BookingStatus) => Promise<void>;
  canEditInline?: boolean;
  onInlineEdit?: (target: AdminEditTarget) => void;
  onInlineDeleteEquipment?: (id: string) => Promise<void>;
}

const MAP_FILTERS = ['All Tractors', 'Harvesters', 'Tillers', 'Rotavators', 'All Equipment'];

const MANDAL_CENTERS: Record<string, [number, number]> = {
  'Siddipet Mandal': [18.1018, 78.852],
  'Gajwel Mandal': [17.852, 78.681],
  'Narsampet Mandal': [17.928, 79.894],
  'Huzurabad Mandal': [18.206, 79.401],
  'All Mandals': [18.1018, 78.852],
};

function getItemLatLng(item: EquipmentItem): [number, number] {
  if (item.geoCoords) {
    return [item.geoCoords.lat, item.geoCoords.lng];
  }
  const base = MANDAL_CENTERS[item.mandal] || MANDAL_CENTERS['Siddipet Mandal'];
  const latOffset = ((50 - item.mapCoords.y) / 100) * 0.14;
  const lngOffset = ((item.mapCoords.x - 50) / 100) * 0.16;
  return [base[0] + latOffset, base[1] + lngOffset];
}

function createCircularMachineryPin(item: EquipmentItem, isSelected: boolean): L.DivIcon {
  const borderColor = item.ownerVerified ? '#D99B26' : '#E5E3DC';
  const bgColor = isSelected ? '#143A28' : '#143A28';
  const size = isSelected ? 46 : 40;
  const ringShadow = isSelected
    ? '0 0 0 5px rgba(217, 155, 38, 0.35), 0 6px 14px rgba(20, 58, 40, 0.32)'
    : '0 3px 10px rgba(20, 58, 40, 0.25)';

  return L.divIcon({
    className: 'agro-leaflet-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div
        role="button"
        aria-label="${item.title} in ${item.village}"
        style="
          width:${size}px;
          height:${size}px;
          border-radius:9999px;
          background:${bgColor};
          border:3px solid ${borderColor};
          color:#FFFFFF;
          display:flex;
          flex-direction:column;
          align-items:center;
          justify-content:center;
          box-shadow:${ringShadow};
          font-family:'JetBrains Mono',ui-monospace,monospace;
          font-weight:700;
          font-size:${isSelected ? '10.5px' : '9.5px'};
          line-height:1.05;
          transition:transform 150ms ease;
          transform:${isSelected ? 'scale(1.08)' : 'scale(1)'};
        "
      >
        <span style="font-size:8px;color:#D99B26;letter-spacing:0.02em;">${item.horsepower}HP</span>
        <span>₹${item.dailyRate ?? 0}</span>
      </div>
    `,
  });
}

const MapViewportController: React.FC<{
  center: [number, number];
  zoom: number;
}> = ({ center, zoom }) => {
  const map = useMap();

  useEffect(() => {
    map.flyTo(center, zoom, { duration: 0.55 });
  }, [map, center, zoom]);

  return null;
};

export const MapBookingDashboard: React.FC<MapBookingDashboardProps> = ({
  equipment,
  bookings,
  currentUser,
  selectedMandal,
  initialSelectedId,
  initialTab = 'available',
  onRequestRental,
  onInspectEquipment,
  onUpdateBookingStatus,
  canEditInline = false,
  onInlineEdit,
  onInlineDeleteEquipment,
}) => {
  const [mapFilter, setMapFilter] = useState<string>('All Equipment');
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [rightTab, setRightTab] = useState<'available' | 'requests'>(initialTab);
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId || null);
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const rentalEquipment = useMemo(
    () => equipment.filter((e) => e.mode === 'rent'),
    [equipment]
  );

  const visibleItems = useMemo(() => {
    const categoryArg = mapFilter === 'All Equipment' ? 'All' : mapFilter;
    return filterMachinery(rentalEquipment, {
      category: categoryArg,
      mandal: selectedMandal,
      maxDistanceKm: radiusKm,
    });
  }, [rentalEquipment, mapFilter, selectedMandal, radiusKm]);

  const activeSelected =
    visibleItems.find((i) => i.id === selectedId) || visibleItems[0] || null;

  const mandalCenter = MANDAL_CENTERS[selectedMandal] || MANDAL_CENTERS['Siddipet Mandal'];
  const activeCenter: [number, number] = activeSelected
    ? getItemLatLng(activeSelected)
    : mandalCenter;
  const activeZoom = radiusKm === 5 ? 13 : radiusKm === 10 ? 12 : 11;

  const verifiedOwnerCount = useMemo(
    () => visibleItems.filter((i) => i.ownerVerified).length,
    [visibleItems]
  );

  const activeRequestsCount = bookings.filter(
    (b) => b.status === 'pending_owner' || b.status === 'owner_confirmed' || b.status === 'paid'
  ).length;

  const completedBookings = bookings.filter((b) => b.status === 'completed');
  const completedVolume = completedBookings.reduce(
    (sum, b) => sum + b.breakdown.totalPayable,
    0
  );

  const mandalLabel =
    selectedMandal === 'All Mandals' ? 'Siddipet & Nearby Mandals' : selectedMandal;

  const handleStatusChange = async (bookingId: string, nextStatus: BookingStatus) => {
    setBusyBookingId(bookingId);
    try {
      await onUpdateBookingStatus(bookingId, nextStatus);
    } finally {
      setBusyBookingId(null);
    }
  };

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)]">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Top Summary Strip */}
        <section
          aria-label="Dashboard summary"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4"
        >
          {/* Welcome / Verified Profile Card */}
          <div className="xl:col-span-5 bg-white border border-[#E5E3DC] rounded-[12px] p-5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-[19px] font-bold text-[#143A28] truncate">
                  {currentUser.name}
                </h2>
                <VerifiedBadge
                  label={
                    currentUser.role === 'owner'
                      ? 'Verified Owner'
                      : currentUser.role === 'dealer'
                        ? 'Verified Dealer'
                        : 'Verified Farmer'
                  }
                  size="md"
                />
              </div>
              <p className="mt-1 text-[13px] text-[#55635B] truncate">
                {currentUser.village}, {currentUser.mandal} · {currentUser.district}
              </p>
            </div>
            <div className="text-right shrink-0 pl-4 border-l border-[#EFECE4]">
              <div className="inline-flex items-center gap-1 text-[16px] font-bold font-mono tabular-nums text-[#143A28]">
                <Star className="w-4 h-4 text-[#D99B26] fill-[#D99B26]" aria-hidden="true" />
                {currentUser.rating.toFixed(1)}
              </div>
              <div className="text-[11.5px] text-[#6B7870]">Trust Score</div>
            </div>
          </div>

          {/* 3 Compact Stat Cards */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[12.5px] font-medium text-[#55635B]">
                <span>Nearby Machinery</span>
                <Tractor className="w-4 h-4 text-[#2D5A43]" aria-hidden="true" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
                  {visibleItems.length}
                </span>
                <span className="text-[12.5px] font-medium text-[#2D5A43]">Available</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setRightTab('requests')}
              className="bg-white border border-[#E5E3DC] hover:border-[#2D5A43]/60 rounded-[12px] p-4 flex flex-col justify-between text-left cursor-pointer"
            >
              <div className="flex items-center justify-between text-[12.5px] font-medium text-[#55635B]">
                <span>Active Requests</span>
                <Clock className="w-4 h-4 text-[#D99B26]" aria-hidden="true" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className="text-[24px] font-bold font-mono tabular-nums text-[#143A28]"
                  data-testid="active-requests-count"
                >
                  {activeRequestsCount}
                </span>
                <span className="text-[12.5px] font-medium text-[#9A6B12]">Pending / Active</span>
              </div>
            </button>

            <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-[12.5px] font-medium text-[#55635B]">
                <span>Completed Bookings</span>
                <IndianRupee className="w-4 h-4 text-[#143A28]" aria-hidden="true" />
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-[22px] font-bold font-mono tabular-nums text-[#143A28]">
                  {formatINR(completedVolume)}
                </span>
                <span className="text-[12px] text-[#6B7870] tabular-nums">
                  ({completedBookings.length} done)
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Two-Column Split Layout: 60% Interactive Leaflet OSM Map | 40% Synced Machinery & Requests */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT COLUMN (60% -> 7 cols): Interactive OpenStreetMap Leaflet Map */}
          <section
            aria-label="Interactive nearby machinery map"
            className="lg:col-span-7 min-w-0 bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden"
          >
            {/* Map Controls Header */}
            <div className="p-4 border-b border-[#E5E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {MAP_FILTERS.map((f) => {
                  const active = mapFilter === f;
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setMapFilter(f)}
                      className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer border ${
                        active
                          ? 'bg-[#143A28] text-white border-[#143A28]'
                          : 'bg-[#FAF9F5] text-[#2B3A32] border-[#E5E3DC] hover:border-[#2D5A43]'
                      }`}
                    >
                      {f}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Filter className="w-3.5 h-3.5 text-[#55635B]" aria-hidden="true" />
                <label htmlFor="map-radius-select" className="sr-only">
                  Search Radius
                </label>
                <select
                  id="map-radius-select"
                  value={radiusKm}
                  onChange={(e) => setRadiusKm(Number(e.target.value))}
                  className="bg-[#FAF9F5] border border-[#E5E3DC] rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold text-[#143A28] focus:outline-none cursor-pointer"
                >
                  <option value={5}>Within 5 km</option>
                  <option value={10}>Within 10 km</option>
                  <option value={25}>Within 25 km</option>
                </select>
              </div>
            </div>

            {/* Live Leaflet + OpenStreetMap Canvas (scrollWheelZoom disabled for smooth page scroll) */}
            <div
              className="relative h-[350px] md:h-[520px] bg-[#ECEAE2] overflow-hidden touch-pan-y"
              data-testid="interactive-mandal-map"
            >
              <MapContainer
                center={mandalCenter}
                zoom={activeZoom}
                scrollWheelZoom={false}
                className="w-full h-full"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                <MapViewportController center={activeCenter} zoom={activeZoom} />

                <Circle
                  center={mandalCenter}
                  radius={radiusKm * 1000}
                  pathOptions={{
                    color: '#2D5A43',
                    weight: 1.5,
                    dashArray: '6 5',
                    fillColor: '#143A28',
                    fillOpacity: 0.06,
                  }}
                />

                {visibleItems.map((item) => {
                  const isSelected = activeSelected?.id === item.id;
                  const position = getItemLatLng(item);
                  return (
                    <Marker
                      key={item.id}
                      position={position}
                      icon={createCircularMachineryPin(item, isSelected)}
                      eventHandlers={{
                        click: () => {
                          setSelectedId(item.id);
                          setRightTab('available');
                        },
                      }}
                    />
                  );
                })}
              </MapContainer>

              {/* Floating Selected Pin Summary Card */}
              {activeSelected && (
                <div
                  className="absolute left-3 right-3 sm:left-4 sm:right-auto sm:w-[340px] bottom-3 sm:bottom-4 z-30 bg-white border border-[#143A28]/25 rounded-[12px] p-2.5 sm:p-3.5 shadow-sm"
                  data-testid="map-popup-card"
                >
                  {canEditInline && onInlineEdit && onInlineDeleteEquipment && (
                    <InlineCardAdminButtons
                      itemLabel={activeSelected.title}
                      testIdPrefix={`map-popup-${activeSelected.id}`}
                      onEdit={() => onInlineEdit({ kind: 'equipment', item: activeSelected })}
                      onDelete={() => onInlineDeleteEquipment(activeSelected.id)}
                      compact
                    />
                  )}
                  <div className="flex gap-2.5 sm:gap-3">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border border-[#E5E3DC] shrink-0 bg-[#EFECE3]">
                      <ResilientImage
                        src={activeSelected.images[0]}
                        alt={activeSelected.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11.5px] font-medium text-[#2D5A43] inline-flex items-center gap-1">
                          <Navigation className="w-3 h-3" aria-hidden="true" />
                          {activeSelected.distanceKm.toFixed(1)} km away
                        </span>
                        {!canEditInline && activeSelected.ownerVerified && (
                          <VerifiedBadge label="Verified" />
                        )}
                      </div>
                      <h3 className="text-[14.5px] font-bold text-[#143A28] mt-0.5 truncate">
                        {activeSelected.title}
                      </h3>
                      <p className="text-[12px] text-[#55635B] truncate">
                        {activeSelected.village} · {activeSelected.horsepower} HP ·{' '}
                        {activeSelected.ownerName}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[13.5px] font-bold font-mono tabular-nums text-[#143A28]">
                          {formatINR(activeSelected.dailyRate ?? 0)}/day
                        </span>
                        <button
                          type="button"
                          onClick={() => onRequestRental(activeSelected)}
                          className="px-3 py-1.5 rounded-md bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold cursor-pointer"
                        >
                          Request Rental
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {visibleItems.length === 0 && (
                <div className="absolute inset-0 z-30 flex items-center justify-center p-6 bg-[#FAF9F5]/75">
                  <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-5 text-center max-w-xs">
                    <p className="text-[14px] font-semibold text-[#143A28]">
                      No machinery within {radiusKm} km
                    </p>
                    <p className="text-[12.5px] text-[#55635B] mt-1">
                      Expand the search radius to 25 km or clear the equipment filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setRadiusKm(25);
                        setMapFilter('All Equipment');
                      }}
                      className="mt-3 px-3.5 py-1.5 rounded-md bg-[#143A28] text-white text-[12.5px] font-semibold cursor-pointer"
                    >
                      Expand to 25 km
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Indicator Inside Map */}
            <div className="px-4 py-3 bg-[#FAF9F5] border-t border-[#E5E3DC] flex items-center justify-between gap-3 text-[13px]">
              <span className="font-medium text-[#143A28]">
                <strong className="font-mono tabular-nums">{verifiedOwnerCount}</strong> verified
                machinery owners found in {mandalLabel}
              </span>
              <span className="text-[12px] text-[#55635B] hidden sm:inline">
                OpenStreetMap · Tap any gold-ring pin to sync
              </span>
            </div>
          </section>

          {/* RIGHT COLUMN (40% -> 5 cols): Available Tractors & Active Requests Feed */}
          <section
            aria-label="Available tractors and rental requests"
            className="lg:col-span-5 min-w-0 bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden flex flex-col"
          >
            {/* Segmented Tab Header */}
            <div className="p-3 border-b border-[#E5E3DC] bg-[#FAF9F5] flex items-center gap-1">
              <button
                type="button"
                onClick={() => setRightTab('available')}
                className={`flex-1 py-2 px-3 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                  rightTab === 'available'
                    ? 'bg-[#143A28] text-white'
                    : 'text-[#45534B] hover:text-[#143A28]'
                }`}
              >
                Available Tractors ({visibleItems.length})
              </button>
              <button
                type="button"
                onClick={() => setRightTab('requests')}
                className={`flex-1 py-2 px-3 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                  rightTab === 'requests'
                    ? 'bg-[#143A28] text-white'
                    : 'text-[#45534B] hover:text-[#143A28]'
                }`}
              >
                Rental Requests ({bookings.length})
              </button>
            </div>

            {/* Feed Body */}
            <div className="divide-y divide-[#EFECE4] max-h-[568px] overflow-y-auto">
              {rightTab === 'available' ? (
                visibleItems.length === 0 ? (
                  <div className="p-8 text-center text-[13.5px] text-[#55635B]">
                    No available tractors match your selected radius and category.
                  </div>
                ) : (
                  visibleItems.map((item) => {
                    const isSelected = activeSelected?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`relative p-4 transition-colors ${
                          isSelected ? 'bg-[#FAF9F5]' : 'bg-white hover:bg-[#FAF9F5]/60'
                        }`}
                      >
                        <div className="flex gap-3.5">
                          <div className="relative w-24 h-20 rounded-lg overflow-hidden border border-[#E5E3DC] shrink-0 bg-[#EFECE3]">
                            <button
                              type="button"
                              onClick={() => setSelectedId(item.id)}
                              className="w-full h-full cursor-pointer block"
                              aria-label={`Highlight ${item.title} on map`}
                            >
                              <ResilientImage
                                src={item.images[0]}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            </button>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onInspectEquipment(item)}
                                className="text-left group cursor-pointer min-w-0"
                              >
                                <h3 className="text-[14.5px] font-bold text-[#143A28] group-hover:underline truncate">
                                  {item.title}
                                </h3>
                                <p className="text-[12px] text-[#55635B] tabular-nums">
                                  {item.horsepower} HP · {item.village} ({item.distanceKm.toFixed(1)} km)
                                </p>
                              </button>
                              <span className="text-[11.5px] font-semibold text-[#2D5A43] bg-[#EDF5F0] border border-[#C8DED0] px-2 py-0.5 rounded-md shrink-0">
                                {item.availability}
                              </span>
                            </div>

                            <div className="mt-1.5 flex items-center gap-2 flex-wrap text-[12px] text-[#45534B]">
                              <span>{item.ownerName}</span>
                              {item.ownerVerified && <VerifiedBadge label="Verified Owner" />}
                            </div>

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                              <div className="font-mono tabular-nums">
                                <span className="text-[14.5px] font-bold text-[#143A28]">
                                  {formatINR(item.dailyRate ?? 0)}
                                </span>
                                <span className="text-[11.5px] font-sans text-[#55635B]">
                                  /day · {formatINR(item.hourlyRate ?? 0)}/hr
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {canEditInline && onInlineEdit && onInlineDeleteEquipment && (
                                  <InlineCardAdminButtons
                                    itemLabel={item.title}
                                    testIdPrefix={`rent-eq-${item.id}`}
                                    onEdit={() => onInlineEdit({ kind: 'equipment', item })}
                                    onDelete={() => onInlineDeleteEquipment(item.id)}
                                    compact
                                    inline
                                  />
                                )}
                                <button
                                  type="button"
                                  onClick={() => onRequestRental(item)}
                                  className="px-3 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12.5px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  Request Rental
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )
              ) : bookings.length === 0 ? (
                <div className="p-8 text-center text-[13.5px] text-[#55635B]">
                  No rental requests yet. Select a tractor to create your first booking.
                </div>
              ) : (
                bookings.map((bk) => (
                  <div key={bk.id} className="p-4 space-y-2.5" data-testid="booking-feed-card">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11.5px] font-mono text-[#6B7870]">
                          <span>{bk.id}</span>
                          <span>·</span>
                          <span>{bk.startDate}</span>
                        </div>
                        <h3 className="text-[14.5px] font-bold text-[#143A28] truncate mt-0.5">
                          {bk.equipmentTitle}
                        </h3>
                        <p className="text-[12.5px] text-[#55635B]">
                          Renter: {bk.farmerName} ({bk.village}) · Owner: {bk.ownerName}
                        </p>
                      </div>
                      <span
                        className={`text-[11.5px] font-semibold shrink-0 px-2 py-0.5 rounded border ${
                          bk.status === 'completed'
                            ? 'bg-[#EDF5F0] text-[#143A28] border-[#C8DED0]'
                            : bk.status === 'cancelled'
                              ? 'bg-[#FDF2F2] text-[#9B2C2C] border-[#F5C6C6]'
                              : 'bg-[#FEF8EC] text-[#9A6B12] border-[#F2DCB0]'
                        }`}
                      >
                        {bk.status === 'pending_owner'
                          ? 'Awaiting Owner'
                          : bk.status === 'owner_confirmed'
                            ? 'Owner Confirmed'
                            : bk.status === 'paid'
                              ? 'Paid & Scheduled'
                              : bk.status === 'completed'
                                ? 'Completed'
                                : 'Cancelled'}
                      </span>
                    </div>

                    <div className="text-[12px] text-[#45534B] flex flex-wrap gap-x-3 gap-y-1">
                      <span>
                        Duration: <strong className="tabular-nums">{bk.quantity} {bk.durationUnit}</strong>
                      </span>
                      <span>
                        Fuel: <strong>{bk.fuelPolicy === 'included' ? 'Included' : 'Excluded (Renter)'}</strong>
                      </span>
                      <span>
                        Driver: <strong>{bk.operatorPolicy === 'with_operator' ? 'With Operator' : 'Self-Drive'}</strong>
                      </span>
                    </div>

                    <div className="pt-2 border-t border-[#EFECE4] flex items-center justify-between gap-2">
                      <div className="font-mono tabular-nums text-[14px] font-bold text-[#143A28]">
                        {formatINR(bk.breakdown.totalPayable)}
                        <span className="ml-1.5 text-[11px] font-sans font-normal text-[#6B7870]">
                          ({bk.paymentMethod === 'request_only' ? 'Pay after confirm' : bk.paymentMethod.toUpperCase()})
                        </span>
                      </div>

                      {bk.status === 'pending_owner' && (
                        <button
                          type="button"
                          disabled={busyBookingId === bk.id}
                          onClick={() => handleStatusChange(bk.id, 'owner_confirmed')}
                          className="px-2.5 py-1 rounded-md border border-[#143A28] text-[#143A28] hover:bg-[#143A28] hover:text-white text-[12px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          Confirm Availability
                        </button>
                      )}
                      {(bk.status === 'owner_confirmed' || bk.status === 'paid') && (
                        <button
                          type="button"
                          disabled={busyBookingId === bk.id}
                          onClick={() => handleStatusChange(bk.id, 'completed')}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Mark Completed
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {rightTab === 'available' && canEditInline && onInlineEdit && (
              <div className="p-3 bg-[#FAF9F5] border-t border-[#E5E3DC]">
                <button
                  type="button"
                  data-testid="inline-add-rent-tractor"
                  onClick={() =>
                    onInlineEdit({ kind: 'equipment', item: null, defaultMode: 'rent' })
                  }
                  className="w-full py-2.5 px-3 rounded-lg border-2 border-dashed border-[#2D5A43]/45 hover:border-[#143A28] bg-white text-[#143A28] text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4 text-[#D99B26]" aria-hidden="true" />
                  Add New Rental Tractor
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
