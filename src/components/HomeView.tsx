import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tractor,
} from 'lucide-react';
import type {
  AgriProduct,
  AppView,
  EquipmentItem,
  SellerPartner,
  SiteContent,
} from '../types/agro';
import { DEFAULT_SITE_CONTENT, HERO_IMAGE, MANDALS } from '../data/seedData';
import {
  AGRI_PRODUCTS,
  IMG_FERTILIZER,
  IMG_ORGANIC,
  IMG_PROTECTION,
  IMG_SEEDS,
  IMG_SERVICES,
  SEASONAL_RECOMMENDATIONS,
} from '../data/agriCatalogData';
import { INITIAL_SELLERS } from '../data/sellersData';
import { filterMachinery, formatINR } from '../utils/agroLogic';
import { ResilientImage, VerifiedBadge } from './AgroLogo';
import type { AdminEditTarget } from './AdminEditModal';
import {
  InlineAddGridCard,
  InlineCardAdminButtons,
  InlineSectionEditButton,
} from './InlineAdminControls';

interface HomeViewProps {
  equipment: EquipmentItem[];
  agriProducts?: AgriProduct[];
  sellers?: SellerPartner[];
  siteContent?: SiteContent;
  selectedMandal: string;
  onSelectMandal: (mandal: string) => void;
  onSelectEquipment: (item: EquipmentItem) => void;
  onBookEquipment: (item: EquipmentItem) => void;
  onAddToCart: (product: AgriProduct) => void;
  onNavigate: (
    view: AppView,
    opts?: { search?: string; equipmentMode?: 'rent' | 'buy'; focusSupply?: boolean }
  ) => void;
  canEditInline?: boolean;
  onInlineEdit?: (target: AdminEditTarget) => void;
  onInlineDeleteProduct?: (id: string) => Promise<void>;
  onInlineDeleteEquipment?: (id: string) => Promise<void>;
}

const CORE_VERTICALS: {
  view: AppView;
  title: string;
  subtitle: string;
  meta: string;
  image: string;
}[] = [
  {
    view: 'seeds',
    title: 'Seeds',
    subtitle: 'Telangana Sona paddy, BG-II cotton, hybrid maize, pulses & chilli',
    meta: '6 certified lots',
    image: IMG_SEEDS,
  },
  {
    view: 'fertilizers',
    title: 'Fertilizers',
    subtitle: 'IFFCO DAP, nano-urea, 19:19:19 water-soluble & micronutrients',
    meta: '5 nutrition grades',
    image: IMG_FERTILIZER,
  },
  {
    view: 'crop-protection',
    title: 'Crop Protection',
    subtitle: 'Targeted pesticides, paddy herbicides, fungicides & bio-care',
    meta: '4 verified brands',
    image: IMG_PROTECTION,
  },
  {
    view: 'organic',
    title: 'Organic Products',
    subtitle: 'NPOP vermicompost, cold-pressed neem oil & live bio-fertilizers',
    meta: '4 NPOP/OMRI items',
    image: IMG_ORGANIC,
  },
  {
    view: 'equipment',
    title: 'Agriculture Equipment',
    subtitle: 'RC-verified tractor rentals on mandal map & dealer machinery sales',
    meta: 'Rent & Buy',
    image: HERO_IMAGE,
  },
  {
    view: 'services',
    title: 'Farmer Services',
    subtitle: 'Kisan drone spraying, soil health labs, agronomy & mandi transport',
    meta: '5 field services',
    image: IMG_SERVICES,
  },
];

export const HomeView: React.FC<HomeViewProps> = ({
  equipment,
  agriProducts = AGRI_PRODUCTS,
  sellers = INITIAL_SELLERS,
  siteContent = DEFAULT_SITE_CONTENT,
  selectedMandal,
  onSelectMandal,
  onSelectEquipment,
  onBookEquipment,
  onAddToCart,
  onNavigate,
  canEditInline = false,
  onInlineEdit,
  onInlineDeleteProduct,
  onInlineDeleteEquipment,
}) => {
  const [globalQuery, setGlobalQuery] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState<string>('All');
  const hero = siteContent.homeHero;
  const banner = siteContent.homeBanner;

  const verticalCards = useMemo(() => {
    const countByVert = (v: AgriProduct['vertical']) =>
      agriProducts.filter((p) => p.vertical === v).length;
    const sellersByVert = (v: AgriProduct['vertical']) =>
      sellers.filter((s) => s.status === 'approved' && s.verified && s.verticals.includes(v))
        .length;

    return CORE_VERTICALS.map((card) => {
      if (
        card.view === 'seeds' ||
        card.view === 'fertilizers' ||
        card.view === 'crop-protection' ||
        card.view === 'organic'
      ) {
        const itemsCount = countByVert(card.view);
        const sCount = sellersByVert(card.view);
        return {
          ...card,
          meta: `${itemsCount} items · ${sCount} verified sellers`,
        };
      }
      if (card.view === 'equipment') {
        return {
          ...card,
          meta: `${equipment.length} verified listings`,
        };
      }
      return card;
    });
  }, [agriProducts, sellers, equipment.length]);

  const nearbyRentals = useMemo(() => {
    const filtered = filterMachinery(equipment, {
      mode: equipmentFilter === 'For Sale' ? 'buy' : 'rent',
      category: equipmentFilter === 'For Sale' ? 'All' : equipmentFilter,
      mandal: selectedMandal,
    });
    if (filtered.length > 0) return filtered.slice(0, 4);
    // Fallback to all mandals if selected mandal has fewer items for that filter
    return filterMachinery(equipment, {
      mode: equipmentFilter === 'For Sale' ? 'buy' : 'rent',
      category: equipmentFilter === 'For Sale' ? 'All' : equipmentFilter,
    }).slice(0, 4);
  }, [equipment, equipmentFilter, selectedMandal]);

  const featuredProducts = useMemo(() => agriProducts.slice(0, 4), [agriProducts]);

  const searchMatches = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return null;
    const matchedProducts = agriProducts
      .filter((p) =>
        `${p.name} ${p.brand} ${p.subCategory} ${p.crops.join(' ')} ${p.summary}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 4);
    const matchedEquipment = filterMachinery(equipment, { query: q }).slice(0, 4);
    return { matchedProducts, matchedEquipment };
  }, [globalQuery, equipment, agriProducts]);

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalQuery.trim().toLowerCase();
    if (!q) {
      onNavigate('equipment');
      return;
    }
    if (
      q.includes('seed') ||
      q.includes('paddy') ||
      q.includes('cotton') ||
      q.includes('maize') ||
      q.includes('chilli')
    ) {
      onNavigate('seeds', { search: globalQuery.trim() });
    } else if (q.includes('dap') || q.includes('urea') || q.includes('npk') || q.includes('fert')) {
      onNavigate('fertilizers', { search: globalQuery.trim() });
    } else if (q.includes('pest') || q.includes('herb') || q.includes('fungi') || q.includes('spray')) {
      onNavigate('crop-protection', { search: globalQuery.trim() });
    } else if (q.includes('organic') || q.includes('neem') || q.includes('vermi')) {
      onNavigate('organic', { search: globalQuery.trim() });
    } else {
      onNavigate('equipment');
    }
  };

  const displayMandal = selectedMandal === 'All Mandals' ? 'Siddipet & Nearby Mandals' : selectedMandal;

  return (
    <div className="bg-[#FAF9F5]">
      {/* 1. HERO SECTION WITH GLOBAL SEARCH */}
      <section className="border-b border-[#E5E3DC] bg-[#FAF9F5]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#2D5A43]">
                    {hero.eyebrow}
                  </p>
                  {canEditInline && onInlineEdit && (
                    <InlineSectionEditButton
                      label="Edit Hero & Stats"
                      testId="inline-edit-section-home-hero"
                      onClick={() => onInlineEdit({ kind: 'section', section: 'homeHero' })}
                    />
                  )}
                </div>
                <h1 className="text-[34px] sm:text-[44px] lg:text-[48px] font-bold text-[#143A28] tracking-[-0.028em] leading-[1.09]">
                  {hero.headline}
                </h1>
                <p className="text-[16px] text-[#45534B] leading-relaxed max-w-xl">
                  {hero.subtext}
                </p>
              </div>

              {/* Clean Global Search Bar */}
              <form
                onSubmit={handleGlobalSearchSubmit}
                className="bg-white border border-[#E5E3DC] rounded-[12px] p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
              >
                <div className="flex-1 flex items-center gap-2.5 px-3 py-1.5 min-w-0">
                  <Search className="w-4.5 h-4.5 text-[#55635B] shrink-0" aria-hidden="true" />
                  <input
                    type="text"
                    value={globalQuery}
                    onChange={(e) => setGlobalQuery(e.target.value)}
                    placeholder="Search tractors, paddy seeds, DAP, neem oil, or crop..."
                    aria-label="Global marketplace search"
                    data-testid="home-global-search"
                    className="w-full bg-transparent text-[14px] text-[#1A241E] placeholder:text-[#7A8780] focus:outline-none"
                  />
                </div>

                <div className="hidden sm:block w-px h-7 bg-[#E5E3DC]" aria-hidden="true" />

                <div className="flex items-center gap-1.5 px-3 py-1.5 sm:w-44 shrink-0">
                  <MapPin className="w-4 h-4 text-[#2D5A43] shrink-0" aria-hidden="true" />
                  <select
                    aria-label="Hero Mandal Selector"
                    value={selectedMandal}
                    onChange={(e) => onSelectMandal(e.target.value)}
                    className="w-full bg-transparent text-[13.5px] font-medium text-[#143A28] focus:outline-none cursor-pointer truncate"
                  >
                    <option value="All Mandals">All Mandals</option>
                    {MANDALS.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold whitespace-nowrap cursor-pointer shrink-0"
                >
                  Search Network
                </button>
              </form>

              {/* Live Global Search Results Dropdown Card */}
              {searchMatches && (
                <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4 space-y-3">
                  <div className="flex items-center justify-between text-[12px] text-[#55635B]">
                    <span>
                      Showing instant matches for <strong className="text-[#143A28]">“{globalQuery}”</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => setGlobalQuery('')}
                      className="font-semibold text-[#2D5A43] hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>

                  {searchMatches.matchedEquipment.length === 0 &&
                  searchMatches.matchedProducts.length === 0 ? (
                    <p className="text-[13px] text-[#55635B]">
                      No direct matches found. Try “Mahindra”, “Paddy”, “DAP”, “Neem”, or “Rotavator”.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {searchMatches.matchedEquipment.map((eq) => (
                        <button
                          key={eq.id}
                          type="button"
                          onClick={() => onSelectEquipment(eq)}
                          className="text-left p-2.5 rounded-lg border border-[#E5E3DC] hover:border-[#143A28] bg-[#FAF9F5] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-[#143A28] truncate">{eq.title}</p>
                            <p className="text-[11.5px] text-[#55635B] truncate">
                              {eq.village} · {eq.mode === 'rent' ? `${formatINR(eq.dailyRate || 0)}/day` : formatINR(eq.salePrice || 0)}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#2D5A43] shrink-0" />
                        </button>
                      ))}
                      {searchMatches.matchedProducts.map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => onNavigate(prod.vertical, { search: prod.name })}
                          className="text-left p-2.5 rounded-lg border border-[#E5E3DC] hover:border-[#143A28] bg-[#FAF9F5] flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-[13px] font-bold text-[#143A28] truncate">{prod.name}</p>
                            <p className="text-[11.5px] text-[#55635B] truncate">
                              {prod.packSize} · {formatINR(prod.price)}
                            </p>
                          </div>
                          <ArrowRight className="w-4 h-4 text-[#2D5A43] shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Quick Navigation Links (Zero-Pill Editorial Style) */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#45534B]">
                <span className="font-semibold text-[#143A28]">Popular:</span>
                {(
                  [
                    ['equipment', 'Tractor Rentals'],
                    ['seeds', 'Telangana Sona Seeds'],
                    ['fertilizers', 'DAP & Nano Urea'],
                    ['organic', 'NPOP Vermicompost'],
                    ['services', 'Drone Spraying'],
                  ] as const
                ).map(([view, label], idx) => (
                  <React.Fragment key={label}>
                    <button
                      type="button"
                      onClick={() => onNavigate(view)}
                      className="hover:text-[#143A28] hover:underline underline-offset-4 cursor-pointer"
                    >
                      {label}
                    </button>
                    {idx < 4 && (
                      <span className="text-[#C8C4B8]" aria-hidden="true">
                        ·
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Right Hero Visual */}
            <div className="lg:col-span-5">
              <div className="relative rounded-[12px] overflow-hidden border border-[#E5E3DC] bg-white aspect-[4/3]">
                <ResilientImage
                  src={hero.heroImage || HERO_IMAGE}
                  alt="Modern tractor tilling a sunlit farm field"
                  className="w-full h-full object-cover"
                />
                {canEditInline && onInlineEdit && (
                  <div className="absolute top-3 right-3 z-20">
                    <InlineSectionEditButton
                      label="Change Hero Photo"
                      testId="inline-edit-section-hero-photo"
                      onClick={() => onInlineEdit({ kind: 'section', section: 'homeHero' })}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. VERIFIED PARTNER TRUST BAR */}
      <section className="bg-white border-b border-[#E5E3DC]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 grid grid-cols-2 lg:grid-cols-4 gap-4">
          {hero.trustStats.slice(0, 4).map((stat, idx) => {
            const Icon =
              idx === 0
                ? ShieldCheck
                : idx === 1
                  ? CheckCircle2
                  : idx === 2
                    ? Tractor
                    : MapPin;
            return (
              <div key={idx} className="flex items-start gap-2.5">
                <Icon
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    idx === 0 ? 'text-[#D99B26]' : 'text-[#2D5A43]'
                  }`}
                />
                <div>
                  <p className="text-[13.5px] font-bold text-[#143A28]">{stat.title}</p>
                  <p className="text-[12px] text-[#55635B]">{stat.subtitle}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. CORE VERTICAL CATEGORY CARDS */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-[24px] sm:text-[26px] font-bold text-[#143A28] tracking-[-0.02em]">
              Shop Inputs, Rent Machinery &amp; Book Field Services
            </h2>
            <p className="text-[14px] text-[#55635B] mt-0.5">
              Six connected agricultural verticals tailored for Kharif and Rabi seasons.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {verticalCards.map((card) => (
            <button
              key={card.view}
              type="button"
              onClick={() => onNavigate(card.view)}
              className="group text-left bg-white border border-[#E5E3DC] hover:border-[#143A28] rounded-[12px] overflow-hidden flex items-stretch transition-colors cursor-pointer"
            >
              <div className="w-28 sm:w-32 bg-[#EFECE3] shrink-0 overflow-hidden">
                <ResilientImage
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 min-w-0 flex flex-col justify-between gap-2">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[16px] font-bold text-[#143A28] group-hover:text-[#2D5A43]">
                      {card.title}
                    </h3>
                    <ArrowRight className="w-4 h-4 text-[#2D5A43] shrink-0" />
                  </div>
                  <p className="text-[12.5px] text-[#55635B] leading-snug mt-1">
                    {card.subtitle}
                  </p>
                </div>
                <span className="text-[11.5px] font-mono font-semibold text-[#2D5A43]">
                  {card.meta}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. FEATURED NEARBY EQUIPMENT RENTALS PREVIEW */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2 className="text-[24px] sm:text-[26px] font-bold text-[#143A28] tracking-[-0.02em]">
              Available Near {displayMandal}
            </h2>
            <p className="text-[14px] text-[#55635B] mt-0.5">
              Verified local tractors &amp; implements ready for hourly, daily, or per-acre booking.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['All', 'Utility Tractors', 'Row Crop', 'Tillage', 'Harvest', 'For Sale'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setEquipmentFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold border whitespace-nowrap cursor-pointer ${
                  equipmentFilter === tab
                    ? 'bg-[#143A28] text-white border-[#143A28]'
                    : 'bg-white text-[#2B3A32] border-[#E5E3DC] hover:border-[#143A28]'
                }`}
              >
                {tab}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onNavigate('equipment')}
              className="px-3.5 py-1.5 rounded-lg border border-[#143A28] text-[#143A28] hover:bg-[#143A28] hover:text-white text-[12.5px] font-semibold whitespace-nowrap inline-flex items-center gap-1 cursor-pointer"
            >
              Interactive Map
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {nearbyRentals.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div
                  onClick={() => onSelectEquipment(item)}
                  className="relative h-44 bg-[#EFECE3] overflow-hidden border-b border-[#EFECE4] cursor-pointer"
                >
                  <ResilientImage
                    src={item.images[0]}
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-2.5 left-2.5 bg-white/95 border border-[#E5E3DC] px-2 py-0.5 rounded text-[11px] font-semibold text-[#143A28]">
                    {item.availability}
                  </span>
                  {canEditInline && onInlineEdit && onInlineDeleteEquipment && (
                    <InlineCardAdminButtons
                      itemLabel={item.title}
                      testIdPrefix={`home-eq-${item.id}`}
                      onEdit={() => onInlineEdit({ kind: 'equipment', item })}
                      onDelete={() => onInlineDeleteEquipment(item.id)}
                      compact
                    />
                  )}
                </div>

                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="inline-flex items-center gap-1 font-mono font-semibold text-[#143A28] tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#D99B26] text-[#D99B26]" />
                      {item.rating.toFixed(1)}
                      <span className="font-sans font-normal text-[#55635B]">
                        · {item.completedRentals} rentals
                      </span>
                    </span>
                    {item.ownerVerified && <VerifiedBadge label="Verified" />}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectEquipment(item)}
                    className="text-left text-[15.5px] font-bold text-[#143A28] hover:underline leading-snug cursor-pointer"
                  >
                    {item.title} · {item.horsepower} HP
                  </button>

                  <p className="text-[12.5px] text-[#55635B] truncate">
                    {item.village}, {item.mandal} · {item.distanceKm} km
                  </p>

                  <p className="text-[12px] text-[#2D5A43] truncate">
                    {item.useTags.slice(0, 2).join(' · ')}
                  </p>
                </div>
              </div>

              <div className="px-4 py-3 bg-[#FAF9F5] border-t border-[#EFECE4] flex items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[16px] font-bold text-[#143A28] tabular-nums">
                    {item.mode === 'rent'
                      ? `${formatINR(item.dailyRate || 0)}/day`
                      : formatINR(item.salePrice || 0)}
                  </span>
                  {item.mode === 'rent' && item.hourlyRate && (
                    <span className="block text-[11px] font-mono text-[#55635B] tabular-nums">
                      or {formatINR(item.hourlyRate)}/hr
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    item.mode === 'rent' ? onBookEquipment(item) : onSelectEquipment(item)
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12.5px] font-semibold whitespace-nowrap cursor-pointer"
                >
                  {item.mode === 'rent' ? 'View Rental →' : 'Inspect →'}
                </button>
              </div>
            </article>
          ))}

          {canEditInline && onInlineEdit && (
            <InlineAddGridCard
              title="Add New Equipment"
              subtitle="Publish a tractor or implement directly onto the live marketplace."
              testId="inline-add-home-equipment"
              onClick={() =>
                onInlineEdit({
                  kind: 'equipment',
                  item: null,
                  defaultMode: equipmentFilter === 'For Sale' ? 'buy' : 'rent',
                })
              }
            />
          )}
        </div>
      </section>

      {/* 5. POPULAR CERTIFIED AGRI-INPUTS PREVIEW */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-[24px] font-bold text-[#143A28] tracking-[-0.02em]">
              Popular Seeds &amp; Inputs for This Season
            </h2>
            <p className="text-[14px] text-[#55635B] mt-0.5">
              Direct dispatch to your village with free delivery on orders above ₹2,500.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('seeds')}
            className="text-[13.5px] font-semibold text-[#143A28] hover:text-[#2D5A43] inline-flex items-center gap-1 cursor-pointer"
          >
            Browse Full Seed Catalog
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {featuredProducts.map((prod) => (
            <div
              key={prod.id}
              className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative h-36 bg-[#EFECE3] border-b border-[#EFECE4] overflow-hidden">
                  <ResilientImage
                    src={prod.image}
                    alt={prod.name}
                    className="w-full h-full object-cover"
                  />
                  {canEditInline && onInlineEdit && onInlineDeleteProduct && (
                    <InlineCardAdminButtons
                      itemLabel={prod.name}
                      testIdPrefix={`home-prod-${prod.id}`}
                      onEdit={() => onInlineEdit({ kind: 'product', item: prod })}
                      onDelete={() => onInlineDeleteProduct(prod.id)}
                      compact
                    />
                  )}
                </div>
                <div className="p-4 space-y-1.5">
                  <p className="text-[11.5px] text-[#55635B]">
                    {prod.brand} · {prod.packSize}
                  </p>
                  <h3 className="text-[14.5px] font-bold text-[#143A28] leading-snug">
                    {prod.name}
                  </h3>
                  <p className="text-[12px] text-[#2D5A43]">
                    {prod.seedType || prod.subCategory}
                    {prod.germinationRate ? ` · ${prod.germinationRate}` : ''}
                  </p>
                </div>
              </div>
              <div className="px-4 py-3 bg-[#FAF9F5] border-t border-[#EFECE4] flex items-center justify-between gap-2">
                <span className="font-mono text-[16px] font-bold text-[#143A28] tabular-nums">
                  {formatINR(prod.price)}
                </span>
                <button
                  type="button"
                  onClick={() => onAddToCart(prod)}
                  className="px-3 py-1.5 rounded-lg border border-[#143A28] text-[#143A28] hover:bg-[#143A28] hover:text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Add to Cart
                </button>
              </div>
            </div>
          ))}

          {canEditInline && onInlineEdit && (
            <InlineAddGridCard
              title="Add New Product"
              subtitle="Add a seed, fertilizer, crop protection, or organic listing live."
              testId="inline-add-home-product"
              minHeightClass="min-h-[240px]"
              onClick={() => onInlineEdit({ kind: 'product', item: null, defaultVertical: 'seeds' })}
            />
          )}
        </div>
      </section>

      {/* 6. SEASONAL CROP RECOMMENDATIONS */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-5">
        <div>
          <h2 className="text-[24px] font-bold text-[#143A28] tracking-[-0.02em]">
            Seasonal Crop &amp; Machinery Advisories
          </h2>
          <p className="text-[14px] text-[#55635B] mt-0.5">
            Practical pairings of certified inputs and right-sized tractors for Telangana soils.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SEASONAL_RECOMMENDATIONS.map((rec) => (
            <div
              key={rec.season}
              className="bg-white border border-[#E5E3DC] rounded-[12px] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <span className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#2D5A43]">
                  {rec.season}
                </span>
                <h3 className="text-[17px] font-bold text-[#143A28]">{rec.crops}</h3>
                <div className="space-y-1.5 text-[13px] text-[#45534B]">
                  <p>
                    <strong className="text-[#143A28]">Inputs:</strong> {rec.recommendedInput}
                  </p>
                  <p>
                    <strong className="text-[#143A28]">Machinery:</strong> {rec.machineryTip}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(rec.targetView)}
                className="self-start text-[13px] font-semibold text-[#143A28] hover:text-[#2D5A43] inline-flex items-center gap-1 cursor-pointer"
              >
                Explore Recommended Inputs
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 7. DEALER & WHOLESALE CTA BANNER */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 pb-14">
        <div className="bg-[#143A28] rounded-[12px] p-7 sm:p-10 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-[#D99B26]">
                {banner.eyebrow}
              </p>
              {canEditInline && onInlineEdit && (
                <InlineSectionEditButton
                  label="Edit Section"
                  testId="inline-edit-section-home-banner"
                  variant="dark"
                  onClick={() => onInlineEdit({ kind: 'section', section: 'homeBanner' })}
                />
              )}
            </div>
            <h2 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.02em]">
              {banner.headline}
            </h2>
            <p className="text-[14.5px] text-[#DCE6E0] leading-relaxed">
              {banner.subtext}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('wholesale', { focusSupply: true })}
              data-testid="home-cta-supply-wholesale"
              className="px-5 py-2.5 rounded-lg bg-[#D99B26] hover:bg-[#C2881B] text-[#143A28] text-[13.5px] font-bold cursor-pointer whitespace-nowrap"
            >
              Supply Wholesale to Agro Connect
            </button>
            <button
              type="button"
              onClick={() => onNavigate('wholesale')}
              className="px-5 py-2.5 rounded-lg bg-white text-[#143A28] hover:bg-[#FAF9F5] text-[13.5px] font-semibold cursor-pointer whitespace-nowrap"
            >
              Wholesale &amp; B2B Portal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('become-dealer')}
              className="px-5 py-2.5 rounded-lg border border-white/40 text-white hover:bg-[#2D5A43] text-[13.5px] font-semibold cursor-pointer whitespace-nowrap"
            >
              Become a Dealer / Owner
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
