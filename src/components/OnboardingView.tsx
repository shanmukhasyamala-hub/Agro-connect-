import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  FileText,
  Plus,
  ShieldCheck,
  Tractor,
  Upload,
  UserPlus,
  Building2,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react';
import type {
  AppView,
  OwnerOnboardingSubmission,
  UserProfile,
} from '../types/agro';
import {
  ALL_CROP_CATEGORIES,
  COMMON_IMPLEMENTS,
  IMG_JOHN_DEERE,
  IMG_MAHINDRA,
  MANDALS,
} from '../data/seedData';
import {
  validateOwnerOnboardingStep,
  type OnboardingDraft,
} from '../utils/agroLogic';
import { ResilientImage } from './AgroLogo';

interface OnboardingViewProps {
  initialTrack?: 'owner' | 'farmer' | 'dealer';
  onSubmitOwnerOnboarding: (
    payload: Omit<OwnerOnboardingSubmission, 'id' | 'submittedAt' | 'status'>
  ) => Promise<OwnerOnboardingSubmission>;
  onRegisterUser: (payload: Partial<UserProfile>) => Promise<UserProfile>;
  onNavigate: (view: AppView) => void;
}

const INITIAL_DRAFT: OnboardingDraft = {
  ownerName: '',
  phone: '',
  village: '',
  mandal: 'Siddipet Mandal',
  district: 'Siddipet',
  tractorMakeModel: '',
  horsepower: '48',
  year: '2023',
  registrationNo: '',
  implements: ['Rotavator (6 ft)', '9-Tyne Cultivator'],
  hourlyRate: '480',
  dailyRate: '1300',
  fuelIncludedDefault: false,
  operatorDailyRate: '550',
  rcDocumentName: '',
  rcDocumentPreview: '',
  tractorPhotoName: '',
  tractorPhotoPreview: '',
  agreementClauses: {
    priceAndAvailability: false,
    fuelAndOperatorUpfront: false,
    damageAndAccidents: false,
    cancellationAndRefund: false,
    commissionOnlyOnCompletion: false,
  },
  digitalSignature: '',
};

const BRANDS_LIST = ['Mahindra', 'Swaraj', 'John Deere', 'Kubota', 'Sonalika', 'New Holland', 'Shaktiman'];

export const OnboardingView: React.FC<OnboardingViewProps> = ({
  initialTrack = 'owner',
  onSubmitOwnerOnboarding,
  onRegisterUser,
  onNavigate,
}) => {
  const [roleTab, setRoleTab] = useState<'owner' | 'farmer' | 'dealer'>(initialTrack);

  // Owner 4-Step Wizard State
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [draft, setDraft] = useState<OnboardingDraft>(INITIAL_DRAFT);
  const [customImplement, setCustomImplement] = useState('');
  const [stepErrors, setStepErrors] = useState<string[]>([]);
  const [ownerSubmitting, setOwnerSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<OwnerOnboardingSubmission | null>(null);

  // Farmer Registration State
  const [farmerName, setFarmerName] = useState('');
  const [farmerPhone, setFarmerPhone] = useState('');
  const [farmerOtpSent, setFarmerOtpSent] = useState(false);
  const [farmerOtp, setFarmerOtp] = useState('');
  const [farmerVillage, setFarmerVillage] = useState('');
  const [farmerMandal, setFarmerMandal] = useState('Siddipet Mandal');
  const [farmerDistrict, setFarmerDistrict] = useState('Siddipet');
  const [farmerCrops, setFarmerCrops] = useState<string[]>(['Paddy', 'Cotton']);
  const [farmerMessage, setFarmerMessage] = useState('');
  const [farmerError, setFarmerError] = useState('');

  // Dealer Registration State
  const [dealershipName, setDealershipName] = useState('');
  const [dealerOwnerName, setDealerOwnerName] = useState('');
  const [dealerGst, setDealerGst] = useState('');
  const [dealerPhone, setDealerPhone] = useState('');
  const [dealerVillage, setDealerVillage] = useState('');
  const [dealerMandal, setDealerMandal] = useState('Siddipet Mandal');
  const [dealerBrands, setDealerBrands] = useState<string[]>(['Mahindra', 'Shaktiman']);
  const [dealerMessage, setDealerMessage] = useState('');
  const [dealerError, setDealerError] = useState('');

  const handleToggleImplement = (imp: string) => {
    setDraft((prev) => ({
      ...prev,
      implements: prev.implements.includes(imp)
        ? prev.implements.filter((i) => i !== imp)
        : [...prev.implements, imp],
    }));
  };

  const handleAddCustomImplement = () => {
    const trimmed = customImplement.trim();
    if (!trimmed) return;
    if (!draft.implements.includes(trimmed)) {
      setDraft((prev) => ({ ...prev, implements: [...prev.implements, trimmed] }));
    }
    setCustomImplement('');
  };

  const handleFileChange = (
    field: 'rc' | 'photo',
    file: File | null | undefined
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (field === 'rc') {
        setDraft((prev) => ({
          ...prev,
          rcDocumentName: file.name,
          rcDocumentPreview: result || IMG_JOHN_DEERE,
        }));
      } else {
        setDraft((prev) => ({
          ...prev,
          tractorPhotoName: file.name,
          tractorPhotoPreview: result || IMG_MAHINDRA,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleNextStep = () => {
    const errs = validateOwnerOnboardingStep(step, draft);
    if (errs.length > 0) {
      setStepErrors(errs);
      return;
    }
    setStepErrors([]);
    if (step < 4) setStep((s) => (s + 1) as 1 | 2 | 3 | 4);
  };

  const handleSubmitOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateOwnerOnboardingStep(4, draft);
    if (errs.length > 0) {
      setStepErrors(errs);
      return;
    }
    setStepErrors([]);
    setOwnerSubmitting(true);
    try {
      const record = await onSubmitOwnerOnboarding({
        ownerName: draft.ownerName.trim(),
        phone: draft.phone.trim(),
        village: draft.village.trim(),
        mandal: draft.mandal,
        district: draft.district.trim(),
        tractorMakeModel: draft.tractorMakeModel.trim(),
        horsepower: Number(draft.horsepower),
        year: Number(draft.year),
        registrationNo: draft.registrationNo.trim().toUpperCase(),
        implements: draft.implements,
        hourlyRate: Number(draft.hourlyRate),
        dailyRate: Number(draft.dailyRate),
        fuelIncludedDefault: draft.fuelIncludedDefault,
        operatorDailyRate: Number(draft.operatorDailyRate) || 550,
        rcDocumentName: draft.rcDocumentName,
        rcDocumentPreview: draft.rcDocumentPreview,
        tractorPhotoName: draft.tractorPhotoName,
        tractorPhotoPreview: draft.tractorPhotoPreview,
        agreementClauses: draft.agreementClauses,
        digitalSignature: draft.digitalSignature.trim(),
      });
      setSubmittedRecord(record);
    } finally {
      setOwnerSubmitting(false);
    }
  };

  const handleRegisterFarmer = async (e: React.FormEvent) => {
    e.preventDefault();
    setFarmerError('');
    setFarmerMessage('');
    if (!farmerName.trim() || farmerPhone.replace(/\D/g, '').length < 10 || !farmerVillage.trim()) {
      setFarmerError('Please enter your name, 10-digit mobile number, and village.');
      return;
    }
    await onRegisterUser({
      name: farmerName.trim(),
      phone: farmerPhone.trim(),
      role: 'farmer',
      village: farmerVillage.trim(),
      mandal: farmerMandal,
      district: farmerDistrict.trim() || 'Siddipet',
      crops: farmerCrops,
    });
    setFarmerMessage(
      `Welcome ${farmerName.trim()}! Your Farmer account is active for ${farmerVillage}, ${farmerMandal}.`
    );
  };

  const handleRegisterDealer = async (e: React.FormEvent) => {
    e.preventDefault();
    setDealerError('');
    setDealerMessage('');
    if (
      !dealershipName.trim() ||
      !dealerOwnerName.trim() ||
      dealerGst.trim().length < 8 ||
      dealerPhone.replace(/\D/g, '').length < 10
    ) {
      setDealerError('Please enter dealership name, owner name, GST number, and a valid 10-digit phone.');
      return;
    }
    await onRegisterUser({
      name: dealershipName.trim(),
      phone: dealerPhone.trim(),
      role: 'dealer',
      village: dealerVillage.trim() || 'Siddipet Town',
      mandal: dealerMandal,
      district: 'Siddipet',
      dealershipName: dealershipName.trim(),
      gstNumber: dealerGst.trim().toUpperCase(),
      brandsStocked: dealerBrands,
    });
    setDealerMessage(
      `${dealershipName.trim()} registered! You are now signed in as a Dealer partner.`
    );
  };

  const stepsMeta = [
    { num: 1 as const, label: 'Personal & Village' },
    { num: 2 as const, label: 'Machinery & Rates' },
    { num: 3 as const, label: 'RC & Photos' },
    { num: 4 as const, label: 'Digital Agreement' },
  ];

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-10">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Page Heading */}
        <div>
          <h1 className="text-[28px] sm:text-[34px] font-bold text-[#143A28] tracking-[-0.02em]">
            Join the Agro Connect Network
          </h1>
          <p className="mt-1.5 text-[15px] text-[#4F5D55]">
            List your tractor for verified local rentals, register as a farmer, or onboard your agricultural dealership.
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div
          role="tablist"
          aria-label="Registration role"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-[#F2F0E8] p-1.5 rounded-[12px] border border-[#E5E3DC]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={roleTab === 'owner'}
            onClick={() => setRoleTab('owner')}
            className={`py-2.5 px-4 rounded-lg text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
              roleTab === 'owner'
                ? 'bg-[#143A28] text-white'
                : 'text-[#2B3A32] hover:bg-white/70'
            }`}
          >
            <Tractor className="w-4 h-4" aria-hidden="true" />
            Tractor Owner Onboarding
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={roleTab === 'farmer'}
            onClick={() => setRoleTab('farmer')}
            className={`py-2.5 px-4 rounded-lg text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
              roleTab === 'farmer'
                ? 'bg-[#143A28] text-white'
                : 'text-[#2B3A32] hover:bg-white/70'
            }`}
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            Farmer Registration
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={roleTab === 'dealer'}
            onClick={() => setRoleTab('dealer')}
            className={`py-2.5 px-4 rounded-lg text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer ${
              roleTab === 'dealer'
                ? 'bg-[#143A28] text-white'
                : 'text-[#2B3A32] hover:bg-white/70'
            }`}
          >
            <Building2 className="w-4 h-4" aria-hidden="true" />
            Dealer Registration
          </button>
        </div>

        {/* TAB 1: TRACTOR OWNER 4-STEP ONBOARDING WIZARD */}
        {roleTab === 'owner' && (
          <div className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            {submittedRecord ? (
              <div className="p-8 sm:p-10 text-center space-y-4" data-testid="owner-onboarding-success">
                <CheckCircle2 className="w-12 h-12 text-[#143A28] mx-auto" />
                <h2 className="text-[22px] font-bold text-[#143A28]">
                  Submitted for Admin RC Verification
                </h2>
                <p className="text-[14.5px] text-[#45534B] max-w-lg mx-auto leading-relaxed">
                  Application <strong className="font-mono">{submittedRecord.id}</strong> for{' '}
                  <strong>
                    {submittedRecord.tractorMakeModel} ({submittedRecord.horsepower} HP)
                  </strong>{' '}
                  by <strong>{submittedRecord.ownerName}</strong> ({submittedRecord.village},{' '}
                  {submittedRecord.mandal}) is queued for approval. Once approved in the Admin
                  Panel, your gold Verified Owner badge will appear live across the catalog and map.
                </p>
                <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="px-5 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold cursor-pointer"
                  >
                    Open Admin Panel to Verify Now
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmittedRecord(null);
                      setDraft(INITIAL_DRAFT);
                      setStep(1);
                    }}
                    className="px-5 py-2.5 rounded-lg border border-[#E5E3DC] text-[#143A28] text-[13.5px] font-semibold cursor-pointer"
                  >
                    List Another Machine
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Wizard Stepper Header */}
                <div className="px-6 py-4 bg-[#FAF9F5] border-b border-[#E5E3DC]">
                  <ol className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {stepsMeta.map((s) => {
                      const done = step > s.num;
                      const current = step === s.num;
                      return (
                        <li key={s.num} className="flex items-center gap-2.5">
                          <span
                            className={`w-7 h-7 rounded-full text-[12px] font-mono font-bold flex items-center justify-center shrink-0 ${
                              done
                                ? 'bg-[#2D5A43] text-white'
                                : current
                                  ? 'bg-[#143A28] text-white'
                                  : 'bg-white border border-[#E5E3DC] text-[#6B7870]'
                            }`}
                          >
                            {done ? <Check className="w-3.5 h-3.5" /> : s.num}
                          </span>
                          <span
                            className={`text-[12.5px] font-semibold ${
                              current ? 'text-[#143A28]' : 'text-[#55635B]'
                            }`}
                          >
                            {s.label}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                </div>

                <form onSubmit={handleSubmitOwner} className="p-6 sm:p-8 space-y-6">
                  {/* STEP 1: Personal & Location Details */}
                  {step === 1 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-[18px] font-bold text-[#143A28]">
                          Step 1 — Personal & Village Details
                        </h2>
                        <p className="text-[13.5px] text-[#55635B]">
                          Used to connect you with farmers within 5–25 km of your farm yard.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="own-name" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Owner Full Name
                          </label>
                          <input
                            id="own-name"
                            type="text"
                            value={draft.ownerName}
                            onChange={(e) => setDraft({ ...draft, ownerName: e.target.value })}
                            placeholder="e.g. Narsimha Reddy P."
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px] focus:outline-none focus:border-[#143A28]"
                          />
                        </div>

                        <div>
                          <label htmlFor="own-phone" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Mobile Number (10 digits)
                          </label>
                          <input
                            id="own-phone"
                            type="tel"
                            value={draft.phone}
                            onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                            placeholder="e.g. 9848012345"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px] focus:outline-none focus:border-[#143A28]"
                          />
                        </div>

                        <div>
                          <label htmlFor="own-village" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Village Name
                          </label>
                          <input
                            id="own-village"
                            type="text"
                            value={draft.village}
                            onChange={(e) => setDraft({ ...draft, village: e.target.value })}
                            placeholder="e.g. Chinnakodur"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px] focus:outline-none focus:border-[#143A28]"
                          />
                        </div>

                        <div>
                          <label htmlFor="own-mandal" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Mandal
                          </label>
                          <select
                            id="own-mandal"
                            value={draft.mandal}
                            onChange={(e) => {
                              const found = MANDALS.find((m) => m.name === e.target.value);
                              setDraft({
                                ...draft,
                                mandal: e.target.value,
                                district: found?.district || draft.district,
                              });
                            }}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px] focus:outline-none focus:border-[#143A28]"
                          >
                            {MANDALS.map((m) => (
                              <option key={m.id} value={m.name}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label htmlFor="own-district" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            District
                          </label>
                          <input
                            id="own-district"
                            type="text"
                            value={draft.district}
                            onChange={(e) => setDraft({ ...draft, district: e.target.value })}
                            className="w-full sm:w-1/2 px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px] focus:outline-none focus:border-[#143A28]"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: Machinery Details */}
                  {step === 2 && (
                    <div className="space-y-5">
                      <div>
                        <h2 className="text-[18px] font-bold text-[#143A28]">
                          Step 2 — Tractor Specifications, Implements & Rates
                        </h2>
                        <p className="text-[13.5px] text-[#55635B]">
                          State transparent hourly and daily pricing so farmers see clear costs upfront.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label htmlFor="mac-model" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Tractor Make & Model
                          </label>
                          <input
                            id="mac-model"
                            type="text"
                            value={draft.tractorMakeModel}
                            onChange={(e) =>
                              setDraft({ ...draft, tractorMakeModel: e.target.value })
                            }
                            placeholder="e.g. Mahindra 575 DI / Swaraj 855 FE"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px] focus:outline-none focus:border-[#143A28]"
                          />
                        </div>

                        <div>
                          <label htmlFor="mac-reg" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Tractor Registration Number
                          </label>
                          <input
                            id="mac-reg"
                            type="text"
                            value={draft.registrationNo}
                            onChange={(e) =>
                              setDraft({ ...draft, registrationNo: e.target.value })
                            }
                            placeholder="e.g. TS-36-AG-7721"
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px] uppercase focus:outline-none focus:border-[#143A28]"
                          />
                        </div>

                        <div>
                          <label htmlFor="mac-hp" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Horsepower (HP)
                          </label>
                          <input
                            id="mac-hp"
                            type="number"
                            value={draft.horsepower}
                            onChange={(e) => setDraft({ ...draft, horsepower: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px] focus:outline-none focus:border-[#143A28]"
                          />
                        </div>

                        <div>
                          <label htmlFor="mac-year" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Manufacture Year
                          </label>
                          <input
                            id="mac-year"
                            type="number"
                            value={draft.year}
                            onChange={(e) => setDraft({ ...draft, year: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px] focus:outline-none focus:border-[#143A28]"
                          />
                        </div>

                        <div>
                          <label htmlFor="mac-hourly" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Hourly Rental Rate (₹/hr)
                          </label>
                          <input
                            id="mac-hourly"
                            type="number"
                            value={draft.hourlyRate}
                            onChange={(e) => setDraft({ ...draft, hourlyRate: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px] focus:outline-none focus:border-[#143A28]"
                          />
                        </div>

                        <div>
                          <label htmlFor="mac-daily" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                            Daily Rental Rate (₹/day)
                          </label>
                          <input
                            id="mac-daily"
                            type="number"
                            value={draft.dailyRate}
                            onChange={(e) => setDraft({ ...draft, dailyRate: e.target.value })}
                            className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px] focus:outline-none focus:border-[#143A28]"
                          />
                        </div>
                      </div>

                      {/* Multi-select Implements + Custom Add */}
                      <div>
                        <span className="block text-[13px] font-semibold text-[#143A28] mb-2">
                          Available Implements (select all that you own)
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {COMMON_IMPLEMENTS.map((imp) => {
                            const checked = draft.implements.includes(imp);
                            return (
                              <label
                                key={imp}
                                className={`flex items-center gap-2 p-2.5 rounded-lg border text-[13px] cursor-pointer ${
                                  checked
                                    ? 'bg-[#FAF9F5] border-[#143A28] font-medium text-[#143A28]'
                                    : 'bg-white border-[#E5E3DC] text-[#45534B]'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => handleToggleImplement(imp)}
                                  className="accent-[#143A28]"
                                />
                                <span>{imp}</span>
                              </label>
                            );
                          })}
                        </div>

                        <div className="mt-3 flex gap-2">
                          <input
                            type="text"
                            value={customImplement}
                            onChange={(e) => setCustomImplement(e.target.value)}
                            placeholder="Add another implement (e.g. Laser Land Leveler)..."
                            aria-label="Add custom implement"
                            className="flex-1 px-3.5 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px] focus:outline-none focus:border-[#143A28]"
                          />
                          <button
                            type="button"
                            onClick={handleAddCustomImplement}
                            className="px-3.5 py-2 rounded-lg border border-[#143A28] text-[#143A28] hover:bg-[#143A28] hover:text-white text-[13px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: Verification & Documents Upload */}
                  {step === 3 && (
                    <div className="space-y-5">
                      <div>
                        <h2 className="text-[18px] font-bold text-[#143A28]">
                          Step 3 — RC Document & Tractor Photographs
                        </h2>
                        <p className="text-[13.5px] text-[#55635B]">
                          Our mandal operations admin reviews your Registration Certificate (RC) and machine photo before issuing the gold Verified Owner badge.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* RC Upload */}
                        <div className="border border-dashed border-[#2D5A43]/50 rounded-[12px] p-5 bg-[#FAF9F5] space-y-3">
                          <div className="flex items-center gap-2 text-[14px] font-bold text-[#143A28]">
                            <FileText className="w-4 h-4 text-[#2D5A43]" />
                            Tractor Registration Certificate (RC)
                          </div>
                          <p className="text-[12.5px] text-[#55635B]">
                            Upload clear photo or PDF scan of your Telangana / State Transport RC card.
                          </p>

                          <label className="block">
                            <span className="sr-only">Upload Tractor RC</span>
                            <input
                              type="file"
                              accept="image/*,.pdf"
                              onChange={(e) => handleFileChange('rc', e.target.files?.[0])}
                              className="block w-full text-[12.5px] text-[#45534B] file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-[12.5px] file:font-semibold file:bg-[#143A28] file:text-white hover:file:bg-[#2D5A43] cursor-pointer"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                rcDocumentName: `${prev.registrationNo || 'TS36AG7721'}_RC_Card.jpg`,
                                rcDocumentPreview: IMG_JOHN_DEERE,
                              }))
                            }
                            className="text-[12px] font-semibold text-[#2D5A43] underline underline-offset-2 cursor-pointer"
                          >
                            Attach sample RC scan for quick demo
                          </button>

                          {draft.rcDocumentName && (
                            <div className="p-2.5 rounded-lg bg-white border border-[#E5E3DC] flex items-center gap-3">
                              <Upload className="w-4 h-4 text-[#143A28] shrink-0" />
                              <span className="text-[12.5px] font-medium text-[#143A28] truncate">
                                {draft.rcDocumentName}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Tractor & Implement Photo Upload */}
                        <div className="border border-dashed border-[#2D5A43]/50 rounded-[12px] p-5 bg-[#FAF9F5] space-y-3">
                          <div className="flex items-center gap-2 text-[14px] font-bold text-[#143A28]">
                            <Tractor className="w-4 h-4 text-[#2D5A43]" />
                            Tractor & Implement Photograph
                          </div>
                          <p className="text-[12.5px] text-[#55635B]">
                            Daylight photo showing tractor front/side and attached implement.
                          </p>

                          <label className="block">
                            <span className="sr-only">Upload Tractor Photo</span>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleFileChange('photo', e.target.files?.[0])}
                              className="block w-full text-[12.5px] text-[#45534B] file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-[12.5px] file:font-semibold file:bg-[#143A28] file:text-white hover:file:bg-[#2D5A43] cursor-pointer"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() =>
                              setDraft((prev) => ({
                                ...prev,
                                tractorPhotoName: 'tractor_field_photo.jpg',
                                tractorPhotoPreview: IMG_MAHINDRA,
                              }))
                            }
                            className="text-[12px] font-semibold text-[#2D5A43] underline underline-offset-2 cursor-pointer"
                          >
                            Attach sample tractor field photo for quick demo
                          </button>

                          {draft.tractorPhotoPreview && (
                            <div className="rounded-lg overflow-hidden border border-[#E5E3DC] h-32 bg-[#EFECE3]">
                              <ResilientImage
                                src={draft.tractorPhotoPreview}
                                alt="Uploaded tractor preview"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 4: Digital Owner Agreement */}
                  {step === 4 && (
                    <div className="space-y-5">
                      <div>
                        <h2 className="text-[18px] font-bold text-[#143A28]">
                          Step 4 — Digital Owner Agreement
                        </h2>
                        <p className="text-[13.5px] text-[#55635B]">
                          Review and acknowledge all five Agro Connect partner standards before submitting for verification.
                        </p>
                      </div>

                      {/* Scrollable Readable Agreement Box */}
                      <div className="max-h-52 overflow-y-auto p-4 rounded-[10px] bg-[#FAF9F5] border border-[#E5E3DC] text-[13px] text-[#2B3A32] leading-relaxed space-y-2.5">
                        <p className="font-bold text-[#143A28]">
                          AGRO CONNECT LOCAL MACHINERY OWNER PARTNER AGREEMENT
                        </p>
                        <p>
                          1. <strong>Rate & Availability Commitment:</strong> The tractor owner confirms real-time calendar availability and honors the confirmed hourly, daily, or per-acre rate shared with the farmer prior to field dispatch.
                        </p>
                        <p>
                          2. <strong>Upfront Fuel & Operator Transparency:</strong> Whether diesel is included or borne by the renter, and whether a driver/operator is supplied at an additional charge, must be stated clearly before acceptance.
                        </p>
                        <p>
                          3. <strong>Field Damage & Accident Responsibility:</strong> Normal wear-and-tear remains with the owner; negligence or unauthorized use during self-drive is governed by documented pre-dispatch inspection photos.
                        </p>
                        <p>
                          4. <strong>Cancellation & Refund Policy:</strong> Free cancellation applies up to 12 hours prior to scheduled arrival. In case of owner breakdown or no-show, any online advance is refunded 100% to the farmer.
                        </p>
                        <p>
                          5. <strong>Platform Commission Clause (Completed Bookings Only):</strong> Listing on Agro Connect is free. The agreed 5% platform service commission is payable strictly and exclusively on successfully completed field bookings—zero commission is charged on inquiries, cancelled requests, or unconfirmed bookings.
                        </p>
                      </div>

                      {/* 5 Mandatory Checkboxes */}
                      <div className="space-y-2.5">
                        {(
                          [
                            {
                              key: 'priceAndAvailability',
                              label:
                                'I will confirm rental price and real-time tractor availability accurately for each request.',
                            },
                            {
                              key: 'fuelAndOperatorUpfront',
                              label:
                                'Fuel (diesel) and operator/driver charges will always be specified clearly upfront.',
                            },
                            {
                              key: 'damageAndAccidents',
                              label:
                                'Responsibility for equipment damage and field accidents is understood and agreed upon.',
                            },
                            {
                              key: 'cancellationAndRefund',
                              label:
                                'Cancellation and 100% no-show refund policy is documented and acknowledged.',
                            },
                            {
                              key: 'commissionOnlyOnCompletion',
                              label:
                                'Platform Commission Clause: I agree that platform commission (5%) is paid ONLY for successfully completed bookings.',
                            },
                          ] as const
                        ).map((clause) => (
                          <label
                            key={clause.key}
                            className="flex items-start gap-3 p-3 rounded-lg border border-[#E5E3DC] bg-white hover:bg-[#FAF9F5] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={draft.agreementClauses[clause.key]}
                              onChange={(e) =>
                                setDraft((prev) => ({
                                  ...prev,
                                  agreementClauses: {
                                    ...prev.agreementClauses,
                                    [clause.key]: e.target.checked,
                                  },
                                }))
                              }
                              className="mt-0.5 w-4 h-4 accent-[#143A28] shrink-0"
                            />
                            <span className="text-[13px] text-[#1A241E]">{clause.label}</span>
                          </label>
                        ))}
                      </div>

                      {/* Digital Signature */}
                      <div>
                        <label
                          htmlFor="own-signature"
                          className="block text-[13px] font-semibold text-[#143A28] mb-1"
                        >
                          Digital Signature (Type Owner Full Name)
                        </label>
                        <input
                          id="own-signature"
                          type="text"
                          value={draft.digitalSignature}
                          onChange={(e) =>
                            setDraft({ ...draft, digitalSignature: e.target.value })
                          }
                          placeholder={draft.ownerName || 'Type your full legal name'}
                          className="w-full sm:w-96 px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14.5px] font-semibold text-[#143A28] focus:outline-none focus:border-[#143A28]"
                        />
                      </div>
                    </div>
                  )}

                  {/* Validation Errors */}
                  {stepErrors.length > 0 && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-lg bg-[#FDF2F2] border border-[#F5C6C6] text-[#9B2C2C] text-[13px] space-y-1"
                    >
                      {stepErrors.map((err) => (
                        <div key={err}>• {err}</div>
                      ))}
                    </div>
                  )}

                  {/* Stepper Navigation Footer */}
                  <div className="pt-4 border-t border-[#EFECE4] flex items-center justify-between gap-3">
                    {step > 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setStepErrors([]);
                          setStep((s) => (s - 1) as 1 | 2 | 3 | 4);
                        }}
                        className="px-4 py-2.5 rounded-lg border border-[#E5E3DC] text-[#1A241E] hover:bg-[#FAF9F5] text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Back
                      </button>
                    ) : (
                      <span className="text-[12.5px] text-[#6B7870]">Step 1 of 4</span>
                    )}

                    {step < 4 ? (
                      <button
                        type="button"
                        onClick={handleNextStep}
                        className="px-5 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Continue to Step {step + 1}
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <button
                        type="submit"
                        disabled={ownerSubmitting}
                        className="px-6 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <ShieldCheck className="w-4 h-4 text-[#D99B26]" />
                        {ownerSubmitting ? 'Submitting...' : 'Submit for Admin Verification'}
                      </button>
                    )}
                  </div>
                </form>
              </>
            )}
          </div>
        )}

        {/* TAB 2: FARMER REGISTRATION */}
        {roleTab === 'farmer' && (
          <form
            onSubmit={handleRegisterFarmer}
            className="bg-white border border-[#E5E3DC] rounded-[12px] p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="text-[19px] font-bold text-[#143A28]">Farmer Registration</h2>
              <p className="text-[13.5px] text-[#55635B] mt-0.5">
                Quick phone-based signup to book verified nearby tractors and track field requests.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-f-name" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  Farmer Full Name
                </label>
                <input
                  id="reg-f-name"
                  type="text"
                  value={farmerName}
                  onChange={(e) => setFarmerName(e.target.value)}
                  placeholder="e.g. K. Yadagiri"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="reg-f-phone" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  Mobile Number (OTP-Ready)
                </label>
                <div className="flex gap-2">
                  <input
                    id="reg-f-phone"
                    type="tel"
                    value={farmerPhone}
                    onChange={(e) => setFarmerPhone(e.target.value)}
                    placeholder="98480 00000"
                    className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px]"
                  />
                  <button
                    type="button"
                    onClick={() => setFarmerOtpSent(true)}
                    className="px-3 py-2 rounded-lg border border-[#143A28] text-[#143A28] text-[12.5px] font-semibold whitespace-nowrap cursor-pointer"
                  >
                    {farmerOtpSent ? 'OTP Sent' : 'Send OTP'}
                  </button>
                </div>
              </div>

              {farmerOtpSent && (
                <div className="sm:col-span-2">
                  <label htmlFor="reg-f-otp" className="block text-[12.5px] font-semibold text-[#2D5A43] mb-1">
                    Enter 4-Digit SMS OTP (Demo: 1234)
                  </label>
                  <input
                    id="reg-f-otp"
                    type="text"
                    maxLength={4}
                    value={farmerOtp}
                    onChange={(e) => setFarmerOtp(e.target.value)}
                    placeholder="1234"
                    className="w-36 px-3.5 py-2 rounded-lg border border-[#143A28] bg-white font-mono text-[14px] tracking-widest"
                  />
                </div>
              )}

              <div>
                <label htmlFor="reg-f-village" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  Village
                </label>
                <input
                  id="reg-f-village"
                  type="text"
                  value={farmerVillage}
                  onChange={(e) => setFarmerVillage(e.target.value)}
                  placeholder="e.g. Nangnoor"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="reg-f-mandal" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  Mandal & District
                </label>
                <select
                  id="reg-f-mandal"
                  value={farmerMandal}
                  onChange={(e) => {
                    const m = MANDALS.find((x) => x.name === e.target.value);
                    setFarmerMandal(e.target.value);
                    if (m) setFarmerDistrict(m.district);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px]"
                >
                  {MANDALS.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name} ({m.district})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-semibold text-[#143A28] mb-2">
                Primary Crops Grown
              </span>
              <div className="flex flex-wrap gap-2">
                {ALL_CROP_CATEGORIES.map((crop) => {
                  const active = farmerCrops.includes(crop);
                  return (
                    <button
                      key={crop}
                      type="button"
                      onClick={() =>
                        setFarmerCrops((prev) =>
                          prev.includes(crop) ? prev.filter((c) => c !== crop) : [...prev, crop]
                        )
                      }
                      className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium border cursor-pointer ${
                        active
                          ? 'bg-[#143A28] text-white border-[#143A28]'
                          : 'bg-[#FAF9F5] text-[#2B3A32] border-[#E5E3DC]'
                      }`}
                    >
                      {crop}
                    </button>
                  );
                })}
              </div>
            </div>

            {farmerError && (
              <p role="alert" className="text-[13px] text-[#9B2C2C] font-medium">
                {farmerError}
              </p>
            )}
            {farmerMessage && (
              <div className="p-3.5 rounded-lg bg-[#EDF5F0] border border-[#C8DED0] text-[#143A28] text-[13.5px] font-medium">
                {farmerMessage}
              </div>
            )}

            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer"
            >
              Complete Farmer Registration
            </button>
          </form>
        )}

        {/* TAB 3: DEALER REGISTRATION */}
        {roleTab === 'dealer' && (
          <form
            onSubmit={handleRegisterDealer}
            className="bg-white border border-[#E5E3DC] rounded-[12px] p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="text-[19px] font-bold text-[#143A28]">
                Agricultural Dealer Registration (Sales & Bulk Rentals)
              </h2>
              <p className="text-[13.5px] text-[#55635B] mt-0.5">
                List new tractors, certified pre-owned stock, and farm implements directly to farmers across surrounding mandals.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-d-biz" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  Dealership Name
                </label>
                <input
                  id="reg-d-biz"
                  type="text"
                  value={dealershipName}
                  onChange={(e) => setDealershipName(e.target.value)}
                  placeholder="e.g. Kakatiya Agri Machinery"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="reg-d-owner" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  Proprietor / Manager Name
                </label>
                <input
                  id="reg-d-owner"
                  type="text"
                  value={dealerOwnerName}
                  onChange={(e) => setDealerOwnerName(e.target.value)}
                  placeholder="e.g. Sudhakar Rao"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="reg-d-gst" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  GSTIN / Business Registration
                </label>
                <input
                  id="reg-d-gst"
                  type="text"
                  value={dealerGst}
                  onChange={(e) => setDealerGst(e.target.value)}
                  placeholder="36AABCK1234M1Z5"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px] uppercase"
                />
              </div>

              <div>
                <label htmlFor="reg-d-phone" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  Business Phone
                </label>
                <input
                  id="reg-d-phone"
                  type="tel"
                  value={dealerPhone}
                  onChange={(e) => setDealerPhone(e.target.value)}
                  placeholder="98490 11223"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="reg-d-village" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  Showroom / Yard Location
                </label>
                <input
                  id="reg-d-village"
                  type="text"
                  value={dealerVillage}
                  onChange={(e) => setDealerVillage(e.target.value)}
                  placeholder="e.g. Siddipet Bypass Road"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px]"
                />
              </div>

              <div>
                <label htmlFor="reg-d-mandal" className="block text-[13px] font-semibold text-[#143A28] mb-1">
                  Primary Mandal
                </label>
                <select
                  id="reg-d-mandal"
                  value={dealerMandal}
                  onChange={(e) => setDealerMandal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px]"
                >
                  {MANDALS.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-[13px] font-semibold text-[#143A28] mb-2">
                Machinery Brands Stocked
              </span>
              <div className="flex flex-wrap gap-2">
                {BRANDS_LIST.map((b) => {
                  const active = dealerBrands.includes(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      onClick={() =>
                        setDealerBrands((prev) =>
                          prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
                        )
                      }
                      className={`px-3 py-1.5 rounded-md text-[12.5px] font-medium border cursor-pointer ${
                        active
                          ? 'bg-[#143A28] text-white border-[#143A28]'
                          : 'bg-[#FAF9F5] text-[#2B3A32] border-[#E5E3DC]'
                      }`}
                    >
                      {b}
                    </button>
                  );
                })}
              </div>
            </div>

            {dealerError && (
              <p role="alert" className="text-[13px] text-[#9B2C2C] font-medium">
                {dealerError}
              </p>
            )}
            {dealerMessage && (
              <div className="p-3.5 rounded-lg bg-[#EDF5F0] border border-[#C8DED0] text-[#143A28] text-[13.5px] font-medium">
                {dealerMessage}
              </div>
            )}

            <button
              type="submit"
              className="px-6 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold cursor-pointer"
            >
              Register Dealership
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
