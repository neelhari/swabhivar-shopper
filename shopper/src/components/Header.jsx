import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Menu, Search, Heart, ShoppingCart, LogIn, Package, MapPin, LayoutDashboard, LogOut,
  Settings, Shield, ChevronDown, X, Tag, Grid3X3, Home, ShoppingBag, Zap,
  User, Phone, Info, Lock, FileText, ChevronRight, Star, Gift, Wallet, Ticket, HelpCircle, RefreshCcw
} from 'lucide-react';


import { motion, AnimatePresence } from 'framer-motion';
import { useCartStore } from '../store/useCartStore';
import { useAuthStore } from '../store/useAuthStore';
import { useWishlistStore } from '../store/useWishlistStore';
import { useStoreData } from '../store/useStoreData';
import { registerModal } from '../utils/backNavigation';
import api from '../utils/api';
import logo from '../assets/logo.png';

function AvatarDropdown({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const initials = user?.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'U';

  const items = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Package, label: 'My Orders', path: '/my-orders' },
    { icon: MapPin, label: 'My Addresses', path: '/my-addresses' },
    { icon: Heart, label: 'Wishlist', path: '/wishlist' },
    { icon: Settings, label: 'Account Settings', path: '/account-settings' },
    ...(user?.role === 'admin' ? [{ icon: Shield, label: 'Admin Panel', path: '/admin' }] : []),
  ];

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-1.5 group">
        <div className="w-8 h-8 rounded-full bg-brand-navy text-white text-xs font-bold flex items-center justify-center shadow-sm ring-2 ring-blue-200 group-hover:ring-blue-400 transition-all">
          {initials}
        </div>
        <ChevronDown className={`w-3 h-3 text-gray-500 transition-transform hidden md:block ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute right-0 top-11 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-[100]">
          <div className="px-4 py-3 border-b border-gray-100">
            <p className="text-sm font-bold text-gray-900 truncate">{user?.name}</p>
            <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
          </div>
          {items.map(({ icon: Icon, label, path }) => (
            <button key={path} onClick={() => { navigate(path); setOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-brand-navy transition-colors text-left">
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>
          ))}
          <div className="border-t border-gray-100 mt-1">
            <button onClick={() => { onLogout(); setOpen(false); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors">
              <LogOut className="w-4 h-4" />
              Logout
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CategoriesDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const categories = useStoreData(s => s.categories);

  return (
    <div ref={ref} className="relative py-4 -my-4"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}>
      <button className="flex items-center gap-1 text-[13px] lg:text-[14px] xl:text-[15px] font-bold text-gray-700 hover:text-brand-navy transition-colors">
        Categories <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-full left-0 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-[100]">
          <button onClick={() => { navigate('/category/all'); setOpen(false); }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-brand-navy hover:bg-blue-50 transition-colors">
            <Grid3X3 className="w-4 h-4" /> All Categories
          </button>
          <div className="border-t border-gray-100 my-1" />
          {categories.map(cat => (
            <button key={cat.id} onClick={() => { navigate(`/category/${cat.id}`); setOpen(false); }}
              className="w-full flex items-center px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-blue-50 hover:text-brand-navy transition-colors">
              {cat.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function OffersDropdown() {
  const [open, setOpen] = useState(false);
  const [offers, setOffers] = useState([]);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/offers/active')
      .then(res => setOffers(res.data?.offers || []))
      .catch(() => { });
  }, []);

  return (
    <div ref={ref} className="relative py-4 -my-4"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}>
      <button className="flex items-center gap-1 text-[13px] lg:text-[14px] xl:text-[15px] font-bold text-gray-700 hover:text-brand-navy transition-colors">
        Offers <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute top-full left-0 w-64 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-[100]">
          <button onClick={() => { navigate('/offers'); setOpen(false); }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-brand-navy hover:bg-blue-50 transition-colors">
            <Tag className="w-4 h-4" /> View All Offers
          </button>
          {offers.filter(o => o.offer_type === 'offer' || !o.code).length > 0 && <div className="border-t border-gray-100 my-1" />}
          {offers.filter(o => o.offer_type === 'offer' || !o.code).slice(0, 6).map(offer => (
            <button key={offer.id} onClick={() => { navigate(`/offers?id=${offer.id}`); setOpen(false); }}
              className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-blue-50 transition-colors">
              <span className="text-sm font-semibold text-gray-700 truncate">{offer.name}</span>
              <span className="text-xs font-bold text-brand-navy ml-2 shrink-0">
                {offer.discount_type === 'flat' ? `₹${offer.discount_percent}` : `${offer.discount_percent}%`} OFF
              </span>
            </button>
          ))}
          {offers.filter(o => o.offer_type === 'offer' || !o.code).length === 0 && (
            <p className="px-4 py-3 text-xs text-gray-500">No active offers right now</p>
          )}
          <div className="border-t border-gray-100 my-1" />
          <button onClick={() => { navigate('/all-coupons'); setOpen(false); }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-brand-navy hover:bg-blue-50 transition-colors">
            <Ticket className="w-4 h-4" /> All Coupons Available
          </button>
        </div>
      )}
    </div>
  );
}

function DesktopFullHeader({ cartCount, wishlistCount, token, user, handleLogout }) {
  const navigate = useNavigate();
  const { products } = useStoreData();
  const [productQuery, setProductQuery] = useState('');
  
  const productResults = productQuery ? products.filter(p => 
    (p.name && String(p.name).toLowerCase().includes(productQuery.toLowerCase())) || 
    (p.category && String(p.category).toLowerCase().includes(productQuery.toLowerCase()))
  ).slice(0, 5) : [];

  return (
    <>
      <div className="h-[90px] lg:h-[100px] hidden lg:block" />
      <header className="fixed top-0 left-0 z-[100] w-full bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm px-6 md:px-10 lg:px-12 py-3 hidden lg:block transition-all duration-300">
        <div className="w-full max-w-[1600px] mx-auto flex items-center justify-between relative min-h-[60px] xl:min-h-[70px]">

          {/* Navigation Links */}
          <nav className="flex-1 hidden lg:flex items-center justify-start gap-4 xl:gap-6">
            <Link to="/" className="text-[13px] xl:text-[15px] font-bold text-gray-700 hover:text-brand-navy transition-all relative group">
              Home
              <span className="absolute -bottom-1.5 left-1/2 w-0 h-0.5 bg-brand-navy group-hover:w-full group-hover:left-0 transition-all duration-300 ease-out"></span>
            </Link>
            <CategoriesDropdown />
            <OffersDropdown />
            <Link to="/about" className="text-[13px] xl:text-[15px] font-bold text-gray-700 hover:text-brand-navy transition-all relative group">
              About
              <span className="absolute -bottom-1.5 left-1/2 w-0 h-0.5 bg-brand-navy group-hover:w-full group-hover:left-0 transition-all duration-300 ease-out"></span>
            </Link>
            <Link to="/contact" className="text-[13px] xl:text-[15px] font-bold text-gray-700 hover:text-brand-navy transition-all relative group">
              Contact
              <span className="absolute -bottom-1.5 left-1/2 w-0 h-0.5 bg-brand-navy group-hover:w-full group-hover:left-0 transition-all duration-300 ease-out"></span>
            </Link>
            <Link to="/my-orders" className="text-[13px] xl:text-[15px] font-bold text-gray-700 hover:text-brand-navy transition-all relative group">
              Orders
              <span className="absolute -bottom-1.5 left-1/2 w-0 h-0.5 bg-brand-navy group-hover:w-full group-hover:left-0 transition-all duration-300 ease-out"></span>
            </Link>
          </nav>

          {/* Centered Logo */}
          <div className="flex justify-center shrink-0 z-10 px-4">
            <Link to="/" className="flex items-center justify-center group">
              <img src={logo} alt="Logo" className="h-16 xl:h-20 w-auto max-w-[200px] xl:max-w-[260px] object-contain transition-all duration-500 group-hover:scale-105 filter drop-shadow-sm" />
            </Link>
          </div>

          {/* Right Action Icons & Search */}
          <div className="flex-1 flex items-center justify-end gap-3 xl:gap-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (productQuery.trim()) {
                  navigate(`/search?q=${encodeURIComponent(productQuery.trim())}`);
                  setProductQuery('');
                }
              }}
              className="relative hidden xl:block w-[240px] group"
            >
              <button type="submit" aria-label="Search" className="absolute left-4 top-1/2 -translate-y-1/2 z-10 text-gray-400 group-focus-within:text-brand-navy transition-colors">
                <Search className="w-4 h-4" />
              </button>
              <input type="text" placeholder="Search products..."
                value={productQuery}
                onChange={(e) => setProductQuery(e.target.value)}
                className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-full py-2.5 pl-11 pr-4 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-brand-navy focus:border-brand-navy/50 transition-all"
              />
              {productQuery && (
                <div className="absolute top-full right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 p-2 z-[70] max-h-[60vh] overflow-y-auto w-[300px]">
                   {productResults.map(p => (
                      <Link onClick={() => setProductQuery('')} to={`/product/${p.id}`} key={p.id} className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-xl transition-colors border-b border-gray-50 last:border-0 text-left">
                        <img src={p.image_url || p.images?.[0]} className="w-10 h-10 object-cover rounded-lg shrink-0" />
                        <div>
                          <h4 className="font-bold text-sm text-gray-900 line-clamp-1">{p.name}</h4>
                          <p className="text-xs text-gray-500">₹{p.price}</p>
                        </div>
                      </Link>
                   ))}
                   {productResults.length === 0 && <div className="p-4 text-center text-sm text-gray-500">No products found</div>}
                </div>
              )}
            </form>

            <div className="flex items-center gap-2 xl:gap-3">
              <Link to="/refer" className="hidden lg:flex items-center gap-2 px-2.5 xl:px-3 py-1.5 xl:py-2 bg-[#f36b21]/10 hover:bg-[#f36b21]/20 rounded-full border border-[#f36b21]/20 transition-all cursor-pointer hover:-translate-y-1 group">
                <Gift className="w-4 h-4 text-[#f36b21]" />
                <span className="text-[#f36b21] hidden xl:block text-xs xl:text-sm font-bold">Refer & Earn</span>
              </Link>

              <Link to="/wallet" className="flex items-center gap-2 px-3 xl:px-3.5 py-1.5 xl:py-2 bg-gray-50 hover:bg-gray-100 rounded-full border border-gray-200 transition-all cursor-pointer hover:border-brand-navy/40 hover:-translate-y-1 group">
                <Wallet className="w-4 h-4 xl:w-5 xl:h-5 text-[#f36b21] group-hover:text-brand-navy transition-colors" strokeWidth={1.5} />
                <span className="text-gray-900 text-xs xl:text-sm font-bold">₹{user?.wallet_balance || 0}</span>
              </Link>

              <Link to="/wishlist" className="relative p-2 xl:p-2.5 cursor-pointer bg-gray-50 hover:bg-gray-100 rounded-full border border-gray-200 hover:border-brand-navy/40 hover:-translate-y-1 transition-all group">
                <Heart className="w-4 h-4 xl:w-5 xl:h-5 text-gray-600 group-hover:text-brand-navy transition-colors" strokeWidth={1.5} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-brand-navy text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border border-white">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <Link to="/cart" className="relative p-2 xl:p-2.5 cursor-pointer bg-gray-50 hover:bg-gray-100 rounded-full border border-gray-200 hover:border-brand-navy/40 hover:-translate-y-1 transition-all group">
                <ShoppingCart className="w-4 h-4 xl:w-5 xl:h-5 text-gray-600 group-hover:text-brand-navy transition-colors" strokeWidth={1.5} />
                {cartCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 bg-brand-navy text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border border-white animate-pulse">
                    {cartCount}
                  </span>
                )}
              </Link>

              {token ? (
                <div className="ml-1 xl:ml-2">
                  <AvatarDropdown user={user} onLogout={handleLogout} />
                </div>
              ) : (
                <Link to="/login" className="flex items-center gap-2 text-[13px] xl:text-sm font-bold text-white bg-brand-blue hover:bg-blue-700 px-5 xl:px-6 py-2 xl:py-2.5 rounded-full shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all ml-1 xl:ml-2 group shrink-0">
                  <LogIn className="w-4 h-4 group-hover:scale-110 transition-transform" />
                  <span className="tracking-wide">Login</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

export function Header({ variant = 'default', title, showShare = false }) {
  const location = useLocation();
  if (location.pathname !== '/') {
    return null;
  }

  const navigate = useNavigate();
  const isHome = variant === 'home';
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileCatsOpen, setMobileCatsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false); // slide-out drawer for home header
  const [mobileOffersOpen, setMobileOffersOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [offers, setOffers] = useState([]);
  
  useEffect(() => {
    api.get('/offers/active')
      .then(res => setOffers(res.data?.offers || []))
      .catch(() => { });
  }, []);

  // Close open drawer when back action occurs
  useEffect(() => {
    if (!menuOpen && !mobileMenuOpen) return;
    return registerModal(() => {
      setMenuOpen(false);
      setMobileMenuOpen(false);
    });
  }, [menuOpen, mobileMenuOpen]);

  const categories = useStoreData(s => s.categories);
  const cartItems = useCartStore((state) => state.items);
  const cartCount = cartItems.reduce((acc, item) => acc + item.qty, 0);
  const wishlistItems = useWishlistStore((state) => state.items);
  const wishlistCount = wishlistItems ? wishlistItems.length : 0;
  const { token, user, logout } = useAuthStore();
  const handleLogout = () => { logout(); navigate('/'); };

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Offers', path: '/offers' },
    { name: 'About Us', path: '/about' },
    { name: 'Contact Us', path: '/contact' },
    { name: 'My Orders', path: '/my-orders' },
    { name: 'My Profile', path: '/profile' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.07, delayChildren: 0.05 } }
  };
  const itemVariants = {
    hidden: { opacity: 0, x: -20 },
    visible: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
  };

  return (
    <>
      <DesktopFullHeader cartCount={cartCount} wishlistCount={wishlistCount} token={token} user={user} handleLogout={handleLogout} />

      {/* Mobile & Tablet */}
      <div className="lg:hidden">
        {/* Sidebar overlay */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div key="overlay"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 z-[100] backdrop-blur-sm"
              onClick={() => setMobileMenuOpen(false)}
            />
          )}
          {mobileMenuOpen && (
            <motion.div key="sidebar"
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
              className="fixed top-0 left-0 w-[280px] h-full bg-white border-r border-gray-100 z-[101] shadow-xl flex flex-col">

              <div className="p-4 flex items-center justify-between border-b border-gray-100 bg-blue-50/50">
                <div className="flex items-center gap-3">
                  <img src={logo} alt="Logo" className="h-24 w-auto max-w-[240px] object-contain" />
                </div>
                <button onClick={() => setMobileMenuOpen(false)} className="p-2 text-gray-500 hover:text-gray-900 bg-white hover:bg-gray-100 rounded-full border border-gray-200 transition-colors shadow-sm">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <motion.nav variants={containerVariants} initial="hidden" animate="visible"
                className="flex flex-col p-4 gap-1 flex-grow overflow-y-auto">

                {/* Categories accordion */}
                <motion.div variants={itemVariants}>
                  <button onClick={() => setMobileCatsOpen(o => !o)}
                    className="w-full flex items-center justify-between text-gray-900 font-bold text-base py-3 px-4 rounded-xl hover:bg-gray-50 hover:text-brand-navy transition-all">
                    Categories
                    <ChevronDown className={`w-4 h-4 transition-transform duration-200 ${mobileCatsOpen ? 'rotate-180 text-brand-navy' : ''}`} />
                  </button>
                  <AnimatePresence initial={false}>
                    {mobileCatsOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }} className="overflow-hidden">
                        <div className="ml-5 border-l-2 border-gray-100 pl-4 py-2 space-y-1 mt-1 mb-2">
                          <Link to="/category/all" onClick={() => setMobileMenuOpen(false)}
                            className="block text-sm font-extrabold text-brand-navy py-2.5 px-3 rounded-lg hover:bg-blue-50 transition-colors">
                            All Categories
                          </Link>
                          {categories.map(cat => (
                            <Link key={cat.id} to={`/category/${cat.id}`} onClick={() => setMobileMenuOpen(false)}
                              className="block text-sm font-medium text-gray-600 py-2.5 px-3 rounded-lg hover:bg-gray-50 hover:text-gray-900 transition-colors">
                              {cat.name}
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>

                {navLinks.map(link => (
                  <motion.div key={link.name} variants={itemVariants}>
                    <Link to={link.path} onClick={() => setMobileMenuOpen(false)}
                      className="block text-gray-900 font-bold text-base py-3 px-4 rounded-xl hover:bg-gray-50 hover:text-brand-navy transition-all">
                      {link.name}
                    </Link>
                  </motion.div>
                ))}
              </motion.nav>

              {!token && (
                <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
                  className="p-5 border-t border-gray-100 bg-gray-50">
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-center gap-2 w-full bg-brand-blue text-white font-extrabold py-3.5 rounded-xl shadow-md hover:bg-blue-700 transition-all">
                    <LogIn className="w-5 h-5" /> Login to Account
                  </Link>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {!isHome && <div className="h-[105px]" />}
        <header className={`${isHome ? 'relative' : 'fixed top-0 left-0 z-50'} w-full bg-white shadow-sm flex flex-col`}>
          {/* Top Row: Tagline & Refer */}
          <div className="w-full bg-white border-b border-gray-100">
            <div className="flex items-center justify-between px-4 py-2 max-w-lg mx-auto">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[11px] sm:text-[12px] text-[#0b162c] font-bold tracking-tight truncate">
                  Shop More. Save More. Earn More.
                </span>
              </div>
              <Link to="/refer" className="flex items-center gap-1.5 bg-gradient-to-r from-[#e85d2c] to-[#f97316] hover:from-[#d94e1f] hover:to-[#ea580c] px-3 py-1.5 rounded-lg shadow-sm shrink-0 transition-all active:scale-95">
                <Gift className="w-3.5 h-3.5 text-white" />
                <span className="text-[11px] text-white font-bold tracking-wide">Refer & Earn</span>
              </Link>
            </div>
          </div>

          {/* Logo and Actions Row */}
          <div className="w-full relative bg-white border-b border-gray-100">
            <div className="max-w-lg mx-auto flex items-center justify-between relative">
              {/* Logo Area */}
              <div className="flex-1 pl-3 pr-4 py-1.5 z-10 relative">
                <Link to="/">
                  <img src={logo} alt="Logo" className="h-14 sm:h-16 w-auto object-contain filter drop-shadow-sm" />
                </Link>
              </div>

              {/* Actions Area */}
              <div className="flex items-center gap-2 sm:gap-2.5 px-3 py-2.5 shrink-0 z-10 relative">
                {/* Wallet */}
                <Link to="/wallet" className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-full hover:bg-gray-50 transition-colors shadow-2xs">
                  <Wallet className="w-4 h-4 text-[#e85d2c]" strokeWidth={2} />
                  <span className="text-[#0b162c] text-xs font-bold">Wallet: ₹{user?.wallet_balance || 0}</span>
                </Link>

                {/* Cart icon */}
                <button
                  onClick={() => navigate('/cart')}
                  className="relative p-2 rounded-full border border-gray-200 bg-white hover:bg-gray-50 transition-colors"
                >
                  <ShoppingCart className="w-4 h-4 text-[#0b162c]" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#e85d2c] rounded-full text-white text-[9px] font-black flex items-center justify-center">
                      {cartCount > 9 ? '9+' : cartCount}
                    </span>
                  )}
                </button>

                {/* Menu button */}
                <button
                  onClick={() => setMenuOpen(true)}
                  className="relative p-2 rounded-full border border-gray-200 bg-white hover:bg-gray-50 transition-colors"
                >
                  <Menu className="w-4 h-4 text-[#0b162c]" />
                </button>
              </div>
            </div>
          </div>
        </header>
      </div>

      {/* ── SLIDE-OUT MENU DRAWER ── */}
      <AnimatePresence>
        {menuOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200]"
              onClick={() => setMenuOpen(false)}
            />

            {/* Drawer — Clean Light Design */}
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed top-0 right-0 bottom-0 w-[82vw] max-w-[320px] bg-white z-[201] flex flex-col overflow-hidden shadow-2xl border-l border-gray-100"
            >
              <div className="h-1 w-full bg-gradient-to-r from-[#012980] via-blue-600 to-[#e85d2c]" />

              {/* Header */}
              <div className="flex items-center justify-between px-5 pt-6 pb-4 border-b border-gray-100 bg-gray-50/50">
                <div>
                  <img src={logo} alt="Swabhivar Shopper" className="h-11 w-auto object-contain" />
                </div>
                <button onClick={() => setMenuOpen(false)}
                  className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-100 transition-colors">
                  <X className="w-4.5 h-4.5 text-gray-700" />
                </button>
              </div>

              {/* Scrollable Categories + Quick Links */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                {/* Categories */}
                <div>
                  <p className="text-[11px] font-extrabold text-gray-400 tracking-[0.15em] uppercase mb-2.5 px-1">Categories</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => { navigate('/category/all?gender=Women'); setMenuOpen(false); }}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-br from-pink-50 to-rose-100/70 border border-pink-200 text-left transition-all hover:shadow-xs"
                    >
                      <div>
                        <span className="text-pink-600 text-xs font-bold block mb-0.5">♀</span>
                        <span className="text-gray-900 font-extrabold text-xs leading-tight block">Women&apos;s<br />Fashion</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-pink-600 shrink-0" />
                    </button>
                    <button
                      onClick={() => { navigate('/category/all?gender=Men'); setMenuOpen(false); }}
                      className="flex items-center justify-between p-3.5 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100/70 border border-blue-200 text-left transition-all hover:shadow-xs"
                    >
                      <div>
                        <span className="text-[#012980] text-xs font-bold block mb-0.5">♂</span>
                        <span className="text-gray-900 font-extrabold text-xs leading-tight block">Men&apos;s<br />Fashion</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#012980] shrink-0" />
                    </button>
                  </div>
                </div>

                {/* Quick Navigation */}
                <div className="space-y-1">
                  <p className="text-[11px] font-extrabold text-gray-400 tracking-[0.15em] uppercase mb-2 px-1">Menu</p>
                  {[
                    { icon: <Home className="w-4 h-4 text-[#012980]" />, label: 'Home', path: '/' },
                    { icon: <ShoppingBag className="w-4 h-4 text-purple-600" />, label: 'Shop All', path: '/category/all' },
                    { icon: <Tag className="w-4 h-4 text-orange-500" />, label: 'Offers & Deals', path: '/offers' },
                    { icon: <Package className="w-4 h-4 text-blue-600" />, label: 'My Orders', path: '/my-orders' },
                    { icon: <Heart className="w-4 h-4 text-rose-500" />, label: 'Wishlist', path: '/wishlist' },
                    { icon: <ShoppingCart className="w-4 h-4 text-emerald-600" />, label: 'Cart', path: '/cart' },
                    { icon: <User className="w-4 h-4 text-gray-700" />, label: 'Account', path: token ? '/profile' : '/login' },
                  ].map(item => (
                    <button key={item.path} onClick={() => { navigate(item.path); setMenuOpen(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-50 text-left transition-colors">
                      <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">{item.icon}</div>
                      <span className="text-gray-800 font-bold text-sm flex-1">{item.label}</span>
                      <ChevronRight className="w-4 h-4 text-gray-300" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Footer */}
              <div className="border-t border-gray-100 px-4 py-4 bg-gray-50/60">
                {token ? (
                  <button onClick={() => { handleLogout(); setMenuOpen(false); }}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 font-bold text-xs hover:bg-red-100 transition-colors mb-3">
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                ) : (
                  <div className="flex gap-2 mb-3">
                    <button onClick={() => { navigate('/login'); setMenuOpen(false); }}
                      className="flex-1 bg-[#012980] text-white font-bold py-2.5 rounded-xl text-xs">
                      Login
                    </button>
                    <button onClick={() => { navigate('/signup'); setMenuOpen(false); }}
                      className="flex-1 border border-gray-200 bg-white text-gray-800 font-bold py-2.5 rounded-xl text-xs">
                      Sign Up
                    </button>
                  </div>
                )}
                <p className="text-gray-700 text-xs text-center font-extrabold">
                  Swabhivar Shopper • Crafted with ❤️
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

