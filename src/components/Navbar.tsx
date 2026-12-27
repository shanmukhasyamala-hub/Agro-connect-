import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  LayoutDashboard,
  Loader2,
  Lock,
  MapPin,
  Menu,
  ShoppingBag,
  Sprout,
  FlaskConical,
  ShieldAlert,
  Leaf,
  Store,
  User,
  X,
  LogOut,
  SlidersHorizontal,
} from 'lucide-react';
import { AgroLogo } from './AgroLogo';
import type { AppView, ContactInfoContent, UserProfile } from '../types/agro';
import { MANDALS } from '../data/seedData';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  selectedMandal: string;
  onSelectMandal: (mandal: string) => void;
  currentUser: UserProfile | null;
  authLoading: boolean;
  cartCount: number;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onOpenMyDashboard: () => void;
  onSignOut: () => void;
  isAuthorizedAdmin?: boolean;
  contactInfo?: ContactInfoContent;
}

const PRODUCT_DROPDOWN_ITEMS: {
  view: AppView;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    view: 'seeds',
    label: 'Seeds',
    desc: 'Hybrid & certified paddy, cotton, maize, pulse & vegetable seeds',
    icon: Sprout,
  },
  {
    view: 'fertilizers',
    label: 'Fertilizers',
    desc: 'DAP, Urea, water-soluble NPK, micronutrients & PROM organics',
    icon: FlaskConical,
  },
  {
    view: 'crop-protection',
    label: 'Crop Protection',
    desc: 'Verified herbicides, fungicides, pesticides & bio-pesticides',
    icon: ShieldAlert,
  },
  {
    view: 'organic',
    label: 'Organic Products',
    desc: 'NPOP/OMRI vermicompost, cold-pressed neem oil & bio-fertilizers',
    icon: Leaf,
  },
];

const PRODUCT_VIEWS: AppView[] = ['seeds', 'fertilizers', 'crop-protection', 'organic'];

export const Navbar: React.FC<NavbarProps> = ({
  activeView,
  onNavigate,
  selectedMandal,
  onSelectMandal,
  currentUser,
  authLoading,
  cartCount,
  onOpenCart,
  onOpenAuth,
  onOpenMyDashboard,
  onSignOut,
  isAuthorizedAdmin = false,
  contactInfo,
}) => {
  const [productsOpen, setProductsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const productsRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (productsRef.current && !productsRef.current.contains(e.target as Node)) {
        setProductsOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProductsOpen(false);
        setProfileOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  // Automatically close mobile drawer and dropdowns whenever the active route changes
  useEffect(() => {
    setMobileMenuOpen(false);
    setProductsOpen(false);
    setProfileOpen(false);
  }, [activeView]);

  const isProductsActive = PRODUCT_VIEWS.includes(activeView);

  const navLinkClass = (active: boolean) =>
    `px-2 py-1.5 rounded-md text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
      active
        ? 'text-[#143A28] bg-[#EFECE3] font-semibold'
        : 'text-[#3A4740] hover:text-[#143A28] hover:bg-[#F5F3EC]'
    }`;

  const shortFirstName = currentUser
    ? currentUser.name.split(' ').find((part) => part.replace(/\./g, '').length > 2) ||
      currentUser.name.split(' ')[0]
    : '';

  const go = (view: AppView) => {
    onNavigate(view);
    setProductsOpen(false);
    setProfileOpen(false);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#FAF9F5]/95 backdrop-blur-sm border-b border-[#E5E3DC]">
      {/* Top Utility Strip (Desktop >= md): Location Selector, Become a Dealer, and Admin Login — keeps main nav spacious & collision-free */}
      <div className="hidden md:block bg-[#F3F1E8] border-b border-[#E5E3DC]">
        <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-10 flex items-center justify-between gap-4 text-[12px]">
          <div className="flex items-center gap-3 min-w-0">
            <label
              data-testid="desktop-mandal-selector"
              className="inline-flex items-center gap-1.5 px-2.5 h-7 rounded-md border border-[#DDD9CE] bg-white text-[#1A241E] shrink-0"
            >
              <MapPin className="w-3.5 h-3.5 text-[#2D5A43] shrink-0" aria-hidden="true" />
              <span className="text-[#55635B] font-medium">Mandal:</span>
              <select
                aria-label="Select Village or Mandal"
                value={selectedMandal}
                onChange={(e) => onSelectMandal(e.target.value)}
                className="bg-transparent text-[12px] font-semibold text-[#143A28] focus:outline-none cursor-pointer pr-1"
              >
                <option value="All Mandals">All Mandals</option>
                {MANDALS.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>
            <span className="hidden lg:inline text-[#55635B] truncate" data-testid="navbar-top-helpline">
              {contactInfo?.topBarHelpline ||
                'Verified Farm Machinery & Genuine Agri-Inputs · Support: saivardhan0016@gmail.com'}
            </span>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => go('become-dealer')}
              className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap cursor-pointer transition-colors ${
                activeView === 'become-dealer'
                  ? 'text-[#143A28] font-semibold underline underline-offset-4'
                  : 'text-[#3A4740] hover:text-[#143A28]'
              }`}
            >
              <Store className="w-3.5 h-3.5 text-[#2D5A43]" aria-hidden="true" />
              Become a Dealer / Owner
            </button>

            <span aria-hidden="true" className="text-[#CFCBC0]">
              |
            </span>

            <button
              type="button"
              data-testid="navbar-admin-link"
              onClick={() => go('admin')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[12px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                activeView === 'admin'
                  ? 'bg-[#143A28] text-white border-[#143A28]'
                  : 'bg-white text-[#143A28] border-[#D8D4C8] hover:border-[#143A28]'
              }`}
            >
              <Lock className="w-3 h-3 text-[#D99B26]" aria-hidden="true" />
              {isAuthorizedAdmin ? 'Orders & Approvals' : 'Admin Login'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Navigation Row: Logo (Left) | 7 Primary Links (Center) | Cart & Sign In (Right) */}
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Agro Connect Brand Logo */}
        <button
          type="button"
          onClick={() => go('home')}
          className="cursor-pointer focus:outline-none shrink-0"
          aria-label="Agro Connect Home"
        >
          <AgroLogo compact />
        </button>

        {/* Center: Primary Navigation Links (Desktop >= xl, spacious gap-x-4 xl:gap-x-5 2xl:gap-x-6) */}
        <nav
          aria-label="Primary navigation"
          data-testid="desktop-primary-nav"
          className="hidden xl:flex items-center justify-center gap-x-4 2xl:gap-x-6 min-w-0"
        >
          <button
            type="button"
            onClick={() => go('home')}
            className={navLinkClass(activeView === 'home')}
          >
            Home
          </button>

          {/* Products Mega-Dropdown */}
          <div className="relative shrink-0" ref={productsRef}>
            <button
              type="button"
              onClick={() => setProductsOpen((o) => !o)}
              aria-expanded={productsOpen}
              aria-haspopup="menu"
              data-testid="nav-products-trigger"
              className={`${navLinkClass(isProductsActive)} inline-flex items-center gap-1`}
            >
              <span>Products</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${productsOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>

            {productsOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full mt-2 w-[540px] bg-white border border-[#E5E3DC] rounded-[12px] p-3 z-50"
                style={{ boxShadow: '0 12px 32px rgba(20, 58, 40, 0.08)' }}
              >
                <div className="px-2.5 pb-2 mb-2 border-b border-[#EFECE4] flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5D6B63]">
                    Verified Agri-Inputs Catalog
                  </span>
                  <span className="text-[11.5px] text-[#2D5A43] font-medium">
                    Free rural delivery over ₹2,500
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {PRODUCT_DROPDOWN_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const active = activeView === item.view;
                    return (
                      <button
                        key={item.view}
                        type="button"
                        role="menuitem"
                        onClick={() => go(item.view)}
                        className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-2.5 ${
                          active
                            ? 'bg-[#FAF9F5] border-[#143A28]'
                            : 'bg-white border-transparent hover:bg-[#FAF9F5] hover:border-[#E5E3DC]'
                        }`}
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#EFECE3] text-[#143A28] flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-4 h-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[13px] font-semibold text-[#143A28]">
                            {item.label}
                          </span>
                          <span className="block text-[11.5px] text-[#55635B] leading-snug mt-0.5">
                            {item.desc}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => go('equipment')}
            className={navLinkClass(activeView === 'equipment')}
          >
            Agriculture Equipment
          </button>

          <button
            type="button"
            onClick={() => go('services')}
            className={navLinkClass(activeView === 'services')}
          >
            Farmer Services
          </button>

          <button
            type="button"
            onClick={() => go('wholesale')}
            className={navLinkClass(activeView === 'wholesale')}
          >
            Wholesale &amp; Distribution
          </button>

          <button
            type="button"
            onClick={() => go('about')}
            className={navLinkClass(activeView === 'about')}
          >
            About Us
          </button>

          <button
            type="button"
            onClick={() => go('contact')}
            className={navLinkClass(activeView === 'contact')}
          >
            Contact Us
          </button>
        </nav>

        {/* Right: Cart Icon, Sign In / Account, and Mobile Menu Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Cart Button */}
          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Shopping cart with ${cartCount} items`}
            data-testid="nav-cart-btn"
            className="relative h-9 px-2.5 rounded-lg border border-[#E5E3DC] bg-white hover:border-[#143A28] text-[#143A28] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span className="text-[12.5px] font-semibold font-mono tabular-nums">
              {cartCount}
            </span>
          </button>

          {/* Sign In / Profile Menu */}
          {authLoading ? (
            <div
              aria-label="Checking sign in status"
              className="h-9 px-3 rounded-lg border border-[#E5E3DC] bg-white text-[#2D5A43] inline-flex items-center gap-1.5 text-[12px] font-medium shrink-0"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span className="hidden sm:inline">Loading...</span>
            </div>
          ) : currentUser ? (
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                aria-expanded={profileOpen}
                data-testid="nav-account-btn"
                className="h-9 pl-1.5 pr-2.5 sm:pl-2 sm:pr-3 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] sm:text-[12.5px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer shrink-0"
              >
                {currentUser.photoURL ? (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-white/30 shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-full bg-[#2D5A43] border border-white/20 text-[11px] font-bold flex items-center justify-center shrink-0">
                    {currentUser.name.trim().charAt(0).toUpperCase() || <User className="w-3.5 h-3.5" />}
                  </span>
                )}
                <span className="max-w-[68px] sm:max-w-[110px] truncate">{shortFirstName}</span>
                <ChevronDown className="w-3.5 h-3.5 opacity-80 shrink-0" aria-hidden="true" />
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-64 bg-white border border-[#E5E3DC] rounded-[12px] p-2 z-50"
                  style={{ boxShadow: '0 12px 32px rgba(20, 58, 40, 0.08)' }}
                >
                  <div className="px-2.5 py-2 border-b border-[#EFECE4]">
                    <p className="text-[13.5px] font-bold text-[#143A28] truncate">
                      {currentUser.name}
                    </p>
                    <p className="text-[11.5px] text-[#55635B] truncate">
                      {currentUser.email || currentUser.phone}
                    </p>
                    <p className="text-[11px] font-semibold text-[#2D5A43] mt-0.5">
                      Role: {currentUser.firebaseRole || currentUser.role}
                    </p>
                  </div>

                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onOpenMyDashboard();
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-[12.5px] font-medium text-[#143A28] hover:bg-[#FAF9F5] flex items-center gap-2 cursor-pointer"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#2D5A43]" />
                      My Role Dashboard
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onOpenAuth();
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-[12.5px] font-medium text-[#3A4740] hover:bg-[#FAF9F5] flex items-center gap-2 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-4 h-4 text-[#2D5A43]" />
                      Switch Goal / Role
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSignOut();
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left text-[12.5px] font-medium text-[#8C2D2D] hover:bg-[#FDF2F2] flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              data-testid="nav-signin-btn"
              className="h-9 px-2.5 sm:px-3.5 rounded-lg bg-[#143A28] hover:bg-[#2D5A43] text-white text-[12px] sm:text-[12.5px] font-semibold whitespace-nowrap cursor-pointer shrink-0"
            >
              <span className="sm:hidden">Sign In</span>
              <span className="hidden sm:inline">Sign In / Register</span>
            </button>
          )}

          {/* Mobile & Tablet Menu Trigger (< xl) */}
          <button
            type="button"
            data-testid="mobile-menu-trigger"
            onClick={() => setMobileMenuOpen((m) => !m)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="xl:hidden min-h-[44px] min-w-[44px] h-11 w-11 sm:h-9 sm:w-9 sm:min-h-[36px] sm:min-w-[36px] rounded-lg border border-[#E5E3DC] bg-white text-[#143A28] flex items-center justify-center cursor-pointer shrink-0 pointer-events-auto"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 sm:w-4 sm:h-4" />
            ) : (
              <Menu className="w-5 h-5 sm:w-4 sm:h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Responsive Drawer (< xl) */}
      {mobileMenuOpen && (
        <>
          <div
            className="xl:hidden fixed inset-0 top-16 md:top-[104px] z-40 bg-[#143A28]/25"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            data-testid="mobile-nav-drawer"
            className="xl:hidden relative z-50 pointer-events-auto bg-white border-t border-[#E5E3DC] px-4 py-4 space-y-4 max-h-[calc(100vh-64px)] overflow-y-auto shadow-lg"
          >
            <label className="flex md:hidden items-center gap-2 px-3 min-h-[44px] rounded-lg border border-[#E5E3DC] bg-[#FAF9F5]">
              <MapPin className="w-4 h-4 text-[#2D5A43] shrink-0" />
              <select
                aria-label="Mobile Mandal Selector"
                value={selectedMandal}
                onChange={(e) => onSelectMandal(e.target.value)}
                className="w-full bg-transparent text-[14px] font-medium text-[#143A28] focus:outline-none min-h-[40px]"
              >
                <option value="All Mandals">All Mandals</option>
                {MANDALS.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5">
              <button
                type="button"
                data-testid="mobile-nav-home"
                onClick={() => go('home')}
                className={`w-full text-left px-3.5 min-h-[44px] flex items-center rounded-lg text-[14.5px] font-semibold cursor-pointer pointer-events-auto ${
                  activeView === 'home'
                    ? 'bg-[#EFECE3] text-[#143A28]'
                    : 'text-[#143A28] hover:bg-[#FAF9F5]'
                }`}
              >
                Home
              </button>

              <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5D6B63]">
                Products
              </div>
              <div className="grid grid-cols-2 gap-2">
                {PRODUCT_DROPDOWN_ITEMS.map((item) => (
                  <button
                    key={item.view}
                    type="button"
                    data-testid={`mobile-nav-${item.view}`}
                    onClick={() => go(item.view)}
                    className={`text-left px-3.5 min-h-[44px] flex items-center rounded-lg text-[13.5px] font-medium border cursor-pointer pointer-events-auto ${
                      activeView === item.view
                        ? 'bg-[#EFECE3] border-[#143A28] text-[#143A28] font-semibold'
                        : 'bg-[#FAF9F5] border-[#E5E3DC] text-[#2B3A32]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="pt-2 space-y-1">
                {(
                  [
                    ['equipment', 'Agriculture Equipment'],
                    ['services', 'Farmer Services'],
                    ['wholesale', 'Wholesale & Distribution'],
                    ['become-dealer', 'Become a Dealer / Owner'],
                    ['about', 'About Us'],
                    ['contact', 'Contact Us'],
                  ] as const
                ).map(([view, label]) => (
                  <button
                    key={view}
                    type="button"
                    data-testid={`mobile-nav-${view}`}
                    onClick={() => go(view)}
                    className={`w-full text-left px-3.5 min-h-[44px] flex items-center rounded-lg text-[14px] font-medium cursor-pointer pointer-events-auto ${
                      activeView === view
                        ? 'bg-[#EFECE3] text-[#143A28] font-semibold'
                        : 'text-[#2B3A32] hover:bg-[#FAF9F5]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Clearly Visible Admin Login Button in Mobile Menu */}
              <div className="pt-3 border-t border-[#EFECE4]">
                <button
                  type="button"
                  data-testid="mobile-nav-admin"
                  onClick={() => go('admin')}
                  className={`w-full px-3.5 min-h-[44px] flex items-center justify-between rounded-lg border text-[14px] font-semibold cursor-pointer pointer-events-auto ${
                    activeView === 'admin'
                      ? 'bg-[#143A28] text-white border-[#143A28]'
                      : 'bg-[#FAF9F5] text-[#143A28] border-[#D8D4C8] hover:border-[#143A28]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <Lock className="w-4 h-4 text-[#D99B26]" aria-hidden="true" />
                    {isAuthorizedAdmin ? 'Orders & Approvals' : 'Admin Login'}
                  </span>
                  <span className="text-[11.5px] font-medium opacity-75">Operations</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </header>
  );
};
