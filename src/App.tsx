import React, { useEffect, useState, useCallback } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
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
import { BookingModal } from './components/BookingModal';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { AdminEditModal, type AdminEditTarget } from './components/AdminEditModal';
import { AdminEditBar } from './components/InlineAdminControls';
import { useAuth } from './context/AuthContext';
import { useAppData } from './context/AppDataContext';
import { resolveIntentRoute } from './utils/agroLogic';
import { isAuthorizedAdminEmail } from './utils/firebaseHelpers';
import { canShowInlineAdminControls } from './utils/adminEditLogic';
import { getPathForView, parseRoutePathname } from './utils/routing';
import type {
  AgriProduct,
  AppView,
  CartItem,
  EquipmentItem,
  UserIntent,
  UserProfile,
} from './types/agro';

export default function App() {
  const {
    firebaseUser,
    profile: signedInUser,
    authLoading,
    isAdmin,
    pendingIntent,
    signOutUser,
  } = useAuth();

  const {
    state,
    toast,
    dismissToast,
    createBooking,
    updateBooking,
    submitOnboarding,
    registerUser,
    placeOrder,
    bookService,
    submitWholesaleQuote,
    submitWholesaleOffer,
    submitContact,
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
    updateSiteContent,
  } = useAppData();

  const [activeView, setActiveView] = useState<AppView>(() =>
    typeof window !== 'undefined' ? parseRoutePathname(window.location.pathname).view : 'home'
  );
  const [selectedMandal, setSelectedMandal] = useState<string>('Siddipet Mandal');
  const [catalogSearchPreset, setCatalogSearchPreset] = useState<string>('');
  const [equipmentModePreset, setEquipmentModePreset] = useState<'rent' | 'buy'>('rent');
  const [dealerTrackPreset, setDealerTrackPreset] = useState<'owner' | 'dealer' | 'farmer'>('owner');
  const [wholesaleInterestPreset, setWholesaleInterestPreset] = useState<string>('');
  const [wholesaleFocusSupply, setWholesaleFocusSupply] = useState<boolean>(false);

  // Auth Modal & Cart State
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Equipment Modals & Deep Links
  const [inspectedEquipment, setInspectedEquipment] = useState<EquipmentItem | null>(null);
  const [bookingEquipment, setBookingEquipment] = useState<EquipmentItem | null>(null);
  const [mapFocusId, setMapFocusId] = useState<string | null>(null);
  const [mapInitialTab, setMapInitialTab] = useState<'available' | 'requests'>('available');

  // Strict Live Inline Admin Edit Mode State (ONLY active for verified saivardhan0016@gmail.com)
  const isAuthorizedAdmin = isAdmin && isAuthorizedAdminEmail(firebaseUser?.email);
  const [adminEditMode, setAdminEditMode] = useState<boolean>(true);
  const [inlineEditTarget, setInlineEditTarget] = useState<AdminEditTarget | null>(null);

  useEffect(() => {
    if (isAuthorizedAdmin) {
      setAdminEditMode(true);
    } else {
      setInlineEditTarget(null);
    }
  }, [isAuthorizedAdmin]);

  const canEditInline = canShowInlineAdminControls(firebaseUser?.email, adminEditMode);
  const pendingAdminApprovalsCount =
    state.ownerSubmissions.filter((s) => s.status === 'pending').length +
    state.sellers.filter((s) => s.status === 'pending').length +
    state.wholesaleOffers.filter((o) => o.status === 'pending').length;

  // Sync browser History API (popstate) so hardware/browser Back returns to prior in-app view
  useEffect(() => {
    if (typeof window === 'undefined') return;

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

  // Fallback user profile for guest rental browsing/booking modals
  const activeBookingUser: UserProfile = signedInUser || state.users[0];

  const cartCount = cartItems.reduce((sum, entry) => sum + entry.quantity, 0);

  const handleNavigate = useCallback(
    (
      view: AppView,
      opts?: {
        search?: string;
        equipmentMode?: 'rent' | 'buy';
        dealerTrack?: 'owner' | 'dealer' | 'farmer';
        focusSupply?: boolean;
      }
    ) => {
      setCatalogSearchPreset(opts?.search ?? '');
      if (opts?.equipmentMode) setEquipmentModePreset(opts.equipmentMode);
      if (opts?.dealerTrack) setDealerTrackPreset(opts.dealerTrack);
      setWholesaleFocusSupply(Boolean(opts?.focusSupply));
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
      const existing = prev.find(
        (e) => e.product.id === product.id && e.product.sellerId === product.sellerId
      );
      if (existing) {
        return prev.map((e) =>
          e.product.id === product.id && e.product.sellerId === product.sellerId
            ? { ...e, quantity: e.quantity + 1 }
            : e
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

  const handleAuthSuccess = (_user: UserProfile, intent: UserIntent) => {
    handleRouteForIntent(intent);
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
        isAuthorizedAdmin={isAuthorizedAdmin}
        contactInfo={state.siteContent.contactInfo}
      />

      <main className={`flex-1 ${isAuthorizedAdmin ? 'pb-20' : ''}`}>
        {activeView === 'home' && (
          <HomeView
            equipment={state.equipment}
            agriProducts={state.agriProducts}
            sellers={state.sellers}
            siteContent={state.siteContent}
            selectedMandal={selectedMandal}
            onSelectMandal={setSelectedMandal}
            onSelectEquipment={(item) => setInspectedEquipment(item)}
            onBookEquipment={(item) => setBookingEquipment(item)}
            onAddToCart={handleAddToCart}
            onNavigate={handleNavigate}
            canEditInline={canEditInline}
            onInlineEdit={setInlineEditTarget}
            onInlineDeleteProduct={deleteProduct}
            onInlineDeleteEquipment={deleteEquipment}
          />
        )}

        {(activeView === 'seeds' ||
          activeView === 'fertilizers' ||
          activeView === 'crop-protection' ||
          activeView === 'organic') && (
          <AgriInputCatalogView
            vertical={activeView}
            products={state.agriProducts}
            sellers={state.sellers}
            siteContent={state.siteContent}
            selectedMandal={selectedMandal}
            initialSearch={catalogSearchPreset}
            onAddToCart={handleAddToCart}
            onBulkInquiry={handleBulkInquiry}
            onNavigate={handleNavigate}
            canEditInline={canEditInline}
            onInlineEdit={setInlineEditTarget}
            onInlineDeleteProduct={deleteProduct}
          />
        )}

        {activeView === 'equipment' && (
          <EquipmentHubView
            key={`eq-hub-${equipmentModePreset}`}
            equipment={state.equipment}
            bookings={state.bookings}
            currentUser={activeBookingUser}
            siteContent={state.siteContent}
            selectedMandal={selectedMandal}
            initialMode={equipmentModePreset}
            initialSelectedId={mapFocusId}
            initialTab={mapInitialTab}
            onRequestRental={(item) => setBookingEquipment(item)}
            onInspectEquipment={(item) => setInspectedEquipment(item)}
            onUpdateBookingStatus={(id, status) => updateBooking(id, { status })}
            onNavigateListEquipment={() =>
              handleNavigate('become-dealer', { dealerTrack: 'owner' })
            }
            canEditInline={canEditInline}
            onInlineEdit={setInlineEditTarget}
            onInlineDeleteEquipment={deleteEquipment}
          />
        )}

        {activeView === 'services' && (
          <FarmerServicesView
            services={state.farmerServices}
            serviceRequests={state.serviceRequests}
            currentUser={signedInUser}
            selectedMandal={selectedMandal}
            canEditInline={canEditInline}
            onInlineEdit={setInlineEditTarget}
            onInlineDeleteService={deleteService}
            onBookService={bookService}
          />
        )}

        {activeView === 'wholesale' && (
          <WholesaleView
            quotes={state.wholesaleQuotes}
            wholesaleOffers={state.wholesaleOffers}
            siteContent={state.siteContent}
            currentUser={signedInUser}
            selectedMandal={selectedMandal}
            prefilledInterest={wholesaleInterestPreset}
            focusSupplySection={wholesaleFocusSupply}
            canEditInline={canEditInline}
            onInlineEdit={setInlineEditTarget}
            onSubmitQuote={submitWholesaleQuote}
            onSubmitWholesaleOffer={submitWholesaleOffer}
          />
        )}

        {activeView === 'become-dealer' && (
          <OnboardingView
            key={`onboard-${dealerTrackPreset}`}
            initialTrack={dealerTrackPreset}
            onSubmitOwnerOnboarding={submitOnboarding}
            onRegisterUser={registerUser}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'about' && (
          <AboutUsView
            siteContent={state.siteContent}
            canEditInline={canEditInline}
            onInlineEdit={setInlineEditTarget}
            onNavigate={handleNavigate}
          />
        )}

        {activeView === 'contact' && (
          <ContactUsView
            currentUser={signedInUser}
            selectedMandal={selectedMandal}
            siteContent={state.siteContent}
            canEditInline={canEditInline}
            onInlineEdit={setInlineEditTarget}
            onSubmitInquiry={submitContact}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanelView
            onReturnHome={() => handleNavigate('home')}
            onAdminSignedIn={() => {
              setAdminEditMode(true);
              handleNavigate('home');
            }}
          />
        )}
      </main>

      {/* Structured Enterprise Footer Covering All Pages + Admin Portal */}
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
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span data-testid="footer-contact-line">
                Support: {state.siteContent.contactInfo.supportEmail} ·{' '}
                {state.siteContent.contactInfo.helpdeskHours}
              </span>
              <span aria-hidden="true" className="text-[#D4D0C5]">
                ·
              </span>
              <button
                type="button"
                data-testid="footer-admin-link"
                onClick={() => handleNavigate('admin')}
                className="text-[12px] font-semibold text-[#2D5A43] hover:text-[#143A28] underline underline-offset-2 cursor-pointer transition-colors"
              >
                Admin Portal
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
        onSubmitBooking={async (payload) => {
          await createBooking(payload);
        }}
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
        onPlaceOrder={placeOrder}
      />

      {/* 2-Step Pre-Sign-In Intent Selector & Firebase Multi-Method Auth Modal */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthSuccess}
      />

      {/* Live Inline Storefront Editor Modal (Strictly Authenticated Admin Only) */}
      {isAuthorizedAdmin && (
        <AdminEditModal
          target={inlineEditTarget}
          sellers={state.sellers}
          siteContent={state.siteContent}
          onClose={() => setInlineEditTarget(null)}
          onSaveProduct={async (existing, data) => {
            if (existing) {
              await updateProduct(existing.id, data);
            } else {
              await createProduct(data);
            }
          }}
          onDeleteProduct={deleteProduct}
          onSaveEquipment={async (existing, data) => {
            if (existing) {
              await updateEquipment(existing.id, data);
            } else {
              await createEquipment(data);
            }
          }}
          onDeleteEquipment={deleteEquipment}
          onSaveService={async (existing, data) => {
            if (existing) {
              await updateService(existing.id, data);
            } else {
              await createService(data);
            }
          }}
          onDeleteService={deleteService}
          onSaveSeller={async (existing, data) => {
            if (existing) {
              await updateSeller(existing.id, data);
            } else {
              await createSeller(data);
            }
          }}
          onDeleteSeller={deleteSeller}
          onSaveSiteContent={updateSiteContent}
        />
      )}

      {/* Floating Admin Edit Mode Toggle Bar (Strictly Authenticated Admin Only) */}
      {isAuthorizedAdmin && (
        <AdminEditBar
          editMode={adminEditMode}
          onToggleEditMode={() => setAdminEditMode((prev) => !prev)}
          isOnAdminDashboard={activeView === 'admin'}
          pendingCount={pendingAdminApprovalsCount}
          onOpenApprovals={() => handleNavigate('admin')}
          onReturnStorefront={() => handleNavigate('home')}
          onSignOut={() => {
            void signOutUser().then(() => handleNavigate('home'));
          }}
        />
      )}

      {/* Global Crisp Live-Update & Firebase Sync Toast Notification */}
      {toast && (
        <div
          role={toast.variant === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          data-testid="global-toast"
          className={`fixed right-5 z-[80] text-white border rounded-[10px] px-4 py-3 flex items-center gap-2.5 max-w-md shadow-sm ${
            toast.variant === 'error'
              ? 'bg-[#9B2C2C] border-[#7A2020]'
              : 'bg-[#143A28] border-[#2D5A43]'
          } ${isAuthorizedAdmin ? 'bottom-20' : 'bottom-5'}`}
        >
          {toast.variant === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#FFE4E4] shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#D99B26] shrink-0" aria-hidden="true" />
          )}
          <span className="text-[13px] font-medium leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="ml-1 text-white/75 hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
