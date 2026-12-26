import React, { useState, useMemo, useEffect } from 'react';
import {
  Check,
  Package,
  Search,
  ShoppingBag,
  Star,
  ArrowRight,
  Info,
  Store,
  MapPin,
  Phone,
  Users,
  X,
  ChevronDown,
  ChevronUp,
  Plus,
} from 'lucide-react';
import type {
  AgriProduct,
  AgriProductVertical,
  AppView,
  ProductSellerOffer,
  SellerPartner,
  SiteContent,
} from '../types/agro';
import { AGRI_PRODUCTS } from '../data/agriCatalogData';
import { INITIAL_SELLERS } from '../data/sellersData';
import { filterAgriProducts, formatINR } from '../utils/agroLogic';
import {
  getSellerOffersForProduct,
  getVerticalSellerStats,
  resolvePrimarySellerForProduct,
} from '../utils/sellerLogic';
import { ResilientImage, VerifiedBadge } from './AgroLogo';
import type { AdminEditTarget } from './AdminEditModal';
import {
  InlineAddGridCard,
  InlineCardAdminButtons,
  InlineSectionEditButton,
} from './InlineAdminControls';

interface AgriInputCatalogViewProps {
  vertical: AgriProductVertical;
  products?: AgriProduct[];
  sellers?: SellerPartner[];
  siteContent?: SiteContent;
  selectedMandal?: string;
  initialSearch?: string;
  onAddToCart: (product: AgriProduct) => void;
  onBulkInquiry: (product: AgriProduct) => void;
  onNavigate: (view: AppView) => void;
  canEditInline?: boolean;
  onInlineEdit?: (target: AdminEditTarget) => void;
  onInlineDeleteProduct?: (id: string) => Promise<void>;
}

const VERTICAL_META: Record<
  AgriProductVertical,
  {
    title: string;
    subtitle: string;
    crops: string[];
    subFilters: string[];
    trustNote: string;
  }
> = {
  seeds: {
    title: 'Certified & Hybrid Seeds',
    subtitle:
      'Lab-tested, high-germination paddy, cotton, maize, pulse, vegetable, and wheat seeds sourced directly from authorized seed houses.',
    crops: ['All', 'Paddy', 'Cotton', 'Maize', 'Pulses', 'Vegetables', 'Wheat'],
    subFilters: ['All', 'Hybrid', 'Certified'],
    trustNote: 'Every seed lot carries batch germination certificates & tamper-evident seals.',
  },
  fertilizers: {
    title: 'Fertilizers & Soil Nutrition',
    subtitle:
      'Genuine granular DAP, nano-urea, water-soluble NPK grades, chelated micronutrients, and FCO-certified organic soil enhancers.',
    crops: ['All', 'Paddy', 'Cotton', 'Maize', 'Vegetables', 'Wheat', 'Sugarcane', 'Horticulture'],
    subFilters: ['All', 'Chemical', 'Water-Soluble', 'Micronutrient', 'Organic'],
    trustNote: 'MRP-verified bags dispatched from authorized mandal fertilizer depots.',
  },
  'crop-protection': {
    title: 'Crop Protection & Bio-Care',
    subtitle:
      'Targeted herbicides, systemic fungicides, pesticides, and residue-free bio-pesticides with clear per-acre dosage and safety labels.',
    crops: ['All', 'Paddy', 'Cotton', 'Vegetables', 'Sugarcane', 'Horticulture', 'Pulses'],
    subFilters: ['All', 'Pesticides', 'Herbicides', 'Fungicides', 'Bio-Pesticides'],
    trustNote: 'Includes per-acre dilution guidance and safe pre-harvest interval advisories.',
  },
  organic: {
    title: 'Certified Organic Products',
    subtitle:
      'NPOP, OMRI, and PGS-India verified vermicompost, cold-pressed neem oil, live microbial bio-fertilizers, and untreated heirloom seeds.',
    crops: ['All', 'Paddy', 'Cotton', 'Vegetables', 'Horticulture', 'Pulses', 'Maize'],
    subFilters: ['All', 'Vermicompost', 'Neem Oil', 'Bio-Fertilizers', 'Organic Seeds'],
    trustNote: 'Zero synthetic residue — certified for organic FPO clusters and export plots.',
  },
};

const VERTICAL_TABS: { id: AgriProductVertical; label: string }[] = [
  { id: 'seeds', label: 'Seeds' },
  { id: 'fertilizers', label: 'Fertilizers' },
  { id: 'crop-protection', label: 'Crop Protection' },
  { id: 'organic', label: 'Organic Products' },
];

export const AgriInputCatalogView: React.FC<AgriInputCatalogViewProps> = ({
  vertical,
  products = AGRI_PRODUCTS,
  sellers = INITIAL_SELLERS,
  siteContent,
  selectedMandal = 'Siddipet Mandal',
  initialSearch = '',
  onAddToCart,
  onBulkInquiry,
  onNavigate,
  canEditInline = false,
  onInlineEdit,
  onInlineDeleteProduct,
}) => {
  const [query, setQuery] = useState(initialSearch);
  const [cropFilter, setCropFilter] = useState('All');
  const [subFilter, setSubFilter] = useState('All');
  const [addedId, setAddedId] = useState<string | null>(null);
  const [partnersExpanded, setPartnersExpanded] = useState(false);

  // Sellers Drawer State
  const [sellersModalProduct, setSellersModalProduct] = useState<AgriProduct | null>(null);
  const [orderedSellerKey, setOrderedSellerKey] = useState<string | null>(null);
  const [contactRevealedId, setContactRevealedId] = useState<string | null>(null);

  useEffect(() => {
    setCropFilter('All');
    setSubFilter('All');
    setQuery(initialSearch);
    setPartnersExpanded(false);
  }, [vertical, initialSearch]);

  const baseMeta = VERTICAL_META[vertical];
  const editableHeader = siteContent?.verticalHeaders?.[vertical];
  const meta = {
    ...baseMeta,
    title: editableHeader?.title || baseMeta.title,
    subtitle: editableHeader?.subtitle || baseMeta.subtitle,
    trustNote: editableHeader?.trustNote || baseMeta.trustNote,
  };

  const sellerStats = useMemo(
    () => getVerticalSellerStats(vertical, sellers, selectedMandal),
    [vertical, sellers, selectedMandal]
  );

  const filteredProducts = useMemo(
    () =>
      filterAgriProducts(products, {
        vertical,
        query,
        crop: cropFilter,
        subCategory: subFilter,
      }),
    [products, vertical, query, cropFilter, subFilter]
  );

  const activeOffers = useMemo<ProductSellerOffer[]>(
    () => (sellersModalProduct ? getSellerOffersForProduct(sellersModalProduct, sellers) : []),
    [sellersModalProduct, sellers]
  );

  const handleAdd = (product: AgriProduct) => {
    if (!product.inStock) return;
    onAddToCart(product);
    setAddedId(product.id);
    window.setTimeout(() => {
      setAddedId((prev) => (prev === product.id ? null : prev));
    }, 1400);
  };

  const handleOrderFromOffer = (product: AgriProduct, offer: ProductSellerOffer) => {
    if (!offer.inStock) return;
    const attributedProduct: AgriProduct = {
      ...product,
      price: offer.price,
      sellerId: offer.sellerId,
      sellerName: offer.sellerName,
      sellerVillage: offer.village,
      sellerMandal: offer.mandal,
      sellerVerified: offer.verified,
    };
    onAddToCart(attributedProduct);
    const key = `${product.id}-${offer.sellerId}`;
    setOrderedSellerKey(key);
    window.setTimeout(() => {
      setOrderedSellerKey((prev) => (prev === key ? null : prev));
    }, 1500);
  };

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-9">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header & Vertical Switcher */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-6 border-b border-[#E5E3DC]">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium text-[#2D5A43] mb-2">
              {VERTICAL_TABS.map((t, idx) => (
                <React.Fragment key={t.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(t.id)}
                    className={`cursor-pointer ${
                      t.id === vertical
                        ? 'text-[#143A28] font-bold underline underline-offset-4'
                        : 'text-[#55635B] hover:text-[#143A28]'
                    }`}
                  >
                    {t.label}
                  </button>
                  {idx < VERTICAL_TABS.length - 1 && (
                    <span className="text-[#C4C0B5]" aria-hidden="true">
                      ·
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] sm:text-[34px] font-bold text-[#143A28] tracking-[-0.02em]">
                {meta.title}
              </h1>
              {canEditInline && onInlineEdit && (
                <InlineSectionEditButton
                  label="Edit Section"
                  testId={`inline-edit-section-${vertical}`}
                  onClick={() =>
                    onInlineEdit({
                      kind: 'section',
                      section: 'verticalHeader',
                      verticalKey: vertical,
                    })
                  }
                />
              )}
            </div>
            <p className="mt-1.5 text-[15px] text-[#45534B] leading-relaxed">
              {meta.subtitle}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            {canEditInline && onInlineEdit && (
              <button
                type="button"
                data-testid={`inline-add-top-${vertical}`}
                onClick={() =>
                  onInlineEdit({ kind: 'product', item: null, defaultVertical: vertical })
                }
                className="px-3.5 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4 text-[#D99B26]" aria-hidden="true" />
                Add New Item
              </button>
            )}
            <div className="flex items-center gap-2.5 bg-white border border-[#E5E3DC] rounded-[10px] px-4 py-3 text-[12.5px] text-[#2B3A32] max-w-sm">
              <Info className="w-4 h-4 text-[#2D5A43] shrink-0" />
              <span>{meta.trustNote}</span>
            </div>
          </div>
        </div>

        {/* Dynamic Active Sellers & Verified Partners Summary Strip */}
        <section
          data-testid="vertical-sellers-summary"
          className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden"
        >
          <div className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#F2F0E8] border border-[#E5E3DC] flex items-center justify-center shrink-0">
                <Store className="w-4.5 h-4.5 text-[#143A28]" aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[14px] sm:text-[15px] font-bold text-[#143A28]">
                    {sellerStats.summaryText}
                  </p>
                  <VerifiedBadge label="Admin Verified" />
                </div>
                <p className="text-[12px] text-[#55635B] mt-0.5">
                  {sellerStats.inSelectedMandalCount > 0
                    ? `${sellerStats.inSelectedMandalCount} depot${sellerStats.inSelectedMandalCount === 1 ? '' : 's'} directly in ${selectedMandal} · Compare partner pricing on any product below.`
                    : 'Compare live stockist pricing, mandal location, and direct pickup or dispatch on every product card.'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPartnersExpanded((prev) => !prev)}
              className="px-3 py-1.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] hover:border-[#143A28] text-[12.5px] font-semibold text-[#143A28] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-[#2D5A43]" aria-hidden="true" />
              {partnersExpanded
                ? 'Hide Partner Directory'
                : `View Active Partners (${sellerStats.verifiedCount})`}
              {partnersExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {partnersExpanded && (
            <div className="px-4 sm:px-5 py-4 bg-[#FAF9F5] border-t border-[#EFECE4] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {sellerStats.matchingSellers.map((seller) => (
                <div
                  key={seller.id}
                  className="bg-white border border-[#E5E3DC] rounded-[10px] p-3.5 flex items-start gap-3"
                >
                  <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#EFECE3] border border-[#E5E3DC] shrink-0">
                    <ResilientImage
                      src={seller.photo}
                      alt={seller.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-bold text-[#143A28] truncate">
                        {seller.name}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-[#55635B]">
                      <span>{seller.businessType}</span>
                      <span>·</span>
                      <span className="truncate">
                        {seller.village}, {seller.mandal}
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <VerifiedBadge label="Verified Partner" />
                      <a
                        href={`tel:${seller.phone.replace(/\s+/g, '')}`}
                        className="text-[11.5px] font-mono font-semibold text-[#2D5A43] hover:text-[#143A28]"
                      >
                        {seller.phone}
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Filter & Search Toolbar */}
        <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4 space-y-4">
          <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-[#6B7870] absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${meta.title.toLowerCase()}, brand, or crop...`}
                aria-label={`Search ${meta.title}`}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] text-[#1A241E] focus:outline-none focus:border-[#143A28]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {meta.subFilters.map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubFilter(sub)}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold border whitespace-nowrap cursor-pointer transition-colors ${
                    subFilter === sub
                      ? 'bg-[#143A28] text-white border-[#143A28]'
                      : 'bg-[#FAF9F5] text-[#2B3A32] border-[#E5E3DC] hover:border-[#143A28]'
                  }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#EFECE4]">
            <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#6B7870] mr-1">
              Crop Filter:
            </span>
            {meta.crops.map((crop) => (
              <button
                key={crop}
                type="button"
                onClick={() => setCropFilter(crop)}
                className={`px-2.5 py-1 rounded-md text-[12.5px] font-medium cursor-pointer transition-colors ${
                  cropFilter === crop
                    ? 'bg-[#EFECE3] text-[#143A28] font-semibold'
                    : 'text-[#55635B] hover:text-[#143A28] hover:bg-[#FAF9F5]'
                }`}
              >
                {crop}
              </button>
            ))}
            <span className="ml-auto text-[12.5px] font-mono text-[#55635B] tabular-nums">
              {filteredProducts.length} product{filteredProducts.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-12 text-center space-y-2.5">
            <Package className="w-9 h-9 text-[#9AA69F] mx-auto" />
            <h2 className="text-[17px] font-bold text-[#143A28]">No matching products found</h2>
            <p className="text-[13.5px] text-[#55635B]">
              Clear your crop or keyword filter to see all verified items in this vertical.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCropFilter('All');
                setSubFilter('All');
              }}
              className="mt-2 px-4 py-2 rounded-lg border border-[#143A28] text-[#143A28] text-[13px] font-semibold cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => {
              const isAdded = addedId === product.id;
              const discountPct =
                product.mrp > product.price
                  ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
                  : 0;
              const primarySeller = resolvePrimarySellerForProduct(product, sellers);
              const sellerOffers = getSellerOffersForProduct(product, sellers);

              return (
                <article
                  key={product.id}
                  data-testid={`product-card-${product.id}`}
                  className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-48 bg-[#EFECE3] overflow-hidden border-b border-[#EFECE4]">
                      <ResilientImage
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-3 left-3 bg-white/95 border border-[#E5E3DC] px-2.5 py-1 rounded-md text-[11.5px] font-semibold text-[#143A28]">
                        {product.seedType || product.fertilizerType || product.subCategory}
                      </div>
                      {!product.inStock && (
                        <div className="absolute bottom-3 left-3 bg-[#9B2C2C] text-white px-2.5 py-1 rounded-md text-[11px] font-semibold">
                          Out of Stock
                        </div>
                      )}
                      {canEditInline && onInlineEdit && onInlineDeleteProduct && (
                        <InlineCardAdminButtons
                          itemLabel={product.name}
                          testIdPrefix={`prod-${product.id}`}
                          onEdit={() => onInlineEdit({ kind: 'product', item: product })}
                          onDelete={() => onInlineDeleteProduct(product.id)}
                        />
                      )}
                      <div className="absolute bottom-3 right-3 bg-[#143A28]/90 text-white px-2.5 py-1 rounded-md text-[11.5px] font-mono">
                        {product.packSize}
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="font-medium text-[#55635B] truncate">{product.brand}</span>
                        {product.verifiedBrand && <VerifiedBadge label="Verified Brand" />}
                      </div>

                      <h2 className="text-[16px] font-bold text-[#143A28] leading-snug">
                        {product.name}
                      </h2>

                      {/* Seller / Partner Attribution Strip */}
                      <div className="p-2.5 rounded-lg bg-[#FAF9F5] border border-[#EFECE4] space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Store className="w-3.5 h-3.5 text-[#2D5A43] shrink-0" aria-hidden="true" />
                            <span className="text-[12.5px] font-semibold text-[#143A28] truncate">
                              {primarySeller.sellerName}
                            </span>
                          </div>
                          {primarySeller.verified && <VerifiedBadge label="Verified Partner" />}
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-[#55635B]">
                          <span className="inline-flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-[#6B7870] shrink-0" aria-hidden="true" />
                            {primarySeller.village}, {primarySeller.mandal}
                          </span>
                          <button
                            type="button"
                            data-testid={`view-sellers-${product.id}`}
                            onClick={() => {
                              setContactRevealedId(null);
                              setSellersModalProduct(product);
                            }}
                            className="shrink-0 px-2 py-0.5 rounded-md border border-[#143A28]/25 bg-white hover:bg-[#143A28] hover:text-white text-[#143A28] text-[11.5px] font-semibold transition-colors cursor-pointer"
                          >
                            View Sellers ({sellerOffers.length})
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-[12.5px] text-[#45534B]">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#143A28] font-mono tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-[#D99B26] text-[#D99B26]" />
                          {product.rating.toFixed(1)}
                        </span>
                        <span className="text-[#B8B4A8]">·</span>
                        <span className="tabular-nums">{product.reviewCount} farmer reviews</span>
                        <span className="text-[#B8B4A8]">·</span>
                        <span className="truncate">{product.crops.slice(0, 2).join(', ')}</span>
                      </div>

                      <p className="text-[13px] text-[#45534B] leading-relaxed">
                        {product.summary}
                      </p>

                      {/* Vertical-Specific Technical Specs */}
                      <dl className="pt-2.5 border-t border-[#EFECE4] space-y-1.5 text-[12px]">
                        {product.germinationRate && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#6B7870]">Germination</dt>
                            <dd className="font-semibold text-[#143A28] text-right">
                              {product.germinationRate}
                            </dd>
                          </div>
                        )}
                        {product.organicCertification && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#6B7870]">Certification</dt>
                            <dd className="font-semibold text-[#2D5A43] text-right">
                              {product.organicCertification}
                            </dd>
                          </div>
                        )}
                        {product.applicationRate && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#6B7870]">Application</dt>
                            <dd className="font-medium text-[#1A241E] text-right">
                              {product.applicationRate}
                            </dd>
                          </div>
                        )}
                        {product.soilSuitability && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#6B7870]">Soil Match</dt>
                            <dd className="font-medium text-[#1A241E] text-right">
                              {product.soilSuitability}
                            </dd>
                          </div>
                        )}
                        {product.targetPest && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#6B7870]">Target Pest</dt>
                            <dd className="font-medium text-[#1A241E] text-right">
                              {product.targetPest}
                            </dd>
                          </div>
                        )}
                        {product.safetyDosage && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-[#6B7870] shrink-0">Dosage &amp; Safety</dt>
                            <dd className="font-medium text-[#2B3A32] text-right">
                              {product.safetyDosage}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  </div>

                  {/* Pricing & Actions */}
                  <div className="px-5 py-4 bg-[#FAF9F5] border-t border-[#EFECE4] space-y-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="text-[20px] font-bold font-mono text-[#143A28] tabular-nums">
                          {formatINR(product.price)}
                        </span>
                        <span className="text-[12px] text-[#55635B] ml-1.5">
                          {product.unitLabel}
                        </span>
                        {discountPct > 0 && (
                          <span className="ml-2 text-[12px] font-mono text-[#7A8780] line-through tabular-nums">
                            {formatINR(product.mrp)}
                          </span>
                        )}
                      </div>
                      <span className="text-[11.5px] font-mono text-[#2D5A43] tabular-nums">
                        Bulk {product.moqBulk}+: {formatINR(product.bulkPrice)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={!product.inStock}
                        data-testid={`add-to-cart-${product.id}`}
                        onClick={() => handleAdd(product)}
                        className={`py-2 px-3 rounded-lg text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors ${
                          !product.inStock
                            ? 'bg-[#E5E3DC] text-[#6B7870] cursor-not-allowed'
                            : isAdded
                              ? 'bg-[#2D5A43] text-white cursor-pointer'
                              : 'bg-[#143A28] hover:bg-[#2D5A43] text-white cursor-pointer'
                        }`}
                      >
                        {!product.inStock ? (
                          'Out of Stock'
                        ) : isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Added
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Add to Cart
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onBulkInquiry(product)}
                        className="py-2 px-3 rounded-lg border border-[#E5E3DC] bg-white hover:border-[#143A28] text-[#143A28] text-[13px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        Bulk Inquiry
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}

            {canEditInline && onInlineEdit && (
              <InlineAddGridCard
                title={`Add New ${VERTICAL_TABS.find((t) => t.id === vertical)?.label || 'Item'}`}
                subtitle="Upload photo, set price, seller, pack size, and publish live immediately."
                testId={`inline-add-grid-${vertical}`}
                minHeightClass="min-h-[340px]"
                onClick={() =>
                  onInlineEdit({ kind: 'product', item: null, defaultVertical: vertical })
                }
              />
            )}
          </div>
        )}
      </div>

      {/* Product Sellers & Partners Drawer Modal */}
      {sellersModalProduct && (
        <div
          className="fixed inset-0 z-50 bg-[#143A28]/45 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Verified sellers for ${sellersModalProduct.name}`}
          data-testid="product-sellers-drawer"
        >
          <div
            className="flex-1"
            onClick={() => setSellersModalProduct(null)}
            aria-hidden="true"
          />
          <div className="w-full max-w-lg bg-[#FAF9F5] h-full border-l border-[#E5E3DC] flex flex-col">
            {/* Drawer Header */}
            <div className="px-5 py-4 bg-white border-b border-[#E5E3DC] flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3] shrink-0">
                  <ResilientImage
                    src={sellersModalProduct.image}
                    alt={sellersModalProduct.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[#2D5A43]">
                    {activeOffers.length} Active Sellers &amp; Partners
                  </p>
                  <h2 className="text-[16px] font-bold text-[#143A28] truncate">
                    {sellersModalProduct.name}
                  </h2>
                  <p className="text-[12px] text-[#55635B]">
                    {sellersModalProduct.brand} · {sellersModalProduct.packSize}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSellersModalProduct(null)}
                aria-label="Close sellers drawer"
                className="p-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] hover:border-[#143A28] text-[#143A28] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Offers List */}
            <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
              {activeOffers.map((offer) => {
                const offerKey = `${sellersModalProduct.id}-${offer.sellerId}`;
                const ordered = orderedSellerKey === offerKey;
                const phoneShown = contactRevealedId === offer.sellerId;

                return (
                  <div
                    key={offer.sellerId}
                    className="bg-white border border-[#E5E3DC] rounded-[12px] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[14.5px] font-bold text-[#143A28]">
                            {offer.sellerName}
                          </h3>
                          {offer.verified && <VerifiedBadge label="Verified Partner" />}
                        </div>
                        <p className="text-[12px] text-[#55635B] flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#2D5A43] shrink-0" />
                          <span>
                            {offer.village}, {offer.mandal} · {offer.businessType}
                          </span>
                        </p>
                        <p className="text-[11.5px] text-[#2D5A43]">{offer.deliveryNote}</p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-[18px] font-bold font-mono text-[#143A28] tabular-nums">
                          {formatINR(offer.price)}
                        </p>
                        <span
                          className={`inline-block text-[11px] font-semibold mt-0.5 ${
                            offer.inStock ? 'text-[#2D5A43]' : 'text-[#9B2C2C]'
                          }`}
                        >
                          {offer.inStock ? 'In Stock' : 'Out of Stock'}
                        </span>
                      </div>
                    </div>

                    {phoneShown && (
                      <div className="px-3 py-2 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="text-[#55635B]">Direct Depot Helpline:</span>
                        <a
                          href={`tel:${offer.phone.replace(/\s+/g, '')}`}
                          className="font-mono font-bold text-[#143A28] hover:underline"
                        >
                          {offer.phone}
                        </a>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        disabled={!offer.inStock}
                        onClick={() => handleOrderFromOffer(sellersModalProduct, offer)}
                        className={`py-2 px-3 rounded-lg text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                          !offer.inStock
                            ? 'bg-[#E5E3DC] text-[#6B7870] cursor-not-allowed'
                            : ordered
                              ? 'bg-[#2D5A43] text-white cursor-pointer'
                              : 'bg-[#143A28] hover:bg-[#2D5A43] text-white cursor-pointer'
                        }`}
                      >
                        {ordered ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            Added to Cart
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-3.5 h-3.5" />
                            Order from Seller
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setContactRevealedId((prev) =>
                            prev === offer.sellerId ? null : offer.sellerId
                          )
                        }
                        className="py-2 px-3 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] hover:border-[#143A28] text-[#143A28] text-[12.5px] font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#2D5A43]" />
                        {phoneShown ? 'Hide Number' : 'Contact Seller'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="px-5 py-3.5 bg-white border-t border-[#E5E3DC] flex items-center justify-between text-[12px] text-[#55635B]">
              <span>All partners audited for genuine batch seals &amp; MRP compliance.</span>
              <button
                type="button"
                onClick={() => setSellersModalProduct(null)}
                className="font-semibold text-[#143A28] hover:underline cursor-pointer shrink-0 ml-3"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
