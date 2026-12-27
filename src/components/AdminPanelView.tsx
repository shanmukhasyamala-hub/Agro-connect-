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
  Search,
  ShieldCheck,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AgriProductVertical,
  BookingStatus,
  OwnerOnboardingSubmission,
  SellerPartner,
} from '../types/agro';
import { useAuth } from '../context/AuthContext';
import { useAppData } from '../context/AppDataContext';
import { calculateAdminCommissionSummary, formatINR } from '../utils/agroLogic';
import { ADMIN_EMAIL, isAuthorizedAdminEmail } from '../utils/firebaseHelpers';
import { ResilientImage, VerifiedBadge } from './AgroLogo';
import { AdminEditModal, type AdminEditTarget } from './AdminEditModal';

interface AdminPanelViewProps {
  onReturnHome: () => void;
  onAdminSignedIn?: () => void;
  initialTab?: AdminTab;
}

type AdminTab =
  | 'products'
  | 'equipment'
  | 'sellers'
  | 'approvals'
  | 'wholesale-offers'
  | 'bookings';

const VERTICAL_LABELS: Record<AgriProductVertical, string> = {
  seeds: 'Seeds',
  fertilizers: 'Fertilizers',
  'crop-protection': 'Crop Protection',
  organic: 'Organic Products',
};

export const AdminPanelView: React.FC<AdminPanelViewProps> = ({
  onReturnHome,
  onAdminSignedIn,
  initialTab = 'approvals',
}) => {
  const { firebaseUser, isAdmin, signInAdminWithEmail, signOutUser } = useAuth();
  const {
    state,
    createProduct,
    updateProduct,
    deleteProduct,
    createEquipment,
    updateEquipment,
    deleteEquipment,
    createService,
    updateService,
    deleteService,
    createSeller,
    updateSeller,
    deleteSeller,
    approveSubmission,
    reviewWholesaleOffer,
    updateBooking,
    addCropCategory,
  } = useAppData();

  const {
    agriProducts,
    equipment,
    sellers,
    ownerSubmissions: submissions,
    wholesaleOffers,
    bookings,
    cropCategories,
  } = state;

  // Strict Firebase Email/Password Sign-In Form State (no hardcoded passwords)
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Dashboard Tab & Filter State
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [productVerticalFilter, setProductVerticalFilter] = useState<'all' | AgriProductVertical>('all');
  const [productSearch, setProductSearch] = useState('');
  const [equipmentModeFilter, setEquipmentModeFilter] = useState<'all' | 'rent' | 'buy'>('all');
  const [sellerStatusFilter, setSellerStatusFilter] = useState<'all' | SellerPartner['status']>('all');

  // Modals & Inspection State
  const [editTarget, setEditTarget] = useState<AdminEditTarget | null>(null);
  const [inspectSub, setInspectSub] = useState<OwnerOnboardingSubmission | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [newCrop, setNewCrop] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editingRateId, setEditingRateId] = useState<string | null>(null);
  const [rateInput, setRateInput] = useState('');
  const [retailPrices, setRetailPrices] = useState<Record<string, string>>({});

  const commissionSummary = useMemo(() => calculateAdminCommissionSummary(bookings), [bookings]);

  const pendingApprovalsCount = submissions.filter((s) => s.status === 'pending').length;
  const pendingWholesaleOffersCount = wholesaleOffers.filter((o) => o.status === 'pending').length;
  const approvedSellersCount = sellers.filter((s) => s.status === 'approved' && s.verified).length;
  const pendingSellersCount = sellers.filter((s) => s.status === 'pending').length;

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return agriProducts.filter((p) => {
      if (productVerticalFilter !== 'all' && p.vertical !== productVerticalFilter) return false;
      if (!q) return true;
      return `${p.name} ${p.brand} ${p.packSize} ${p.sellerName || ''} ${p.crops.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [agriProducts, productVerticalFilter, productSearch]);

  const filteredEquipment = useMemo(
    () =>
      equipmentModeFilter === 'all'
        ? equipment
        : equipment.filter((e) => e.mode === equipmentModeFilter),
    [equipment, equipmentModeFilter]
  );

  const filteredSellers = useMemo(
    () =>
      sellerStatusFilter === 'all'
        ? sellers
        : sellers.filter((s) => s.status === sellerStatusFilter),
    [sellers, sellerStatusFilter]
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
      if (onAdminSignedIn) {
        onAdminSignedIn();
      }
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
                Authenticate with your Firebase administrator email and password to manage products, photos, tractors, verified sellers, owner RC approvals, and commissions.
              </p>
            </div>
          </div>

          {signedInNonAdmin && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#FEF8EC] border border-[#F2DCB0] text-[12.5px] text-[#7D530C] space-y-2"
            >
              <p>
                Currently signed in as{' '}
                <strong>{firebaseUser?.email || firebaseUser?.phoneNumber}</strong>, which is not
                authorized for the Admin Panel. Sign in below with the administrator account.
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
      await approveSubmission(id, decision, note);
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
      await updateBooking(id, patch);
      setEditingRateId(null);
    } finally {
      setBusyId(null);
    }
  };

  const handleAddCrop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCrop.trim()) return;
    await addCropCategory(newCrop.trim());
    setNewCrop('');
  };

  const handleReviewOffer = async (
    offerId: string,
    decision: 'approved' | 'rejected',
    fallbackWholesalePrice: number
  ) => {
    setBusyId(offerId);
    try {
      const parsedRetail = Number(retailPrices[offerId]);
      const retailPrice =
        Number.isFinite(parsedRetail) && parsedRetail > 0
          ? parsedRetail
          : Math.round(fallbackWholesalePrice * 1.15);
      await reviewWholesaleOffer(offerId, decision, decision === 'approved' ? retailPrice : undefined);
    } finally {
      setBusyId(null);
    }
  };

  const TABS: { id: AdminTab; label: string }[] = [
    { id: 'approvals', label: `Pending Owner Approvals (${pendingApprovalsCount})` },
    {
      id: 'wholesale-offers',
      label: `Wholesale Supply Offers (${pendingWholesaleOffersCount})`,
    },
    { id: 'products', label: `Manage Products & Photos (${agriProducts.length})` },
    { id: 'equipment', label: `Manage Tractors & Equipment (${equipment.length})` },
    { id: 'sellers', label: `Sellers & Verified Partners (${sellers.length})` },
    { id: 'bookings', label: `Bookings & Commissions (${bookings.length})` },
  ];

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
              Edit photos, names, prices, stock, verified sellers, RC approvals, and bookings — every change updates the live storefront immediately.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start lg:self-auto">
            <button
              type="button"
              onClick={onReturnHome}
              className="px-3.5 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Live Inline Editing
            </button>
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
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">Live Catalog Items</div>
            <div className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
              {agriProducts.length + equipment.length}
            </div>
            <div className="text-[12px] text-[#6B7870] mt-0.5">
              {agriProducts.length} products · {equipment.length} machinery
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">Verified Sellers &amp; Partners</div>
            <div className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
              {approvedSellersCount}
            </div>
            <div className="text-[12px] text-[#2D5A43] mt-0.5">
              {pendingSellersCount} awaiting review
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">Pending Owner Approvals</div>
            <div className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]">
              {pendingApprovalsCount}
            </div>
            <div className="text-[12px] text-[#6B7870] mt-0.5">
              {submissions.filter((s) => s.status === 'verified').length} RC verified
            </div>
          </div>

          <div className="bg-white border border-[#E5E3DC] rounded-[12px] p-4">
            <div className="text-[12.5px] font-medium text-[#55635B]">
              Earned Commission (Completed)
            </div>
            <div
              className="mt-1.5 text-[24px] font-bold font-mono tabular-nums text-[#143A28]"
              data-testid="admin-earned-commission"
            >
              {formatINR(commissionSummary.earnedCommissionTotal)}
            </div>
            <div className="text-[12px] text-[#2D5A43] mt-0.5">
              5% on {commissionSummary.completedBookingsCount} completed jobs
            </div>
          </div>
        </section>

        {/* 5-TAB NAVIGATION BAR */}
        <div
          role="tablist"
          aria-label="Admin dashboard tabs"
          className="flex items-center gap-1.5 bg-[#F2F0E8] p-1.5 rounded-[12px] border border-[#E5E3DC] overflow-x-auto"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              data-testid={`admin-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === tab.id
                  ? 'bg-[#143A28] text-white'
                  : 'text-[#2B3A32] hover:bg-white/70 hover:text-[#143A28]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: MANAGE PRODUCTS & PHOTOS */}
        {activeTab === 'products' && (
          <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold text-[#143A28]">
                  Manage Products &amp; Photos (Seeds, Fertilizers, Crop Protection, Organic)
                </h2>
                <p className="text-[12.5px] text-[#55635B]">
                  Click Edit on any item to replace photos (upload or URL), update prices, assign sellers, or toggle stock status.
                </p>
              </div>
              <button
                type="button"
                data-testid="admin-add-product-btn"
                onClick={() =>
                  setEditTarget({
                    kind: 'product',
                    item: null,
                    defaultVertical:
                      productVerticalFilter === 'all' ? 'seeds' : productVerticalFilter,
                  })
                }
                className="px-4 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Add New Product
              </button>
            </div>

            <div className="px-6 py-3 bg-[#FAF9F5] border-b border-[#E5E3DC] flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {(
                  [
                    ['all', `All (${agriProducts.length})`],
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
                      `Organic (${agriProducts.filter((p) => p.vertical === 'organic').length})`,
                    ],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setProductVerticalFilter(key)}
                    className={`px-3 py-1.5 rounded-md text-[12px] font-semibold whitespace-nowrap border cursor-pointer ${
                      productVerticalFilter === key
                        ? 'bg-[#143A28] text-white border-[#143A28]'
                        : 'bg-white text-[#2B3A32] border-[#E5E3DC] hover:border-[#143A28]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:w-64">
                <Search className="w-3.5 h-3.5 text-[#6B7870] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Filter products..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#E5E3DC] bg-white text-[12.5px]"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                    <th className="py-3 px-5">Photo &amp; Product</th>
                    <th className="py-3 px-4">Vertical</th>
                    <th className="py-3 px-4">Price / Pack</th>
                    <th className="py-3 px-4">Stock Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-[13px]">
                  {filteredProducts.map((prod) => (
                    <tr key={prod.id} className="hover:bg-[#FAF9F5]/60">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3] shrink-0">
                            <ResilientImage
                              src={prod.image}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-[#143A28]">{prod.name}</div>
                            <div className="text-[12px] text-[#55635B]">
                              {prod.brand}
                              {prod.sellerName ? ` · Seller: ${prod.sellerName}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-[#2D5A43] font-medium">
                        {VERTICAL_LABELS[prod.vertical]}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums">
                        <div className="font-bold text-[#143A28]">{formatINR(prod.price)}</div>
                        <div className="text-[11.5px] text-[#55635B]">{prod.packSize}</div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void updateProduct(prod.id, { inStock: !prod.inStock })}
                          className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold border cursor-pointer ${
                            prod.inStock
                              ? 'bg-[#EEF5F0] text-[#143A28] border-[#C6DDD0]'
                              : 'bg-[#FDF2F2] text-[#9B2C2C] border-[#F5C6C6]'
                          }`}
                        >
                          {prod.inStock ? 'In Stock' : 'Out of Stock'}
                        </button>
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid={`admin-edit-product-${prod.id}`}
                            onClick={() => setEditTarget({ kind: 'product', item: prod })}
                            className="px-3 py-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#143A28] text-[12px] font-semibold text-[#143A28] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteProduct(prod.id)}
                            aria-label={`Delete ${prod.name}`}
                            className="p-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 2: MANAGE TRACTORS & EQUIPMENT */}
        {activeTab === 'equipment' && (
          <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold text-[#143A28]">
                  Manage Tractors &amp; Equipment (Rentals &amp; Sales)
                </h2>
                <p className="text-[12.5px] text-[#55635B]">
                  Update machinery photos, hourly/daily/sale pricing, availability, or issue Verified badges live on the map.
                </p>
              </div>
              <button
                type="button"
                data-testid="admin-add-equipment-btn"
                onClick={() => setEditTarget({ kind: 'equipment', item: null })}
                className="px-4 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Add New Equipment
              </button>
            </div>

            <div className="px-6 py-3 bg-[#FAF9F5] border-b border-[#E5E3DC] flex items-center gap-1.5">
              {(
                [
                  ['all', `All (${equipment.length})`],
                  ['rent', `Rentals (${equipment.filter((e) => e.mode === 'rent').length})`],
                  ['buy', `For Sale (${equipment.filter((e) => e.mode === 'buy').length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setEquipmentModeFilter(key)}
                  className={`px-3 py-1.5 rounded-md text-[12px] font-semibold border cursor-pointer ${
                    equipmentModeFilter === key
                      ? 'bg-[#143A28] text-white border-[#143A28]'
                      : 'bg-white text-[#2B3A32] border-[#E5E3DC] hover:border-[#143A28]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                    <th className="py-3 px-5">Photo &amp; Machinery</th>
                    <th className="py-3 px-4">Owner / Dealer</th>
                    <th className="py-3 px-4">Price</th>
                    <th className="py-3 px-4">Availability</th>
                    <th className="py-3 px-4">Verified</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-[13px]">
                  {filteredEquipment.map((eq) => (
                    <tr key={eq.id} className="hover:bg-[#FAF9F5]/60">
                      <td className="py-3 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-14 h-11 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3] shrink-0">
                            <ResilientImage
                              src={eq.images[0]}
                              alt={eq.title}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-bold text-[#143A28]">{eq.title}</div>
                            <div className="text-[12px] text-[#55635B]">
                              {eq.village}, {eq.mandal} · {eq.horsepower} HP ·{' '}
                              {eq.mode === 'buy' ? 'For Sale' : 'Rental'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-[#1A241E]">{eq.ownerName}</td>
                      <td className="py-3 px-4 font-mono tabular-nums font-semibold text-[#143A28] whitespace-nowrap">
                        {eq.mode === 'buy'
                          ? formatINR(eq.salePrice ?? 0)
                          : `${formatINR(eq.dailyRate ?? 0)}/day`}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-medium text-[#2D5A43]">
                        {eq.availability}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            void updateEquipment(eq.id, { ownerVerified: !eq.ownerVerified })
                          }
                          className="cursor-pointer"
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
                          <button
                            type="button"
                            onClick={() => setEditTarget({ kind: 'equipment', item: eq })}
                            className="px-3 py-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#143A28] text-[12px] font-semibold text-[#143A28] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteEquipment(eq.id)}
                            aria-label={`Delete ${eq.title}`}
                            className="p-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 3: SELLERS & VERIFIED PARTNERS */}
        {activeTab === 'sellers' && (
          <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-bold text-[#143A28]">
                  Sellers &amp; Verified Partners Directory
                </h2>
                <p className="text-[12.5px] text-[#55635B]">
                  Approving or adding a seller immediately updates live verified seller counts and the &ldquo;View Sellers&rdquo; drawer on Seeds &amp; Product pages.
                </p>
              </div>
              <button
                type="button"
                data-testid="admin-add-seller-btn"
                onClick={() => setEditTarget({ kind: 'seller', item: null })}
                className="px-4 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                <Plus className="w-4 h-4" />
                Add New Seller / Partner
              </button>
            </div>

            <div className="px-6 py-3 bg-[#FAF9F5] border-b border-[#E5E3DC] flex items-center gap-1.5">
              {(
                [
                  ['all', `All (${sellers.length})`],
                  ['approved', `Approved (${sellers.filter((s) => s.status === 'approved').length})`],
                  ['pending', `Pending (${sellers.filter((s) => s.status === 'pending').length})`],
                  ['rejected', `Rejected (${sellers.filter((s) => s.status === 'rejected').length})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSellerStatusFilter(key)}
                  className={`px-3 py-1.5 rounded-md text-[12px] font-semibold border cursor-pointer ${
                    sellerStatusFilter === key
                      ? 'bg-[#143A28] text-white border-[#143A28]'
                      : 'bg-white text-[#2B3A32] border-[#E5E3DC] hover:border-[#143A28]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                    <th className="py-3 px-5">Partner &amp; Village</th>
                    <th className="py-3 px-4">Verticals</th>
                    <th className="py-3 px-4">Contact &amp; GST</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFECE4] text-[13px]">
                  {filteredSellers.map((seller) => (
                    <tr key={seller.id} className="hover:bg-[#FAF9F5]/60">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3] shrink-0">
                            <ResilientImage
                              src={seller.photo}
                              alt={seller.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-bold text-[#143A28] flex items-center gap-2">
                              <span>{seller.name}</span>
                            </div>
                            <div className="text-[12px] text-[#55635B]">
                              {seller.businessType} · {seller.village}, {seller.mandal}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {seller.verticals.map((v) => (
                            <span
                              key={v}
                              className="px-2 py-0.5 rounded bg-[#FAF9F5] border border-[#E5E3DC] text-[11px] font-medium text-[#2B3A32]"
                            >
                              {v === 'equipment' ? 'Equipment' : VERTICAL_LABELS[v]}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[12px] text-[#2B3A32] whitespace-nowrap">
                        <div>{seller.phone}</div>
                        {seller.gstNumber && (
                          <div className="text-[11px] text-[#6B7870]">GST: {seller.gstNumber}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {seller.status === 'approved' && seller.verified ? (
                          <VerifiedBadge label="Verified Partner" />
                        ) : seller.status === 'pending' ? (
                          <span className="text-[12px] font-semibold text-[#9A6B12]">
                            Pending Approval
                          </span>
                        ) : (
                          <span className="text-[12px] font-semibold text-[#9B2C2C]">Rejected</span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {seller.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateSeller(seller.id, { status: 'approved', verified: true })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                          {seller.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() =>
                                void updateSeller(seller.id, { status: 'rejected', verified: false })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] text-[12px] font-semibold cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setEditTarget({ kind: 'seller', item: seller })}
                            className="px-2.5 py-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#143A28] text-[#143A28] text-[12px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteSeller(seller.id)}
                            aria-label={`Delete ${seller.name}`}
                            className="p-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 4: PENDING OWNER APPROVALS */}
        {activeTab === 'approvals' && (
          <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E5E3DC]">
              <h2 className="text-[16px] font-bold text-[#143A28]">
                Pending Owner Approvals — RC Documents, Photos &amp; Agreements
              </h2>
              <p className="text-[12.5px] text-[#55635B]">
                Review submitted RC documents, implement photos, and signed agreements. Approving publishes the tractor live on the mandal map with a Harvest Gold Verified Owner badge.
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
                          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#2D5A43] hover:text-[#143A28] underline underline-offset-2 cursor-pointer"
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
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#9B2C2C]">
                            <AlertCircle className="w-3.5 h-3.5" />
                            Rejected
                          </span>
                        ) : (
                          <span className="text-[12px] font-semibold text-[#9A6B12]">
                            Pending Review
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {sub.status !== 'verified' && (
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() => void handleDecision(sub.id, 'verified')}
                              className="px-3 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold cursor-pointer disabled:opacity-50"
                            >
                              Approve &amp; Issue Verified Badge
                            </button>
                          )}
                          {sub.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={busyId === sub.id}
                              onClick={() =>
                                void handleDecision(
                                  sub.id,
                                  'rejected',
                                  'RC details could not be verified.'
                                )
                              }
                              className="px-3 py-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] text-[12px] font-semibold cursor-pointer disabled:opacity-50"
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

        {/* TAB 5: BOOKINGS & COMMISSIONS */}
        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <section className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden">
              <div className="px-6 py-4 border-b border-[#E5E3DC]">
                <h2 className="text-[16px] font-bold text-[#143A28]">
                  Bookings, Rate Confirmations &amp; Completed Commission Ledger
                </h2>
                <p className="text-[12.5px] text-[#55635B]">
                  Confirm availability &amp; owner rate, process cancellations/refunds, or mark jobs completed to settle the 5% commission.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FAF9F5] border-b border-[#E5E3DC] text-[12px] font-semibold text-[#55635B]">
                      <th className="py-3 px-5">Booking &amp; Equipment</th>
                      <th className="py-3 px-4">Farmer &amp; Schedule</th>
                      <th className="py-3 px-4">Rate &amp; Total</th>
                      <th className="py-3 px-4">Commission (5%)</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] text-[13px]">
                    {bookings.map((bk) => {
                      const isEditingRate = editingRateId === bk.id;
                      return (
                        <tr key={bk.id} className="hover:bg-[#FAF9F5]/60">
                          <td className="py-3.5 px-5">
                            <div className="font-mono text-[11.5px] text-[#2D5A43] font-semibold">
                              {bk.id}
                            </div>
                            <div className="font-bold text-[#143A28]">{bk.equipmentTitle}</div>
                            <div className="text-[12px] text-[#55635B]">Owner: {bk.ownerName}</div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-[#1A241E]">{bk.farmerName}</div>
                            <div className="text-[12px] text-[#55635B]">
                              {bk.village} · {bk.startDate} ({bk.quantity} {bk.durationUnit})
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums">
                            {isEditingRate ? (
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="number"
                                  min={100}
                                  value={rateInput}
                                  onChange={(e) => setRateInput(e.target.value)}
                                  className="w-24 px-2 py-1 rounded border border-[#143A28] bg-white text-[12px]"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleBookingAction(bk.id, {
                                      ownerConfirmedRate: Number(rateInput) || bk.ownerConfirmedRate,
                                      status: 'owner_confirmed',
                                    })
                                  }
                                  className="px-2 py-1 rounded bg-[#143A28] text-white text-[11.5px] font-sans font-semibold cursor-pointer"
                                >
                                  Save
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="font-bold text-[#143A28]">
                                  {formatINR(bk.breakdown.totalPayable)}
                                </div>
                                <div className="text-[11.5px] text-[#55635B]">
                                  @ {formatINR(bk.ownerConfirmedRate)}/{bk.durationUnit.slice(0, -1)}
                                </div>
                              </>
                            )}
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums">
                            {bk.status === 'completed' ? (
                              <span className="font-bold text-[#143A28]">
                                {formatINR(bk.breakdown.ownerCommissionOnCompletion)}
                              </span>
                            ) : (
                              <span className="text-[#7A8780]">
                                {formatINR(0)} ({bk.status === 'cancelled' ? 'waived' : 'pending'})
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold ${
                                bk.status === 'completed'
                                  ? 'bg-[#EEF5F0] text-[#143A28]'
                                  : bk.status === 'cancelled'
                                    ? 'bg-[#FDF2F2] text-[#9B2C2C]'
                                    : 'bg-[#FEF8EC] text-[#7D530C]'
                              }`}
                            >
                              {bk.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {bk.status === 'pending_owner' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRateId(bk.id);
                                    setRateInput(String(bk.ownerConfirmedRate));
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg border border-[#143A28] text-[#143A28] text-[12px] font-semibold cursor-pointer"
                                >
                                  Confirm Rate
                                </button>
                              )}
                              {bk.status !== 'completed' && bk.status !== 'cancelled' && (
                                <button
                                  type="button"
                                  disabled={busyId === bk.id}
                                  onClick={() =>
                                    void handleBookingAction(bk.id, { status: 'completed' })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] font-semibold cursor-pointer"
                                >
                                  Mark Completed
                                </button>
                              )}
                              {bk.status !== 'cancelled' && bk.status !== 'completed' && (
                                <button
                                  type="button"
                                  disabled={busyId === bk.id}
                                  onClick={() =>
                                    void handleBookingAction(bk.id, { status: 'cancelled' })
                                  }
                                  className="px-2.5 py-1.5 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] text-[12px] font-semibold cursor-pointer"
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

            {/* Crop Categories Management Card */}
            <section className="bg-white border border-[#E5E3DC] rounded-[12px] p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-bold text-[#143A28]">
                    Supported Crop Categories ({cropCategories.length})
                  </h3>
                  <p className="text-[12.5px] text-[#55635B]">
                    Used for matching seeds, fertilizers, and tractors across mandals.
                  </p>
                </div>
                <form onSubmit={handleAddCrop} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newCrop}
                    onChange={(e) => setNewCrop(e.target.value)}
                    placeholder="Add crop (e.g. Groundnut)"
                    className="px-3 py-1.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-1.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12.5px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    + Add Crop
                  </button>
                </form>
              </div>
              <div className="flex flex-wrap gap-2">
                {cropCategories.map((crop) => (
                  <span
                    key={crop}
                    className="px-3 py-1 rounded-md bg-[#FAF9F5] border border-[#E5E3DC] text-[12.5px] font-medium text-[#143A28]"
                  >
                    {crop}
                  </span>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* TAB: WHOLESALE SUPPLY OFFERS ("SELL TO AGRO CONNECT") */}
        {activeTab === 'wholesale-offers' && (
          <section
            className="bg-white border border-[#E5E3DC] rounded-[12px] overflow-hidden"
            data-testid="admin-wholesale-offers-panel"
          >
            <div className="px-6 py-4 border-b border-[#E5E3DC]">
              <h2 className="text-[16px] font-bold text-[#143A28]">
                Wholesale Supply Offers — Direct Supplier Procurement ({wholesaleOffers.length})
              </h2>
              <p className="text-[12.5px] text-[#55635B]">
                Review bulk lots offered by manufacturers, FPOs, and farmers. Set Agro Connect&apos;s retail selling price and click Approve &amp; Publish to push directly to the live catalog.
              </p>
            </div>

            {wholesaleOffers.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-[14.5px] font-semibold text-[#143A28]">
                  No wholesale supply offers submitted yet.
                </p>
                <p className="text-[13px] text-[#55635B]">
                  Offers submitted under &ldquo;Supply Wholesale to Agro Connect&rdquo; on the Wholesale page will sync here automatically in real time.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EFECE4]">
                {wholesaleOffers.map((offer) => {
                  const defaultRetail = String(
                    offer.retailPrice ?? Math.round(offer.wholesalePrice * 1.15)
                  );
                  const currentRetailInput = retailPrices[offer.id] ?? defaultRetail;
                  const isBusy = busyId === offer.id;

                  return (
                    <div
                      key={offer.id}
                      className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-4 min-w-0">
                        <div className="w-20 h-20 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3] shrink-0">
                          <ResilientImage
                            src={offer.photoUrl}
                            alt={offer.productName}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.06em] px-2 py-0.5 rounded bg-[#FAF9F5] border border-[#E5E3DC] text-[#2D5A43]">
                              {offer.category}
                            </span>
                            <span className="font-mono text-[11.5px] text-[#55635B]">
                              {offer.id}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                                offer.status === 'approved'
                                  ? 'bg-[#E9F3EC] text-[#143A28]'
                                  : offer.status === 'rejected'
                                    ? 'bg-[#FDF2F2] text-[#9B2C2C]'
                                    : 'bg-[#FEF8EC] text-[#7D530C]'
                              }`}
                            >
                              {offer.status === 'approved'
                                ? 'Approved & Published Live'
                                : offer.status === 'rejected'
                                  ? 'Rejected'
                                  : 'Pending Review'}
                            </span>
                          </div>

                          <h3 className="text-[15.5px] font-bold text-[#143A28]">
                            {offer.productName}
                          </h3>
                          <p className="text-[13px] text-[#3A4740]">
                            <strong>{offer.businessName}</strong> · {offer.contactPerson} ·{' '}
                            <span className="font-mono">{offer.phone}</span>
                            {offer.email ? ` · ${offer.email}` : ''}
                          </p>
                          <p className="text-[12.5px] text-[#55635B]">
                            {offer.village}, {offer.mandal} · Bulk Qty:{' '}
                            <strong>{offer.availableBulkQty}</strong> · MOQ: {offer.moq} · Offered:{' '}
                            <strong className="font-mono text-[#143A28]">
                              {formatINR(offer.wholesalePrice)} {offer.unitLabel}
                            </strong>
                          </p>
                          {offer.notes && (
                            <p className="text-[12px] text-[#55635B] italic">{offer.notes}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
                        {offer.status === 'pending' ? (
                          <>
                            <label className="flex items-center gap-2 text-[12px] font-semibold text-[#143A28]">
                              <span>Retail Price (₹):</span>
                              <input
                                type="number"
                                min={1}
                                value={currentRetailInput}
                                onChange={(e) =>
                                  setRetailPrices((prev) => ({
                                    ...prev,
                                    [offer.id]: e.target.value,
                                  }))
                                }
                                className="w-28 px-2.5 py-1.5 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] font-mono text-[13px]"
                              />
                            </label>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleReviewOffer(
                                    offer.id,
                                    'approved',
                                    offer.wholesalePrice
                                  )
                                }
                                className="px-3.5 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12.5px] font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                              >
                                {isBusy ? 'Publishing...' : 'Approve & Publish to Catalog'}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  void handleReviewOffer(
                                    offer.id,
                                    'rejected',
                                    offer.wholesalePrice
                                  )
                                }
                                className="px-3 py-2 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] text-[12.5px] font-semibold cursor-pointer disabled:opacity-60"
                              >
                                Reject
                              </button>
                            </div>
                          </>
                        ) : (
                          offer.retailPrice && (
                            <div className="text-[12.5px] text-[#2D5A43] font-semibold">
                              Published Retail: {formatINR(offer.retailPrice)}
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* RC Document & Photo Inspection Modal */}
      {inspectSub && (
        <div
          className="fixed inset-0 z-50 bg-[#143A28]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect RC for ${inspectSub.ownerName}`}
        >
          <div className="bg-white border border-[#E5E3DC] rounded-[14px] max-w-2xl w-full overflow-hidden">
            <div className="px-6 py-4 bg-[#FAF9F5] border-b border-[#E5E3DC] flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-bold text-[#143A28]">
                  RC &amp; Agreement Verification — {inspectSub.ownerName}
                </h3>
                <p className="text-[12px] text-[#55635B]">
                  {inspectSub.tractorMakeModel} · Reg: {inspectSub.registrationNo} · {inspectSub.village}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectSub(null)}
                aria-label="Close inspection modal"
                className="p-2 rounded-lg border border-[#E5E3DC] bg-white text-[#143A28] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#143A28]">
                    RC Document ({inspectSub.rcDocumentName})
                  </p>
                  <div className="h-44 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3]">
                    <ResilientImage
                      src={inspectSub.rcDocumentPreview}
                      alt="RC document preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#143A28]">
                    Tractor &amp; Implements ({inspectSub.tractorPhotoName})
                  </p>
                  <div className="h-44 rounded-lg overflow-hidden border border-[#E5E3DC] bg-[#EFECE3]">
                    <ResilientImage
                      src={inspectSub.tractorPhotoPreview}
                      alt="Tractor preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-[#FAF9F5] border border-[#E5E3DC] text-[12.5px] space-y-1">
                <div className="font-semibold text-[#143A28] inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-[#2D5A43]" />
                  All 5 Owner Agreement Clauses Signed Digitally by {inspectSub.digitalSignature}
                </div>
                <p className="text-[#55635B]">
                  Implements: {inspectSub.implements.join(', ')} · Hourly: {formatINR(inspectSub.hourlyRate)} · Daily: {formatINR(inspectSub.dailyRate)}
                </p>
              </div>

              <div>
                <label className="block text-[12px] font-semibold text-[#143A28] mb-1">
                  Admin Review Note (Optional)
                </label>
                <input
                  type="text"
                  value={changeNote}
                  onChange={(e) => setChangeNote(e.target.value)}
                  placeholder="Optional note for approval or rejection..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E5E3DC] bg-[#FAF9F5] text-[13px]"
                />
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => void handleDecision(inspectSub.id, 'rejected', changeNote)}
                  className="px-4 py-2 rounded-lg border border-[#E5E3DC] hover:border-[#9B2C2C] text-[#9B2C2C] text-[13px] font-semibold cursor-pointer"
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => void handleDecision(inspectSub.id, 'verified', changeNote)}
                  className="px-4 py-2 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Store className="w-4 h-4 text-[#D99B26]" />
                  Approve &amp; Issue Verified Badge
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Editor Modal for Products, Equipment, and Sellers */}
      <AdminEditModal
        target={editTarget}
        sellers={sellers}
        onClose={() => setEditTarget(null)}
        onSaveProduct={async (item, data) => {
          if (item) {
            await updateProduct(item.id, data);
          } else {
            await createProduct(data);
          }
        }}
        onDeleteProduct={deleteProduct}
        onSaveEquipment={async (item, data) => {
          if (item) {
            await updateEquipment(item.id, data);
          } else {
            await createEquipment(data);
          }
        }}
        onDeleteEquipment={deleteEquipment}
        onSaveService={async (item, data) => {
          if (item) {
            await updateService(item.id, data);
          } else {
            await createService(data);
          }
        }}
        onDeleteService={deleteService}
        onSaveSeller={async (item, data) => {
          if (item) {
            await updateSeller(item.id, data);
          } else {
            await createSeller(data);
          }
        }}
        onDeleteSeller={deleteSeller}
      />
    </div>
  );
};
