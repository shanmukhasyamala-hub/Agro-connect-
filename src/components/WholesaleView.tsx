import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Link2,
  Loader2,
  PackagePlus,
  Truck,
  Upload,
  Warehouse,
} from 'lucide-react';
import type {
  SiteContent,
  UserProfile,
  WholesaleOfferCategory,
  WholesaleOfferRecord,
  WholesaleQuoteRecord,
} from '../types/agro';
import type { SubmitWholesaleOfferPayload } from '../context/AppDataContext';
import { MANDALS } from '../data/seedData';
import { normalizeDisplayName } from '../utils/adminEditLogic';
import { isDataUrl, uploadImageToFirebaseStorage } from '../utils/firebaseMedia';
import { ResilientImage } from './AgroLogo';
import { InlineSectionEditButton } from './InlineAdminControls';
import type { AdminEditTarget } from './AdminEditModal';

interface WholesaleViewProps {
  quotes: WholesaleQuoteRecord[];
  wholesaleOffers: WholesaleOfferRecord[];
  siteContent: SiteContent;
  currentUser: UserProfile | null;
  selectedMandal: string;
  prefilledInterest?: string;
  focusSupplySection?: boolean;
  canEditInline?: boolean;
  onInlineEdit?: (target: AdminEditTarget) => void;
  onSubmitQuote: (payload: {
    organizationName: string;
    orgType: WholesaleQuoteRecord['orgType'];
    contactName: string;
    phone: string;
    gstNumber: string;
    mandal: string;
    categoryInterest: string;
    estimatedOrderValue: string;
    notes: string;
  }) => Promise<WholesaleQuoteRecord>;
  onSubmitWholesaleOffer: (payload: SubmitWholesaleOfferPayload) => Promise<WholesaleOfferRecord>;
}

const OFFER_CATEGORIES: WholesaleOfferCategory[] = [
  'Seeds',
  'Fertilizers',
  'Crop Protection',
  'Organic Products',
  'Equipment / Implements',
];

const DEFAULT_OFFER_PHOTOS: Record<WholesaleOfferCategory, string> = {
  Seeds: '/src/assets/images/agri_seeds_pack_1798127840222.jpg',
  Fertilizers: '/src/assets/images/agri_fertilizer_granules_1798127838277.jpg',
  'Crop Protection': '/src/assets/images/crop_protection_bottles_1798127841962.jpg',
  'Organic Products': '/src/assets/images/organic_vermicompost_neem_1798127842949.jpg',
  'Equipment / Implements': '/src/assets/images/rotavator_implements_yard_1798126547464.jpg',
};

export const WholesaleView: React.FC<WholesaleViewProps> = ({
  quotes,
  wholesaleOffers,
  siteContent,
  currentUser,
  selectedMandal,
  prefilledInterest = '',
  focusSupplySection = false,
  canEditInline = false,
  onInlineEdit,
  onSubmitQuote,
  onSubmitWholesaleOffer,
}) => {
  const wsContent = siteContent.wholesaleContent;
  const supplySectionRef = useRef<HTMLElement | null>(null);
  const offerFileInputRef = useRef<HTMLInputElement | null>(null);

  // B2B Buyer Quote Form State
  const [organizationName, setOrganizationName] = useState(currentUser?.dealershipName || '');
  const [orgType, setOrgType] = useState<WholesaleQuoteRecord['orgType']>('FPO / Cooperative');
  const [contactName, setContactName] = useState(() => normalizeDisplayName(currentUser?.name));
  const [phone, setPhone] = useState(
    currentUser?.phone && currentUser.phone !== '+91 98480 00000' ? currentUser.phone : ''
  );
  const [gstNumber, setGstNumber] = useState(currentUser?.gstNumber || '');
  const [mandal, setMandal] = useState(
    selectedMandal === 'All Mandals' ? 'Siddipet Mandal' : selectedMandal
  );
  const [categoryInterest, setCategoryInterest] = useState(
    prefilledInterest || 'Bulk Seeds & Granular Fertilizers'
  );
  const [estimatedOrderValue, setEstimatedOrderValue] = useState('₹1.5 Lakh – ₹5 Lakh');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedQuote, setSubmittedQuote] = useState<WholesaleQuoteRecord | null>(null);

  // "Supply Wholesale to Agro Connect" Supplier Offer Form State
  const [supBusinessName, setSupBusinessName] = useState(currentUser?.dealershipName || '');
  const [supContactPerson, setSupContactPerson] = useState(() =>
    normalizeDisplayName(currentUser?.name)
  );
  const [supPhone, setSupPhone] = useState(
    currentUser?.phone && currentUser.phone !== '+91 98480 00000' ? currentUser.phone : ''
  );
  const [supEmail, setSupEmail] = useState(currentUser?.email || '');
  const [supVillage, setSupVillage] = useState(currentUser?.village || '');
  const [supMandal, setSupMandal] = useState(
    selectedMandal === 'All Mandals' ? 'Siddipet Mandal' : selectedMandal
  );
  const [supCategory, setSupCategory] = useState<WholesaleOfferCategory>('Seeds');
  const [supProductName, setSupProductName] = useState('');
  const [supBulkQty, setSupBulkQty] = useState('');
  const [supPrice, setSupPrice] = useState('');
  const [supUnitLabel, setSupUnitLabel] = useState('per bag');
  const [supMoq, setSupMoq] = useState('');
  const [supPhotoUrl, setSupPhotoUrl] = useState('');
  const [supNotes, setSupNotes] = useState('');
  const [supUploading, setSupUploading] = useState(false);
  const [supUploadMsg, setSupUploadMsg] = useState<string | null>(null);
  const [supError, setSupError] = useState('');
  const [supSubmitting, setSupSubmitting] = useState(false);
  const [submittedOffer, setSubmittedOffer] = useState<WholesaleOfferRecord | null>(null);

  useEffect(() => {
    if (prefilledInterest) {
      setCategoryInterest(prefilledInterest);
    }
  }, [prefilledInterest]);

  useEffect(() => {
    if (focusSupplySection && supplySectionRef.current) {
      supplySectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [focusSupplySection]);

  useEffect(() => {
    if (!currentUser) return;
    const clean = normalizeDisplayName(currentUser.name);
    if (clean) {
      setContactName((prev) => (prev.trim() ? prev : clean));
      setSupContactPerson((prev) => (prev.trim() ? prev : clean));
    }
    if (currentUser.email) {
      setSupEmail((prev) => (prev.trim() ? prev : currentUser.email || ''));
    }
    if (currentUser.phone && currentUser.phone !== '+91 98480 00000') {
      setPhone((prev) => (prev.trim() ? prev : currentUser.phone));
      setSupPhone((prev) => (prev.trim() ? prev : currentUser.phone));
    }
  }, [currentUser]);

  const handleSubmitQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!organizationName.trim() || !contactName.trim() || phone.replace(/\D/g, '').length < 10) {
      setError('Enter organization name, contact person, and a valid 10-digit phone number.');
      return;
    }
    setSubmitting(true);
    try {
      const record = await onSubmitQuote({
        organizationName: organizationName.trim(),
        orgType,
        contactName: contactName.trim(),
        phone: phone.trim(),
        gstNumber: gstNumber.trim(),
        mandal,
        categoryInterest: categoryInterest.trim(),
        estimatedOrderValue,
        notes: notes.trim(),
      });
      setSubmittedQuote(record);
      setNotes('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not submit wholesale quote request. Please retry.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleOfferPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setSupError('');
    setSupUploadMsg(null);
    setSupUploading(true);
    try {
      const url = await uploadImageToFirebaseStorage(file, 'wholesale-offers');
      setSupPhotoUrl(url);
      setSupUploadMsg(`Uploaded "${file.name}" to Firebase Storage.`);
    } catch (err) {
      setSupError(
        err instanceof Error
          ? err.message
          : 'Photo upload failed. Paste a direct HTTPS image URL instead.'
      );
    } finally {
      setSupUploading(false);
    }
  };

  const handleSubmitOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSupError('');

    if (
      !supBusinessName.trim() ||
      !supContactPerson.trim() ||
      supPhone.replace(/\D/g, '').length < 10
    ) {
      setSupError('Enter your business/FPO/farm name, contact person, and a 10-digit phone number.');
      return;
    }
    if (!supProductName.trim() || !supBulkQty.trim() || Number(supPrice) <= 0) {
      setSupError('Enter product name, available bulk quantity, and wholesale price offered (₹).');
      return;
    }
    if (isDataUrl(supPhotoUrl)) {
      setSupError('Upload the photo to Firebase Storage or paste a direct HTTPS image URL.');
      return;
    }

    setSupSubmitting(true);
    try {
      const created = await onSubmitWholesaleOffer({
        businessName: supBusinessName.trim(),
        contactPerson: supContactPerson.trim(),
        phone: supPhone.trim(),
        email: supEmail.trim(),
        village: supVillage.trim() || 'Siddipet',
        mandal: supMandal,
        category: supCategory,
        productName: supProductName.trim(),
        availableBulkQty: supBulkQty.trim(),
        wholesalePrice: Number(supPrice),
        unitLabel: supUnitLabel.trim() || 'per bag',
        moq: supMoq.trim() || '10 units',
        photoUrl: supPhotoUrl.trim() || DEFAULT_OFFER_PHOTOS[supCategory],
        notes: supNotes.trim(),
      });
      setSubmittedOffer(created);
      setSupProductName('');
      setSupBulkQty('');
      setSupPrice('');
      setSupMoq('');
      setSupPhotoUrl('');
      setSupUploadMsg(null);
      setSupNotes('');
    } catch (err) {
      setSupError(
        err instanceof Error
          ? err.message
          : 'Could not submit wholesale supply offer right now. Please try again.'
      );
    } finally {
      setSupSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-9">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-8 border-b border-[#E5E3DC]">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#2D5A43]">
                {wsContent.eyebrow}
              </span>
              {canEditInline && onInlineEdit && (
                <InlineSectionEditButton
                  label="Edit Wholesale & Tiers"
                  testId="inline-edit-wholesale-section"
                  onClick={() => onInlineEdit({ kind: 'section', section: 'wholesaleContent' })}
                />
              )}
            </div>
            <h1 className="text-[30px] sm:text-[38px] font-bold text-[#143A28] tracking-[-0.025em] leading-[1.15]">
              {wsContent.headline}
            </h1>
            <p className="text-[15.5px] text-[#45534B] leading-relaxed max-w-2xl">
              {wsContent.subtext}
            </p>

            {/* Quick Two-Way Action Jump Buttons */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={() =>
                  supplySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                data-testid="jump-to-supply-wholesale-btn"
                className="px-4 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <PackagePlus className="w-4 h-4 text-[#D99B26]" />
                Supply Wholesale to Agro Connect
              </button>
              <a
                href="#buy-wholesale-quote"
                className="px-4 py-2.5 rounded-lg border border-[#143A28] text-[#143A28] hover:bg-white text-[13.5px] font-semibold inline-flex items-center gap-1.5"
              >
                Buy Bulk for Shop / FPO
                <ArrowDown className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 max-w-xl">
              {wsContent.highlights.map((h, idx) => (
                <div
                  key={`${h.title}-${idx}`}
                  className="bg-white border border-[#E5E3DC] rounded-[10px] p-3.5"
                >
                  <span className="block font-mono text-[17px] font-bold text-[#143A28] tabular-nums">
                    {h.title}
                  </span>
                  <span className="text-[12px] text-[#55635B]">{h.subtitle}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-[12px] overflow-hidden border border-[#E5E3DC] bg-white h-72 sm:h-80">
              <ResilientImage
                src={wsContent.warehousePhoto}
                alt="Agro Connect wholesale distribution warehouse"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* SELL TO AGRO CONNECT — WHOLESALE SUPPLIER WORKFLOW */}
        <section
          id="wholesale-supply-section"
          ref={supplySectionRef}
          data-testid="wholesale-supply-section"
          className="scroll-mt-24 lg:scroll-mt-32 bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden"
        >
          <div className="px-6 sm:px-8 py-6 bg-[#143A28] text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="max-w-3xl space-y-1.5">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#D99B26]">
                Sell Directly to Agro Connect · Direct Procurement Desk
              </p>
              <h2 className="text-[22px] sm:text-[26px] font-bold tracking-[-0.02em]">
                Supply Wholesale to Agro Connect
              </h2>
              <p className="text-[14px] text-[#DCE6E0] leading-relaxed">
                Manufacturers, distributors, FPOs, and bulk farmers can sell products directly to Agro Connect. We verify, stock, and sell them to farmers across all mandals.
              </p>
            </div>
            <div className="text-[12.5px] bg-white/10 border border-white/15 rounded-lg px-4 py-3 shrink-0 space-y-0.5">
              <p className="font-semibold text-white">Direct Catalog Publication</p>
              <p className="text-[#DCE6E0]">Admin reviews &amp; publishes approved lots live</p>
            </div>
          </div>

          <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8">
              {submittedOffer ? (
                <div
                  className="py-8 text-center space-y-3.5 border border-[#E5E3DC] rounded-[12px] bg-[#FAF9F5] p-6"
                  data-testid="wholesale-offer-confirmed"
                >
                  <CheckCircle2 className="w-11 h-11 text-[#143A28] mx-auto" />
                  <h3 className="text-[19px] font-bold text-[#143A28]">
                    Wholesale Supply Offer Submitted
                  </h3>
                  <p className="text-[13.5px] text-[#45534B] max-w-lg mx-auto">
                    Offer <strong className="font-mono">{submittedOffer.id}</strong> for{' '}
                    <strong>{submittedOffer.productName}</strong> ({submittedOffer.availableBulkQty}{' '}
                    at ₹{submittedOffer.wholesalePrice.toLocaleString('en-IN')}{' '}
                    {submittedOffer.unitLabel}) has been logged for Agro Connect procurement review.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedOffer(null)}
                    className="px-4 py-2 rounded-lg border border-[#143A28] text-[#143A28] text-[13px] font-semibold cursor-pointer"
                  >
                    Submit Another Wholesale Supply Offer
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitOffer}
                  className="space-y-4"
                  data-testid="wholesale-supply-form"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="sup-biz"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Business / FPO / Farm Name *
                      </label>
                      <input
                        id="sup-biz"
                        type="text"
                        required
                        value={supBusinessName}
                        onChange={(e) => setSupBusinessName(e.target.value)}
                        placeholder="e.g. Telangana Rythu Seed Producers FPO"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sup-contact"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Contact Person *
                      </label>
                      <input
                        id="sup-contact"
                        type="text"
                        required
                        value={supContactPerson}
                        onChange={(e) => setSupContactPerson(e.target.value)}
                        placeholder="Full name"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sup-phone"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Phone / WhatsApp *
                      </label>
                      <input
                        id="sup-phone"
                        type="tel"
                        required
                        value={supPhone}
                        onChange={(e) => setSupPhone(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13.5px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sup-email"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Email Address
                      </label>
                      <input
                        id="sup-email"
                        type="email"
                        value={supEmail}
                        onChange={(e) => setSupEmail(e.target.value)}
                        placeholder="supplier@example.com"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sup-village"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Village / Town *
                      </label>
                      <input
                        id="sup-village"
                        type="text"
                        required
                        value={supVillage}
                        onChange={(e) => setSupVillage(e.target.value)}
                        placeholder="e.g. Chinnakodur"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sup-mandal"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Mandal / District *
                      </label>
                      <select
                        id="sup-mandal"
                        value={supMandal}
                        onChange={(e) => setSupMandal(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                      >
                        {MANDALS.map((m) => (
                          <option key={m.id} value={m.name}>
                            {m.name} ({m.district})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="sup-category"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Product Category *
                      </label>
                      <select
                        id="sup-category"
                        value={supCategory}
                        onChange={(e) => setSupCategory(e.target.value as WholesaleOfferCategory)}
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                      >
                        {OFFER_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="sup-product"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Product Name *
                      </label>
                      <input
                        id="sup-product"
                        type="text"
                        required
                        value={supProductName}
                        onChange={(e) => setSupProductName(e.target.value)}
                        placeholder="e.g. Certified RNR 15048 Paddy Seed (25 kg)"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="sup-qty"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Available Bulk Quantity *
                      </label>
                      <input
                        id="sup-qty"
                        type="text"
                        required
                        value={supBulkQty}
                        onChange={(e) => setSupBulkQty(e.target.value)}
                        placeholder="e.g. 400 bags / 10 metric tons"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label
                          htmlFor="sup-price"
                          className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                        >
                          Wholesale Price (₹) *
                        </label>
                        <input
                          id="sup-price"
                          type="number"
                          min={1}
                          required
                          value={supPrice}
                          onChange={(e) => setSupPrice(e.target.value)}
                          placeholder="e.g. 920"
                          className="w-full px-3 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13.5px]"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="sup-unit"
                          className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                        >
                          Unit
                        </label>
                        <input
                          id="sup-unit"
                          type="text"
                          value={supUnitLabel}
                          onChange={(e) => setSupUnitLabel(e.target.value)}
                          placeholder="per bag / ton"
                          className="w-full px-3 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor="sup-moq"
                        className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                      >
                        Minimum Order Quantity (MOQ)
                      </label>
                      <input
                        id="sup-moq"
                        type="text"
                        value={supMoq}
                        onChange={(e) => setSupMoq(e.target.value)}
                        placeholder="e.g. 25 bags or 1 ton"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                      />
                    </div>
                  </div>

                  {/* Product Photo Upload (Firebase Storage + HTTPS URL) */}
                  <div className="p-4 rounded-[10px] bg-[#FAF9F5] border border-[#E5E3DC] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-[#143A28]">
                        Product Photo (Optional — uploaded to Firebase Storage)
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          ref={offerFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleOfferPhotoUpload(e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={supUploading}
                          onClick={() => offerFileInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                        >
                          {supUploading ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          {supUploading ? 'Uploading...' : 'Upload Photo'}
                        </button>
                      </div>
                    </div>

                    {supUploadMsg && (
                      <p className="text-[12px] font-medium text-[#2D5A43]">{supUploadMsg}</p>
                    )}

                    <div className="flex flex-col sm:flex-row items-start gap-3">
                      <div className="flex-1 w-full relative">
                        <Link2 className="w-3.5 h-3.5 text-[#6B7870] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={supPhotoUrl}
                          onChange={(e) => setSupPhotoUrl(e.target.value)}
                          placeholder="Or paste HTTPS image URL (leave blank for category default)"
                          className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[12.5px]"
                        />
                      </div>
                      {supPhotoUrl && (
                        <div className="w-16 h-12 rounded-lg overflow-hidden border border-[#E5E3DC] shrink-0 bg-white">
                          <ResilientImage
                            src={supPhotoUrl}
                            alt="Supplier product preview"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="sup-notes"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Quality Certifications, Batch Details &amp; Dispatch Notes
                    </label>
                    <textarea
                      id="sup-notes"
                      rows={3}
                      value={supNotes}
                      onChange={(e) => setSupNotes(e.target.value)}
                      placeholder="Share germination %, FCO/NPOP certification, expiry date, or transport readiness..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>

                  {supError && (
                    <div
                      role="alert"
                      className="text-[12.5px] text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-3 py-2 flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{supError}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={supSubmitting || supUploading}
                    data-testid="wholesale-supply-submit-btn"
                    className="px-6 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {supSubmitting ? 'Submitting Offer...' : 'Submit Wholesale Supply Offer'}
                  </button>
                </form>
              )}
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="p-5 rounded-[12px] bg-[#FAF9F5] border border-[#E5E3DC] space-y-3">
                <h3 className="text-[15.5px] font-bold text-[#143A28]">
                  How Direct Supply Works
                </h3>
                <ol className="space-y-2.5 text-[13px] text-[#45534B] list-decimal list-inside">
                  <li>
                    <strong className="text-[#143A28]">Submit your wholesale lot</strong> with bulk
                    quantity, offered price, and batch notes.
                  </li>
                  <li>
                    <strong className="text-[#143A28]">Agro Connect verifies quality</strong> and
                    approves your listing in the Operations Desk.
                  </li>
                  <li>
                    <strong className="text-[#143A28]">Published live across mandals</strong> so
                    farmers can order directly while we manage last-mile fulfillment.
                  </li>
                </ol>
              </div>

              {wholesaleOffers.length > 0 && (
                <div className="p-5 rounded-[12px] bg-white border border-[#E5E3DC] space-y-3">
                  <p className="text-[13.5px] font-bold text-[#143A28]">
                    Recent Supplier Offers ({wholesaleOffers.length})
                  </p>
                  <div className="divide-y divide-[#EFECE4]">
                    {wholesaleOffers.slice(0, 3).map((offer) => (
                      <div key={offer.id} className="py-2.5 first:pt-0 last:pb-0 text-[12.5px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#143A28] truncate">
                            {offer.productName}
                          </span>
                          <span className="text-[11px] font-semibold uppercase text-[#2D5A43] shrink-0">
                            {offer.status}
                          </span>
                        </div>
                        <p className="text-[#55635B] truncate">
                          {offer.businessName} · ₹{offer.wholesalePrice.toLocaleString('en-IN')}{' '}
                          {offer.unitLabel}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Pricing & MOQ Tiers Matrix */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-[22px] font-bold text-[#143A28] tracking-[-0.015em]">
                Transparent B2B Volume Tiers &amp; Credit Terms
              </h2>
              <p className="text-[13.5px] text-[#55635B]">
                GST-invoiced supply with batch traceability certificates included on every dispatch.
              </p>
            </div>
            {canEditInline && onInlineEdit && (
              <InlineSectionEditButton
                label="Edit Tiers"
                testId="inline-edit-wholesale-tiers"
                onClick={() => onInlineEdit({ kind: 'section', section: 'wholesaleContent' })}
              />
            )}
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold uppercase tracking-[0.06em] text-[#55635B]">
                  <th className="py-3.5 px-5">Partner Tier</th>
                  <th className="py-3.5 px-5">Minimum Order (MOQ)</th>
                  <th className="py-3.5 px-5">Wholesale Margin</th>
                  <th className="py-3.5 px-5">Billing &amp; Credit</th>
                  <th className="py-3.5 px-5">Logistics Coverage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] text-[13.5px]">
                {wsContent.tiers.map((row, idx) => (
                  <tr key={`${row.tier}-${idx}`} className="hover:bg-[#FAF9F5]/60">
                    <td className="py-4 px-5 font-bold text-[#143A28]">{row.tier}</td>
                    <td className="py-4 px-5 font-mono text-[#1A241E] tabular-nums">{row.moq}</td>
                    <td className="py-4 px-5 font-mono font-semibold text-[#2D5A43] tabular-nums">
                      {row.discount}
                    </td>
                    <td className="py-4 px-5 text-[#45534B]">{row.credit}</td>
                    <td className="py-4 px-5 text-[#45534B]">{row.logistics}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Request Wholesale Quote Form (B2B Buying) + Distribution Network Details */}
        <section
          id="buy-wholesale-quote"
          className="scroll-mt-24 lg:scroll-mt-32 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-7 bg-white border border-[#E5E3DC] rounded-[12px] p-6 sm:p-7">
            <div className="mb-5">
              <h2 className="text-[20px] font-bold text-[#143A28]">
                Buy Bulk — Request a Wholesale Quote
              </h2>
              <p className="text-[13.5px] text-[#55635B] mt-0.5">
                Our Telangana B2B desk responds with current stock sheets and landed freight rates within 4 business hours.
              </p>
            </div>

            {submittedQuote ? (
              <div className="py-8 text-center space-y-3.5" data-testid="wholesale-quote-confirmed">
                <CheckCircle2 className="w-11 h-11 text-[#143A28] mx-auto" />
                <h3 className="text-[19px] font-bold text-[#143A28]">
                  Wholesale Quote Request Logged
                </h3>
                <p className="text-[13.5px] text-[#45534B] max-w-md mx-auto">
                  Reference <strong className="font-mono">{submittedQuote.id}</strong> for{' '}
                  <strong>{submittedQuote.organizationName}</strong> ({submittedQuote.categoryInterest})
                  is now <strong>{submittedQuote.status}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedQuote(null)}
                  className="px-4 py-2 rounded-lg border border-[#143A28] text-[#143A28] text-[13px] font-semibold cursor-pointer"
                >
                  Submit Another Bulk Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitQuote} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="ws-org"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      FPO / Shop / Estate Name
                    </label>
                    <input
                      id="ws-org"
                      type="text"
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="e.g. Siddipet Rythu Producer Co."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ws-type"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Organization Type
                    </label>
                    <select
                      id="ws-type"
                      value={orgType}
                      onChange={(e) =>
                        setOrgType(e.target.value as WholesaleQuoteRecord['orgType'])
                      }
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    >
                      <option value="FPO / Cooperative">FPO / Cooperative</option>
                      <option value="Agri Input Shop">Agri Input Shop</option>
                      <option value="Large Estate / Farm">Large Estate / Farm</option>
                      <option value="District Distributor">District Distributor</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ws-contact"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Contact Person
                    </label>
                    <input
                      id="ws-contact"
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g. Srinivas Goud"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ws-phone"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Mobile Number
                    </label>
                    <input
                      id="ws-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="98480 55412"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ws-gst"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      GSTIN (optional for FPOs in progress)
                    </label>
                    <input
                      id="ws-gst"
                      type="text"
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value)}
                      placeholder="36AAACA4521K1Z5"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13.5px] uppercase"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ws-mandal"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Delivery Mandal / District
                    </label>
                    <select
                      id="ws-mandal"
                      value={mandal}
                      onChange={(e) => setMandal(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    >
                      {MANDALS.map((m) => (
                        <option key={m.id} value={m.name}>
                          {m.name} ({m.district})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="ws-cat"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Products / Category Needed
                    </label>
                    <input
                      id="ws-cat"
                      type="text"
                      value={categoryInterest}
                      onChange={(e) => setCategoryInterest(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="ws-val"
                      className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                    >
                      Estimated Order Value
                    </label>
                    <select
                      id="ws-val"
                      value={estimatedOrderValue}
                      onChange={(e) => setEstimatedOrderValue(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    >
                      <option value="₹50,000 – ₹1.5 Lakh">₹50,000 – ₹1.5 Lakh</option>
                      <option value="₹1.5 Lakh – ₹5 Lakh">₹1.5 Lakh – ₹5 Lakh</option>
                      <option value="₹5 Lakh – ₹15 Lakh">₹5 Lakh – ₹15 Lakh</option>
                      <option value="₹15 Lakh+ Seasonal Contract">
                        ₹15 Lakh+ Seasonal Contract
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="ws-notes"
                    className="block text-[12.5px] font-semibold text-[#143A28] mb-1"
                  >
                    Quantity &amp; Delivery Window Notes
                  </label>
                  <textarea
                    id="ws-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Mention pack counts, preferred brands, or seasonal delivery dates..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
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

                <button
                  type="submit"
                  disabled={submitting}
                  data-testid="wholesale-submit-btn"
                  className="px-6 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting Request...' : 'Request Wholesale Quote'}
                </button>
              </form>
            )}
          </div>

          {/* Right: Coverage & Recent B2B Quotes */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-6 space-y-4">
              <h3 className="text-[16px] font-bold text-[#143A28]">
                Regional Fulfillment Infrastructure
              </h3>
              <ul className="space-y-3.5 text-[13.5px] text-[#45534B]">
                <li className="flex items-start gap-3">
                  <Warehouse className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#143A28]">Climate-monitored seed godowns</strong> in
                    Siddipet, Gajwel, Warangal &amp; Karimnagar protecting germination vitality.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <FileSpreadsheet className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#143A28]">Compliant GST &amp; FCO invoicing</strong>{' '}
                    ready for FPO audits, cooperative subsidies, and district agriculture records.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Truck className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#143A28]">Scheduled village milk-run trucks</strong>{' '}
                    consolidating multi-brand seed, fertilizer, and implement orders.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <Building2 className="w-4.5 h-4.5 text-[#2D5A43] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#143A28]">Dedicated Mandal Account Desk</strong> for
                    seasonal Kharif &amp; Rabi pre-booking locks.
                  </span>
                </li>
              </ul>
            </div>

            {quotes.length > 0 && (
              <div className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
                <div className="px-5 py-3.5 bg-[#FAF9F5] border-b border-[#E5E3DC] text-[13.5px] font-bold text-[#143A28]">
                  Recent Wholesale Quote Requests ({quotes.length})
                </div>
                <div className="divide-y divide-[#EFECE4]">
                  {quotes.slice(0, 4).map((q) => (
                    <div key={q.id} className="p-4 text-[12.5px] space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#143A28]">{q.organizationName}</span>
                        <span className="font-mono text-[11.5px] text-[#2D5A43]">{q.id}</span>
                      </div>
                      <p className="text-[#55635B]">
                        {q.categoryInterest} · {q.estimatedOrderValue}
                      </p>
                      <p className="text-[11.5px] text-[#6B7870]">
                        {q.mandal} · {q.status}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
