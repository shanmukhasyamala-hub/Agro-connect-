import React, { useEffect, useState, useCallback } from 'react';
import { AgroLogo } from './components/AgroLogo';
import { Navbar } from './components/Navbar';
import { HomeView } from './components/HomeView';
import { AgriInputCatalogView } from './components/AgriInputCatalogView';
import { EquipmentHubView } from './components/EquipmentHubView';
import { FarmerServicesView } from './components/FarmerServicesView';
import { WholesaleView } from './components/WholesaleView';
import { AboutUsView } from './components/AboutUsView';
import { ContactUsView } from './components/ContactUsView';
import { OnboardingView } from './components/OnboardingView';
import { AdminPanelView } from './components/AdminPanelView';
import { EquipmentDetailModal } from './components/EquipmentDetailModal';
import { BookingModal, type CreateBookingPayload } from './components/BookingModal';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { useAuth } from './context/AuthContext';
import { createInitialPlatformState } from './data/seedData';
import { resolveIntentRoute } from './utils/agroLogic';
import { getPathForView, parseRoutePathname } from './utils/routing';
import type {
  AgriOrderRecord,
  AgriProduct,
  AppView,
  BookingStatus,
  CartItem,
  ContactInquiryRecord,
  EquipmentItem,
  OwnerOnboardingSubmission,
  PlatformState,
  ServiceRequestRecord,
  UserIntent,
  UserProfile,
  WholesaleQuoteRecord,
} from './types/agro';

export default function App() {
  const {
    profile: signedInUser,
    authLoading,
    pendingIntent,
    signOutUser,
  } = useAuth();

  const [state, setState] = useState<PlatformState>(() => createInitialPlatformState());
  const [activeView, setActiveView] = useState<AppView>(() =>
    typeof window !== 'undefined' ? parseRoutePathname(window.location.pathname).view : 'home'
  );
  const [selectedMandal, setSelectedMandal] = useState<string>('Siddipet Mandal');
  const [catalogSearchPreset, setCatalogSearchPreset] = useState<string>('');
  const [equipmentModePreset, setEquipmentModePreset] = useState<'rent' | 'buy'>('rent');
  const [dealerTrackPreset, setDealerTrackPreset] = useState<'owner' | 'dealer' | 'farmer'>('owner');
  const [wholesaleInterestPreset, setWholesaleInterestPreset] = useState<string>('');

  // Auth Modal & Cart State
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Equipment Modals & Deep Links
  const [inspectedEquipment, setInspectedEquipment] = useState<EquipmentItem | null>(null);
  const [bookingEquipment, setBookingEquipment] = useState<EquipmentItem | null>(null);
  const [mapFocusId, setMapFocusId] = useState<string | null>(null);
  const [mapInitialTab, setMapInitialTab] = useState<'available' | 'requests'>('available');

  // Sync browser History API (popstate) so hardware/browser Back returns to prior in-app view
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Normalize unmatched URLs (catch-all fallback) to Home without adding extra history entry
    const initial = parseRoutePathname(window.location.pathname);
    if (!initial.matched) {
      window.history.replaceState({ view: 'home' }, '', '/');
    } else if (!window.history.state?.view) {
      window.history.replaceState({ view: initial.view }, '', getPathForView(initial.view));
    }

    const handlePopState = (event: PopStateEvent) => {
      const historyState = event.state as
        | { view?: AppView; equipmentMode?: 'rent' | 'buy'; dealerTrack?: 'owner' | 'dealer' | 'farmer' }
        | null;
      const parsed = parseRoutePathname(window.location.pathname);
      const nextView = historyState?.view ?? parsed.view;

      if (historyState?.equipmentMode) setEquipmentModePreset(historyState.equipmentMode);
      if (historyState?.dealerTrack) setDealerTrackPreset(historyState.dealerTrack);
      setActiveView(nextView);
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Hydrate live marketplace catalog/orders state from Express backend
  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (res.ok) {
        const data = (await res.json()) as PlatformState;
        if (data && Array.isArray(data.equipment)) {
          setState(data);
        }
      }
    } catch {
      // Keep local seed state if backend is restarting
    }
  }, []);

  useEffect(() => {
    fetchState();
  }, [fetchState]);

  // Fallback user profile for guest rental browsing/booking modals
  const activeBookingUser: UserProfile = signedInUser || state.users[0];

  const cartCount = cartItems.reduce((sum, entry) => sum + entry.quantity, 0);

  const handleNavigate = useCallback(
    (
      view: AppView,
      opts?: { search?: string; equipmentMode?: 'rent' | 'buy'; dealerTrack?: 'owner' | 'dealer' | 'farmer' }
    ) => {
      setCatalogSearchPreset(opts?.search ?? '');
      if (opts?.equipmentMode) setEquipmentModePreset(opts.equipmentMode);
      if (opts?.dealerTrack) setDealerTrackPreset(opts.dealerTrack);
      setActiveView(view);

      if (typeof window !== 'undefined') {
        const targetPath = getPathForView(view);
        if (window.location.pathname !== targetPath) {
          window.history.pushState(
            {
              view,
              equipmentMode: opts?.equipmentMode,
              dealerTrack: opts?.dealerTrack,
            },
            '',
            targetPath
          );
        }
        window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const handleRouteForIntent = (intent: UserIntent) => {
    const route = resolveIntentRoute(intent);
    handleNavigate(route.view, {
      dealerTrack: route.dealerTrack,
      equipmentMode: intent === 'renting' ? 'rent' : undefined,
    });
  };

  // Cart Handlers
  const handleAddToCart = (product: AgriProduct) => {
    setCartItems((prev) => {
      const existing = prev.find((e) => e.product.id === product.id);
      if (existing) {
        return prev.map((e) =>
          e.product.id === product.id ? { ...e, quantity: e.quantity + 1 } : e
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const handleUpdateCartQty = (productId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCartItems((prev) => prev.filter((e) => e.product.id !== productId));
      return;
    }
    setCartItems((prev) =>
      prev.map((e) => (e.product.id === productId ? { ...e, quantity: nextQty } : e))
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCartItems((prev) => prev.filter((e) => e.product.id !== productId));
  };

  // Backend API Handlers
  const handlePlaceOrder = async (payload: {
    customerName: string;
    phone: string;
    village: string;
    mandal: string;
    paymentMethod: 'cod' | 'upi' | 'card';
    items: { productId: string; name: string; packSize: string; quantity: number; unitPrice: number }[];
    total: number;
  }): Promise<AgriOrderRecord> => {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Order failed');
    const data = (await res.json()) as { order: AgriOrderRecord; state: PlatformState };
    if (data.state) setState(data.state);
    return data.order;
  };

  const handleBookService = async (payload: {
    serviceId: string;
    serviceTitle: string;
    farmerName: string;
    phone: string;
    village: string;
    mandal: string;
    acreage: number;
    preferredDate: string;
    notes: string;
  }): Promise<ServiceRequestRecord> => {
    const res = await fetch('/api/service-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Service booking failed');
    const data = (await res.json()) as {
      serviceRequest: ServiceRequestRecord;
      state: PlatformState;
    };
    if (data.state) setState(data.state);
    return data.serviceRequest;
  };

  const handleSubmitWholesaleQuote = async (payload: {
    organizationName: string;
    orgType: WholesaleQuoteRecord['orgType'];
    contactName: string;
    phone: string;
    gstNumber: string;
    mandal: string;
    categoryInterest: string;
    estimatedOrderValue: string;
    notes: string;
  }): Promise<WholesaleQuoteRecord> => {
    const res = await fetch('/api/wholesale-quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Quote submission failed');
    const data = (await res.json()) as { quote: WholesaleQuoteRecord; state: PlatformState };
    if (data.state) setState(data.state);
    return data.quote;
  };

  const handleSubmitContact = async (payload: {
    name: string;
    phone: string;
    email: string;
    mandal: string;
    topic: string;
    message: string;
  }): Promise<ContactInquiryRecord> => {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Contact submission failed');
    const data = (await res.json()) as { inquiry: ContactInquiryRecord; state: PlatformState };
    if (data.state) setState(data.state);
    return data.inquiry;
  };

  const handleAuthSuccess = (_user: UserProfile, intent: UserIntent) => {
    handleRouteForIntent(intent);
  };

  const handleCreateBooking = async (payload: CreateBookingPayload) => {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to create booking');
    const data = (await res.json()) as { state: PlatformState };
    if (data.state) setState(data.state);
  };

  const handleUpdateBooking = async (
    bookingId: string,
    patch: { status?: BookingStatus; ownerConfirmedRate?: number }
  ) => {
    const res = await fetch(`/api/bookings/${encodeURIComponent(bookingId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = (await res.json()) as { state: PlatformState };
      if (data.state) setState(data.state);
    }
  };

  const handleSubmitOnboarding = async (
    payload: Omit<OwnerOnboardingSubmission, 'id' | 'submittedAt' | 'status'>
  ): Promise<OwnerOnboardingSubmission> => {
    const res = await fetch('/api/onboarding', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Onboarding submission failed');
    const data = (await res.json()) as {
      submission: OwnerOnboardingSubmission;
      state: PlatformState;
    };
    if (data.state) setState(data.state);
    return data.submission;
  };

  const handleApproveSubmission = async (
    submissionId: string,
    decision: 'verified' | 'changes_requested' | 'rejected',
    adminNote?: string
  ) => {
    const res = await fetch(`/api/admin/approvals/${encodeURIComponent(submissionId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, adminNote }),
    });
    if (res.ok) {
      const data = (await res.json()) as { state: PlatformState };
      if (data.state) setState(data.state);
    }
  };

  const handleCreateEquipment = async (payload: Partial<EquipmentItem>) => {
    const res = await fetch('/api/equipment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json()) as { state: PlatformState };
      if (data.state) setState(data.state);
    }
  };

  const handlePatchEquipment = async (
    equipmentId: string,
    patch: Partial<EquipmentItem>
  ) => {
    const res = await fetch(`/api/equipment/${encodeURIComponent(equipmentId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = (await res.json()) as { state: PlatformState };
      if (data.state) setState(data.state);
    }
  };

  const handleDeleteEquipment = async (equipmentId: string) => {
    const res = await fetch(`/api/equipment/${encodeURIComponent(equipmentId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = (await res.json()) as { state: PlatformState };
      if (data.state) setState(data.state);
    }
  };

  const handleCreateProduct = async (payload: Partial<AgriProduct>) => {
    const res = await fetch('/api/products', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json()) as { state: PlatformState };
      if (data.state) setState(data.state);
    }
  };

  const handlePatchProduct = async (
    productId: string,
    patch: Partial<AgriProduct>
  ) => {
    const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      const data = (await res.json()) as { state: PlatformState };
      if (data.state) setState(data.state);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    const res = await fetch(`/api/products/${encodeURIComponent(productId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      const data = (await res.json()) as { state: PlatformState };
      if (data.state) setState(data.state);
    }
  };

  const handleRegisterUser = async (payload: Partial<UserProfile>): Promise<UserProfile> => {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Registration failed');
    const data = (await res.json()) as { user: UserProfile; state: PlatformState };
    if (data.state) setState(data.state);
    return data.user;
  };

  const handleAddCropCategory = async (crop: string) => {
    const res = await fetch('/api/admin/crops', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ crop }),
    });
    if (res.ok) {
      const data = (await res.json()) as { state: PlatformState };
      if (data.state) setState(data.state);
    }
  };

  const handleBulkInquiry = (product: AgriProduct) => {
    setWholesaleInterestPreset(`${product.name} (${product.packSize} · MOQ ${product.moqBulk}+)`);
    handleNavigate('wholesale');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F5] text-[#1A241E]">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        selectedMandal={selectedMandal}
        onSelectMandal={setSelectedMandal}
        currentUser={signedInUser}
        authLoading={authLoading}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onOpenMyDashboard={() => handleRouteForIntent(signedInUser?.intent || pendingIntent)}
        onSignOut={() => {
          void signOutUser();
        }}
      />

      <main className="flex-1">
        {activeView === 'home' && (
          <HomeView
            equipment={state.equipment}
            selectedMandal={selectedMandal}
            onSelectMandal={setSelectedMandal}
            onSelectEquipment={(item) => setInspectedEquipment(item)}
            onBookEquipment={(item) => setBookingEquipment(item)}
            onAddToCart={handleAddToCart}
            onNavigate={handleNavigate}
          />
        )}

        {(activeView === 'seeds' ||
          activeView === 'fertilizers' ||
          activeView === 'crop-protection' ||
          activeView === 'organic') && (
          <AgriInputCatalogView
            vertical={activeView}
            products={state.agriProducts}
            initialSearch={catalogSearchPreset}
            onAddToCart={handleAddToCart}
            onBulkInquiry={handleBulkInquiry}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'equipment' && (
          <EquipmentHubView
            key={`eq-hub-${equipmentModePreset}`}
            equipment={state.equipment}
            bookings={state.bookings}
            currentUser={activeBookingUser}
            selectedMandal={selectedMandal}
            initialMode={equipmentModePreset}
            initialSelectedId={mapFocusId}
            initialTab={mapInitialTab}
            onRequestRental={(item) => setBookingEquipment(item)}
            onInspectEquipment={(item) => setInspectedEquipment(item)}
            onUpdateBookingStatus={(id, status) => handleUpdateBooking(id, { status })}
            onNavigateListEquipment={() =>
              handleNavigate('become-dealer', { dealerTrack: 'owner' })
            }
          />
        )}

        {activeView === 'services' && (
          <FarmerServicesView
            serviceRequests={state.serviceRequests}
            currentUser={signedInUser}
            selectedMandal={selectedMandal}
            onBookService={handleBookService}
          />
        )}

        {activeView === 'wholesale' && (
          <WholesaleView
            quotes={state.wholesaleQuotes}
            currentUser={signedInUser}
            selectedMandal={selectedMandal}
            prefilledInterest={wholesaleInterestPreset}
            onSubmitQuote={handleSubmitWholesaleQuote}
          />
        )}

        {activeView === 'become-dealer' && (
          <OnboardingView
            key={`onboard-${dealerTrackPreset}`}
            initialTrack={dealerTrackPreset}
            onSubmitOwnerOnboarding={handleSubmitOnboarding}
            onRegisterUser={handleRegisterUser}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'about' && <AboutUsView onNavigate={handleNavigate} />}

        {activeView === 'contact' && (
          <ContactUsView
            currentUser={signedInUser}
            selectedMandal={selectedMandal}
            onSubmitInquiry={handleSubmitContact}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanelView
            submissions={state.ownerSubmissions}
            bookings={state.bookings}
            equipment={state.equipment}
            agriProducts={state.agriProducts}
            cropCategories={state.cropCategories}
            onApproveSubmission={handleApproveSubmission}
            onUpdateBooking={handleUpdateBooking}
            onCreateEquipment={handleCreateEquipment}
            onPatchEquipment={handlePatchEquipment}
            onDeleteEquipment={handleDeleteEquipment}
            onCreateProduct={handleCreateProduct}
            onPatchProduct={handlePatchProduct}
            onDeleteProduct={handleDeleteProduct}
            onAddCropCategory={handleAddCropCategory}
            onReturnHome={() => handleNavigate('home')}
          />
        )}
      </main>

      {/* Structured Enterprise Footer Covering All 11 Pages + Admin */}
      <footer className="bg-white border-t border-[#E5E3DC]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4 space-y-3">
            <AgroLogo showSubtext />
            <p className="text-[13px] text-[#55635B] leading-relaxed max-w-sm">
              Connecting local farmers, RC-verified tractor owners, and genuine agri-input suppliers across Telangana mandals with transparent pricing.
            </p>
          </div>

          <div className="md:col-span-2 space-y-2 text-[13px]">
            <p className="font-bold text-[#143A28]">Agri-Inputs</p>
            <div className="flex flex-col items-start gap-1.5 text-[#55635B]">
              <button type="button" onClick={() => handleNavigate('seeds')} className="hover:text-[#143A28] cursor-pointer">
                Seeds
              </button>
              <button type="button" onClick={() => handleNavigate('fertilizers')} className="hover:text-[#143A28] cursor-pointer">
                Fertilizers
              </button>
              <button type="button" onClick={() => handleNavigate('crop-protection')} className="hover:text-[#143A28] cursor-pointer">
                Crop Protection
              </button>
              <button type="button" onClick={() => handleNavigate('organic')} className="hover:text-[#143A28] cursor-pointer">
                Organic Products
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2 text-[13px]">
            <p className="font-bold text-[#143A28]">Machinery &amp; Services</p>
            <div className="flex flex-col items-start gap-1.5 text-[#55635B]">
              <button
                type="button"
                onClick={() => handleNavigate('equipment', { equipmentMode: 'rent' })}
                className="hover:text-[#143A28] cursor-pointer"
              >
                Rent Nearby Equipment
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('equipment', { equipmentMode: 'buy' })}
                className="hover:text-[#143A28] cursor-pointer"
              >
                Buy New / Used Machinery
              </button>
              <button type="button" onClick={() => handleNavigate('services')} className="hover:text-[#143A28] cursor-pointer">
                Farmer Field Services
              </button>
              <button type="button" onClick={() => handleNavigate('wholesale')} className="hover:text-[#143A28] cursor-pointer">
                Wholesale &amp; Distribution
              </button>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2 text-[13px]">
            <p className="font-bold text-[#143A28]">Network &amp; Operations</p>
            <div className="flex flex-col items-start gap-1.5 text-[#55635B]">
              <button type="button" onClick={() => handleNavigate('become-dealer')} className="hover:text-[#143A28] cursor-pointer">
                Become a Dealer / Owner
              </button>
              <button type="button" onClick={() => handleNavigate('about')} className="hover:text-[#143A28] cursor-pointer">
                About Agro Connect
              </button>
              <button type="button" onClick={() => handleNavigate('contact')} className="hover:text-[#143A28] cursor-pointer">
                Contact Us
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-[#EFECE4]">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#6B7870]">
            <span>© 2026 Agro Connect · Farm Equipment Network · Siddipet, Telangana</span>
            <div className="flex items-center gap-4">
              <span>Helpline: 1800-419-2026 · 6:30 AM – 8:30 PM IST</span>
              <span aria-hidden="true" className="text-[#D4D0C5]">·</span>
              <button
                type="button"
                data-testid="footer-admin-link"
                onClick={() => handleNavigate('admin')}
                className="text-[12px] font-semibold text-[#2D5A43] hover:text-[#143A28] underline underline-offset-2 cursor-pointer transition-colors"
              >
                Admin Login
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Equipment Detail Modal */}
      <EquipmentDetailModal
        item={inspectedEquipment}
        onClose={() => setInspectedEquipment(null)}
        onBookNow={(item) => {
          setInspectedEquipment(null);
          setBookingEquipment(item);
        }}
        onViewOnMap={(item) => {
          setMapFocusId(item.id);
          setMapInitialTab('available');
          handleNavigate('equipment', { equipmentMode: 'rent' });
        }}
      />

      {/* Booking Request & Transparent Calculator Modal */}
      <BookingModal
        item={bookingEquipment}
        currentUser={activeBookingUser}
        defaultDate="2026-12-26"
        onClose={() => setBookingEquipment(null)}
        onViewRequests={() => {
          setMapInitialTab('requests');
          handleNavigate('equipment', { equipmentMode: 'rent' });
        }}
        onSubmitBooking={handleCreateBooking}
      />

      {/* Agri-Input Shopping Cart Slide-Over Drawer */}
      <CartDrawer
        open={cartOpen}
        items={cartItems}
        currentUser={signedInUser}
        selectedMandal={selectedMandal}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCartItems([])}
        onPlaceOrder={handlePlaceOrder}
      />

      {/* 2-Step Pre-Sign-In Intent Selector & Firebase Multi-Method Auth Modal */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthSuccess}
      />
    </div>
  );
}
