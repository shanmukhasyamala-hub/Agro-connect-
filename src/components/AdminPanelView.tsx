import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  FileCheck2,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AgriProduct,
  AgriProductVertical,
  AvailabilityStatus,
  BookingRecord,
  BookingStatus,
  EquipmentItem,
  MachineryCategory,
  OwnerOnboardingSubmission,
} from '../types/agro';
import { useAuth } from '../context/AuthContext';
import {
  calculateAdminCommissionSummary,
  formatINR,
} from '../utils/agroLogic';
import { ADMIN_EMAIL, isAuthorizedAdminEmail } from '../utils/firebaseHelpers';
import { ResilientImage, VerifiedBadge } from './AgroLogo';

interface AdminPanelViewProps {
  submissions: OwnerOnboardingSubmission[];
  bookings: BookingRecord[];
  equipment: EquipmentItem[];
  agriProducts: AgriProduct[];
  cropCategories: string[];
  onApproveSubmission: (
    submissionId: string,
    decision: 'verified' | 'changes_requested' | 'rejected',
    adminNote?: string
  ) => Promise<void>;
  onUpdateBooking: (
    bookingId: string,
    patch: { status?: BookingStatus; ownerConfirmedRate?: number }
  ) => Promise<void>;
  onCreateEquipment: (payload: Partial<EquipmentItem>) => Promise<void>;
  onPatchEquipment: (equipmentId: string, patch: Partial<EquipmentItem>) => Promise<void>;
  onDeleteEquipment: (equipmentId: string) => Promise<void>;
  onCreateProduct: (payload: Partial<AgriProduct>) => Promise<void>;
  onPatchProduct: (productId: string, patch: Partial<AgriProduct>) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onAddCropCategory: (crop: string) => Promise<void>;
  onReturnHome: () => void;
}

type CatalogFilterTab = 'equipment' | AgriProductVertical;

const VERTICAL_LABELS: Record<AgriProductVertical, string> = {
  seeds: 'Seeds',
  fertilizers: 'Fertilizers',
  'crop-protection': 'Crop Protection',
  organic: 'Organic Products',
};

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  submissions,
  bookings,
  equipment,
  agriProducts,
  cropCategories,
  onApproveSubmission,
  onUpdateBooking,
  onCreateEquipment,
  onPatchEquipment,
  onDeleteEquipment,
  onCreateProduct,
  onPatchProduct,
  onDeleteProduct,
  onAddCropCategory,
  onReturnHome,
}) => {
  const { firebaseUser, isAdmin, signInAdminWithEmail, signOutUser } = useAuth();

  // Admin Firebase Email/Password Sign-In Form State (no hardcoded passwords)
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard Tabs & Modals
  const [activeTab, setActiveTab] = useState<'approvals' | 'catalog' | 'bookings'>('approvals');
  const [catalogVertical, setCatalogVertical] = useState<CatalogFilterTab>('equipment');
  const [inspectSub, setInspectSub] = useState<OwnerOnboardingSubmission | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [newCrop, setNewCrop] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Inline Edit Price / Availability State
  const [editingEqId, setEditingEqId] = useState<string | null>(null);
  const [editEqRate, setEditEqRate] = useState<string>('');
  const [editEqAvailability, setEditEqAvailability] = useState<AvailabilityStatus>('Available Today');

  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [editProdPrice, setEditProdPrice] = useState<string>('');
  const [editProdInStock, setEditProdInStock] = useState<boolean>(true);

  // Add New Equipment Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [eqTitle, setEqTitle] = useState('');
  const [eqBrand, setEqBrand] = useState('');
  const [eqHp, setEqHp] = useState('47');
  const [eqMode, setEqMode] = useState<'rent' | 'buy'>('rent');
  const [eqCategory, setEqCategory] = useState<MachineryCategory>('Utility Tractors');
  const [eqDailyRate, setEqDailyRate] = useState('1350');
  const [eqSalePrice, setEqSalePrice] = useState('680000');
  const [eqVillage, setEqVillage] = useState('Chinnakodur');
  const [eqOwnerName, setEqOwnerName] = useState('');

  // Add New Agri-Product Form State
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodPackSize, setProdPackSize] = useState('5 kg Bag');
  const [prodPrice, setProdPrice] = useState('650');
  const [prodMrp, setProdMrp] = useState('740');
  const [prodSubCat, setProdSubCat] = useState('Certified');
  const [prodSummary, setProdSummary] = useState('');
  const [formBusy, setFormBusy] = useState(false);

  const commissionSummary = useMemo(
    () => calculateAdminCommissionSummary(bookings),
    [bookings]
  );

  const pendingCount = submissions.filter((s) => s.status === 'pending').length;

  const filteredProducts = useMemo(
    () =>
      catalogVertical === 'equipment'
        ? []
        : agriProducts.filter((p) => p.vertical === catalogVertical),
    [agriProducts, catalogVertical]
  );

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!adminEmail.trim() || !adminPassword) {
      setLoginError('Enter your authorized administrator email and password.');
      return;
    }
    setLoginBusy(true);
    try {
      await signInAdminWithEmail(adminEmail, adminPassword);
      setAdminPassword('');
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Unable to sign in. Check your credentials.'
      );
    } finally {
      setLoginBusy(false);
    }
  };

  const handleAdminSignOut = async () => {
    await signOutUser();
    onReturnHome();
  };

  // STRICT PROTECTED ADMIN GATE — Requires Firebase Auth with ADMIN_EMAIL
  const authorized = isAdmin && isAuthorizedAdminEmail(firebaseUser?.email);

  if (!authorized) {
    const signedInNonAdmin = Boolean(firebaseUser && !authorized);
    return (
      <div
        className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-14 px-4 flex items-center justify-center"
        data-testid="admin-login-gate"
      >
        <div className="max-w-md w-full bg-white border border-[#E5E3DC] rounded-[14px] p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-[10px] bg-[#143A28] text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#D99B26]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#2D5A43]">
                Restricted Operations Portal
              </p>
              <h1 className="text-[22px] font-bold text-[#143A28] tracking-[-0.02em] mt-0.5">
                Agro Connect Admin Sign In
              </h1>
              <p className="text-[13px] text-[#55635B] mt-1 leading-relaxed">
                Authenticate with your Firebase administrator email and password to manage owner RC approvals, catalog items, and booking commissions.
              </p>
            </div>
          </div>

          {signedInNonAdmin && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#FEF8EC] border border-[#F2DCB0] text-[12.5px] text-[#7D530C] space-y-2"
            >
              <p>
                Currently signed in as <strong>{firebaseUser?.email || firebaseUser?.phoneNumber}</strong>,
                which is not authorized for the Admin Panel. Sign in below with the administrator account.
              </p>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="text-[12px] font-semibold text-[#143A28] underline underline-offset-2 cursor-pointer"
              >
                Sign out current session
              </button>
            </div>
          )}

          {loginError && (
            <div
              role="alert"
              data-testid="admin-login-error"
              className="p-3.5 rounded-lg bg-[#FDF2F2] border border-[#F5C6C6] text-[12.5px] text-[#9B2C2C] flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email-input"
                className="block text-[12.5px] font-semibold text-[#143A28] mb-1.5"
              >
                Administrator Email
              </label>
              <input
                id="admin-email-input"
                data-testid="admin-email-input"
                type="email"
                autoComplete="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@agroconnect.in"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px] text-[#1A241E] focus:outline-none focus:border-[#143A28]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password-input"
                className="block text-[12.5px] font-semibold text-[#143A28] mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password-input"
                data-testid="admin-password-input"
                type="password"
                autoComplete="current-password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Enter Firebase password"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[14px] text-[#1A241E] focus:outline-none focus:border-[#143A28]"
              />
            </div>

            <button
              type="submit"
              disabled={loginBusy}
              data-testid="admin-login-submit"
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[14px] font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {loginBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying with Firebase...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#D99B26]" />
                  Sign In to Admin Dashboard
                </>
              )}
            </button>
          </form>

          <div className="pt-4 border-t border-[#EFECE4] flex items-center justify-between text-[12.5px]">
            <button
              type="button"
              onClick={onReturnHome}
              className="inline-flex items-center gap-1.5 font-medium text-[#55635B] hover:text-[#143A28] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Home
            </button>
            <span className="text-[11.5px] text-[#7A8780]">Firebase Auth Protected</span>
          </div>
        </div>
      </div>
    );
  }

  const handleDecision = async (
    id: string,
    decision: 'verified' | 'changes_requested' | 'rejected',
    note?: string
  ) => {
    setBusyId(id);
    try {
      await onApproveSubmission(id, decision, note);
      if (inspectSub?.id === id) setInspectSub(null);
      setChangeNote('');
    } finally {
      setBusyId(null);
    }
  };

  const handleBookingAction = async (
    id: string,
    patch: { status?: BookingStatus; ownerConfirmedRate?: number }
  ) => {
    setBusyId(id);
    try {
      await onUpdateBooking(id, patch);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCrop.trim()) return;
    await onAddCropCategory(newCrop.trim());
    setNewCrop('');
  };

  const handleSaveEquipmentEdit = async (eq: EquipmentItem) => {
    setBusyId(eq.id);
    try {
      const numericPrice = Math.max(100, Number(editEqRate) || 0);
      const patch: Partial<EquipmentItem> =
        eq.mode === 'buy'
          ? { salePrice: numericPrice, availability: editEqAvailability }
          : { dailyRate: numericPrice, availability: editEqAvailability };
      await onPatchEquipment(eq.id, patch);
      setEditingEqId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveProductEdit = async (prod: AgriProduct) => {
    setBusyId(prod.id);
    try {
      const numericPrice = Math.max(1, Number(editProdPrice) || prod.price);
      await onPatchProduct(prod.id, { price: numericPrice, inStock: editProdInStock });
      setEditingProdId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormBusy(true);
    try {
      if (catalogVertical === 'equipment') {
        if (!eqTitle.trim() || !eqBrand.trim()) return;
        await onCreateEquipment({
          title: eqTitle.trim(),
          brand: eqBrand.trim(),
          horsepower: Number(eqHp) || 47,
          mode: eqMode,
          category: eqCategory,
          dailyRate: eqMode === 'rent' ? Number(eqDailyRate) || 1350 : undefined,
          hourlyRate: eqMode === 'rent' ? Math.round((Number(eqDailyRate) || 1350) / 3) : undefined,
          salePrice: eqMode === 'buy' ? Number(eqSalePrice) || 680000 : undefined,
          village: eqVillage.trim() || 'Chinnakodur',
          ownerName: eqOwnerName.trim() || 'Agro Connect Verified Partner',
          ownerVerified: true,
        });
        setEqTitle('');
        setEqBrand('');
        setEqOwnerName('');
      } else {
        if (!prodName.trim() || !prodBrand.trim()) return;
        await onCreateProduct({
          vertical: catalogVertical,
          name: prodName.trim(),
          brand: prodBrand.trim(),
          packSize: prodPackSize.trim() || '5 kg Pack',
          price: Number(prodPrice) || 650,
          mrp: Number(prodMrp) || 740,
          subCategory: prodSubCat.trim() || 'Certified',
          summary: prodSummary.trim(),
          inStock: true,
        });
        setProdName('');
        setProdBrand('');
        setProdSummary('');
      }
      setShowAddForm(false);
    } finally {
      setFormBusy(false);
    }
  };

  return (
    <div className="bg-[#FAF9F5] min-h-[calc(100vh-64px)] py-8" data-testid="admin-dashboard">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header with Sign Out */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E5E3DC]">
          <div>
            <div className="inline-flex items-center gap-2 text-[12px] font-semibold text-[#2D5A43] mb-1">
              <ShieldCheck className="w-4 h-4 text-[#D99B26]" />
              <span>Authenticated Admin: {firebaseUser?.email || ADMIN_EMAIL}</span>
            </div>
            <h1 className="text-[26px] sm:text-[28px] font-bold text-[#143A28] tracking-[-0.02em]">
              Admin Verification &amp; Operations Dashboard
            </h1>
            <p className="mt-1 text-[14px] text-[#55635B]">
              Approve tractor owner RC applications, manage equipment and agri-input listings, and monitor completed booking commissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div
              role="tablist"
              aria-label="Admin sections"
              className="flex items-center gap-1 bg-[#F2F0E8] p-1 rounded-lg border border-[#E5E3DC] overflow-x-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'approvals'}
                onClick={() => setActiveTab('approvals')}
                className={`px-3.5 py-2 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                  activeTab === 'approvals'
                    ? 'bg-[#143A28] text-white'
                    : 'text-[#2B3A32] hover:text-[#143A28]'
                }`}
              >
                Pending Approvals ({pendingCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'catalog'}
                onClick={() => setActiveTab('catalog')}
                className={`px-3.5 py-2 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                  activeTab === 'catalog'
                    ? 'bg-[#143A28] text-white'
                    : 'text-[#2B3A32] hover:text-[#143A28]'
                }`}
              >
                Equipment &amp; Product Manager
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'bookings'}
                onClick={() => setActiveTab('bookings')}
                className={`px-3.5 py-2 rounded-md text-[13px] font-semibold whitespace-nowrap cursor-pointer ${
                  activeTab === 'bookings'
                    ? 'bg-[#143A28] text-white'
                    : 'text-[#2B3A32] hover:text-[#143A28]'
                }`}
              >
                Bookings &amp; Availability ({bookings.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleAdminSignOut()}
              data-testid="admin-signout-btn"
              className="px-3.5 py-2 rounded-lg border border-[#E5E3DC] bg-white hover:border-[#9B2C2C] text-[#9B2C2C] text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">Pending RC Approvals</div>
            <div className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
              {pendingCount}
            </div>
            <div className="text-[12px] text-[#6B7870] mt-0.5">
              {submissions.filter((s) => s.status === 'verified').length} verified ·{' '}
              {submissions.filter((s) => s.status === 'rejected').length} rejected
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">Live Catalog Items</div>
            <div className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
              {equipment.length + agriProducts.length}
            </div>
            <div className="text-[12px] text-[#6B7870] mt-0.5">
              {equipment.length} machinery · {agriProducts.length} agri-inputs
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">
              Earned Commission (Completed Only)
            </div>
            <div
              className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]"
              data-testid="admin-earned-commission"
            >
              {formatINR(commissionSummary.earnedCommissionTotal)}
            </div>
            <div className="text-[12px] text-[#2D5A43] mt-0.5">
              5% strictly on {commissionSummary.completedBookingsCount} completed bookings
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">
              Completed Gross Volume
            </div>
            <div className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
              {formatINR(commissionSummary.completedGrossVolume)}
            </div>
            <div className="text-[12px] text-[#6B7870] mt-0.5">
              {commissionSummary.activeBookingsCount} active · {commissionSummary.cancelledBookingsCount} cancelled
            </div>
          </div>
        </section>

        {/* TAB 1: PENDING OWNER APPROVALS */}
        {activeTab === 'approvals' && (
          <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC]">
              <h2 className="text-[16px] font-bold text-[#143A28]">
                Pending Owner Approvals — RC Documents, Photos &amp; Agreements
              </h2>
              <p className="text-[12.5px] text-[#55635B]">
                Approving an application immediately issues the Harvest Gold Verified Owner badge and publishes the tractor live on the map.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                    <th className="py-3 px-5">Owner &amp; Village</th>
                    <th className="py-3 px-4">Machinery &amp; HP</th>
                    <th className="py-3 px-4">RC &amp; Photos</th>
                    <th className="py-3 px-4">Signed Agreement</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-[13.5px]">
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-[#FAF9F5]/60">
                      <td className="py-4 px-5">
                        <div className="font-bold text-[#143A28]">{sub.ownerName}</div>
                        <div className="text-[12px] text-[#55635B]">
                          {sub.village}, {sub.mandal} · <span className="font-mono">{sub.phone}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-[#1A241E]">
                          {sub.tractorMakeModel} ({sub.horsepower} HP)
                        </div>
                        <div className="text-[12px] text-[#55635B] font-mono tabular-nums">
                          {sub.registrationNo} · {formatINR(sub.dailyRate)}/day
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setInspectSub(sub)}
                          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2D5A43] hover:text-[#143A28] underline underline-offset-2 whitespace-nowrap cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          Inspect RC &amp; Photo
                        </button>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#143A28]">
                          <FileCheck2 className="w-4 h-4 text-[#2D5A43] shrink-0" />
                          Signed ({sub.digitalSignature})
                        </span>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        {sub.status === 'verified' ? (
                          <VerifiedBadge label="Verified Owner" />
                        ) : sub.status === 'rejected' ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#9B2C2C] whitespace-nowrap">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Rejected
                          </span>
                        ) : sub.status === 'changes_requested' ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#9B2C2C] whitespace-nowrap">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Changes Requested
                          </span>
                        ) : (
                          <span className="text-[12px] font-semibold text-[#9A6B12] whitespace-nowrap">
                            Pending Review
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right">
                        <div className="inline-flex items-center gap-2 justify-end">
                          {sub.status !== 'verified' && (
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() => handleDecision(sub.id, 'verified')}
                              className="px-3 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              Approve &amp; Issue Verified Badge
                            </button>
                          )}
                          {sub.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() =>
                                handleDecision(
                                  sub.id,
                                  'rejected',
                                  'RC registration details could not be verified.'
                                )
                              }
                              className="px-3 py-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] text-[12px] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 2: EQUIPMENT & PRODUCT MANAGER (FULL CRUD ACROSS ALL 5 VERTICALS) */}
        {activeTab === 'catalog' && (
          <div className="space-y-6">
            <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-[16px] font-bold text-[#143A28]">
                    Equipment &amp; Product Manager
                  </h2>
                  <p className="text-[12.5px] text-[#55635B]">
                    Add new items, edit prices or availability, or delete listings across Equipment, Seeds, Fertilizers, Crop Protection, and Organic Products.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowAddForm((prev) => !prev)}
                  className="px-3.5 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
                >
                  <Plus className="w-4 h-4" />
                  {showAddForm
                    ? 'Close Form'
                    : `Add ${catalogVertical === 'equipment' ? 'Equipment' : VERTICAL_LABELS[catalogVertical]}`}
                </button>
              </div>

              {/* Vertical Selector Bar */}
              <div className="px-6 py-3 bg-[#FAF9F5] border-b border-[#E5E3DC] flex items-center gap-1.5 overflow-x-auto">
                {(
                  [
                    ['equipment', `Equipment (${equipment.length})`],
                    ['seeds', `Seeds (${agriProducts.filter((p) => p.vertical === 'seeds').length})`],
                    [
                      'fertilizers',
                      `Fertilizers (${agriProducts.filter((p) => p.vertical === 'fertilizers').length})`,
                    ],
                    [
                      'crop-protection',
                      `Crop Protection (${agriProducts.filter((p) => p.vertical === 'crop-protection').length})`,
                    ],
                    [
                      'organic',
                      `Organic Products (${agriProducts.filter((p) => p.vertical === 'organic').length})`,
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setCatalogVertical(key);
                      setEditingEqId(null);
                      setEditingProdId(null);
                    }}
                    className={`px-3 py-1.5 rounded-md text-[12.5px] font-semibold whitespace-nowrap border cursor-pointer ${
                      catalogVertical === key
                        ? 'bg-[#143A28] text-white border-[#143A28]'
                        : 'bg-white text-[#2B3A32] border-[#E5E3DC] hover:border-[#143A28]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Add Item Inline Form */}
              {showAddForm && (
                <form
                  onSubmit={handleCreateItemSubmit}
                  className="p-6 bg-[#FAF9F5] border-b border-[#E5E3DC] space-y-4"
                >
                  <h3 className="text-[14.5px] font-bold text-[#143A28]">
                    {catalogVertical === 'equipment'
                      ? 'Add New Farm Machinery Listing'
                      : `Add New ${VERTICAL_LABELS[catalogVertical]} Product`}
                  </h3>

                  {catalogVertical === 'equipment' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <input
                        type="text"
                        required
                        value={eqTitle}
                        onChange={(e) => setEqTitle(e.target.value)}
                        placeholder="Equipment Title (e.g. Mahindra Yuvo 575)"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      <input
                        type="text"
                        required
                        value={eqBrand}
                        onChange={(e) => setEqBrand(e.target.value)}
                        placeholder="Brand (e.g. Mahindra, Swaraj)"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      <select
                        value={eqMode}
                        onChange={(e) => setEqMode(e.target.value as 'rent' | 'buy')}
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      >
                        <option value="rent">For Rent (Map &amp; Rentals)</option>
                        <option value="buy">For Sale (Dealer Catalog)</option>
                      </select>
                      <select
                        value={eqCategory}
                        onChange={(e) => setEqCategory(e.target.value as MachineryCategory)}
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      >
                        <option value="Utility Tractors">Utility Tractors</option>
                        <option value="Row Crop">Row Crop</option>
                        <option value="Tillage">Tillage / Rotavator</option>
                        <option value="Harvest">Harvest</option>
                        <option value="Sprayers">Sprayers</option>
                      </select>
                      <input
                        type="number"
                        min={15}
                        value={eqHp}
                        onChange={(e) => setEqHp(e.target.value)}
                        placeholder="HP (e.g. 47)"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      {eqMode === 'rent' ? (
                        <input
                          type="number"
                          min={200}
                          value={eqDailyRate}
                          onChange={(e) => setEqDailyRate(e.target.value)}
                          placeholder="Daily Rate (₹)"
                          className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                        />
                      ) : (
                        <input
                          type="number"
                          min={10000}
                          value={eqSalePrice}
                          onChange={(e) => setEqSalePrice(e.target.value)}
                          placeholder="Sale Price (₹)"
                          className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                        />
                      )}
                      <input
                        type="text"
                        value={eqVillage}
                        onChange={(e) => setEqVillage(e.target.value)}
                        placeholder="Village"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      <input
                        type="text"
                        value={eqOwnerName}
                        onChange={(e) => setEqOwnerName(e.target.value)}
                        placeholder="Owner / Dealer Name"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={prodName}
                        onChange={(e) => setProdName(e.target.value)}
                        placeholder="Product Name"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      <input
                        type="text"
                        required
                        value={prodBrand}
                        onChange={(e) => setProdBrand(e.target.value)}
                        placeholder="Brand / Manufacturer"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      <input
                        type="text"
                        value={prodPackSize}
                        onChange={(e) => setProdPackSize(e.target.value)}
                        placeholder="Pack Size (e.g. 5 kg Bag, 1 L Bottle)"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        value={prodPrice}
                        onChange={(e) => setProdPrice(e.target.value)}
                        placeholder="Selling Price (₹)"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      <input
                        type="number"
                        min={1}
                        value={prodMrp}
                        onChange={(e) => setProdMrp(e.target.value)}
                        placeholder="MRP (₹)"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      <input
                        type="text"
                        value={prodSubCat}
                        onChange={(e) => setProdSubCat(e.target.value)}
                        placeholder="Sub-category / Tag (e.g. Hybrid, Bio-Pesticide)"
                        className="px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                      <input
                        type="text"
                        value={prodSummary}
                        onChange={(e) => setProdSummary(e.target.value)}
                        placeholder="Short agronomic summary..."
                        className="sm:col-span-2 lg:col-span-3 px-3 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[13px]"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="px-3.5 py-2 rounded-lg border border-[#E5E3DC] bg-white text-[12.5px] font-semibold text-[#45534B] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={formBusy}
                      className="px-4 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" />
                      Save to Live Storefront
                    </button>
                  </div>
                </form>
              )}

              {/* TABLE: EQUIPMENT OR AGRI-PRODUCTS */}
              <div className="overflow-x-auto">
                {catalogVertical === 'equipment' ? (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                        <th className="py-3 px-5">Listing</th>
                        <th className="py-3 px-4">Owner / Dealer</th>
                        <th className="py-3 px-4">Price</th>
                        <th className="py-3 px-4">Availability</th>
                        <th className="py-3 px-4">Verified</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] text-[13px]">
                      {equipment.map((eq) => {
                        const isEditing = editingEqId === eq.id;
                        return (
                          <tr key={eq.id} className="hover:bg-[#FAF9F5]/60">
                            <td className="py-3 px-5">
                              <div className="font-bold text-[#143A28]">{eq.title}</div>
                              <div className="text-[12px] text-[#55635B]">
                                {eq.village}, {eq.mandal} · {eq.horsepower} HP ·{' '}
                                {eq.mode === 'buy' ? 'For Sale' : 'Rental'}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-[#1A241E]">{eq.ownerName}</td>
                            <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#143A28]">
                              {isEditing ? (
                                <input
                                  type="number"
                                  value={editEqRate}
                                  onChange={(e) => setEditEqRate(e.target.value)}
                                  className="w-28 px-2 py-1 rounded border border-[#143A28] bg-white text-[12.5px]"
                                />
                              ) : eq.mode === 'buy' ? (
                                formatINR(eq.salePrice ?? 0)
                              ) : (
                                `${formatINR(eq.dailyRate ?? 0)}/day`
                              )}
                            </td>
                            <td className="py-3 px-4">
                              {isEditing ? (
                                <select
                                  value={editEqAvailability}
                                  onChange={(e) =>
                                    setEditEqAvailability(e.target.value as AvailabilityStatus)
                                  }
                                  className="px-2 py-1 rounded border border-[#143A28] bg-white text-[12.5px]"
                                >
                                  <option value="Available Today">Available Today</option>
                                  <option value="Available Tomorrow">Available Tomorrow</option>
                                  <option value="Booked">Booked</option>
                                  <option value="For Sale">For Sale</option>
                                </select>
                              ) : (
                                <span className="font-medium text-[#2D5A43]">{eq.availability}</span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <button
                                type="button"
                                onClick={() =>
                                  onPatchEquipment(eq.id, { ownerVerified: !eq.ownerVerified })
                                }
                                className="cursor-pointer"
                                title="Click to toggle Verified badge"
                              >
                                {eq.ownerVerified ? (
                                  <VerifiedBadge label="Verified" />
                                ) : (
                                  <span className="text-[12px] text-[#6B7870] underline">
                                    Issue Badge
                                  </span>
                                )}
                              </button>
                            </td>
                            <td className="py-3 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {isEditing ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busyId === eq.id}
                                      onClick={() => handleSaveEquipmentEdit(eq)}
                                      className="px-2.5 py-1 rounded-md bg-[#143A28] text-white text-[12px] font-semibold cursor-pointer"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingEqId(null)}
                                      className="px-2 py-1 rounded-md border border-[#E5E3DC] text-[12px] text-[#55635B] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingEqId(eq.id);
                                      setEditEqRate(
                                        String(eq.mode === 'buy' ? eq.salePrice ?? 0 : eq.dailyRate ?? 0)
                                      );
                                      setEditEqAvailability(eq.availability);
                                    }}
                                    className="px-2.5 py-1 rounded-md border border-[#E5E3DC] hover:border-[#143A28] text-[12px] font-semibold text-[#143A28] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    Edit
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onDeleteEquipment(eq.id)}
                                  aria-label={`Delete ${eq.title}`}
                                  className="p-1.5 rounded-md border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                        <th className="py-3 px-5">Product &amp; Brand</th>
                        <th className="py-3 px-4">Pack Size</th>
                        <th className="py-3 px-4">Price (₹)</th>
                        <th className="py-3 px-4">Stock Status</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFECE4] text-[13px]">
                      {filteredProducts.map((prod) => {
                        const isEditing = editingProdId === prod.id;
                        return (
                          <tr key={prod.id} className="hover:bg-[#FAF9F5]/60">
                            <td className="py-3 px-5">
                              <div className="font-bold text-[#143A28]">{prod.name}</div>
                              <div className="text-[12px] text-[#55635B]">
                                {prod.brand} · {prod.subCategory}
                              </div>
                            </td>
                            <td className="py-3 px-4 text-[#45534B]">{prod.packSize}</td>
                            <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#143A28]">
                              {isEditing ? (
                                <input
                                  type="number"
                                  value={editProdPrice}
                                  onChange={(e) => setEditProdPrice(e.target.value)}
                                  className="w-24 px-2 py-1 rounded border border-[#143A28] bg-white text-[12.5px]"
                                />
                              ) : (
                                formatINR(prod.price)
                              )}
                            </td>
                            <td className="py-3 px-4">
                              {isEditing ? (
                                <select
                                  value={editProdInStock ? 'in' : 'out'}
                                  onChange={(e) => setEditProdInStock(e.target.value === 'in')}
                                  className="px-2 py-1 rounded border border-[#143A28] bg-white text-[12.5px]"
                                >
                                  <option value="in">In Stock</option>
                                  <option value="out">Out of Stock</option>
                                </select>
                              ) : (
                                <span
                                  className={`text-[12px] font-semibold ${
                                    prod.inStock ? 'text-[#2D5A43]' : 'text-[#9B2C2C]'
                                  }`}
                                >
                                  {prod.inStock ? 'In Stock' : 'Out of Stock'}
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {isEditing ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busyId === prod.id}
                                      onClick={() => handleSaveProductEdit(prod)}
                                      className="px-2.5 py-1 rounded-md bg-[#143A28] text-white text-[12px] font-semibold cursor-pointer"
                                    >
                                      Save
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingProdId(null)}
                                      className="px-2 py-1 rounded-md border border-[#E5E3DC] text-[12px] text-[#55635B] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingProdId(prod.id);
                                      setEditProdPrice(String(prod.price));
                                      setEditProdInStock(prod.inStock);
                                    }}
                                    className="px-2.5 py-1 rounded-md border border-[#E5E3DC] hover:border-[#143A28] text-[12px] font-semibold text-[#143A28] inline-flex items-center gap-1 cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                    Edit
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => onDeleteProduct(prod.id)}
                                  aria-label={`Delete ${prod.name}`}
                                  className="p-1.5 rounded-md border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>
            </section>

            {/* Crop Categories Manager */}
            <section className="bg-white border border-[#E5E3DC] rounded-[12px] p-6 space-y-4">
              <div>
                <h2 className="text-[16px] font-bold text-[#143A28]">
                  Active Crop Categories
                </h2>
                <p className="text-[12.5px] text-[#55635B]">
                  Manage supported seasonal crops used for machinery search and farmer profiles.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {cropCategories.map((crop) => (
                  <span
                    key={crop}
                    className="px-3 py-1.5 rounded-md bg-[#FAF9F5] border border-[#E5E3DC] text-[13px] font-medium text-[#143A28]"
                  >
                    {crop}
                  </span>
                ))}
              </div>
              <form onSubmit={handleAddCrop} className="flex gap-2 max-w-md">
                <input
                  type="text"
                  value={newCrop}
                  onChange={(e) => setNewCrop(e.target.value)}
                  placeholder="Add crop category (e.g. Groundnut, Chilli)..."
                  aria-label="New crop category"
                  className="flex-1 px-3.5 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13.5px]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Crop
                </button>
              </form>
            </section>
          </div>
        )}

        {/* TAB 3: BOOKINGS & AVAILABILITY MONITOR */}
        {activeTab === 'bookings' && (
          <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC]">
              <h2 className="text-[16px] font-bold text-[#143A28]">
                Bookings &amp; Availability Monitor — Commissions &amp; Refunds
              </h2>
              <p className="text-[12.5px] text-[#55635B]">
                Confirm owner availability and pricing, track cancellations/refunds, and record 5% platform commission strictly on completed bookings.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                    <th className="py-3 px-5">Booking &amp; Machinery</th>
                    <th className="py-3 px-4">Farmer &amp; Owner</th>
                    <th className="py-3 px-4">Fuel &amp; Operator Terms</th>
                    <th className="py-3 px-4 text-right">Total Payable</th>
                    <th className="py-3 px-4 text-right">Commission (5%)</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Operations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-[13px]">
                  {bookings.map((bk) => {
                    const earned = bk.status === 'completed';
                    return (
                      <tr key={bk.id} className="hover:bg-[#FAF9F5]/60">
                        <td className="py-3.5 px-5">
                          <div className="font-mono text-[11.5px] text-[#6B7870]">{bk.id}</div>
                          <div className="font-bold text-[#143A28]">{bk.equipmentTitle}</div>
                          <div className="text-[12px] text-[#55635B]">
                            {bk.startDate} · {bk.quantity} {bk.durationUnit}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#1A241E]">
                            Farmer: {bk.farmerName} ({bk.village})
                          </div>
                          <div className="text-[12px] text-[#55635B]">
                            Owner: {bk.ownerName}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[12px] text-[#45534B]">
                          <div>
                            Fuel:{' '}
                            <strong>
                              {bk.fuelPolicy === 'included' ? 'Included' : 'Excluded (Renter)'}
                            </strong>
                          </div>
                          <div>
                            Driver:{' '}
                            <strong>
                              {bk.operatorPolicy === 'with_operator' ? 'With Operator' : 'Self-Drive'}
                            </strong>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#143A28]">
                          {formatINR(bk.breakdown.totalPayable)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                          {earned ? (
                            <span className="font-bold text-[#143A28]">
                              {formatINR(bk.breakdown.ownerCommissionOnCompletion)}
                            </span>
                          ) : bk.status === 'cancelled' ? (
                            <span className="text-[#6B7870]">₹0 (Refunded)</span>
                          ) : (
                            <span className="text-[#9A6B12]">
                              ₹0 ({formatINR(bk.breakdown.ownerCommissionOnCompletion)} on done)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-[12px] font-semibold capitalize text-[#143A28]">
                            {bk.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {bk.status === 'pending_owner' && (
                              <button
                                type="button"
                                disabled={busyId === bk.id}
                                onClick={() =>
                                  handleBookingAction(bk.id, { status: 'owner_confirmed' })
                                }
                                className="px-2.5 py-1 rounded-md border border-[#143A28] text-[#143A28] hover:bg-[#143A28] hover:text-white text-[12px] font-semibold cursor-pointer"
                              >
                                Confirm Rate
                              </button>
                            )}
                            {bk.status !== 'completed' && bk.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={busyId === bk.id}
                                onClick={() => handleBookingAction(bk.id, { status: 'completed' })}
                                className="px-2.5 py-1 rounded-md bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Complete
                              </button>
                            )}
                            {bk.status !== 'completed' && bk.status !== 'cancelled' && (
                              <button
                                type="button"
                                disabled={busyId === bk.id}
                                onClick={() => handleBookingAction(bk.id, { status: 'cancelled' })}
                                className="px-2.5 py-1 rounded-md border border-[#E5E3DC] text-[#9B2C2C] hover:bg-[#FDF2F2] text-[12px] font-semibold cursor-pointer"
                              >
                                Cancel / Refund
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      {/* RC Document & Photo Inspection Modal */}
      {inspectSub && (
        <div
          className="fixed inset-0 z-50 bg-[#143A28]/45 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rc-inspect-title"
        >
          <div className="bg-white border border-[#E5E3DC] rounded-[14px] max-w-2xl w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC] flex items-center justify-between">
              <div>
                <h3 id="rc-inspect-title" className="text-[18px] font-bold text-[#143A28]">
                  RC &amp; Tractor Inspection — {inspectSub.ownerName}
                </h3>
                <p className="text-[12.5px] text-[#55635B]">
                  {inspectSub.tractorMakeModel} · {inspectSub.registrationNo} · {inspectSub.village}, {inspectSub.mandal}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectSub(null)}
                aria-label="Close RC inspection modal"
                className="w-8 h-8 rounded-lg border border-[#E5E3DC] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-[12.5px] font-semibold text-[#143A28] mb-1.5">
                    Submitted RC Document ({inspectSub.rcDocumentName})
                  </div>
                  <div className="h-44 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3]">
                    <ResilientImage
                      src={inspectSub.rcDocumentPreview}
                      alt="Tractor RC document scan"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div>
                  <div className="text-[12.5px] font-semibold text-[#143A28] mb-1.5">
                    Tractor &amp; Implement Photo ({inspectSub.tractorPhotoName})
                  </div>
                  <div className="h-44 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3]">
                    <ResilientImage
                      src={inspectSub.tractorPhotoPreview}
                      alt="Tractor and implement photo"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] text-[13px] text-[#2B3A32] space-y-1">
                <div>
                  <strong>Implements:</strong> {inspectSub.implements.join(', ')}
                </div>
                <div>
                  <strong>Rates:</strong> {formatINR(inspectSub.hourlyRate)}/hr ·{' '}
                  {formatINR(inspectSub.dailyRate)}/day · Operator {formatINR(inspectSub.operatorDailyRate)}/day
                </div>
                <div>
                  <strong>Digital Agreement:</strong> All 5 clauses signed by{' '}
                  <em>{inspectSub.digitalSignature}</em> on {inspectSub.submittedAt}
                </div>
              </div>

              <div>
                <label htmlFor="admin-note-input" className="block text-[12.5px] font-semibold text-[#143A28] mb-1">
                  Admin Review Note (optional)
                </label>
                <input
                  id="admin-note-input"
                  type="text"
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder="e.g. Verified RC chassis number and implement condition."
                  className="w-full px-3.5 py-2 rounded-lg border border-[#E5E3DC] text-[13.5px]"
                />
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() =>
                    handleDecision(
                      inspectSub.id,
                      'rejected',
                      changeNote || 'RC verification rejected.'
                    )
                  }
                  className="px-4 py-2 rounded-lg border border-[#E5E3DC] text-[#9B2C2C] text-[13px] font-semibold cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => handleDecision(inspectSub.id, 'verified', changeNote)}
                  className="px-5 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4 text-[#D99B26]" />
                  Approve &amp; Issue Verified Badge
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
