import React, { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Link2, Save, Trash2, Upload, X } from 'lucide-react';
import type {
  AgriProduct,
  AgriProductVertical,
  AvailabilityStatus,
  EditableVerticalKey,
  EquipmentItem,
  MachineryCategory,
  SellerPartner,
  SellerVertical,
  SiteContent,
  TrustStatItem,
} from '../types/agro';
import { MANDALS } from '../data/seedData';
import { ResilientImage } from './AgroLogo';

export type AdminEditTarget =
  | { kind: 'product'; item: AgriProduct | null; defaultVertical?: AgriProductVertical }
  | { kind: 'equipment'; item: EquipmentItem | null; defaultMode?: 'rent' | 'buy' }
  | { kind: 'seller'; item: SellerPartner | null }
  | { kind: 'section'; section: 'homeHero' }
  | { kind: 'section'; section: 'homeBanner' }
  | { kind: 'section'; section: 'verticalHeader'; verticalKey: EditableVerticalKey };

interface AdminEditModalProps {
  target: AdminEditTarget | null;
  sellers: SellerPartner[];
  siteContent?: SiteContent;
  onClose: () => void;
  onSaveProduct: (item: AgriProduct | null, data: Partial<AgriProduct>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onSaveEquipment: (item: EquipmentItem | null, data: Partial<EquipmentItem>) => Promise<void>;
  onDeleteEquipment: (id: string) => Promise<void>;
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
  hero: '/src/assets/images/hero_tractor_field_1798126543931.jpg',
};

const QUICK_PRESET_PHOTOS = [
  { label: 'Hero Field', src: '/src/assets/images/hero_tractor_field_1798126543931.jpg' },
  { label: 'Seeds', src: '/src/assets/images/agri_seeds_pack_1798127840222.jpg' },
  { label: 'Fertilizer', src: '/src/assets/images/agri_fertilizer_granules_1798127838277.jpg' },
  { label: 'Crop Care', src: '/src/assets/images/crop_protection_bottles_1798127841962.jpg' },
  { label: 'Organic', src: '/src/assets/images/organic_vermicompost_neem_1798127842949.jpg' },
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

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!rawDataUrl) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxWidth = 960;
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export const AdminEditModal: React.FC<AdminEditModalProps> = ({
  target,
  sellers,
  siteContent,
  onClose,
  onSaveProduct,
  onDeleteProduct,
  onSaveEquipment,
  onDeleteEquipment,
  onSaveSeller,
  onDeleteSeller,
  onSaveSiteContent,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);

  // Shared Photo State
  const [photoUrl, setPhotoUrl] = useState('');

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
  const [eOwnerPhone, setEOwnerPhone] = useState('+91 98482 41109');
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

  // Seller Fields
  const [sName, setSName] = useState('');
  const [sType, setSType] = useState<SellerPartner['businessType']>('Authorized Dealer');
  const [sVillage, setSVillage] = useState('Chinnakodur');
  const [sMandal, setSMandal] = useState('Siddipet Mandal');
  const [sDistrict, setSDistrict] = useState('Siddipet');
  const [sPhone, setSPhone] = useState('+91 98480 12000');
  const [sGst, setSGst] = useState('');
  const [sStatus, setSStatus] = useState<SellerPartner['status']>('approved');
  const [sVerified, setSVerified] = useState(true);
  const [sVerticals, setSVerticals] = useState<SellerVertical[]>(['seeds', 'fertilizers']);
  const [sDescription, setSDescription] = useState('');

  // Section Fields
  const [secEyebrow, setSecEyebrow] = useState('');
  const [secHeadline, setSecHeadline] = useState('');
  const [secSubtext, setSecSubtext] = useState('');
  const [secTrustNote, setSecTrustNote] = useState('');
  const [secTrustStats, setSecTrustStats] = useState<TrustStatItem[]>([]);

  useEffect(() => {
    if (!target) return;
    setConfirmDelete(false);
    setUploadNote(null);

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
      setEOwnerPhone(e?.ownerPhone || '+91 98482 41109');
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
    } else if (target.kind === 'seller') {
      const s = target.item;
      setPhotoUrl(s?.photo || DEFAULT_IMAGES.seeds);
      setSName(s?.name || '');
      setSType(s?.businessType || 'Authorized Dealer');
      setSVillage(s?.village || 'Chinnakodur');
      setSMandal(s?.mandal || 'Siddipet Mandal');
      setSDistrict(s?.district || 'Siddipet');
      setSPhone(s?.phone || '+91 98480 12000');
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
      }
    }
  }, [target, siteContent]);

  if (!target) return null;

  const isEditingEntity =
    (target.kind === 'product' || target.kind === 'equipment' || target.kind === 'seller') &&
    Boolean(target.item);

  const showPhotoSection =
    target.kind !== 'section' || (target.kind === 'section' && target.section === 'homeHero');

  const modalTitle =
    target.kind === 'product'
      ? isEditingEntity
        ? 'Edit Product & Photo'
        : 'Add New Agri-Input Product'
      : target.kind === 'equipment'
        ? isEditingEntity
          ? 'Edit Tractor / Equipment & Photo'
          : 'Add New Tractor / Equipment'
        : target.kind === 'seller'
          ? isEditingEntity
            ? 'Edit Seller / Partner Details'
            : 'Add New Seller / Verified Partner'
          : target.section === 'homeHero'
            ? 'Edit Hero Section & Trust Stats'
            : target.section === 'homeBanner'
              ? 'Edit Partner Banner Section'
              : 'Edit Page Header Section';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      setPhotoUrl(dataUrl);
      setUploadNote(`Uploaded "${file.name}" — preview updated.`);
    } catch {
      setUploadNote('Could not read image file. Try a JPG/PNG or paste an image URL.');
    }
  };

  const handleToggleSellerVertical = (v: SellerVertical) => {
    setSVerticals((prev) =>
      prev.includes(v) ? (prev.length > 1 ? prev.filter((item) => item !== v) : prev) : [...prev, v]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          ownerPhone: eOwnerPhone.trim() || '+91 98482 41109',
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
      } else if (target.kind === 'seller') {
        if (!sName.trim()) return;
        const payload: Partial<SellerPartner> = {
          name: sName.trim(),
          businessType: sType,
          village: sVillage.trim() || 'Chinnakodur',
          mandal: sMandal,
          district: sDistrict.trim() || 'Siddipet',
          phone: sPhone.trim() || '+91 98480 12000',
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
                subtitle: st.subtitle.trim() || siteContent.homeHero.trustStats[idx]?.subtitle || '',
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
        }
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!isEditingEntity) return;
    setSaving(true);
    try {
      if (target.kind === 'product' && target.item) {
        await onDeleteProduct(target.item.id);
      } else if (target.kind === 'equipment' && target.item) {
        await onDeleteEquipment(target.item.id);
      } else if (target.kind === 'seller' && target.item) {
        await onDeleteSeller(target.item.id);
      }
      onClose();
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
              Live Storefront Inline Editor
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
          {/* PHOTO EDITOR SECTION (Upload from Device + Paste URL + Live Preview) */}
          {showPhotoSection && (
            <div className="p-4 rounded-[12px] bg-[#FAF9F5] border border-[#E5E3DC] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-[#143A28] inline-flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-[#2D5A43]" />
                  Photo &amp; Live Preview
                </span>
                <span className="text-[11.5px] text-[#55635B]">
                  Upload from device or paste image URL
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
                      onChange={handleFileChange}
                      className="hidden"
                      data-testid="admin-photo-file-input"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload Photo from Device
                    </button>
                    {uploadNote && (
                      <span className="text-[11.5px] font-medium text-[#2D5A43]">{uploadNote}</span>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11.5px] font-semibold text-[#55635B] mb-1">
                      Or Paste Image URL
                    </label>
                    <div className="relative">
                      <Link2 className="w-3.5 h-3.5 text-[#6B7870] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        data-testid="admin-photo-url-input"
                        value={photoUrl}
                        onChange={(e) => setPhotoUrl(e.target.value)}
                        placeholder="https://... or /src/assets/images/..."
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
            </div>
          )}

          {/* SECTION EDITOR FIELDS */}
          {target.kind === 'section' && (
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
                  <p className="text-[12.5px] font-bold text-[#143A28]">Trust Bar Stats (4 Pillars)</p>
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
                disabled={saving}
                data-testid="admin-edit-save-btn"
                className="px-5 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
