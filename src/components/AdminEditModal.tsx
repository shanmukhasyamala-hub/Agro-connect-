import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Image as ImageIcon,
  Link2,
  Loader2,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AboutStatItem,
  AgriProduct,
  AgriProductVertical,
  AvailabilityStatus,
  EditableVerticalKey,
  EquipmentItem,
  FarmerServiceItem,
  MachineryCategory,
  SellerPartner,
  SellerVertical,
  SiteContent,
  TrustStatItem,
  WholesaleTierItem,
} from '../types/agro';
import { MANDALS } from '../data/seedData';
import { isDataUrl, uploadImageToFirebaseStorage } from '../utils/firebaseMedia';
import { ResilientImage } from './AgroLogo';

export type AdminEditTarget =
  | { kind: 'product'; item: AgriProduct | null; defaultVertical?: AgriProductVertical }
  | { kind: 'equipment'; item: EquipmentItem | null; defaultMode?: 'rent' | 'buy' }
  | { kind: 'service'; item: FarmerServiceItem | null }
  | { kind: 'seller'; item: SellerPartner | null }
  | { kind: 'section'; section: 'homeHero' }
  | { kind: 'section'; section: 'homeBanner' }
  | { kind: 'section'; section: 'verticalHeader'; verticalKey: EditableVerticalKey }
  | { kind: 'section'; section: 'contactInfo' }
  | { kind: 'section'; section: 'aboutContent' }
  | { kind: 'section'; section: 'wholesaleContent' };

interface AdminEditModalProps {
  target: AdminEditTarget | null;
  sellers: SellerPartner[];
  siteContent?: SiteContent;
  onClose: () => void;
  onSaveProduct: (item: AgriProduct | null, data: Partial<AgriProduct>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onSaveEquipment: (item: EquipmentItem | null, data: Partial<EquipmentItem>) => Promise<void>;
  onDeleteEquipment: (id: string) => Promise<void>;
  onSaveService?: (item: FarmerServiceItem | null, data: Partial<FarmerServiceItem>) => Promise<void>;
  onDeleteService?: (id: string) => Promise<void>;
  onSaveSeller: (item: SellerPartner | null, data: Partial<SellerPartner>) => Promise<void>;
  onDeleteSeller: (id: string) => Promise<void>;
  onSaveSiteContent?: (patch: Partial<SiteContent>) => Promise<void>;
}

const DEFAULT_IMAGES: Record<string, string> = {
  seeds: '/src/assets/images/agri_seeds_pack_1798127840222.jpg',
  fertilizers: '/src/assets/images/agri_fertilizer_granules_1798127838277.jpg',
  'crop-protection': '/src/assets/images/crop_protection_bottles_1798127841962.jpg',
  organic: '/src/assets/images/organic_vermicompost_neem_1798127842949.jpg',
  equipment: '/src/assets/images/mahindra_red_tractor_1798126544845.jpg',
  service: '/src/assets/images/farmer_drone_soil_service_1798127843955.jpg',
  wholesale: '/src/assets/images/wholesale_agri_warehouse_1798127843637.jpg',
  hero: '/src/assets/images/hero_tractor_field_1798126543931.jpg',
};

const QUICK_PRESET_PHOTOS = [
  { label: 'Hero Field', src: '/src/assets/images/hero_tractor_field_1798126543931.jpg' },
  { label: 'Seeds', src: '/src/assets/images/agri_seeds_pack_1798127840222.jpg' },
  { label: 'Fertilizer', src: '/src/assets/images/agri_fertilizer_granules_1798127838277.jpg' },
  { label: 'Crop Care', src: '/src/assets/images/crop_protection_bottles_1798127841962.jpg' },
  { label: 'Organic', src: '/src/assets/images/organic_vermicompost_neem_1798127842949.jpg' },
  { label: 'Drone Service', src: '/src/assets/images/farmer_drone_soil_service_1798127843955.jpg' },
  { label: 'Warehouse', src: '/src/assets/images/wholesale_agri_warehouse_1798127843637.jpg' },
  { label: 'Red Tractor', src: '/src/assets/images/mahindra_red_tractor_1798126544845.jpg' },
  { label: 'Blue Tractor', src: '/src/assets/images/swaraj_blue_tractor_1798126545483.jpg' },
  { label: 'Green Tractor', src: '/src/assets/images/green_rowcrop_tractor_1798126545996.jpg' },
  { label: 'Rotavator', src: '/src/assets/images/rotavator_implements_yard_1798126547464.jpg' },
];

const ALL_SELLER_VERTICALS: { id: SellerVertical; label: string }[] = [
  { id: 'seeds', label: 'Seeds' },
  { id: 'fertilizers', label: 'Fertilizers' },
  { id: 'crop-protection', label: 'Crop Protection' },
  { id: 'organic', label: 'Organic Products' },
  { id: 'equipment', label: 'Equipment' },
];

const SERVICE_CATEGORY_OPTIONS: FarmerServiceItem['category'][] = [
  'Drone Spraying',
  'Soil Testing',
  'Agronomy Advisory',
  'Farm Labor',
  'Transport & Logistics',
];

export const AdminEditModal: React.FC<AdminEditModalProps> = ({
  target,
  sellers,
  siteContent,
  onClose,
  onSaveProduct,
  onDeleteProduct,
  onSaveEquipment,
  onDeleteEquipment,
  onSaveService,
  onDeleteService,
  onSaveSeller,
  onDeleteSeller,
  onSaveSiteContent,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const secondaryFileInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Shared Primary & Secondary Photo State
  const [photoUrl, setPhotoUrl] = useState('');
  const [secondaryPhotoUrl, setSecondaryPhotoUrl] = useState('');

  // Product Fields
  const [pName, setPName] = useState('');
  const [pVertical, setPVertical] = useState<AgriProductVertical>('seeds');
  const [pBrand, setPBrand] = useState('');
  const [pSellerId, setPSellerId] = useState('');
  const [pSellerName, setPSellerName] = useState('');
  const [pVillage, setPVillage] = useState('Chinnakodur');
  const [pMandal, setPMandal] = useState('Siddipet Mandal');
  const [pPrice, setPPrice] = useState('650');
  const [pMrp, setPMrp] = useState('740');
  const [pBulkPrice, setPBulkPrice] = useState('590');
  const [pMoqBulk, setPMoqBulk] = useState('15');
  const [pPackSize, setPPackSize] = useState('5 kg Bag');
  const [pUnitLabel, setPUnitLabel] = useState('per bag');
  const [pSubCategory, setPSubCategory] = useState('Certified');
  const [pRating, setPRating] = useState('4.8');
  const [pReviewCount, setPReviewCount] = useState('48');
  const [pInStock, setPInStock] = useState(true);
  const [pVerifiedBrand, setPVerifiedBrand] = useState(true);
  const [pCrops, setPCrops] = useState('Paddy, Cotton');
  const [pSummary, setPSummary] = useState('');
  const [pSpecField, setPSpecField] = useState('');
  const [pDosageField, setPDosageField] = useState('');

  // Equipment Fields
  const [eTitle, setETitle] = useState('');
  const [eBrand, setEBrand] = useState('');
  const [eMode, setEMode] = useState<'rent' | 'buy'>('rent');
  const [eCategory, setECategory] = useState<MachineryCategory>('Utility Tractors');
  const [eHp, setEHp] = useState('47');
  const [eYear, setEYear] = useState('2024');
  const [eOwnerName, setEOwnerName] = useState('');
  const [eOwnerPhone, setEOwnerPhone] = useState('');
  const [eVillage, setEVillage] = useState('Chinnakodur');
  const [eMandal, setEMandal] = useState('Siddipet Mandal');
  const [eHourlyRate, setEHourlyRate] = useState('450');
  const [eDailyRate, setEDailyRate] = useState('1300');
  const [eAcreRate, setEAcreRate] = useState('750');
  const [eSalePrice, setESalePrice] = useState('680000');
  const [eAvailability, setEAvailability] = useState<AvailabilityStatus>('Available Today');
  const [eRating, setERating] = useState('4.9');
  const [eCompletedRentals, setECompletedRentals] = useState('42');
  const [eVerified, setEVerified] = useState(true);
  const [eCrops, setECrops] = useState('Paddy, Cotton, Maize');
  const [eImplements, setEImplements] = useState('Rotavator (6 ft), 9-Tyne Cultivator');
  const [eDescription, setEDescription] = useState('');

  // Farmer Service Fields
  const [fsTitle, setFsTitle] = useState('');
  const [fsCategory, setFsCategory] = useState<FarmerServiceItem['category']>('Drone Spraying');
  const [fsRateLabel, setFsRateLabel] = useState('₹450 / acre');
  const [fsBaseRate, setFsBaseRate] = useState('450');
  const [fsUnit, setFsUnit] = useState('acre');
  const [fsTurnaround, setFsTurnaround] = useState('Within 24 hours');
  const [fsMandals, setFsMandals] = useState('Siddipet, Gajwel & Warangal');
  const [fsProviderName, setFsProviderName] = useState('');
  const [fsProviderPhone, setFsProviderPhone] = useState('');
  const [fsVerified, setFsVerified] = useState(true);
  const [fsDescription, setFsDescription] = useState('');
  const [fsHighlights, setFsHighlights] = useState('Verified local team, Fixed transparent pricing');

  // Seller Fields
  const [sName, setSName] = useState('');
  const [sType, setSType] = useState<SellerPartner['businessType']>('Authorized Dealer');
  const [sVillage, setSVillage] = useState('Chinnakodur');
  const [sMandal, setSMandal] = useState('Siddipet Mandal');
  const [sDistrict, setSDistrict] = useState('Siddipet');
  const [sPhone, setSPhone] = useState('');
  const [sGst, setSGst] = useState('');
  const [sStatus, setSStatus] = useState<SellerPartner['status']>('approved');
  const [sVerified, setSVerified] = useState(true);
  const [sVerticals, setSVerticals] = useState<SellerVertical[]>(['seeds', 'fertilizers']);
  const [sDescription, setSDescription] = useState('');

  // Section Fields (Hero, Banner, Vertical Header)
  const [secEyebrow, setSecEyebrow] = useState('');
  const [secHeadline, setSecHeadline] = useState('');
  const [secSubtext, setSecSubtext] = useState('');
  const [secSubtext2, setSecSubtext2] = useState('');
  const [secTrustNote, setSecTrustNote] = useState('');
  const [secTrustStats, setSecTrustStats] = useState<TrustStatItem[]>([]);

  // Contact Info Fields
  const [cTopBarHelpline, setCTopBarHelpline] = useState('');
  const [cHelplinePhone, setCHelplinePhone] = useState('');
  const [cHelplineCaption, setCHelplineCaption] = useState('');
  const [cWhatsapp, setCWhatsapp] = useState('');
  const [cWhatsappCaption, setCWhatsappCaption] = useState('');
  const [cEmail, setCEmail] = useState('');
  const [cEmailCaption, setCEmailCaption] = useState('');
  const [cHours, setCHours] = useState('');
  const [cOfficeName, setCOfficeName] = useState('');
  const [cAddr1, setCAddr1] = useState('');
  const [cAddr2, setCAddr2] = useState('');

  // About Us Fields
  const [abStats, setAbStats] = useState<AboutStatItem[]>([]);
  const [abOpsTitle, setAbOpsTitle] = useState('');
  const [abOpsSubtitle, setAbOpsSubtitle] = useState('');

  // Wholesale Fields
  const [wsHighlights, setWsHighlights] = useState<{ title: string; subtitle: string }[]>([]);
  const [wsTiers, setWsTiers] = useState<WholesaleTierItem[]>([]);

  useEffect(() => {
    if (!target) return;
    setConfirmDelete(false);
    setUploadNote(null);
    setUploadError(null);
    setSubmitError(null);

    if (target.kind === 'product') {
      const p = target.item;
      const vert = p?.vertical || target.defaultVertical || 'seeds';
      setPVertical(vert);
      setPhotoUrl(p?.image || DEFAULT_IMAGES[vert]);
      setPName(p?.name || '');
      setPBrand(p?.brand || '');
      setPSellerId(p?.sellerId || '');
      setPSellerName(p?.sellerName || '');
      setPVillage(p?.sellerVillage || 'Chinnakodur');
      setPMandal(p?.sellerMandal || 'Siddipet Mandal');
      setPPrice(String(p?.price ?? 650));
      setPMrp(String(p?.mrp ?? 740));
      setPBulkPrice(String(p?.bulkPrice ?? 590));
      setPMoqBulk(String(p?.moqBulk ?? 15));
      setPPackSize(p?.packSize || '5 kg Bag');
      setPUnitLabel(p?.unitLabel || 'per bag');
      setPSubCategory(p?.seedType || p?.fertilizerType || p?.subCategory || 'Certified');
      setPRating(String(p?.rating ?? 4.8));
      setPReviewCount(String(p?.reviewCount ?? 48));
      setPInStock(p ? p.inStock : true);
      setPVerifiedBrand(p ? p.verifiedBrand : true);
      setPCrops(p ? p.crops.join(', ') : 'Paddy, Cotton');
      setPSummary(p?.summary || '');
      setPSpecField(
        p?.germinationRate || p?.organicCertification || p?.soilSuitability || p?.targetPest || ''
      );
      setPDosageField(p?.safetyDosage || p?.applicationRate || '');
    } else if (target.kind === 'equipment') {
      const e = target.item;
      const mode = e?.mode || target.defaultMode || 'rent';
      setPhotoUrl(e?.images?.[0] || DEFAULT_IMAGES.equipment);
      setETitle(e?.title || '');
      setEBrand(e?.brand || '');
      setEMode(mode);
      setECategory(e?.category || 'Utility Tractors');
      setEHp(String(e?.horsepower ?? 47));
      setEYear(String(e?.year ?? 2024));
      setEOwnerName(e?.ownerName || '');
      setEOwnerPhone(e?.ownerPhone || '');
      setEVillage(e?.village || 'Chinnakodur');
      setEMandal(e?.mandal || 'Siddipet Mandal');
      setEHourlyRate(String(e?.hourlyRate ?? 450));
      setEDailyRate(String(e?.dailyRate ?? 1300));
      setEAcreRate(String(e?.acreRate ?? 750));
      setESalePrice(String(e?.salePrice ?? 680000));
      setEAvailability(e?.availability || (mode === 'buy' ? 'For Sale' : 'Available Today'));
      setERating(String(e?.rating ?? 4.9));
      setECompletedRentals(String(e?.completedRentals ?? 24));
      setEVerified(e ? e.ownerVerified : true);
      setECrops(e ? e.crops.join(', ') : 'Paddy, Cotton, Maize');
      setEImplements(e ? e.implements.join(', ') : 'Rotavator (6 ft), 9-Tyne Cultivator');
      setEDescription(e?.description || '');
    } else if (target.kind === 'service') {
      const srv = target.item;
      setPhotoUrl(srv?.image || DEFAULT_IMAGES.service);
      setFsTitle(srv?.title || '');
      setFsCategory(srv?.category || 'Drone Spraying');
      setFsRateLabel(srv?.rateLabel || '₹450 / acre');
      setFsBaseRate(String(srv?.baseRate ?? 450));
      setFsUnit(srv?.unit || 'acre');
      setFsTurnaround(srv?.turnaround || 'Within 24 hours');
      setFsMandals(srv?.mandalsCovered || 'Siddipet, Gajwel & Warangal');
      setFsProviderName(srv?.providerName || '');
      setFsProviderPhone(srv?.providerPhone || '');
      setFsVerified(srv ? srv.verified : true);
      setFsDescription(srv?.description || '');
      setFsHighlights(
        srv ? srv.highlights.join(', ') : 'Verified local team, Fixed transparent pricing'
      );
    } else if (target.kind === 'seller') {
      const s = target.item;
      setPhotoUrl(s?.photo || DEFAULT_IMAGES.seeds);
      setSName(s?.name || '');
      setSType(s?.businessType || 'Authorized Dealer');
      setSVillage(s?.village || 'Chinnakodur');
      setSMandal(s?.mandal || 'Siddipet Mandal');
      setSDistrict(s?.district || 'Siddipet');
      setSPhone(s?.phone || '');
      setSGst(s?.gstNumber || '');
      setSStatus(s?.status || 'approved');
      setSVerified(s ? s.verified : true);
      setSVerticals(s ? [...s.verticals] : ['seeds', 'fertilizers']);
      setSDescription(s?.description || '');
    } else if (target.kind === 'section' && siteContent) {
      if (target.section === 'homeHero') {
        setPhotoUrl(siteContent.homeHero.heroImage || DEFAULT_IMAGES.hero);
        setSecEyebrow(siteContent.homeHero.eyebrow);
        setSecHeadline(siteContent.homeHero.headline);
        setSecSubtext(siteContent.homeHero.subtext);
        setSecTrustStats(siteContent.homeHero.trustStats.map((item) => ({ ...item })));
      } else if (target.section === 'homeBanner') {
        setSecEyebrow(siteContent.homeBanner.eyebrow);
        setSecHeadline(siteContent.homeBanner.headline);
        setSecSubtext(siteContent.homeBanner.subtext);
      } else if (target.section === 'verticalHeader') {
        const hdr = siteContent.verticalHeaders[target.verticalKey];
        setSecHeadline(hdr.title);
        setSecSubtext(hdr.subtitle);
        setSecTrustNote(hdr.trustNote);
      } else if (target.section === 'contactInfo') {
        const c = siteContent.contactInfo;
        setSecEyebrow(c.eyebrow);
        setSecHeadline(c.headline);
        setSecSubtext(c.subtext);
        setCTopBarHelpline(c.topBarHelpline);
        setCHelplinePhone(c.helplinePhone);
        setCHelplineCaption(c.helplineCaption);
        setCWhatsapp(c.whatsappNumber);
        setCWhatsappCaption(c.whatsappCaption);
        setCEmail(c.supportEmail);
        setCEmailCaption(c.emailCaption);
        setCHours(c.helpdeskHours);
        setCOfficeName(c.officeName);
        setCAddr1(c.officeAddressLine1);
        setCAddr2(c.officeAddressLine2);
      } else if (target.section === 'aboutContent') {
        const a = siteContent.aboutContent;
        setPhotoUrl(a.primaryPhoto || DEFAULT_IMAGES.hero);
        setSecondaryPhotoUrl(a.secondaryPhoto || DEFAULT_IMAGES.wholesale);
        setSecEyebrow(a.eyebrow);
        setSecHeadline(a.headline);
        setSecSubtext(a.storyParagraph1);
        setSecSubtext2(a.storyParagraph2);
        setAbStats(a.stats.map((s) => ({ ...s })));
        setAbOpsTitle(a.operationsTitle);
        setAbOpsSubtitle(a.operationsSubtitle);
      } else if (target.section === 'wholesaleContent') {
        const w = siteContent.wholesaleContent;
        setPhotoUrl(w.warehousePhoto || DEFAULT_IMAGES.wholesale);
        setSecEyebrow(w.eyebrow);
        setSecHeadline(w.headline);
        setSecSubtext(w.subtext);
        setWsHighlights(w.highlights.map((h) => ({ ...h })));
        setWsTiers(w.tiers.map((t) => ({ ...t })));
      }
    }
  }, [target, siteContent]);

  if (!target) return null;

  const isEditingEntity =
    (target.kind === 'product' ||
      target.kind === 'equipment' ||
      target.kind === 'service' ||
      target.kind === 'seller') &&
    Boolean(target.item);

  const showPhotoSection =
    target.kind !== 'section' ||
    target.section === 'homeHero' ||
    target.section === 'aboutContent' ||
    target.section === 'wholesaleContent';

  const storageFolder =
    target.kind === 'product'
      ? `products/${pVertical}`
      : target.kind === 'equipment'
        ? 'equipment'
        : target.kind === 'service'
          ? 'services'
          : target.kind === 'seller'
            ? 'sellers'
            : `site/${target.section}`;

  const modalTitle =
    target.kind === 'product'
      ? isEditingEntity
        ? 'Edit Product & Photo'
        : 'Add New Agri-Input Product'
      : target.kind === 'equipment'
        ? isEditingEntity
          ? 'Edit Tractor / Equipment & Photo'
          : 'Add New Tractor / Equipment'
        : target.kind === 'service'
          ? isEditingEntity
            ? 'Edit Farmer Field Service'
            : 'Add New Farmer Field Service'
          : target.kind === 'seller'
            ? isEditingEntity
              ? 'Edit Seller / Partner Details'
              : 'Add New Seller / Verified Partner'
            : target.section === 'homeHero'
              ? 'Edit Hero Section & Trust Stats'
              : target.section === 'homeBanner'
                ? 'Edit Partner Banner Section'
                : target.section === 'contactInfo'
                  ? 'Edit Contact Us & Helpline Details'
                  : target.section === 'aboutContent'
                    ? 'Edit About Us Story, Stats & Photos'
                    : target.section === 'wholesaleContent'
                      ? 'Edit Wholesale Page & Bulk Pricing Tiers'
                      : 'Edit Page Header Section';

  const handleFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
    isSecondary = false
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadError(null);
    setUploadNote(null);
    setUploadingPhoto(true);
    try {
      const downloadUrl = await uploadImageToFirebaseStorage(file, storageFolder);
      if (isSecondary) {
        setSecondaryPhotoUrl(downloadUrl);
      } else {
        setPhotoUrl(downloadUrl);
      }
      setUploadNote(`Uploaded "${file.name}" to Firebase Storage — ready to save across all devices.`);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Firebase Storage upload failed. Paste a direct HTTPS image URL or update Storage rules.'
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleToggleSellerVertical = (v: SellerVertical) => {
    setSVerticals((prev) =>
      prev.includes(v) ? (prev.length > 1 ? prev.filter((item) => item !== v) : prev) : [...prev, v]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (isDataUrl(photoUrl) || isDataUrl(secondaryPhotoUrl)) {
      setSubmitError(
        'Base64 data URLs cannot be stored in Firestore. Upload via Firebase Storage or paste a public HTTPS image URL.'
      );
      return;
    }

    setSaving(true);
    try {
      if (target.kind === 'product') {
        if (!pName.trim() || !pBrand.trim()) return;
        const selectedSeller = sellers.find((s) => s.id === pSellerId);
        const cropsList = pCrops
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);
        const priceNum = Math.max(1, Number(pPrice) || 450);
        const mrpNum = Math.max(priceNum, Number(pMrp) || priceNum);
        const bulkNum = Math.max(1, Number(pBulkPrice) || Math.round(priceNum * 0.9));
        const ratingNum = Math.min(5, Math.max(1, Number(pRating) || 4.8));
        const reviewNum = Math.max(0, Math.round(Number(pReviewCount) || 0));

        const payload: Partial<AgriProduct> = {
          vertical: pVertical,
          name: pName.trim(),
          brand: pBrand.trim(),
          subCategory: pSubCategory.trim() || 'Certified',
          price: priceNum,
          mrp: mrpNum,
          bulkPrice: bulkNum,
          moqBulk: Math.max(5, Number(pMoqBulk) || 10),
          packSize: pPackSize.trim() || '5 kg Pack',
          unitLabel: pUnitLabel.trim() || 'per pack',
          rating: ratingNum,
          reviewCount: reviewNum,
          inStock: pInStock,
          verifiedBrand: pVerifiedBrand,
          crops: cropsList.length > 0 ? cropsList : ['Paddy', 'Cotton'],
          summary:
            pSummary.trim() ||
            'Batch-verified agricultural input supplied through Agro Connect authorized depots.',
          image: photoUrl.trim() || DEFAULT_IMAGES[pVertical],
          sellerId: selectedSeller?.id || (pSellerId || undefined),
          sellerName: selectedSeller?.name || (pSellerName.trim() || undefined),
          sellerVillage: selectedSeller?.village || pVillage.trim(),
          sellerMandal: selectedSeller?.mandal || pMandal,
          sellerVerified: selectedSeller ? selectedSeller.verified : pVerifiedBrand,
        };

        if (pVertical === 'seeds') {
          if (
            pSubCategory === 'Hybrid' ||
            pSubCategory === 'Certified' ||
            pSubCategory === 'Open-Pollinated'
          ) {
            payload.seedType = pSubCategory;
          }
          if (pSpecField.trim()) payload.germinationRate = pSpecField.trim();
        } else if (pVertical === 'organic' && pSpecField.trim()) {
          payload.organicCertification = pSpecField.trim();
        } else if (pVertical === 'fertilizers') {
          if (
            pSubCategory === 'Organic' ||
            pSubCategory === 'Chemical' ||
            pSubCategory === 'Water-Soluble' ||
            pSubCategory === 'Micronutrient'
          ) {
            payload.fertilizerType = pSubCategory;
          }
          if (pSpecField.trim()) payload.soilSuitability = pSpecField.trim();
        } else if (pVertical === 'crop-protection' && pSpecField.trim()) {
          payload.targetPest = pSpecField.trim();
        }

        if (pDosageField.trim()) {
          if (pVertical === 'crop-protection') {
            payload.safetyDosage = pDosageField.trim();
          } else {
            payload.applicationRate = pDosageField.trim();
          }
        }

        await onSaveProduct(target.item, payload);
      } else if (target.kind === 'equipment') {
        if (!eTitle.trim() || !eBrand.trim()) return;
        const cropsList = eCrops
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);
        const implList = eImplements
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean);
        const existingImages = target.item?.images ?? [];
        const finalPrimary = photoUrl.trim() || DEFAULT_IMAGES.equipment;
        const nextImages = [
          finalPrimary,
          ...existingImages.filter((src, idx) => idx > 0 && src !== finalPrimary),
        ];

        const payload: Partial<EquipmentItem> = {
          title: eTitle.trim(),
          brand: eBrand.trim(),
          model: eTitle.trim(),
          mode: eMode,
          category: eCategory,
          horsepower: Math.max(15, Number(eHp) || 47),
          year: Number(eYear) || 2024,
          ownerName: eOwnerName.trim() || 'Agro Connect Verified Partner',
          ownerPhone: eOwnerPhone.trim(),
          village: eVillage.trim() || 'Chinnakodur',
          mandal: eMandal,
          hourlyRate: eMode === 'rent' ? Math.max(100, Number(eHourlyRate) || 450) : undefined,
          dailyRate: eMode === 'rent' ? Math.max(300, Number(eDailyRate) || 1300) : undefined,
          acreRate: eMode === 'rent' ? Math.max(200, Number(eAcreRate) || 750) : undefined,
          salePrice: eMode === 'buy' ? Math.max(10000, Number(eSalePrice) || 680000) : undefined,
          availability: eAvailability,
          rating: Math.min(5, Math.max(1, Number(eRating) || 4.9)),
          completedRentals: Math.max(0, Math.round(Number(eCompletedRentals) || 0)),
          ownerVerified: eVerified,
          crops: cropsList.length > 0 ? cropsList : ['Paddy', 'Cotton'],
          implements: implList.length > 0 ? implList : ['Rotavator (6 ft)'],
          images: nextImages,
          description:
            eDescription.trim() || 'Verified agricultural machinery ready for farm operations.',
        };

        await onSaveEquipment(target.item, payload);
      } else if (target.kind === 'service' && onSaveService) {
        if (!fsTitle.trim()) return;
        const baseRateNum = Math.max(1, Number(fsBaseRate) || 350);
        const unitStr = fsUnit.trim() || 'acre';
        const highlightsList = fsHighlights
          .split(',')
          .map((h) => h.trim())
          .filter(Boolean);

        const payload: Partial<FarmerServiceItem> = {
          title: fsTitle.trim(),
          category: fsCategory,
          baseRate: baseRateNum,
          unit: unitStr,
          rateLabel: fsRateLabel.trim() || `₹${baseRateNum.toLocaleString('en-IN')} / ${unitStr}`,
          turnaround: fsTurnaround.trim() || 'Within 24 hours',
          mandalsCovered: fsMandals.trim() || 'Siddipet & Gajwel Mandals',
          providerName: fsProviderName.trim() || 'Agro Connect Field Team',
          providerPhone: fsProviderPhone.trim() || undefined,
          verified: fsVerified,
          image: photoUrl.trim() || DEFAULT_IMAGES.service,
          description:
            fsDescription.trim() ||
            'Verified on-farm agricultural service coordinated through Agro Connect.',
          highlights:
            highlightsList.length > 0 ? highlightsList : ['Verified local team', 'Transparent rate'],
        };
        await onSaveService(target.item, payload);
      } else if (target.kind === 'seller') {
        if (!sName.trim()) return;
        const payload: Partial<SellerPartner> = {
          name: sName.trim(),
          businessType: sType,
          village: sVillage.trim() || 'Chinnakodur',
          mandal: sMandal,
          district: sDistrict.trim() || 'Siddipet',
          phone: sPhone.trim(),
          gstNumber: sGst.trim().toUpperCase(),
          status: sStatus,
          verified: sStatus === 'approved' ? sVerified : false,
          verticals: sVerticals.length > 0 ? sVerticals : ['seeds'],
          photo: photoUrl.trim() || DEFAULT_IMAGES.seeds,
          description:
            sDescription.trim() ||
            'Verified local agricultural partner supplying genuine inputs.',
        };
        await onSaveSeller(target.item, payload);
      } else if (target.kind === 'section' && onSaveSiteContent && siteContent) {
        if (target.section === 'homeHero') {
          await onSaveSiteContent({
            homeHero: {
              eyebrow: secEyebrow.trim() || siteContent.homeHero.eyebrow,
              headline: secHeadline.trim() || siteContent.homeHero.headline,
              subtext: secSubtext.trim() || siteContent.homeHero.subtext,
              heroImage: photoUrl.trim() || siteContent.homeHero.heroImage,
              trustStats: secTrustStats.map((st, idx) => ({
                title: st.title.trim() || siteContent.homeHero.trustStats[idx]?.title || '',
                subtitle:
                  st.subtitle.trim() || siteContent.homeHero.trustStats[idx]?.subtitle || '',
              })),
            },
          });
        } else if (target.section === 'homeBanner') {
          await onSaveSiteContent({
            homeBanner: {
              eyebrow: secEyebrow.trim() || siteContent.homeBanner.eyebrow,
              headline: secHeadline.trim() || siteContent.homeBanner.headline,
              subtext: secSubtext.trim() || siteContent.homeBanner.subtext,
            },
          });
        } else if (target.section === 'verticalHeader') {
          await onSaveSiteContent({
            verticalHeaders: {
              ...siteContent.verticalHeaders,
              [target.verticalKey]: {
                title: secHeadline.trim() || siteContent.verticalHeaders[target.verticalKey].title,
                subtitle:
                  secSubtext.trim() || siteContent.verticalHeaders[target.verticalKey].subtitle,
                trustNote:
                  secTrustNote.trim() || siteContent.verticalHeaders[target.verticalKey].trustNote,
              },
            },
          });
        } else if (target.section === 'contactInfo') {
          await onSaveSiteContent({
            contactInfo: {
              eyebrow: secEyebrow.trim() || siteContent.contactInfo.eyebrow,
              headline: secHeadline.trim() || siteContent.contactInfo.headline,
              subtext: secSubtext.trim() || siteContent.contactInfo.subtext,
              topBarHelpline: cTopBarHelpline.trim() || siteContent.contactInfo.topBarHelpline,
              helplinePhone: cHelplinePhone.trim() || siteContent.contactInfo.helplinePhone,
              helplineCaption: cHelplineCaption.trim(),
              whatsappNumber: cWhatsapp.trim() || siteContent.contactInfo.whatsappNumber,
              whatsappCaption: cWhatsappCaption.trim(),
              supportEmail: cEmail.trim() || 'saivardhan0016@gmail.com',
              emailCaption: cEmailCaption.trim(),
              helpdeskHours: cHours.trim() || siteContent.contactInfo.helpdeskHours,
              officeName: cOfficeName.trim() || siteContent.contactInfo.officeName,
              officeAddressLine1: cAddr1.trim() || siteContent.contactInfo.officeAddressLine1,
              officeAddressLine2: cAddr2.trim() || siteContent.contactInfo.officeAddressLine2,
            },
          });
        } else if (target.section === 'aboutContent') {
          await onSaveSiteContent({
            aboutContent: {
              eyebrow: secEyebrow.trim() || siteContent.aboutContent.eyebrow,
              headline: secHeadline.trim() || siteContent.aboutContent.headline,
              storyParagraph1: secSubtext.trim() || siteContent.aboutContent.storyParagraph1,
              storyParagraph2: secSubtext2.trim() || siteContent.aboutContent.storyParagraph2,
              primaryPhoto: photoUrl.trim() || siteContent.aboutContent.primaryPhoto,
              secondaryPhoto: secondaryPhotoUrl.trim() || siteContent.aboutContent.secondaryPhoto,
              stats: abStats.map((st, idx) => ({
                value: st.value.trim() || siteContent.aboutContent.stats[idx]?.value || '',
                label: st.label.trim() || siteContent.aboutContent.stats[idx]?.label || '',
              })),
              operationsTitle: abOpsTitle.trim() || siteContent.aboutContent.operationsTitle,
              operationsSubtitle:
                abOpsSubtitle.trim() || siteContent.aboutContent.operationsSubtitle,
            },
          });
        } else if (target.section === 'wholesaleContent') {
          await onSaveSiteContent({
            wholesaleContent: {
              eyebrow: secEyebrow.trim() || siteContent.wholesaleContent.eyebrow,
              headline: secHeadline.trim() || siteContent.wholesaleContent.headline,
              subtext: secSubtext.trim() || siteContent.wholesaleContent.subtext,
              warehousePhoto: photoUrl.trim() || siteContent.wholesaleContent.warehousePhoto,
              highlights: wsHighlights.map((h, idx) => ({
                title: h.title.trim() || siteContent.wholesaleContent.highlights[idx]?.title || '',
                subtitle:
                  h.subtitle.trim() || siteContent.wholesaleContent.highlights[idx]?.subtitle || '',
              })),
              tiers: wsTiers.map((t, idx) => ({
                tier: t.tier.trim() || siteContent.wholesaleContent.tiers[idx]?.tier || '',
                moq: t.moq.trim() || siteContent.wholesaleContent.tiers[idx]?.moq || '',
                discount:
                  t.discount.trim() || siteContent.wholesaleContent.tiers[idx]?.discount || '',
                credit: t.credit.trim() || siteContent.wholesaleContent.tiers[idx]?.credit || '',
                logistics:
                  t.logistics.trim() || siteContent.wholesaleContent.tiers[idx]?.logistics || '',
              })),
            },
          });
        }
      }
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to save changes to Firebase. Please retry.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!isEditingEntity) return;
    setSubmitError(null);
    setSaving(true);
    try {
      if (target.kind === 'product' && target.item) {
        await onDeleteProduct(target.item.id);
      } else if (target.kind === 'equipment' && target.item) {
        await onDeleteEquipment(target.item.id);
      } else if (target.kind === 'service' && target.item && onDeleteService) {
        await onDeleteService(target.item.id);
      } else if (target.kind === 'seller' && target.item) {
        await onDeleteSeller(target.item.id);
      }
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Delete failed in Firebase.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#143A28]/50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={modalTitle}
      data-testid="admin-edit-modal"
    >
      <div className="bg-white border border-[#E5E3DC] rounded-[14px] w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#FAF9F5] border-b border-[#E5E3DC] flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#2D5A43]">
              Live Firebase Cloud Editor · Syncs Across All Devices
            </p>
            <h2 className="text-[18px] font-bold text-[#143A28]">{modalTitle}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="p-2 rounded-lg border border-[#E5E3DC] bg-white hover:border-[#143A28] text-[#143A28] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {submitError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#FDF2F2] border border-[#F5C6C6] text-[12.5px] text-[#9B2C2C] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* PHOTO EDITOR SECTION (Firebase Storage Upload + Paste HTTPS URL + Live Preview) */}
          {showPhotoSection && (
            <div className="p-4 rounded-[12px] bg-[#FAF9F5] border border-[#E5E3DC] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-[#143A28] inline-flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#2D5A43]" />
                  {target.kind === 'section' && target.section === 'aboutContent'
                    ? 'Primary Photo (Firebase Storage)'
                    : 'Photo & Live Preview (Firebase Storage)'}
                </span>
                <span className="text-[11.5px] text-[#55635B]">
                  Uploads to cloud storage or paste HTTPS URL
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div className="w-full sm:w-40 h-28 rounded-[10px] overflow-hidden border border-[#E5E3DC] bg-white shrink-0">
                  <ResilientImage
                    src={photoUrl || DEFAULT_IMAGES.seeds}
                    alt="Live photo preview"
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="flex-1 w-full space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleFileChange(e, false)}
                      className="hidden"
                      data-testid="admin-photo-file-input"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {uploadingPhoto ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      {uploadingPhoto ? 'Uploading to Cloud...' : 'Upload Photo to Firebase'}
                    </button>
                    {uploadNote && (
                      <span className="text-[11.5px] font-medium text-[#2D5A43]">{uploadNote}</span>
                    )}
                  </div>

                  {uploadError && (
                    <p
                      role="alert"
                      className="text-[12px] text-[#9B2C2C] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-2.5 py-1.5"
                    >
                      {uploadError}
                    </p>
                  )}

                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#55635B] mb-1">
                      Or Paste Direct HTTPS Image URL
                    </label>
                    <div className="relative">
                      <Link2 className="w-3.5 h-3.5 text-[#6B7870] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        data-testid="admin-photo-url-input"
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="https://firebasestorage.googleapis.com/... or https://..."
                        className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[12.5px] text-[#1A241E] focus:outline-none focus:border-[#143A28]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="text-[11px] text-[#6B7870]">Quick gallery:</span>
                    {QUICK_PRESET_PHOTOS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setPhotoUrl(preset.src);
                          setUploadError(null);
                          setUploadNote(`Applied "${preset.label}" photo.`);
                        }}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium border cursor-pointer ${
                          photoUrl === preset.src
                            ? 'bg-[#143A28] text-white border-[#143A28]'
                            : 'bg-white text-[#45534B] border-[#E5E3DC] hover:border-[#143A28]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Secondary Photo for About Us */}
              {target.kind === 'section' && target.section === 'aboutContent' && (
                <div className="pt-3 border-t border-[#E5E3DC] space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-bold text-[#143A28]">
                      Secondary About Photo
                    </span>
                    <input
                      ref={secondaryFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleFileChange(e, true)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => secondaryFileInputRef.current?.click()}
                      className="px-2.5 py-1 rounded-md border border-[#143A28] text-[#143A28] text-[11.5px] font-semibold cursor-pointer"
                    >
                      Upload Secondary Photo
                    </button>
                  </div>
                  <input
                    type="text"
                    value={secondaryPhotoUrl}
                    onChange={(e) => setSecondaryPhotoUrl(e.target.value)}
                    placeholder="https://... or /src/assets/images/..."
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E5E3DC] bg-white text-[12px]"
                  />
                </div>
              )}
            </div>
          )}

          {/* SECTION EDITOR: HERO, BANNER, VERTICAL HEADER */}
          {target.kind === 'section' &&
            (target.section === 'homeHero' ||
              target.section === 'homeBanner' ||
              target.section === 'verticalHeader') && (
              <div className="space-y-4">
                {target.section !== 'verticalHeader' && (
                  <div>
                    <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                      Eyebrow / Overline Text
                    </label>
                    <input
                      type="text"
                      value={secEyebrow}
                      onChange={(e) => setSecEyebrow(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Headline / Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={secHeadline}
                    onChange={(e) => setSecHeadline(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Subtext / Description
                  </label>
                  <textarea
                    rows={3}
                    value={secSubtext}
                    onChange={(e) => setSecSubtext(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                  />
                </div>

                {target.section === 'verticalHeader' && (
                  <div>
                    <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                      Trust Note Box
                    </label>
                    <input
                      type="text"
                      value={secTrustNote}
                      onChange={(e) => setSecTrustNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                    />
                  </div>
                )}

                {target.section === 'homeHero' && secTrustStats.length > 0 && (
                  <div className="pt-2 border-t border-[#EFECE4] space-y-3">
                    <p className="text-[12.5px] font-bold text-[#143A28]">
                      Trust Bar Stats (4 Pillars)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {secTrustStats.map((stat, idx) => (
                        <div
                          key={idx}
                          className="p-3 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] space-y-2"
                        >
                          <input
                            type="text"
                            value={stat.title}
                            onChange={(e) =>
                              setSecTrustStats((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, title: e.target.value } : item
                                )
                              )
                            }
                            placeholder={`Trust Stat ${idx + 1} Title`}
                            className="w-full px-2.5 py-1.5 rounded border border-[#E5E3DC] bg-white text-[12.5px] font-semibold"
                          />
                          <input
                            type="text"
                            value={stat.subtitle}
                            onChange={(e) =>
                              setSecTrustStats((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, subtitle: e.target.value } : item
                                )
                              )
                            }
                            placeholder="Short description"
                            className="w-full px-2.5 py-1.5 rounded border border-[#E5E3DC] bg-white text-[12px]"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

          {/* SECTION EDITOR: CONTACT US & HELPLINE DETAILS */}
          {target.kind === 'section' && target.section === 'contactInfo' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Top Utility Bar Helpline Banner
                </label>
                <input
                  type="text"
                  value={cTopBarHelpline}
                  onChange={(e) => setCTopBarHelpline(e.target.value)}
                  placeholder="Verified Farm Machinery & Genuine Agri-Inputs · Support: ..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Farmer Helpline / Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={cHelplinePhone}
                  onChange={(e) => setCHelplinePhone(e.target.value)}
                  placeholder="+91 98480 XXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Helpline Note
                </label>
                <input
                  type="text"
                  value={cHelplineCaption}
                  onChange={(e) => setCHelplineCaption(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  WhatsApp Number *
                </label>
                <input
                  type="text"
                  required
                  value={cWhatsapp}
                  onChange={(e) => setCWhatsapp(e.target.value)}
                  placeholder="+91 98480 XXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  WhatsApp Note
                </label>
                <input
                  type="text"
                  value={cWhatsappCaption}
                  onChange={(e) => setCWhatsappCaption(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Support Email *
                </label>
                <input
                  type="email"
                  required
                  value={cEmail}
                  onChange={(e) => setCEmail(e.target.value)}
                  placeholder="saivardhan0016@gmail.com"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Helpdesk Hours *
                </label>
                <input
                  type="text"
                  required
                  value={cHours}
                  onChange={(e) => setCHours(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Office / HQ Name
                </label>
                <input
                  type="text"
                  value={cOfficeName}
                  onChange={(e) => setCOfficeName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Address Line 1
                </label>
                <input
                  type="text"
                  value={cAddr1}
                  onChange={(e) => setCAddr1(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Address Line 2 (City / State / PIN)
                </label>
                <input
                  type="text"
                  value={cAddr2}
                  onChange={(e) => setCAddr2(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Contact Page Intro Subtext
                </label>
                <textarea
                  rows={2}
                  value={secSubtext}
                  onChange={(e) => setSecSubtext(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>
            </div>
          )}

          {/* SECTION EDITOR: ABOUT US */}
          {target.kind === 'section' && target.section === 'aboutContent' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Eyebrow Label
                </label>
                <input
                  type="text"
                  value={secEyebrow}
                  onChange={(e) => setSecEyebrow(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Main Mission Headline *
                </label>
                <input
                  type="text"
                  required
                  value={secHeadline}
                  onChange={(e) => setSecHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Story Paragraph 1
                </label>
                <textarea
                  rows={3}
                  value={secSubtext}
                  onChange={(e) => setSecSubtext(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Story Paragraph 2
                </label>
                <textarea
                  rows={3}
                  value={secSubtext2}
                  onChange={(e) => setSecSubtext2(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>

              <div className="pt-2 border-t border-[#EFECE4] space-y-2.5">
                <p className="text-[12.5px] font-bold text-[#143A28]">4 Network Stats</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {abStats.map((st, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] space-y-1.5"
                    >
                      <input
                        type="text"
                        value={st.value}
                        onChange={(e) =>
                          setAbStats((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, value: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Value (e.g. 480+)"
                        className="w-full px-2.5 py-1.5 rounded border border-[#E5E3DC] bg-white text-[13px] font-mono font-bold"
                      />
                      <input
                        type="text"
                        value={st.label}
                        onChange={(e) =>
                          setAbStats((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, label: e.target.value } : item
                            )
                          )
                        }
                        placeholder="Stat label"
                        className="w-full px-2.5 py-1.5 rounded border border-[#E5E3DC] bg-white text-[12px]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 pt-2 border-t border-[#EFECE4]">
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Operations Desk Title
                  </label>
                  <input
                    type="text"
                    value={abOpsTitle}
                    onChange={(e) => setAbOpsTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Operations Desk Description
                  </label>
                  <textarea
                    rows={2}
                    value={abOpsSubtitle}
                    onChange={(e) => setAbOpsSubtitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                  />
                </div>
              </div>
            </div>
          )}

          {/* SECTION EDITOR: WHOLESALE & BULK TIERS */}
          {target.kind === 'section' && target.section === 'wholesaleContent' && (
            <div className="space-y-4">
              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Eyebrow Label
                </label>
                <input
                  type="text"
                  value={secEyebrow}
                  onChange={(e) => setSecEyebrow(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Wholesale Headline *
                </label>
                <input
                  type="text"
                  required
                  value={secHeadline}
                  onChange={(e) => setSecHeadline(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Subtext
                </label>
                <textarea
                  rows={2}
                  value={secSubtext}
                  onChange={(e) => setSecSubtext(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>

              <div className="pt-2 border-t border-[#EFECE4] space-y-2.5">
                <p className="text-[12.5px] font-bold text-[#143A28]">3 Highlight Metrics</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {wsHighlights.map((h, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] space-y-1.5"
                    >
                      <input
                        type="text"
                        value={h.title}
                        onChange={(e) =>
                          setWsHighlights((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, title: e.target.value } : item
                            )
                          )
                        }
                        className="w-full px-2 py-1 rounded border border-[#E5E3DC] bg-white text-[12.5px] font-bold"
                      />
                      <input
                        type="text"
                        value={h.subtitle}
                        onChange={(e) =>
                          setWsHighlights((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, subtitle: e.target.value } : item
                            )
                          )
                        }
                        className="w-full px-2 py-1 rounded border border-[#E5E3DC] bg-white text-[11.5px]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[#EFECE4] space-y-3">
                <p className="text-[12.5px] font-bold text-[#143A28]">
                  Bulk Volume Pricing Tiers (MOQ, Margin, Credit &amp; Logistics)
                </p>
                {wsTiers.map((tier, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] grid grid-cols-1 sm:grid-cols-2 gap-2"
                  >
                    <input
                      type="text"
                      value={tier.tier}
                      onChange={(e) =>
                        setWsTiers((prev) =>
                          prev.map((t, i) => (i === idx ? { ...t, tier: e.target.value } : t))
                        )
                      }
                      placeholder="Tier Name"
                      className="sm:col-span-2 px-2.5 py-1.5 rounded border border-[#E5E3DC] bg-white text-[12.5px] font-semibold"
                    />
                    <input
                      type="text"
                      value={tier.moq}
                      onChange={(e) =>
                        setWsTiers((prev) =>
                          prev.map((t, i) => (i === idx ? { ...t, moq: e.target.value } : t))
                        )
                      }
                      placeholder="MOQ"
                      className="px-2.5 py-1.5 rounded border border-[#E5E3DC] bg-white text-[12px]"
                    />
                    <input
                      type="text"
                      value={tier.discount}
                      onChange={(e) =>
                        setWsTiers((prev) =>
                          prev.map((t, i) => (i === idx ? { ...t, discount: e.target.value } : t))
                        )
                      }
                      placeholder="Wholesale Margin / Discount"
                      className="px-2.5 py-1.5 rounded border border-[#E5E3DC] bg-white text-[12px]"
                    />
                    <input
                      type="text"
                      value={tier.credit}
                      onChange={(e) =>
                        setWsTiers((prev) =>
                          prev.map((t, i) => (i === idx ? { ...t, credit: e.target.value } : t))
                        )
                      }
                      placeholder="Credit Terms"
                      className="px-2.5 py-1.5 rounded border border-[#E5E3DC] bg-white text-[12px]"
                    />
                    <input
                      type="text"
                      value={tier.logistics}
                      onChange={(e) =>
                        setWsTiers((prev) =>
                          prev.map((t, i) => (i === idx ? { ...t, logistics: e.target.value } : t))
                        )
                      }
                      placeholder="Logistics Coverage"
                      className="px-2.5 py-1.5 rounded border border-[#E5E3DC] bg-white text-[12px]"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FARMER SERVICE FORM FIELDS */}
          {target.kind === 'service' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Service Title *
                </label>
                <input
                  type="text"
                  required
                  value={fsTitle}
                  onChange={(e) => setFsTitle(e.target.value)}
                  placeholder="e.g. Precision Kisan Drone Spraying"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Category *
                </label>
                <select
                  value={fsCategory}
                  onChange={(e) =>
                    setFsCategory(e.target.value as FarmerServiceItem['category'])
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  {SERVICE_CATEGORY_OPTIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Displayed Rate Label *
                </label>
                <input
                  type="text"
                  required
                  value={fsRateLabel}
                  onChange={(e) => setFsRateLabel(e.target.value)}
                  placeholder="e.g. ₹450 / acre"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Base Price (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={fsBaseRate}
                  onChange={(e) => setFsBaseRate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Billing Unit
                </label>
                <input
                  type="text"
                  value={fsUnit}
                  onChange={(e) => setFsUnit(e.target.value)}
                  placeholder="acre, sample, visit, trip"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Provider Name *
                </label>
                <input
                  type="text"
                  required
                  value={fsProviderName}
                  onChange={(e) => setFsProviderName(e.target.value)}
                  placeholder="e.g. Deccan Agri-Drone Collective"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Provider Phone (Optional)
                </label>
                <input
                  type="text"
                  value={fsProviderPhone}
                  onChange={(e) => setFsProviderPhone(e.target.value)}
                  placeholder="+91 98480 XXXXX"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Turnaround / Dispatch Time
                </label>
                <input
                  type="text"
                  value={fsTurnaround}
                  onChange={(e) => setFsTurnaround(e.target.value)}
                  placeholder="Same or next morning dispatch"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Mandals Covered
                </label>
                <input
                  type="text"
                  value={fsMandals}
                  onChange={(e) => setFsMandals(e.target.value)}
                  placeholder="Siddipet, Gajwel, Narsampet"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Highlights (comma separated)
                </label>
                <input
                  type="text"
                  value={fsHighlights}
                  onChange={(e) => setFsHighlights(e.target.value)}
                  placeholder="DGCA licensed pilots, Zero crop trampling, Sunrise slots"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Service Description
                </label>
                <textarea
                  rows={3}
                  value={fsDescription}
                  onChange={(e) => setFsDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <label className="sm:col-span-2 inline-flex items-center gap-2 text-[13px] font-medium text-[#143A28] cursor-pointer">
                <input
                  type="checkbox"
                  checked={fsVerified}
                  onChange={(e) => setFsVerified(e.target.checked)}
                  className="accent-[#143A28] w-4 h-4"
                />
                Verified Partner Gold Badge
              </label>
            </div>
          )}

          {/* PRODUCT FORM FIELDS */}
          {target.kind === 'product' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Product Title / Name *
                </label>
                <input
                  type="text"
                  required
                  data-testid="edit-product-name"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="e.g. Telangana Sona (RNR 15048) Paddy Seeds"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Category / Vertical *
                </label>
                <select
                  value={pVertical}
                  onChange={(e) => setPVertical(e.target.value as AgriProductVertical)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  <option value="seeds">Seeds</option>
                  <option value="fertilizers">Fertilizers</option>
                  <option value="crop-protection">Crop Protection</option>
                  <option value="organic">Organic Products</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Brand / Manufacturer *
                </label>
                <input
                  type="text"
                  required
                  value={pBrand}
                  onChange={(e) => setPBrand(e.target.value)}
                  placeholder="e.g. Deccan Agri Genetics"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Primary Seller / Partner
                </label>
                <select
                  value={pSellerId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setPSellerId(id);
                    const matched = sellers.find((s) => s.id === id);
                    if (matched) {
                      setPSellerName(matched.name);
                      setPVillage(matched.village);
                      setPMandal(matched.mandal);
                    }
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  <option value="">Auto-assign verified partner</option>
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.village})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Custom Seller Name (Optional)
                </label>
                <input
                  type="text"
                  value={pSellerName}
                  onChange={(e) => setPSellerName(e.target.value)}
                  placeholder="Override seller name"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Village
                </label>
                <input
                  type="text"
                  value={pVillage}
                  onChange={(e) => setPVillage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Mandal
                </label>
                <select
                  value={pMandal}
                  onChange={(e) => setPMandal(e.target.value)}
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
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Selling Price (₹) *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  data-testid="edit-product-price"
                  value={pPrice}
                  onChange={(e) => setPPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  MRP (₹)
                </label>
                <input
                  type="number"
                  min={1}
                  value={pMrp}
                  onChange={(e) => setPMrp(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Pack Size *
                  </label>
                  <input
                    type="text"
                    value={pPackSize}
                    onChange={(e) => setPPackSize(e.target.value)}
                    placeholder="25 kg Bag"
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Unit Label
                  </label>
                  <input
                    type="text"
                    value={pUnitLabel}
                    onChange={(e) => setPUnitLabel(e.target.value)}
                    placeholder="per bag"
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Tag / Badge (e.g. Certified, Hybrid)
                </label>
                <input
                  type="text"
                  value={pSubCategory}
                  onChange={(e) => setPSubCategory(e.target.value)}
                  placeholder="Certified, Hybrid, Water-Soluble..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Rating (1–5)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={5}
                    value={pRating}
                    onChange={(e) => setPRating(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Review Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={pReviewCount}
                    onChange={(e) => setPReviewCount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Stock Status
                </label>
                <select
                  value={pInStock ? 'in_stock' : 'out_of_stock'}
                  onChange={(e) => setPInStock(e.target.value === 'in_stock')}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  <option value="in_stock">In Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Bulk Price (₹) / MOQ
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={1}
                    value={pBulkPrice}
                    onChange={(e) => setPBulkPrice(e.target.value)}
                    placeholder="Bulk ₹"
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] font-mono"
                  />
                  <input
                    type="number"
                    min={5}
                    value={pMoqBulk}
                    onChange={(e) => setPMoqBulk(e.target.value)}
                    placeholder="MOQ"
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Germination / Soil / Cert / Pest Spec
                </label>
                <input
                  type="text"
                  value={pSpecField}
                  onChange={(e) => setPSpecField(e.target.value)}
                  placeholder="e.g. 92% min germination"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Dosage / Application Guidance
                </label>
                <input
                  type="text"
                  value={pDosageField}
                  onChange={(e) => setPDosageField(e.target.value)}
                  placeholder="e.g. 50 kg / acre or 1 ml / L water"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Crop Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={pCrops}
                  onChange={(e) => setPCrops(e.target.value)}
                  placeholder="Paddy, Cotton, Maize, Pulses"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Description / Agronomic Summary
                </label>
                <textarea
                  rows={2}
                  value={pSummary}
                  onChange={(e) => setPSummary(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <label className="sm:col-span-2 inline-flex items-center gap-2 text-[13px] font-medium text-[#143A28] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pVerifiedBrand}
                  onChange={(e) => setPVerifiedBrand(e.target.checked)}
                  className="accent-[#143A28] w-4 h-4"
                />
                Verified Brand / Partner Badge
              </label>
            </div>
          )}

          {/* EQUIPMENT FORM FIELDS */}
          {target.kind === 'equipment' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Tractor / Equipment Title *
                </label>
                <input
                  type="text"
                  required
                  value={eTitle}
                  onChange={(e) => setETitle(e.target.value)}
                  placeholder="e.g. Mahindra 575 DI XP Plus"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Brand *
                </label>
                <input
                  type="text"
                  required
                  value={eBrand}
                  onChange={(e) => setEBrand(e.target.value)}
                  placeholder="Mahindra, Swaraj, John Deere..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Listing Type
                </label>
                <select
                  value={eMode}
                  onChange={(e) => setEMode(e.target.value as 'rent' | 'buy')}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  <option value="rent">For Rent (Map &amp; Rentals)</option>
                  <option value="buy">For Sale (Dealer Machinery)</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Machinery Category
                </label>
                <select
                  value={eCategory}
                  onChange={(e) => setECategory(e.target.value as MachineryCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  <option value="Utility Tractors">Utility Tractors</option>
                  <option value="Row Crop">Row Crop</option>
                  <option value="Compact">Compact</option>
                  <option value="Tillage">Tillage</option>
                  <option value="Harvest">Harvest</option>
                  <option value="Seed Drills">Seed Drills</option>
                  <option value="Sprayers">Sprayers</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">HP</label>
                  <input
                    type="number"
                    min={15}
                    value={eHp}
                    onChange={(e) => setEHp(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Year
                  </label>
                  <input
                    type="number"
                    min={2010}
                    max={2027}
                    value={eYear}
                    onChange={(e) => setEYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                  />
                </div>
              </div>

              {eMode === 'rent' ? (
                <>
                  <div>
                    <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                      Daily Rate (₹/day)
                    </label>
                    <input
                      type="number"
                      min={200}
                      value={eDailyRate}
                      onChange={(e) => setEDailyRate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                        Hourly (₹)
                      </label>
                      <input
                        type="number"
                        min={100}
                        value={eHourlyRate}
                        onChange={(e) => setEHourlyRate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                        Per Acre (₹)
                      </label>
                      <input
                        type="number"
                        min={150}
                        value={eAcreRate}
                        onChange={(e) => setEAcreRate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] font-mono"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="sm:col-span-2">
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Sale Price (₹)
                  </label>
                  <input
                    type="number"
                    min={10000}
                    value={eSalePrice}
                    onChange={(e) => setESalePrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Owner / Dealer Name
                </label>
                <input
                  type="text"
                  value={eOwnerName}
                  onChange={(e) => setEOwnerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Availability Tag / Badge
                </label>
                <select
                  value={eAvailability}
                  onChange={(e) => setEAvailability(e.target.value as AvailabilityStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  <option value="Available Today">Available Today</option>
                  <option value="Available Tomorrow">Available Tomorrow</option>
                  <option value="Booked">Booked</option>
                  <option value="For Sale">For Sale</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Rating (1–5)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={5}
                    value={eRating}
                    onChange={(e) => setERating(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                    Completed Rentals
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={eCompletedRentals}
                    onChange={(e) => setECompletedRentals(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px] font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Contact Phone
                </label>
                <input
                  type="text"
                  value={eOwnerPhone}
                  onChange={(e) => setEOwnerPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Village
                </label>
                <input
                  type="text"
                  value={eVillage}
                  onChange={(e) => setEVillage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Mandal
                </label>
                <select
                  value={eMandal}
                  onChange={(e) => setEMandal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  {MANDALS.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Crop Suitability Tags (comma separated)
                </label>
                <input
                  type="text"
                  value={eCrops}
                  onChange={(e) => setECrops(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Included Implements / Specs (comma separated)
                </label>
                <input
                  type="text"
                  value={eImplements}
                  onChange={(e) => setEImplements(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={eDescription}
                  onChange={(e) => setEDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <label className="sm:col-span-2 inline-flex items-center gap-2 text-[13px] font-medium text-[#143A28] cursor-pointer">
                <input
                  type="checkbox"
                  checked={eVerified}
                  onChange={(e) => setEVerified(e.target.checked)}
                  className="accent-[#143A28] w-4 h-4"
                />
                Verified Owner / Dealer Gold Badge
              </label>
            </div>
          )}

          {/* SELLER / PARTNER FORM FIELDS */}
          {target.kind === 'seller' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Seller / Partner Name *
                </label>
                <input
                  type="text"
                  required
                  value={sName}
                  onChange={(e) => setSName(e.target.value)}
                  placeholder="e.g. Siddipet Rythu Mitra FPO Cooperative"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Partner Type
                </label>
                <select
                  value={sType}
                  onChange={(e) => setSType(e.target.value as SellerPartner['businessType'])}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  <option value="Authorized Dealer">Authorized Dealer</option>
                  <option value="FPO Cooperative">FPO Cooperative</option>
                  <option value="Seed House">Seed House</option>
                  <option value="Equipment Partner">Equipment Partner</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Approval Status
                </label>
                <select
                  value={sStatus}
                  onChange={(e) => setSStatus(e.target.value as SellerPartner['status'])}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                >
                  <option value="approved">Approved (Live on Storefront)</option>
                  <option value="pending">Pending Review</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Village *
                </label>
                <input
                  type="text"
                  required
                  value={sVillage}
                  onChange={(e) => setSVillage(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Mandal *
                </label>
                <select
                  value={sMandal}
                  onChange={(e) => setSMandal(e.target.value)}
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
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={sPhone}
                  onChange={(e) => setSPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  GST / License Number
                </label>
                <input
                  type="text"
                  value={sGst}
                  onChange={(e) => setSGst(e.target.value)}
                  placeholder="36AAB..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] font-mono"
                />
              </div>

              <div className="sm:col-span-2">
                <span className="block text-[12px] font-semibold text-[#143A28] mb-1.5">
                  Product Verticals Supplied *
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_SELLER_VERTICALS.map((v) => {
                    const active = sVerticals.includes(v.id);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleToggleSellerVertical(v.id)}
                        className={`px-3 py-1.5 rounded-lg text-[12.5px] font-semibold border cursor-pointer ${
                          active
                            ? 'bg-[#143A28] text-white border-[#143A28]'
                            : 'bg-[#FAF9F5] text-[#2B3A32] border-[#E5E3DC] hover:border-[#143A28]'
                        }`}
                      >
                        {v.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Description / Depot Notes
                </label>
                <textarea
                  rows={2}
                  value={sDescription}
                  onChange={(e) => setSDescription(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
              </div>

              <label className="sm:col-span-2 inline-flex items-center gap-2 text-[13px] font-medium text-[#143A28] cursor-pointer">
                <input
                  type="checkbox"
                  checked={sVerified}
                  onChange={(e) => setSVerified(e.target.checked)}
                  className="accent-[#143A28] w-4 h-4"
                />
                Verified Partner Gold Badge
              </label>
            </div>
          )}

          {/* Footer Action Row */}
          <div className="pt-4 border-t border-[#EFECE4] flex flex-wrap items-center justify-between gap-3">
            <div>
              {isEditingEntity && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="px-3.5 py-2 rounded-lg border border-[#F5C6C6] text-[#9B2C2C] hover:bg-[#FDF2F2] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
              {isEditingEntity && confirmDelete && (
                <div className="inline-flex items-center gap-2">
                  <span className="text-[12px] font-semibold text-[#9B2C2C]">Confirm delete?</span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDeleteConfirmed()}
                    className="px-3 py-1.5 rounded-lg bg-[#9B2C2C] text-white text-[12px] font-semibold cursor-pointer"
                  >
                    Yes, Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E3DC] text-[12px] text-[#55635B] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px] font-semibold text-[#45534B] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || uploadingPhoto}
                data-testid="admin-edit-save-btn"
                className="px-5 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Syncing to Firebase...' : 'Save & Sync Live'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
