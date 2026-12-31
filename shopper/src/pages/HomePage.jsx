import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { toast } from 'react-toastify';
import { Search, ShieldCheck, Truck, Award, Headset, ChevronRight, Store, MapPin, Smartphone, Copy, X, Gift, Wallet, Sparkles, ArrowRight } from 'lucide-react';
import { Header } from '../components/Header';
import { ProductCard } from '../components/ProductCard';
import { AdBanner } from '../components/AdBanner';
import { VendorCartoonAvatar, getVendorCardTheme } from '../components/VendorCartoonAvatar';
import { useStoreData } from '../store/useStoreData';
import api from '../utils/api';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

import imgHeroBanner from '../assets/hero_banner.png';
import imgHeroBannerPremium from '../assets/hero_banner_premium.jpg';
import imgOfferBanner from '../assets/offer_banner_first_order.png';
import imgAarti from '../assets/story_aarti.png';

export function HomePage() {
  const container = useRef(null);
  const navigate = useNavigate();
  const { products, categories, vendors, loading, error, fetchData } = useStoreData();
  const [banners, setBanners] = React.useState([]);
  const [offerBanners, setOfferBanners] = React.useState([]);
  const [collectionBanners, setCollectionBanners] = React.useState([]);
  const [bestsellerAds, setBestsellerAds] = React.useState([]);
  const [selectedGender, setSelectedGender] = useState('Women');

  const [productQuery, setProductQuery] = useState('');
  const [shopQuery, setShopQuery] = useState('');
  const [showAppBanner, setShowAppBanner] = useState(true);
  const pendingRef = (() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return (p.get('ref') || p.get('referral') || localStorage.getItem('pending_referral_code') || '').trim();
    } catch { return ''; }
  })();

  const productResults = productQuery ? products.filter(p => {
    const q = productQuery.toLowerCase();
    const attrsStr = typeof p.custom_attributes === 'string' ? p.custom_attributes.toLowerCase() : JSON.stringify(p.custom_attributes || {}).toLowerCase();
    return (
      (p.name && String(p.name).toLowerCase().includes(q)) ||
      (p.category && String(p.category).toLowerCase().includes(q)) ||
      (p.subcategory && String(p.subcategory).toLowerCase().includes(q)) ||
      (p.model && String(p.model).toLowerCase().includes(q)) ||
      (p.material && String(p.material).toLowerCase().includes(q)) ||
      attrsStr.includes(q)
    );
  }).slice(0, 6) : [];
  const shopResults = shopQuery ? vendors?.filter(v => {
    const q = shopQuery.trim().toLowerCase();
    return [v.business_name, v.store_name, v.name, v.city, v.district, v.state, v.address, v.pincode]
      .some(field => field && String(field).toLowerCase().includes(q));
  }).slice(0, 6) : [];
  const [locating, setLocating] = useState(false);

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.info('Type your city, area, or shop name to search nearby stores.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`);
          const data = await res.json();
          const addr = data?.address || {};
          const city = addr.city || addr.town || addr.village || addr.state_district || addr.state || '';
          if (city) {
            setShopQuery(city);
            toast.success(`Showing shops near ${city}`);
          } else {
            toast.info('Could not detect city name. Please type your city or area.');
          }
        } catch {
          toast.info('Please type your city or area to search nearby shops.');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        toast.info('Location access denied. Type your city or area to find shops.');
      },
      { timeout: 6000 }
    );
  };


  React.useEffect(() => {
    api.get('/general/banners')
      .then(res => {
        const all = res.data?.banners || [];
        setBanners(all.filter(b => !b.type || b.type === 'homepage_hero'));
        setOfferBanners(all.filter(b => b.type === 'offer_banner'));
        const collections = all.filter(b => b.type === 'collection_banner' || b.type === 'collection_men' || b.type === 'collection_women');
        if (collections.length > 0) {
          setCollectionBanners(collections);
        }
        const budget = all.filter(b => b.type === 'budget_banner');
        if (budget.length > 0) {
          setBestsellerAds(budget);
        }
      })
      .catch(e => console.error(e));

    api.get('/advertisements?type=bestseller_category&is_active=true')
      .then(res => {
        if (res.data?.advertisements && res.data.advertisements.length > 0) {
          setBestsellerAds(prev => prev.length > 0 ? prev : res.data.advertisements);
        }
      })
      .catch(e => console.error(e));
  }, []);

  const carouselRef = useRef(null);

  React.useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      if (carouselRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
        if (scrollLeft + clientWidth >= scrollWidth - 10) {
          carouselRef.current.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          carouselRef.current.scrollBy({ left: clientWidth, behavior: 'smooth' });
        }
      }
    }, 4000);
    return () => clearInterval(interval);
  }, [banners.length]);


  useGSAP(() => {
    if (!loading) {
      gsap.from('.animate-section', {
        y: 40,
        opacity: 0,
        duration: 0.8,
        stagger: 0.15,
        ease: 'power3.out',
        clearProps: 'all'
      });
    }
  }, { scope: container, dependencies: [loading] });

  return (
    <div ref={container} className="bg-white min-h-screen pb-0">
      <Header variant="home" />

      {/* Customer App Download Banner on Web */}
      {!Capacitor.isNativePlatform() && showAppBanner && (
        <div className="bg-gradient-to-r from-[#0b162c] to-[#012980] text-white px-4 py-2.5">
          <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Smartphone className="w-4 h-4 text-amber-400 shrink-0" />
              <p className="text-xs font-medium truncate">
                Shop faster in the <strong className="text-white">Swabhivar Shoppers</strong> app!
                {pendingRef && <span className="ml-2 text-amber-300 font-bold">Ref: {pendingRef}</span>}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to={`/app-download?role=customer${pendingRef ? `&ref=${encodeURIComponent(pendingRef)}` : ''}`}
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0b162c] text-[11px] font-extrabold shadow-sm"
              >
                Download App
              </Link>
              <button
                type="button"
                onClick={() => setShowAppBanner(false)}
                aria-label="Close banner"
                className="p-1 text-white/60 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Search Bar (Moved from Header) */}
      <div className="md:hidden px-4 pt-3 pb-2 bg-white relative">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (productQuery.trim()) {
              navigate(`/search?q=${encodeURIComponent(productQuery.trim())}`);
            }
          }}
          className="relative flex items-center cursor-text"
        >
          <button type="submit" aria-label="Search" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400">
            <Search className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={productQuery}
            onChange={(e) => setProductQuery(e.target.value)}
            placeholder="Search sarees, kurtis, brands..."
            className="w-full bg-white border border-gray-300 rounded-full py-2.5 pl-10 pr-4 text-[14px] font-medium text-gray-900 placeholder-gray-500 focus:outline-none focus:border-brand-navy focus:ring-1 focus:ring-brand-navy transition-all shadow-xs cursor-text"
          />
        </form>
        {productQuery && (
          <div className="absolute top-full left-4 right-4 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 p-2 z-[70] max-h-[60vh] overflow-y-auto">
            {productResults.map(p => (
              <Link to={`/product/${p.id}`} key={p.id} className="flex items-center gap-3 p-3 hover:bg-gray-50 rounded-xl transition-colors border-b border-gray-50 last:border-0">
                <img src={p.image_url || p.images?.[0]} className="w-12 h-12 object-cover rounded-lg shrink-0" />
                <div>
                  <h4 className="font-bold text-sm text-gray-900 line-clamp-1">{p.name}</h4>
                  <p className="text-xs text-gray-500">₹{p.price}</p>
                </div>
              </Link>
            ))}
            {productResults.length === 0 && <div className="p-4 text-center text-sm text-gray-500">No products found</div>}
          </div>
        )}
      </div>

      <div className="max-w-[1280px] mx-auto px-4 pt-1 md:pt-3 md:mb-1 relative">
        {/* Location Search Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate(shopQuery.trim() ? `/stores?q=${encodeURIComponent(shopQuery.trim())}` : '/stores');
          }}
          className="relative block w-full md:w-[600px] md:mx-auto mb-3"
        >
          <div className="bg-blue-50 border border-blue-100 rounded-full px-4 py-2.5 md:py-3 flex items-center gap-2.5 cursor-text transition-all focus-within:bg-blue-100 focus-within:shadow-md md:shadow-sm md:hover:shadow-md group">
            <button
              type="button"
              onClick={handleDetectLocation}
              title="Use my current location"
              className="shrink-0 text-brand-navy hover:scale-110 transition-transform"
            >
              <svg className={`w-5 h-5 md:w-6 md:h-6 ${locating ? 'animate-pulse text-orange-500' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="8" strokeWidth="2" />
                <line x1="12" y1="2" x2="12" y2="6" strokeWidth="2" strokeLinecap="round" />
                <line x1="12" y1="18" x2="12" y2="22" strokeWidth="2" strokeLinecap="round" />
                <line x1="2" y1="12" x2="6" y2="12" strokeWidth="2" strokeLinecap="round" />
                <line x1="18" y1="12" x2="22" y2="12" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
            <input
              type="text"
              value={shopQuery}
              onChange={(e) => setShopQuery(e.target.value)}
              placeholder="Search shops near your city or area..."
              className="w-full bg-transparent border-none outline-none text-[13.5px] sm:text-[15px] md:text-base font-semibold text-brand-navy placeholder:text-brand-navy/80 truncate"
            />
            {shopQuery ? (
              <button type="button" onClick={() => setShopQuery('')} className="text-xs font-bold text-gray-500 hover:text-gray-800 px-1.5">✕</button>
            ) : (
              <button type="button" onClick={handleDetectLocation} className="text-[11px] font-bold text-[#012980] bg-white px-2.5 py-1 rounded-full border border-blue-200 shrink-0 hover:bg-blue-100">
                {locating ? 'Locating...' : 'Near Me'}
              </button>
            )}
          </div>
          {shopQuery && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 p-2 z-[70] max-h-[400px] overflow-y-auto">
              {shopResults.map(vendor => (
                <Link to={`/store/${vendor.id}`} key={vendor.id} className="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-xl transition-colors border-b border-gray-50 last:border-0">
                  <div className="w-10 h-10 bg-brand-navy/5 text-brand-navy rounded-full flex items-center justify-center shrink-0">
                    {vendor.store_image ? <img src={vendor.store_image} className="w-full h-full object-cover rounded-full" /> : <Store className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm text-gray-900 truncate">{vendor.business_name || vendor.store_name}</h4>
                    <p className="text-xs text-gray-500 flex items-center gap-1 truncate"><MapPin className="w-3 h-3 shrink-0" /> {[vendor.city, vendor.state, vendor.address].filter(Boolean).join(', ') || 'Verified Shop'}</p>
                  </div>
                </Link>
              ))}
              {shopResults.length === 0 && <div className="p-4 text-center text-sm text-gray-500">No shops found for &ldquo;{shopQuery}&rdquo;</div>}
            </div>
          )}
        </form>
      </div>

      {/* 0.9. Offers Banner Strip (Display Only - Not Clickable) */}
      <div className="animate-section px-4 md:px-6 mb-4 max-w-[1280px] mx-auto">
        {offerBanners.length > 0 ? (
          <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory hide-scrollbar scroll-smooth">
            {offerBanners.map((ob) => (
              <div
                key={ob.id}
                className="relative w-full shrink-0 snap-center rounded-2xl overflow-hidden bg-gradient-to-r from-[#7c2d12] via-[#b45309] to-[#d97706] aspect-[3/1] md:aspect-[4.5/1] shadow-md border border-amber-200/40 select-none"
              >
                <img src={ob.image_url} alt={ob.title || 'Special Offer'} className="w-full h-full object-cover pointer-events-none" />
              </div>
            ))}
          </div>
        ) : (
          <div className="w-full rounded-2xl overflow-hidden shadow-md aspect-[3/1] md:aspect-[4.5/1] select-none">
            <img
              src={imgOfferBanner}
              alt="First Order Offer - Flat 20% OFF, Free Delivery & ₹100+ Wallet Benefits"
              className="w-full h-full object-cover block pointer-events-none"
            />
          </div>
        )}
      </div>

      {/* 1. Hero Banner Carousel (Clean image only, reduced height, clickable link) */}
      <div className="animate-section px-4 md:px-6 mb-5 max-w-[1280px] mx-auto mt-1">
        {banners.length > 0 ? (
          <div ref={carouselRef} className="flex gap-4 overflow-x-auto snap-x snap-mandatory hide-scrollbar scroll-smooth">
            {banners.map((banner) => {
              const target = (banner.link_url || '').trim();
              const isExternal = /^https?:\/\//i.test(target);
              const content = (
                <img
                  src={banner.image_url}
                  alt={banner.title || 'Featured Banner'}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500 ease-out"
                />
              );
              const cardClass = "relative block w-full shrink-0 snap-center rounded-2xl md:rounded-3xl overflow-hidden bg-gray-50 aspect-[2.1/1] sm:aspect-[2.8/1] md:aspect-[3.6/1] group border border-gray-100 shadow-sm";
              if (!target) {
                return <div key={banner.id} className={cardClass}>{content}</div>;
              }
              return isExternal ? (
                <a key={banner.id} href={target} target="_blank" rel="noopener noreferrer" className={cardClass}>
                  {content}
                </a>
              ) : (
                <Link key={banner.id} to={target} className={cardClass}>
                  {content}
                </Link>
              );
            })}
          </div>
        ) : (
          <Link to="/category/all?gender=Women" className="block relative w-full rounded-2xl md:rounded-3xl overflow-hidden bg-[#091534] aspect-[2.1/1] sm:aspect-[2.8/1] md:aspect-[3.6/1] group border border-blue-900/30 shadow-md">
            <img
              src={imgHeroBannerPremium}
              alt="Silk Saree Collection"
              className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500 ease-out"
            />
          </Link>
        )}
      </div>

      {/* 1.5. Shop by Store (Vendors) */}
      {(vendors.length > 0 || loading) && (
        <div className="animate-section z-30 mb-8 px-4 max-w-[1280px] mx-auto mt-8">
          <div className="flex justify-between items-end mb-4">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 tracking-tight font-serif mb-1">Shop by Store</h3>
              <p className="text-gray-500 text-sm">Buy directly from a shop</p>
            </div>
            <Link to="/stores" className="text-brand-navy hover:text-red-900 text-sm font-medium transition-colors">See all {'>'}</Link>
          </div>
          <div className="flex gap-4 md:gap-6 overflow-x-auto hide-scrollbar pb-4 snap-x">
            {vendors.map((vendor, i) => {
              const theme = getVendorCardTheme(vendor.id || i);
              return (
                <Link key={vendor.id} to={`/store/${vendor.id}`} className={`w-[172px] md:w-[215px] shrink-0 snap-start flex flex-col group rounded-3xl overflow-hidden shadow-sm border hover:shadow-md transition-all ${theme.cardBg}`}>
                  <div className="w-full aspect-[4/3] relative overflow-hidden rounded-t-3xl bg-white/60 flex items-center justify-center">
                    {vendor.store_image ? (
                      <img
                        src={vendor.store_image}
                        alt={vendor.business_name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <VendorCartoonAvatar index={vendor.id || i} size="lg" />
                    )}
                  </div>
                  <div className="p-3 flex items-center gap-2.5">
                    <VendorCartoonAvatar index={vendor.id || i} size="sm" />
                    <div className="min-w-0 flex-1">
                      <h4 className="font-extrabold text-gray-900 text-xs sm:text-sm truncate">{vendor.business_name || vendor.store_name || 'Vendor Shop'}</h4>
                      <p className="mt-0.5 text-[10px] text-gray-600 truncate">
                        {vendor.address || 'Verified Shop'}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Categories Ribbon with Separate Women & Men Toggle + Shop by Budget */}
      {(categories.length > 0 || loading) && (() => {
        const menProducts = products.filter(p => String(p.gender || '').toLowerCase() === 'men');
        const menCatNames = new Set(menProducts.map(p => String(p.category || '').toLowerCase()).filter(Boolean));
        const realMenCategories = categories.filter(c => menCatNames.has(String(c.name || '').toLowerCase()));

        const womenProducts = products.filter(p => ['women', 'any', ''].includes(String(p.gender || '').toLowerCase()));
        const womenCatNames = new Set(womenProducts.map(p => String(p.category || '').toLowerCase()).filter(Boolean));
        const realWomenCategories = womenCatNames.size > 0
          ? categories.filter(c => womenCatNames.has(String(c.name || '').toLowerCase()))
          : categories;

        const sampleMenCategories = [
          { id: 'men-shirts', name: 'Shirts', search: 'Shirt', image_url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=300&q=80' },
          { id: 'men-tshirts', name: 'T-Shirts', search: 'T-Shirt', image_url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300&q=80' },
          { id: 'men-trousers', name: 'Trousers', search: 'Trouser', image_url: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=300&q=80' },
          { id: 'men-ethnic', name: 'Ethnic Wear', search: 'Kurta', image_url: 'https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?w=300&q=80' },
          { id: 'men-jeans', name: 'Jeans', search: 'Jeans', image_url: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=300&q=80' }
        ];

        const displayedCategories = selectedGender === 'Men'
          ? (realMenCategories.length > 0 ? realMenCategories : sampleMenCategories)
          : realWomenCategories;

        const budgetTiers = [
          { id: 'under_500', label: 'Under\n₹500 >', bg: 'bg-rose-50 border-rose-100 text-rose-800' },
          { id: '500_1000', label: '₹500 -\n₹1,000 >', bg: 'bg-purple-50 border-purple-100 text-purple-800' },
          { id: '1000_2000', label: '₹1,000 -\n₹2,000 >', bg: 'bg-emerald-50 border-emerald-100 text-emerald-800' },
          { id: '2000_3000', label: '₹2,000 -\n₹3,000 >', bg: 'bg-blue-50 border-blue-100 text-blue-800' },
          { id: '3000_5000', label: '₹3,000 -\n₹5,000 >', bg: 'bg-amber-50 border-amber-100 text-amber-800' },
          { id: 'above_5000', label: '₹5,000+\nPremium >', bg: 'bg-pink-50 border-pink-100 text-pink-800' }
        ];

        return (
          <div className="animate-section z-30 mb-8 px-4 max-w-[1280px] mx-auto mt-4">
            <div className="flex justify-between items-end mb-4">
              <h3 className="text-2xl font-bold text-gray-900 tracking-tight font-serif">Shop by Category</h3>
              <Link to={`/category/all?gender=${selectedGender}`} className="text-brand-navy hover:text-red-900 text-sm font-medium transition-colors">See all {'>'}</Link>
            </div>

            {/* Separate Women & Men Buttons */}
            <div className="flex items-center gap-3 mb-5">
              <button
                type="button"
                onClick={() => setSelectedGender('Women')}
                className={`flex-1 sm:flex-initial sm:min-w-[140px] py-2.5 px-5 rounded-2xl text-sm font-bold border transition-all ${selectedGender === 'Women'
                  ? 'bg-pink-600 text-white border-pink-600 shadow-sm'
                  : 'bg-pink-50/70 text-pink-900 border-pink-200 hover:bg-pink-100'
                  }`}
              >
                ♀ Women
              </button>
              <button
                type="button"
                onClick={() => setSelectedGender('Men')}
                className={`flex-1 sm:flex-initial sm:min-w-[140px] py-2.5 px-5 rounded-2xl text-sm font-bold border transition-all ${selectedGender === 'Men'
                  ? 'bg-[#012980] text-white border-[#012980] shadow-sm'
                  : 'bg-blue-50/70 text-[#012980] border-blue-200 hover:bg-blue-100'
                  }`}
              >
                ♂ Men
              </button>
            </div>

            <div className={`rounded-3xl p-4 border mb-6 ${selectedGender === 'Women' ? 'bg-pink-50/40 border-pink-100' : 'bg-blue-50/40 border-blue-100'}`}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-gray-900">
                  {selectedGender === 'Women' ? "Women's Fashion" : "Men's Fashion"}
                </span>
                <Link to={`/category/all?gender=${selectedGender}`} className="text-xs font-bold text-brand-navy hover:underline">
                  View All {'>'}
                </Link>
              </div>
              <div className="flex gap-4 md:gap-6 overflow-x-auto hide-scrollbar pb-2 snap-x">
                {displayedCategories.slice(0, 10).map((cat, i) => {
                  const fallbackImages = [imgHeroBannerPremium, imgAarti, imgHeroBanner];
                  const fallback = fallbackImages[i % fallbackImages.length];
                  const targetUrl = cat.search
                    ? `/category/all?gender=Men&search=${encodeURIComponent(cat.search)}`
                    : `/category/${cat.id}?gender=${selectedGender}`;

                  return (
                    <Link key={cat.id} to={targetUrl} className="flex flex-col items-center gap-2 group w-[74px] md:w-[88px] shrink-0 snap-start">
                      <div className="w-[70px] h-[70px] md:w-[82px] md:h-[82px] rounded-2xl bg-white overflow-hidden border border-gray-200/80 shadow-xs transition-transform duration-300 group-hover:-translate-y-1">
                        <img
                          src={cat.image_url || fallback}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.src = fallback; e.target.onerror = null; }}
                        />
                      </div>
                      <span className="text-[10px] font-bold text-gray-800 text-center leading-tight truncate w-full px-0.5">{cat.name}</span>
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Shop by Price (Gender-based) */}
            <div>
              <h4 className="text-lg font-bold text-gray-900 font-serif mb-0.5">
                {selectedGender}&apos;s Shop by Price
              </h4>
              <p className="text-xs text-gray-500 mb-3">Find your style within your budget.</p>
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                {budgetTiers.map(tier => (
                  <Link
                    key={tier.id}
                    to={`/category/all?gender=${selectedGender}&price=${tier.id}`}
                    className={`rounded-2xl border p-3 text-center flex flex-col items-center justify-center min-h-[72px] hover:shadow-sm transition-shadow ${tier.bg}`}
                  >
                    <span className="text-xs font-extrabold whitespace-pre-line leading-snug">{tier.label}</span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      <div className="max-w-[1400px] mx-auto w-full px-4 md:px-6">

        {/* Unified Transparent Block */}
        <div className="animate-section mb-12 flex flex-col gap-8 md:gap-10">

          {/* Features Highlights */}
          <div className="flex items-center justify-between bg-white border border-gray-100 rounded-2xl p-4 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
            <div className="flex flex-col items-center text-center gap-1.5 flex-1 border-r border-gray-100">
              <ShieldCheck className="w-5 h-5 text-blue-500" strokeWidth={1.5} />
              <div className="flex flex-col">
                <span className="text-[10px] md:text-xs font-bold text-gray-800 leading-tight">Secure<br />Payments</span>
                <span className="text-[9px] md:text-[10px] text-gray-400 mt-0.5">100% safe</span>
              </div>
            </div>
            <div className="flex flex-col items-center text-center gap-1.5 flex-1 border-r border-gray-100">
              <Award className="w-5 h-5 text-blue-600" strokeWidth={1.5} />
              <div className="flex flex-col">
                <span className="text-[10px] md:text-xs font-bold text-gray-800 leading-tight">Best<br />Quality</span>
                <span className="text-[9px] md:text-[10px] text-gray-400 mt-0.5">Top products</span>
              </div>
            </div>
            <div className="flex flex-col items-center text-center gap-1.5 flex-1">
              <Headset className="w-5 h-5 text-blue-600" strokeWidth={1.5} />
              <div className="flex flex-col">
                <span className="text-[10px] md:text-xs font-bold text-gray-800 leading-tight">24/7<br />Support</span>
                <span className="text-[9px] md:text-[10px] text-gray-400 mt-0.5">We're here</span>
              </div>
            </div>
          </div>

          {/* Ad Block Below Prices (Sponsored Card) */}
          {/* 
          <Link to={banners.length > 0 ? (banners[0].link_url || "/category/all") : "/category/all"} className="block bg-blue-50 border border-blue-100 rounded-[2rem] p-4 md:p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.06)] transition-all group">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-4 h-4 text-[#7A1D25]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
              </svg>
              <span className="text-[11px] font-bold text-[#7A1D25] tracking-widest uppercase">SWABHIVAR • SPONSORED</span>
            </div>

            <div className="flex flex-col md:flex-row gap-5 md:gap-6 items-stretch">
              <div className="w-full md:w-56 h-56 rounded-3xl overflow-hidden shrink-0 border border-[#F4E6D4]/50">
                <img
                  src={banners.length > 0 ? banners[0].image_url : imgAarti}
                  alt="Sponsored"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              </div>

              <div className="flex flex-col justify-center flex-1 w-full py-2">
                <p className="text-gray-500 text-[13px] font-medium tracking-wider uppercase mb-1">
                  SABYA COUTURE
                </p>
                <h3 className="text-2xl md:text-3xl font-bold text-gray-900 mb-2">
                  {banners.length > 0 ? banners[0].title || 'Bridal Season is Here' : 'Bridal Season is Here'}
                </h3>
                <p className="text-[#E87E15] font-medium text-sm md:text-base mb-6">
                  Flat ₹500 off • Free shipping
                </p>

                <div className="flex items-center justify-between mt-auto">
                  <span className="text-2xl md:text-3xl font-extrabold text-[#7A1D25]">₹2,999</span>
                  <button className="bg-brand-navy hover:bg-blue-900 text-white px-6 py-2.5 rounded-full font-bold text-sm md:text-base flex items-center gap-2 transition-colors">
                    Shop Now <span>→</span>
                  </button>
                </div>
              </div>
            </div>
          </Link>
          */}

          {/* Beautiful Collections (Gender-wise) */}
          <div className="pt-2">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-[#E57E25]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
                </svg>
                <h3 className="text-2xl font-bold text-gray-900 tracking-tight font-serif mb-0">
                  {selectedGender}&apos;s Collections
                </h3>
              </div>
              <div className="flex items-center gap-2">
                {['Women', 'Men'].map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGender(g)}
                    className={`px-3.5 py-1 rounded-full text-xs font-bold border transition ${selectedGender === g
                      ? 'bg-[#012980] text-white border-[#012980]'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-[#012980]/50'
                      }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const genderFilteredBanners = collectionBanners.filter(col => {
                if (selectedGender === 'Men') {
                  return col.type === 'collection_men' || String(col.gender || '').toLowerCase() === 'men';
                }
                return col.type === 'collection_women' || String(col.gender || '').toLowerCase() === 'women';
              });
              const defaultWomenCols = [
                { id: 'w1', title: "Wedding Wear", image_url: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&q=80", link_url: "/collection/Wedding%20Wear?gender=Women" },
                { id: 'w2', title: "Festive Wear", image_url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80", link_url: "/collection/Festive%20Wear?gender=Women" },
                { id: 'w3', title: "Party Wear", image_url: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=800&q=80", link_url: "/collection/Party%20Wear?gender=Women" },
                { id: 'w4', title: "Casual Wear", image_url: "https://images.unsplash.com/photo-1606902965551-dce093cda6e7?w=800&q=80", link_url: "/collection/Casual%20Wear?gender=Women" },
              ];
              const defaultMenCols = [
                { id: 'm1', title: "Wedding Wear", image_url: "https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?w=800&q=80", link_url: "/collection/Wedding%20Wear?gender=Men" },
                { id: 'm2', title: "Festive Wear", image_url: "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=800&q=80", link_url: "/collection/Festive%20Wear?gender=Men" },
                { id: 'm3', title: "Office Wear", image_url: "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=800&q=80", link_url: "/collection/Office%20Wear?gender=Men" },
                { id: 'm4', title: "Casual Wear", image_url: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800&q=80", link_url: "/collection/Casual%20Wear?gender=Men" },
              ];
              const colsToShow = genderFilteredBanners.length > 0
                ? genderFilteredBanners
                : (selectedGender === 'Men' ? defaultMenCols : defaultWomenCols);

              return (
                <div className="grid grid-cols-2 gap-4">
                  {colsToShow.map((col, idx) => {
                    const fallbackColUrl = col.title
                      ? `/collection/${encodeURIComponent(col.title)}?gender=${selectedGender}`
                      : `/category/all?gender=${selectedGender}`;
                    const targetUrl = (col.link_url || '').trim() || fallbackColUrl;
                    return (
                      <Link key={col.id || idx} to={targetUrl} className="relative group overflow-hidden rounded-[2rem] aspect-[3/4] bg-gray-100 block">
                        <img src={col.image_url} alt={col.title || 'Collection'} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 md:p-6">
                          {col.title && <h4 className="text-white font-serif font-bold text-lg md:text-xl leading-tight">{col.title}</h4>}
                          <div className="mt-3 inline-flex">
                            <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-brand-navy text-white text-[11px] font-black uppercase tracking-wider rounded-full shadow-lg group-hover:bg-blue-600 transition-all">
                              Shop now <span className="group-hover:translate-x-1 transition-transform text-sm leading-none">→</span>
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Categories horizontally scrolling products */}
          {categories.map((cat) => {
            const catProducts = products.filter(p => p.category === cat.name);
            if (catProducts.length === 0) return null;
            return (
              <div key={cat.id}>
                <div className="flex justify-between items-center px-2 py-4 mb-4 border-b border-gray-100">
                  <h3 className="text-2xl md:text-3xl font-bold text-gray-900 tracking-tight font-serif">{cat.name}</h3>
                  <Link to={`/category/${cat.id}`} className="text-brand-navy hover:text-blue-900 text-sm md:text-base font-semibold flex items-center gap-2 transition-colors">View All →</Link>
                </div>
                <div className="flex gap-4 md:gap-6 overflow-x-auto hide-scrollbar pb-4 snap-x">
                  {catProducts.slice(0, 8).map(product => (
                    <div key={product.id} className="w-[160px] md:w-[220px] shrink-0 snap-start hover:-translate-y-2 transition-transform duration-300 h-full">
                      <ProductCard product={product} />
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Bottom Features Block (Modern Icons) */}
          <div className="bg-white py-6 px-4 md:p-8 rounded-2xl mt-0 mb-0 shadow-sm border border-gray-100">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 divide-x-0 md:divide-x divide-gray-100">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-4 px-4 text-center md:text-left">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-100 flex items-center justify-center text-amber-600 border border-amber-200/60 shadow-2xs shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-gray-900 font-semibold">100% Authentic</h4>
                  <p className="text-gray-500 text-xs md:text-sm">Handpicked collections</p>
                </div>
              </div>
              <Link to="/stores" className="flex flex-col md:flex-row items-center md:items-start gap-4 px-4 text-center md:text-left hover:opacity-85 transition-opacity">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center text-[#012980] border border-blue-200/60 shadow-2xs shrink-0">
                  <Store className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-gray-900 font-semibold">Top Vendors</h4>
                  <p className="text-gray-500 text-xs md:text-sm">Trusted local shops</p>
                </div>
              </Link>
              <div className="flex flex-col md:flex-row items-center md:items-start gap-4 px-4 text-center md:text-left">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-50 to-green-100 flex items-center justify-center text-emerald-600 border border-emerald-200/60 shadow-2xs shrink-0">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-gray-900 font-semibold">Secure Payments</h4>
                  <p className="text-gray-500 text-xs md:text-sm">100% secure checkout</p>
                </div>
              </div>
              <div className="flex flex-col md:flex-row items-center md:items-start gap-4 px-4 text-center md:text-left">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-50 to-pink-100 flex items-center justify-center text-purple-700 border border-purple-200/60 shadow-2xs shrink-0">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-gray-900 font-semibold">Best Prices</h4>
                  <p className="text-gray-500 text-xs md:text-sm">Guaranteed deals</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
