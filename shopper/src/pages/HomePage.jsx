import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { toast } from 'react-toastify';
import { Search, ShieldCheck, Truck, Award, Headset, ChevronRight, Store, MapPin, RefreshCw, WifiOff, Smartphone, Copy, X } from 'lucide-react';
import { Header } from '../components/Header';
import { ProductCard } from '../components/ProductCard';
import { AdBanner } from '../components/AdBanner';
import { useStoreData } from '../store/useStoreData';
import api from '../utils/api';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

import imgHeroBanner from '../assets/hero_banner.png';
import imgHeroBannerPremium from '../assets/hero_banner_premium.jpg';
import imgAarti from '../assets/story_aarti.png';

export function HomePage() {
  const container = useRef(null);
  const navigate = useNavigate();
  const { products, categories, vendors, loading, error, fetchData } = useStoreData();
  const [banners, setBanners] = React.useState([]);
  const [collectionBanners, setCollectionBanners] = React.useState([]);
  const [bestsellerAds, setBestsellerAds] = React.useState([]);

  const [productQuery, setProductQuery] = useState('');
  const [shopQuery, setShopQuery] = useState('');
  const [showAppBanner, setShowAppBanner] = useState(true);
  const pendingRef = (() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return (p.get('ref') || p.get('referral') || localStorage.getItem('pending_referral_code') || '').trim();
    } catch { return ''; }
  })();

  const productResults = productQuery ? products.filter(p => 
    (p.name && String(p.name).toLowerCase().includes(productQuery.toLowerCase())) || 
    (p.category && String(p.category).toLowerCase().includes(productQuery.toLowerCase()))
  ).slice(0, 5) : [];
  const shopResults = shopQuery ? vendors?.filter(v => v.business_name?.toLowerCase().includes(shopQuery.toLowerCase())).slice(0, 5) : [];


  React.useEffect(() => {
    api.get('/general/banners')
      .then(res => {
        const all = res.data?.banners || [];
        setBanners(all.filter(b => !b.type || b.type === 'homepage_hero'));
        const collections = all.filter(b => b.type === 'collection_banner');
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
              {pendingRef && (
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(pendingRef);
                    toast.success(`Referral code "${pendingRef}" copied!`);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" />
                  Copy
                </button>
              )}
              <a
                href={`https://play.google.com/store/apps/details?id=com.swabhivar.shoppers${pendingRef ? `&referrer=${encodeURIComponent('ref=' + pendingRef)}` : ''}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-[#0b162c] text-[11px] font-extrabold shadow-sm"
              >
                Download App
              </a>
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
        <div className="relative flex items-center cursor-text">
          <Search className="w-5 h-5 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={productQuery}
            onChange={(e) => setProductQuery(e.target.value)}
            placeholder="Search sarees, kurtis, brands..."
            className="w-full bg-white border border-gray-300 rounded-full py-3.5 pl-14 pr-4 text-[15px] font-medium text-gray-900 placeholder-gray-500 focus:outline-none focus:border-brand-navy focus:ring-1 focus:ring-brand-navy transition-all shadow-sm cursor-text"
          />
        </div>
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

      <div className="max-w-[1280px] mx-auto px-4 pt-1 md:pt-4 md:mb-2 relative">
        {/* Location Search Bar */}
        <div className="relative block w-full md:w-[600px] md:mx-auto mb-5">
          <div className="bg-blue-50 border border-blue-100 rounded-full px-5 py-3.5 md:py-4 flex items-center gap-3 cursor-text transition-all focus-within:bg-blue-100 focus-within:shadow-md md:shadow-sm md:hover:shadow-md group">
            <svg className="w-5 h-5 md:w-6 md:h-6 text-brand-navy group-focus-within:scale-110 transition-transform shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="8" strokeWidth="2" />
              <line x1="12" y1="2" x2="12" y2="6" strokeWidth="2" strokeLinecap="round" />
              <line x1="12" y1="18" x2="12" y2="22" strokeWidth="2" strokeLinecap="round" />
              <line x1="2" y1="12" x2="6" y2="12" strokeWidth="2" strokeLinecap="round" />
              <line x1="18" y1="12" x2="22" y2="12" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input 
              type="text"
              value={shopQuery}
              onChange={(e) => setShopQuery(e.target.value)}
              placeholder="Search shops near your location"
              className="w-full bg-transparent border-none outline-none text-[13.5px] sm:text-[15px] md:text-base font-semibold text-brand-navy placeholder:text-brand-navy truncate"
            />
          </div>
          {shopQuery && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 p-2 z-[70] max-h-[400px] overflow-y-auto">
              {shopResults.map(vendor => (
                <Link to={`/store/${vendor.id}`} key={vendor.id} className="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-xl transition-colors border-b border-gray-50 last:border-0">
                  <div className="w-10 h-10 bg-brand-navy/5 text-brand-navy rounded-full flex items-center justify-center shrink-0">
                    {vendor.store_image ? <img src={vendor.store_image} className="w-full h-full object-cover rounded-full" /> : <Store className="w-5 h-5" />}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900">{vendor.business_name}</h4>
                    <p className="text-xs text-gray-500 flex items-center gap-1"><MapPin className="w-3 h-3"/> Verified Shop</p>
                  </div>
                </Link>
              ))}
              {shopResults.length === 0 && <div className="p-4 text-center text-sm text-gray-500">No shops found</div>}
            </div>
          )}
        </div>
      </div>

      {/* 1. Hero Banner Carousel */}
      <div className="animate-section px-4 md:px-6 mb-8 max-w-[1280px] mx-auto mt-2 md:mt-4">
        {banners.length > 0 ? (
          <div ref={carouselRef} className="flex gap-6 overflow-x-auto snap-x snap-mandatory hide-scrollbar mt-2 scroll-smooth">
            {banners.map((banner) => (
              <div key={banner.id} className="relative w-full shrink-0 snap-center rounded-[2rem] md:rounded-3xl lg:rounded-[2rem] overflow-hidden bg-gray-50 aspect-[3/2] md:aspect-[3/1] lg:aspect-[7/2] group border border-gray-100 shadow-sm">
                <img src={banner.image_url} alt={banner.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" />

                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end px-6 py-8">
                  <div className="mb-2">
                    <span className="bg-black/40 backdrop-blur-md text-white/90 text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest">
                      {banner.badge || 'NEW SEASON'}
                    </span>
                  </div>
                  <h2 className="text-white text-4xl sm:text-5xl font-serif font-bold mb-1 leading-tight tracking-wide" style={{ fontFamily: 'Georgia, serif' }}>
                    {banner.title}
                  </h2>
                  <p className="text-white/90 font-medium text-sm tracking-wide">
                    {banner.subtitle || 'Explore our latest collection'}
                  </p>

                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex gap-6 overflow-x-auto snap-x snap-mandatory hide-scrollbar mt-2">
            <div className="relative w-full shrink-0 snap-center rounded-[2rem] md:rounded-3xl lg:rounded-[2rem] overflow-hidden bg-gray-50 aspect-[3/2] md:aspect-[3/1] lg:aspect-[7/2] group border border-gray-100 shadow-sm">
              <img src={imgHeroBannerPremium} alt="Hero Banner" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out" />

              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end px-6 py-8">
                <div className="mb-2">
                  <span className="bg-black/40 backdrop-blur-md text-white/90 text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest">
                    SILK EDIT
                  </span>
                </div>
                <h2 className="text-white text-4xl sm:text-5xl font-serif font-bold mb-1 leading-tight tracking-wide" style={{ fontFamily: 'Georgia, serif' }}>
                  Kanjeevaram<br />Heirlooms
                </h2>
                <p className="text-white/90 font-medium text-sm tracking-wide">
                  Up to 50% off
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* API Error / Offline Recovery Banner */}
      {error && products.length === 0 && vendors.length === 0 && categories.length === 0 && (
        <div className="max-w-[1280px] mx-auto px-4 mb-6">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <WifiOff className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-gray-900 text-sm">Unable to load latest stores and products</h4>
                <p className="text-xs text-gray-600">{error}. Please check your internet connection and try again.</p>
              </div>
            </div>
            <button
              onClick={() => fetchData(true)}
              className="inline-flex items-center gap-2 bg-brand-navy hover:bg-blue-900 text-white px-5 py-2.5 rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </div>
        </div>
      )}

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
          {vendors.map((vendor, i) => (
            <Link key={vendor.id} to={`/store/${vendor.id}`} className="w-[160px] md:w-[200px] shrink-0 snap-start flex flex-col group bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100/50">
              <div className="w-full aspect-square relative overflow-hidden rounded-3xl">
                <img
                  src={vendor.store_image || 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=500&q=80'}
                  alt={vendor.business_name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-1 rounded-full">
                  {((i % 4) * 3 + 5)} items
                </div>
              </div>
              <div className="p-3 pt-2">
                <h4 className="font-bold text-gray-900 text-sm truncate">{vendor.business_name || 'Vendor Shop'}</h4>
                <p className="mt-1 text-[11px] text-gray-500 truncate">
                  {vendor.address || 'Verified Shop'}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
      )}

      {/* 2. Categories Ribbon (Myntra Style) */}
      {(categories.length > 0 || loading) && (
      <div className="animate-section z-30 mb-8 px-4 max-w-[1280px] mx-auto mt-4">
        <div className="flex justify-between items-end mb-4">
          <h3 className="text-2xl font-bold text-gray-900 tracking-tight font-serif">Shop by Category</h3>
          <Link to="/category/all" className="text-brand-navy hover:text-red-900 text-sm font-medium transition-colors">See all {'>'}</Link>
        </div>
        <div className="flex gap-4 md:gap-6 overflow-x-auto hide-scrollbar pb-4 snap-x px-2 pt-2">
          {categories.slice(0, 10).map((cat, i) => {
            const glows = [
              'shadow-[0_0_15px_rgba(236,72,153,0.4)] border-pink-100', // pink
              'shadow-[0_0_15px_rgba(59,130,246,0.4)] border-blue-100', // blue
              'shadow-[0_0_15px_rgba(234,179,8,0.4)] border-yellow-100',  // yellow
              'shadow-[0_0_15px_rgba(168,85,247,0.4)] border-purple-100', // purple
              'shadow-[0_0_15px_rgba(34,197,94,0.4)] border-green-100', // green
            ];
            const glowClass = glows[i % glows.length];
            const fallbackImages = [imgHeroBannerPremium, imgAarti, imgHeroBanner];
            const fallback = fallbackImages[i % fallbackImages.length];

            return (
              <Link key={cat.id} to={`/category/${cat.id}`} className="flex flex-col items-center gap-2.5 group w-[76px] md:w-[90px] shrink-0 snap-start">
                <div className={`w-[72px] h-[72px] md:w-[84px] md:h-[84px] rounded-[18px] bg-white overflow-hidden border ${glowClass} transition-transform duration-300 group-hover:-translate-y-1`}>
                  <img 
                    src={cat.image_url || fallback} 
                    alt={cat.name} 
                    className="w-full h-full object-cover" 
                    onError={(e) => { e.target.src = fallback; e.target.onerror = null; }} 
                  />
                </div>
                <span className="text-[9px] md:text-[10px] font-extrabold text-gray-800 text-center uppercase tracking-widest leading-tight truncate w-full px-1">{cat.name}</span>
              </Link>
            );
          })}
        </div>
      </div>
      )}

      <div className="max-w-[1400px] mx-auto w-full px-4 md:px-6">

        {/* Unified Transparent Block */}
        <div className="animate-section mb-12 flex flex-col gap-8 md:gap-10">

          {/* Bestseller Categories (Requested Style) */}
          <div className="pt-2">
            <div className="mb-4">
              <h3 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight mb-1">Shop By Budget</h3>
              <p className="text-gray-500 text-sm">Discover premium fashion that perfectly fits your wallet.</p>
            </div>
            <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-4 snap-x">
              
              {bestsellerAds.length > 0 ? (
                bestsellerAds.map((ad, index) => {
                  const fallbackImages = [imgHeroBannerPremium, imgAarti, imgHeroBanner, imgHeroBannerPremium];
                  
                  return (
                    <Link key={ad.id} to={ad.link_url || '/category/all'} className="w-[160px] md:w-[180px] shrink-0 snap-start bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col group hover:shadow-lg transition-shadow">
                      <div className="py-3 text-center bg-white z-10 relative border-b border-gray-100">
                        <h4 className="font-bold text-gray-900 text-[14px] md:text-[15px] truncate px-2">{ad.title || "Category"}</h4>
                      </div>
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-gray-50">
                        <img 
                          src={ad.image_url || fallbackImages[index % 4]} 
                          alt={ad.title} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 mix-blend-multiply" 
                          onError={(e) => { e.target.src = fallbackImages[index % 4]; e.target.onerror = null; }} 
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0b162c]/90 via-[#0b162c]/20 to-transparent flex flex-col justify-end p-4">
                          <span className="text-white font-extrabold text-base md:text-lg text-center drop-shadow-md tracking-wide">{ad.target_id || "VIEW DEALS"}</span>
                        </div>
                      </div>
                      <div className="py-2.5 flex items-center justify-center bg-white z-10 relative border-t border-gray-100">
                        <span className="text-[10px] font-bold text-[#f36b21] uppercase tracking-wider">& More</span>
                      </div>
                    </Link>
                  );
                })
              ) : (
                categories.slice(0, 4).map((cat, index) => {
                  const priceBracket = [
                    { label: "Under ₹1,000", param: "under_1000" },
                    { label: "Under ₹2,000", param: "1000_2000" },
                    { label: "Under ₹3,000", param: "2000_5000" },
                    { label: "Under ₹5,000", param: "2000_5000" }
                  ][index] || { label: "Under ₹5,000", param: "above_5000" };
                  
                  const fallbackImages = [imgHeroBannerPremium, imgAarti, imgHeroBanner, imgHeroBannerPremium];
                  
                  return (
                    <Link key={cat.id || index} to={`/category/${cat.id}?price=${priceBracket.param}`} className="w-[160px] md:w-[180px] shrink-0 snap-start bg-white border border-gray-200 rounded-2xl overflow-hidden flex flex-col group hover:shadow-lg transition-shadow">
                      <div className="py-3 text-center bg-white z-10 relative border-b border-gray-100">
                        <h4 className="font-bold text-gray-900 text-[14px] md:text-[15px] truncate px-2">{cat.name}</h4>
                      </div>
                      <div className="relative aspect-[3/4] w-full overflow-hidden bg-gray-50">
                        <img 
                          src={cat.image_url || fallbackImages[index]} 
                          alt={cat.name} 
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 mix-blend-multiply" 
                          onError={(e) => { e.target.src = fallbackImages[index]; e.target.onerror = null; }} 
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0b162c]/90 via-[#0b162c]/20 to-transparent flex flex-col justify-end p-4">
                          <span className="text-white font-extrabold text-base md:text-lg text-center drop-shadow-md tracking-wide">{priceBracket.label}</span>
                        </div>
                      </div>
                      <div className="py-2.5 flex items-center justify-center bg-white z-10 relative border-t border-gray-100">
                        <span className="text-[10px] font-bold text-[#f36b21] uppercase tracking-wider">& More</span>
                      </div>
                    </Link>
                  );
                })
              )}

            </div>
          </div>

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

          {/* Best Sellers */}
          {products.filter(p => p.is_bestseller).length > 0 && (
            <div>
              <div className="flex justify-between items-center px-4 py-4 mb-4 border-b border-gray-100 bg-white rounded-t-2xl shadow-sm">
                <h3 className="text-xl md:text-2xl font-bold text-gray-900 tracking-tight font-serif">Best Selling</h3>
                <Link to="/collection/best-sellers" className="text-brand-navy hover:text-blue-900 text-sm md:text-base font-semibold flex items-center gap-2 transition-colors">View All →</Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
                {products.filter(p => p.is_bestseller).slice(0, 6).map(product => (
                  <div key={product.id} className="hover:-translate-y-2 transition-transform duration-300 h-full">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Middle Advertisement Block */}
          {/*
          <div className="rounded-[1.5rem] overflow-hidden bg-white shadow-sm border border-gray-100">
            <AdBanner
              imageUrl={imgAarti}
              altText="Middle Ad"
              link="/category/all"
            />
          </div>
          */}

          {/* Trending */}
          {products.filter(p => p.is_trending).length > 0 && (
            <div>
              <div className="flex justify-between items-end mb-4">
                <div className="flex items-center gap-2">
                  <svg className="w-6 h-6 text-[#E57E25]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                  <h3 className="text-2xl font-bold text-gray-900 tracking-tight font-serif mb-0">Trending Now</h3>
                </div>
                <Link to="/collection/trending" className="text-brand-navy hover:text-red-900 text-sm font-medium transition-colors">See all {'>'}</Link>
              </div>
              <div className="flex overflow-x-auto gap-4 md:gap-6 hide-scrollbar pb-4 snap-x">
                {products.filter(p => p.is_trending).slice(0, 8).map(product => (
                  <div key={product.id} className="w-[160px] md:w-[220px] flex-shrink-0 snap-start h-full hover:-translate-y-1 transition-transform duration-300">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Beautiful Collections */}
          <div className="pt-2">
            <div className="flex items-center gap-2 mb-4">
              <svg className="w-5 h-5 text-[#E57E25]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
              </svg>
              <h3 className="text-2xl font-bold text-gray-900 tracking-tight font-serif mb-0">Beautiful Collections</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {(collectionBanners.length > 0 ? collectionBanners : [
                { id: 1, title: "Wedding Collection", image_url: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&q=80", link_url: "/collection/wedding" },
                { id: 2, title: "Festival Collection", image_url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80", link_url: "/collection/festival" },
                { id: 3, title: "Office Wear", image_url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=800&q=80", link_url: "/collection/office" },
                { id: 4, title: "Casual Wear", image_url: "https://images.unsplash.com/photo-1606902965551-dce093cda6e7?w=800&q=80", link_url: "/collection/casual" }
              ]).map((col, idx) => (
                <Link key={col.id || idx} to={col.link_url || "/category/all"} className="relative group overflow-hidden rounded-[2rem] aspect-[3/4] bg-gray-100 block">
                  <img src={col.image_url} alt={col.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 md:p-6">
                    <h4 className="text-white font-serif font-bold text-lg md:text-xl leading-tight">{col.title}</h4>
                    <div className="mt-3 inline-flex">
                      <span className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-brand-navy text-white text-[11px] font-black uppercase tracking-wider rounded-full shadow-lg group-hover:bg-blue-600 transition-all">
                        Shop now <span className="group-hover:translate-x-1 transition-transform text-sm leading-none">→</span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Recommended for You */}
          {products.length > 6 && (
            <div className="pt-2">
              <div className="flex justify-between items-end mb-4">
                <div className="flex items-center gap-2">
                  <svg className="w-6 h-6 text-[#E57E25]" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                  </svg>
                  <h3 className="text-2xl font-bold text-gray-900 tracking-tight font-serif mb-0">Recommended for You</h3>
                </div>
                <Link to="/collection/recommended" className="text-brand-navy hover:text-red-900 text-sm font-medium transition-colors">See all {'>'}</Link>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
                {products.filter(p => !p.is_trending).slice(0, 6).map(product => (
                  <div key={`rec-${product.id}`} className="hover:-translate-y-2 transition-transform duration-300 h-full">
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Categories horizontally scrolling products */}

          {/* Featured Stores */}
          {vendors.length > 0 && (
            <div className="mt-8 mb-12">
              <div className="flex justify-between items-end mb-6 border-b border-gray-100 pb-4 px-2">
                <div>
                  <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight font-serif mb-1">Featured Stores</h2>
                  <p className="text-gray-500 text-sm md:text-base font-medium">Discover unique collections from our top vendors</p>
                </div>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
                {vendors.map(store => (
                  <Link to={`/store/${store.id}`} key={store.id} className="group block h-full">
                    <div className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 h-full flex flex-col hover:-translate-y-1">
                      <div className="aspect-[4/3] bg-gray-50 relative overflow-hidden">
                        {store.store_image ? (
                          <img src={store.store_image} alt={store.business_name || store.store_name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-brand-navy/20">
                            <Store className="w-12 h-12" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      </div>
                      <div className="p-4 flex-1 flex flex-col items-center justify-center text-center">
                        <h3 className="font-bold text-gray-900 text-lg group-hover:text-brand-navy transition-colors line-clamp-1">{store.business_name || store.store_name}</h3>
                        <span className="text-xs text-brand-navy font-semibold uppercase tracking-wider mt-2 bg-brand-navy/5 px-3 py-1 rounded-full">Visit Store</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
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

          {/* Customer Reviews */}
          <div className="mb-2 mt-8">
            <div className="text-center mb-8">
              <h3 className="text-2xl md:text-3xl font-bold text-[#012980] mb-2 font-serif" style={{ fontFamily: 'Georgia, serif' }}>What Our Customers Say</h3>
              <p className="text-gray-500">Trusted by thousands of happy shoppers.</p>
            </div>

            <div className="flex gap-6 overflow-x-auto snap-x hide-scrollbar pb-4 px-2">
              {[
                { name: "Priya Sharma", rating: 5, review: "Absolutely in love with the silk saree I bought! The quality is top-notch and the delivery was super fast." },
                { name: "Anjali Verma", rating: 5, review: "The festive collection is amazing. Bought a lehenga for my sister's wedding and everyone complimented it." },
                { name: "Sneha Reddy", rating: 4, review: "Great products and good prices. The cotton kurti fits perfectly and is very comfortable." },
                { name: "Riya Kapoor", rating: 5, review: "SWABHIVAR SHOPPER never disappoints. The app is so easy to use and the customer service is excellent." }
              ].map((rev, idx) => (
                <div key={idx} className="w-[280px] shrink-0 snap-start bg-white p-6 rounded-2xl shadow-[0_4px_20px_rgba(0,0,0,0.04)] border border-gray-100 flex flex-col justify-between">
                  <div>
                    <div className="flex gap-1 mb-3 text-brand-navy text-lg">
                      {'★'.repeat(rev.rating)}{'☆'.repeat(5 - rev.rating)}
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed italic">"{rev.review}"</p>
                  </div>
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="font-bold text-gray-900 text-sm">{rev.name}</p>
                    <p className="text-xs text-gray-400">Verified Buyer</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Features Block (Authentic Products, etc) */}
          <div className="bg-white py-6 px-4 md:p-8 rounded-2xl mt-0 mb-0 shadow-sm border border-gray-100">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 divide-x-0 md:divide-x divide-gray-100">
              <div className="flex flex-col md:flex-row items-center md:items-start gap-4 px-4 text-center md:text-left">
                <div className="w-12 h-12 rounded-full bg-amber-50 flex items-center justify-center text-amber-600 text-2xl border border-amber-100">✨</div>
                <div>
                  <h4 className="text-gray-900 font-semibold">100% Authentic</h4>
                  <p className="text-gray-500 text-xs md:text-sm">Handpicked collections</p>
                </div>
              </div>
              <div className="flex flex-col md:flex-row items-center md:items-start gap-4 px-4 text-center md:text-left">
                <div className="w-12 h-12 rounded-full bg-brand-navy/10 flex items-center justify-center text-brand-navy text-2xl border border-brand-navy/20">🔄</div>
                <div>
                  <h4 className="text-gray-900 font-semibold">Easy Replacements</h4>
                  <p className="text-gray-500 text-xs md:text-sm">30 days replacement policy</p>
                </div>
              </div>
              <div className="flex flex-col md:flex-row items-center md:items-start gap-4 px-4 text-center md:text-left">
                <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-green-500 text-2xl border border-green-100">🔒</div>
                <div>
                  <h4 className="text-gray-900 font-semibold">Secure Payments</h4>
                  <p className="text-gray-500 text-xs md:text-sm">100% secure checkout</p>
                </div>
              </div>
              <div className="flex flex-col md:flex-row items-center md:items-start gap-4 px-4 text-center md:text-left">
                <div className="w-12 h-12 rounded-full bg-yellow-50 flex items-center justify-center text-yellow-500 text-2xl border border-yellow-100">🏆</div>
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
