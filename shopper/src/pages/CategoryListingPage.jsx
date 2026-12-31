import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal, ArrowLeft, ChevronLeft, ChevronRight, Filter, X, ChevronDown, Check } from 'lucide-react';
import { Header } from '../components/Header';
import { ProductCard } from '../components/ProductCard';
import { AdBanner } from '../components/AdBanner';
import { useStoreData } from '../store/useStoreData';
import { registerModal, navigateBackSafe } from '../utils/backNavigation';
import api from '../utils/api';
import imgAarti from '../assets/story_aarti.png';

const PRICE_RANGES = [
  { id: 'under_500', label: 'Under ₹500' },
  { id: '500_1000', label: '₹500 - ₹1,000' },
  { id: 'under_1000', label: 'Under ₹1,000' },
  { id: '1000_2000', label: '₹1,000 - ₹2,000' },
  { id: '2000_3000', label: '₹2,000 - ₹3,000' },
  { id: '3000_5000', label: '₹3,000 - ₹5,000' },
  { id: '2000_5000', label: '₹2,000 - ₹5,000' },
  { id: 'above_5000', label: 'Above ₹5,000' },
];

const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured / Recommended' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
];

export function CategoryListingPage() {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [layout, setLayout] = useState('grid');
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [sortBy, setSortBy] = useState('featured'); // featured, price_asc, price_desc
  const { products, categories, loading, error, fetchData } = useStoreData();
  const [banners, setBanners] = useState([]);

  // Staged Filter States for Myntra-style Modal
  const [stagedGender, setStagedGender] = useState('');
  const [stagedCat, setStagedCat] = useState('all');
  const [stagedSub, setStagedSub] = useState('');
  const [stagedCollection, setStagedCollection] = useState('');
  const [stagedType, setStagedType] = useState('');
  const [stagedPrice, setStagedPrice] = useState('');
  const [stagedSort, setStagedSort] = useState('featured');
  const [activeFilterTab, setActiveFilterTab] = useState('gender'); // 'gender' | 'categories' | 'subcategories' | 'collections' | 'types' | 'price' | 'sort'

  useEffect(() => {
    api.get('/general/banners?type=category_banner')
      .then(res => {
        const list = res.data?.banners || [];
        if (list.length > 0) {
          setBanners(list);
        } else {
          api.get('/general/banners?type=category_page_banner')
            .then(res2 => { if (res2.data?.banners) setBanners(res2.data.banners); })
            .catch(() => { });
        }
      })
      .catch(e => console.error(e));
  }, []);

  const modelQuery = searchParams.get('model') || '';
  const searchQuery = searchParams.get('search') || '';
  const priceQuery = searchParams.get('price') || '';
  const genderQuery = searchParams.get('gender') || '';
  const collectionQuery = searchParams.get('collection') || '';
  const typeQuery = searchParams.get('type') || '';

  // Prevent body scroll and register modal close handler when mobile filter is open
  useEffect(() => {
    if (showMobileFilters) {
      document.body.style.overflow = 'hidden';
      const unregister = registerModal(() => setShowMobileFilters(false));
      return () => {
        document.body.style.overflow = 'unset';
        unregister();
      };
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [showMobileFilters]);

  // Current Category and its real dynamic subcategories (combines subcategories + models from database)
  const currentCat = categories.find(c => c.id.toString() === categoryId);
  const currentSubcategories = React.useMemo(() => {
    if (!currentCat) return [];
    const list = [];
    if (Array.isArray(currentCat.subcategories)) {
      currentCat.subcategories.forEach(s => {
        const name = typeof s === 'string' ? s : s?.name;
        if (name && !list.includes(name)) list.push(name);
      });
    }
    if (Array.isArray(currentCat.models)) {
      currentCat.models.forEach(m => {
        const name = typeof m === 'string' ? m : m?.name;
        if (name && !list.includes(name)) list.push(name);
      });
    }
    return list;
  }, [currentCat]);

  // Staged Category and its dynamic subcategories inside Modal
  const stagedCategoryObj = categories.find(c => c.id.toString() === stagedCat);
  const stagedSubcategories = React.useMemo(() => {
    if (!stagedCategoryObj) return [];
    const list = [];
    if (Array.isArray(stagedCategoryObj.subcategories)) {
      stagedCategoryObj.subcategories.forEach(s => {
        const name = typeof s === 'string' ? s : s?.name;
        if (name && !list.includes(name)) list.push(name);
      });
    }
    if (Array.isArray(stagedCategoryObj.models)) {
      stagedCategoryObj.models.forEach(m => {
        const name = typeof m === 'string' ? m : m?.name;
        if (name && !list.includes(name)) list.push(name);
      });
    }
    return list;
  }, [stagedCategoryObj]);

  let categoryName = modelQuery ? `${modelQuery}` : 'All Products';
  let bannerImg = imgAarti;

  if (categoryId !== 'all' && currentCat) {
    categoryName = modelQuery ? `${currentCat.name} - ${modelQuery}` : currentCat.name;
    if (currentCat.image_url) bannerImg = currentCat.image_url;
  }
  if (searchQuery) categoryName = `Search: "${searchQuery}"`;

  // Helper to safely get base price of a product
  const getProductPrice = (p) => {
    let price = p.price || 0;
    try {
      let parsedSizes = [];
      if (typeof p.sizes === 'string') parsedSizes = JSON.parse(p.sizes);
      else if (Array.isArray(p.sizes)) parsedSizes = p.sizes;

      if (parsedSizes?.length > 0) {
        if (Array.isArray(parsedSizes[0].sizes) && parsedSizes[0].sizes.length > 0) {
          price = parsedSizes[0].sizes[0].price || price;
        } else if (parsedSizes[0].price) {
          price = parsedSizes[0].price || price;
        }
      }
    } catch (e) { }
    return Number(price);
  };

  // Memoized filter and sort on cached products with dynamic subcategory matching
  const filteredProducts = React.useMemo(() => {
    let list = products.filter(p => {
      let matchCat = true;
      if (categoryId !== 'all' && !searchQuery) {
        const cat = categories.find(c => c.id.toString() === categoryId);
        matchCat = cat ? (p.category && p.category.toLowerCase() === cat.name.toLowerCase()) : false;
      }

      let matchSubcategory = true;
      if (modelQuery) {
        const q = modelQuery.trim().toLowerCase();
        const pSub = (p.subcategory || '').trim().toLowerCase();
        const pMod = (p.model || '').trim().toLowerCase();
        matchSubcategory = pSub === q || pMod === q || pSub.includes(q) || pMod.includes(q);
      }

      let matchSearch = true;
      if (searchQuery) {
        const lowerSearch = searchQuery.toLowerCase();
        const attrsStr = typeof p.custom_attributes === 'string' ? p.custom_attributes.toLowerCase() : JSON.stringify(p.custom_attributes || {}).toLowerCase();
        matchSearch = (p.name && p.name.toLowerCase().includes(lowerSearch)) ||
          (p.category && p.category.toLowerCase().includes(lowerSearch)) ||
          (p.description && p.description.toLowerCase().includes(lowerSearch)) ||
          (p.short_description && p.short_description.toLowerCase().includes(lowerSearch)) ||
          (p.subcategory && p.subcategory.toLowerCase().includes(lowerSearch)) ||
          (p.model && p.model.toLowerCase().includes(lowerSearch)) ||
          (p.material && p.material.toLowerCase().includes(lowerSearch)) ||
          attrsStr.includes(lowerSearch);
      }

      let matchPrice = true;
      if (priceQuery) {
        const pPrice = getProductPrice(p);
        if (priceQuery === 'under_500') matchPrice = pPrice < 500;
        else if (priceQuery === '500_1000') matchPrice = pPrice >= 500 && pPrice <= 1000;
        else if (priceQuery === 'under_1000') matchPrice = pPrice < 1000;
        else if (priceQuery === '1000_2000') matchPrice = pPrice >= 1000 && pPrice <= 2000;
        else if (priceQuery === '2000_3000') matchPrice = pPrice > 2000 && pPrice <= 3000;
        else if (priceQuery === '3000_5000') matchPrice = pPrice > 3000 && pPrice <= 5000;
        else if (priceQuery === '2000_5000') matchPrice = pPrice > 2000 && pPrice <= 5000;
        else if (priceQuery === 'above_5000') matchPrice = pPrice > 5000;
      }

      let matchGender = true;
      const activeGender = genderQuery || (currentCat?.gender && currentCat.gender !== 'Any' ? currentCat.gender : '');
      if (activeGender) {
        const g = (p.gender || '').toLowerCase();
        const qg = activeGender.toLowerCase();
        if (qg === 'men') {
          matchGender = g === 'men';
        } else if (qg === 'women') {
          matchGender = g === 'women' || g === 'any' || g === '';
        } else {
          matchGender = g === qg;
        }
      }

      let matchCollection = true;
      if (collectionQuery) {
        const cq = collectionQuery.trim().toLowerCase();
        let attrs = p.custom_attributes || {};
        if (typeof attrs === 'string') { try { attrs = JSON.parse(attrs); } catch { attrs = {}; } }
        const pCol = String(attrs.collection || p.collection || '').trim().toLowerCase();
        matchCollection = pCol === cq || pCol.includes(cq);
      }

      let matchType = true;
      if (typeQuery) {
        const tq = typeQuery.trim().toLowerCase();
        let attrs = p.custom_attributes || {};
        if (typeof attrs === 'string') { try { attrs = JSON.parse(attrs); } catch { attrs = {}; } }
        const pType = String(p.model || attrs.type || '').trim().toLowerCase();
        matchType = pType === tq || pType.includes(tq);
      }

      return matchCat && matchSubcategory && matchSearch && matchPrice && matchGender && matchCollection && matchType;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => getProductPrice(a) - getProductPrice(b));
    } else if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => getProductPrice(b) - getProductPrice(a));
    }
    return list;
  }, [products, categoryId, searchQuery, modelQuery, priceQuery, genderQuery, collectionQuery, typeQuery, sortBy, categories]);

  const handleParamToggle = (key, value) => {
    const newParams = Object.fromEntries(searchParams.entries());
    if (value && String(newParams[key] || '').toLowerCase() !== String(value).toLowerCase()) {
      newParams[key] = value;
    } else {
      delete newParams[key];
    }
    setSearchParams(newParams);
  };

  const handleGenderChange = (g) => {
    const newParams = Object.fromEntries(searchParams.entries());
    if (g && newParams.gender?.toLowerCase() !== g.toLowerCase()) {
      newParams.gender = g;
    } else {
      delete newParams.gender;
    }
    delete newParams.model;
    setSearchParams(newParams);
  };

  const handleCategoryChange = (newCatId) => {
    const nextParams = genderQuery ? { gender: genderQuery } : {};
    setSearchParams(nextParams);
    navigate(`/category/${newCatId}${genderQuery ? `?gender=${encodeURIComponent(genderQuery)}` : ''}`);
  };

  const handleModelChange = (model) => {
    const newParams = Object.fromEntries(searchParams.entries());
    if (model) {
      newParams.model = model;
    } else {
      delete newParams.model;
    }
    setSearchParams(newParams);
  };

  const handlePriceChange = (priceKey) => {
    const newParams = Object.fromEntries(searchParams.entries());
    if (priceKey && newParams.price !== priceKey) {
      newParams.price = priceKey;
    } else {
      delete newParams.price;
    }
    setSearchParams(newParams);
  };

  // Open Myntra-style mobile filters with current staged values
  const openMobileFiltersModal = () => {
    setStagedGender(genderQuery || (currentCat?.gender && currentCat.gender !== 'Any' ? currentCat.gender : ''));
    setStagedCat(categoryId || 'all');
    setStagedSub(modelQuery || '');
    setStagedCollection(collectionQuery || '');
    setStagedType(typeQuery || '');
    setStagedPrice(priceQuery || '');
    setStagedSort(sortBy || 'featured');
    setActiveFilterTab(genderQuery ? 'categories' : 'gender');
    setShowMobileFilters(true);
  };

  const handleStagedCategorySelect = (catId) => {
    setStagedCat(catId);
    if (catId === 'all') {
      setStagedSub('');
    } else {
      const newCat = categories.find(c => c.id.toString() === catId);
      const newSubs = [
        ...(Array.isArray(newCat?.subcategories) ? newCat.subcategories.map(s => typeof s === 'string' ? s : s?.name) : []),
        ...(Array.isArray(newCat?.models) ? newCat.models.map(m => typeof m === 'string' ? m : m?.name) : []),
      ];
      if (stagedSub && !newSubs.map(s => (s || '').toLowerCase()).includes(stagedSub.toLowerCase())) {
        setStagedSub('');
      }
    }
  };

  const handleApplyFilters = () => {
    const newParams = {};
    if (stagedGender) newParams.gender = stagedGender;
    if (stagedSub) newParams.model = stagedSub;
    if (stagedCollection) newParams.collection = stagedCollection;
    if (stagedType) newParams.type = stagedType;
    if (stagedPrice) newParams.price = stagedPrice;
    if (searchQuery) newParams.search = searchQuery;
    setSortBy(stagedSort);
    setSearchParams(newParams);
    if (stagedCat !== categoryId) {
      const qs = new URLSearchParams(newParams).toString();
      navigate(`/category/${stagedCat}${qs ? `?${qs}` : ''}`);
    }
    setShowMobileFilters(false);
  };

  const handleResetFilters = () => {
    setStagedGender('');
    setStagedCat('all');
    setStagedSub('');
    setStagedCollection('');
    setStagedType('');
    setStagedPrice('');
    setStagedSort('featured');
  };

  // Active filter count on the live page
  const activeFilterCount = (modelQuery ? 1 : 0) + (priceQuery ? 1 : 0) + (sortBy !== 'featured' ? 1 : 0);

  // Active filter count in the draft modal
  const activeDraftFilterCount = (stagedSub ? 1 : 0) + (stagedPrice ? 1 : 0) + (stagedSort !== 'featured' ? 1 : 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f9f9f9]">
        <div className="w-8 h-8 border-4 border-brand-navy/20 border-t-brand-navy rounded-full animate-spin" />
      </div>
    );
  }

  if (error && products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] bg-[#f9f9f9] px-4 text-center">
        <p className="text-gray-800 font-bold mb-1 text-base font-serif">Unable to load catalogue</p>
        <p className="text-gray-500 text-xs mb-5 max-w-xs">{error}</p>
        <button
          onClick={() => fetchData()}
          className="bg-brand-navy hover:bg-blue-900 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all active:scale-95"
        >
          Retry
        </button>
      </div>
    );
  }

  // Desktop Sidebar Filter Content
  const FilterSidebarContent = () => (
    <div className="flex flex-col gap-6">
      {/* Categories */}
      <div>
        <h3 className="text-sm font-bold text-gray-900 mb-3 uppercase tracking-wider">Categories</h3>
        <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
          <li>
            <button
              onClick={() => handleCategoryChange('all')}
              className={`w-full text-left px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-all border ${categoryId === 'all' ? 'bg-blue-50/50 border-brand-navy text-brand-navy font-bold shadow-xs' : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900 hover:border-gray-200'}`}
            >
              All Products
            </button>
          </li>
          {categories.map(cat => (
            <li key={cat.id}>
              <button
                onClick={() => handleCategoryChange(cat.id.toString())}
                className={`w-full text-left px-3.5 py-2 rounded-xl text-xs sm:text-sm transition-all border flex items-center justify-between ${categoryId === cat.id.toString() ? 'bg-blue-50/50 border-brand-navy text-brand-navy font-bold shadow-xs' : 'border-transparent text-gray-600 hover:bg-gray-50 hover:text-gray-900 hover:border-gray-200'}`}
              >
                <span className="truncate">{cat.name}</span>
                {categoryId === cat.id.toString() && <Check className="w-3.5 h-3.5 text-brand-navy flex-shrink-0" />}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Dynamic Subcategories */}
      {currentSubcategories.length > 0 && (
        <div className="border-t border-gray-100 pt-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Subcategories</h3>
            {modelQuery && (
              <button onClick={() => handleModelChange('')} className="text-[11px] text-[#fe6603] hover:underline font-bold">Clear</button>
            )}
          </div>
          <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
            {currentSubcategories.map((sub, idx) => {
              const isSelected = (modelQuery || '').toLowerCase() === sub.toLowerCase();
              return (
                <label key={idx} className="flex items-center gap-2.5 cursor-pointer group">
                  <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${isSelected ? 'border-brand-navy bg-brand-navy shadow-xs' : 'border-gray-300 group-hover:border-brand-navy bg-white'}`}>
                    {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                  </div>
                  <span className={`text-xs sm:text-sm capitalize ${isSelected ? 'text-brand-navy font-bold' : 'text-gray-600 group-hover:text-gray-900'}`}>{sub}</span>
                  <input type="radio" name="sub_radio" className="hidden" checked={isSelected} onChange={() => handleModelChange(isSelected ? '' : sub)} />
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Shop by Price */}
      <div className="border-t border-gray-100 pt-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">Price Range</h3>
          {priceQuery && (
            <button onClick={() => handlePriceChange('')} className="text-[11px] text-[#fe6603] hover:underline font-bold">Clear</button>
          )}
        </div>
        <div className="space-y-2">
          {PRICE_RANGES.map(opt => (
            <label key={opt.id} className="flex items-center gap-2.5 cursor-pointer group">
              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${priceQuery === opt.id ? 'border-brand-navy bg-brand-navy shadow-xs' : 'border-gray-300 group-hover:border-brand-navy bg-white'}`}>
                {priceQuery === opt.id && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
              </div>
              <span className={`text-xs sm:text-sm ${priceQuery === opt.id ? 'text-brand-navy font-bold' : 'text-gray-600 group-hover:text-gray-900'}`}>{opt.label}</span>
              <input type="radio" name="price_radio" className="hidden" checked={priceQuery === opt.id} onChange={() => handlePriceChange(opt.id)} />
            </label>
          ))}
        </div>
      </div>

      {/* Sort By */}
      <div className="border-t border-gray-100 pt-5">
        <h3 className="text-sm font-bold text-gray-900 mb-3 uppercase tracking-wider">Sort By</h3>
        <div className="space-y-2">
          {SORT_OPTIONS.map(opt => (
            <label key={opt.id} className="flex items-center gap-2.5 cursor-pointer group">
              <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-all ${sortBy === opt.id ? 'border-brand-navy bg-brand-navy shadow-xs' : 'border-gray-300 group-hover:border-brand-navy bg-white'}`}>
                {sortBy === opt.id && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
              </div>
              <span className={`text-xs sm:text-sm ${sortBy === opt.id ? 'text-brand-navy font-bold' : 'text-gray-600 group-hover:text-gray-900'}`}>{opt.label}</span>
              <input type="radio" name="sort_radio" className="hidden" checked={sortBy === opt.id} onChange={() => setSortBy(opt.id)} />
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="bg-transparent min-h-screen pb-20">
      <Header title={categoryName} showShare={true} />

      {/* Category Banner or Search UI */}
      {categoryId === 'all' ? (
        <div className="pt-6 pb-2 relative z-10 px-4">
          <div className="flex items-center gap-3 max-w-7xl mx-auto">
            <button
              onClick={() => navigateBackSafe(navigate, '/')}
              className="w-11 h-11 bg-white border border-gray-200 rounded-2xl flex items-center justify-center text-gray-700 shadow-sm hover:bg-gray-50 hover:text-gray-900 transition-all shrink-0"
              aria-label="Back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 relative group">
              <Search className="w-4 h-4 text-gray-500 absolute left-4 top-1/2 -translate-y-1/2 group-focus-within:text-brand-navy transition-colors" />
              <input
                type="text"
                value={searchQuery || ''}
                onChange={(e) => {
                  const newParams = Object.fromEntries(searchParams.entries());
                  if (e.target.value) newParams.search = e.target.value;
                  else delete newParams.search;
                  setSearchParams(newParams);
                }}
                placeholder="Search products or subcategories..."
                className="w-full bg-white border border-gray-200 rounded-full py-2.5 pl-11 pr-10 text-[15px] text-gray-900 focus:outline-none focus:ring-1 focus:border-brand-navy focus:shadow-sm transition-all placeholder-gray-400"
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    const newParams = Object.fromEntries(searchParams.entries());
                    delete newParams.search;
                    setSearchParams(newParams);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              onClick={openMobileFiltersModal}
              className="lg:hidden w-11 h-11 bg-[#012980] rounded-2xl flex items-center justify-center text-white shadow-md hover:bg-blue-900 transition-all shrink-0 relative"
              aria-label="Open Filters"
            >
              <SlidersHorizontal className="w-5 h-5" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-[#fe6603] text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white mx-4 lg:mx-8 rounded-3xl mt-6 relative overflow-hidden shadow-sm border border-gray-100">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-50/50 to-transparent pointer-events-none" />
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between p-6 md:px-12 md:py-10 gap-6 relative z-10">
            <div className="text-center md:text-left text-gray-900 max-w-2xl">
              <button
                onClick={() => navigateBackSafe(navigate, '/category/all')}
                className="mb-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 hover:text-gray-900 text-xs font-semibold rounded-full border border-gray-200 transition-colors shadow-xs"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to All Products</span>
              </button>
              <h1 className="text-3xl md:text-5xl font-extrabold mb-3 tracking-tight font-serif text-[#012980]">{categoryName}</h1>
              <p className="text-gray-600 font-sans text-xs md:text-base leading-relaxed max-w-xl">
                Explore authentic, premium quality collection handpicked for you.
              </p>
            </div>
            <div className="w-24 h-24 md:w-36 md:h-36 shrink-0 rounded-full bg-white p-2 border border-brand-navy/30 shadow-sm hidden md:block">
              <img src={bannerImg} alt={categoryName} className="w-full h-full object-cover rounded-full" />
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 md:py-8">

        {/* Men & Women Design: Clean Glowing Gradient Cards (No Photos) */}
        <div className="grid grid-cols-2 gap-3.5 mb-5 max-w-xl mx-auto">
          {[
            {
              key: 'Men',
              label: 'Men',
              subtitle: 'Shirts, Kurtas & More',
              idleCls: 'bg-gradient-to-br from-slate-900 via-[#012980] to-blue-700 text-white border-blue-400/30 shadow-[0_8px_24px_rgba(1,41,128,0.22)]',
              activeCls: 'bg-gradient-to-br from-slate-950 via-[#012980] to-cyan-500 text-white border-cyan-300 ring-2 ring-cyan-400/50 shadow-[0_10px_30px_rgba(6,182,212,0.35)]',
              glowCls: 'bg-cyan-400/25',
            },
            {
              key: 'Women',
              label: 'Women',
              subtitle: 'Sarees, Kurtis & More',
              idleCls: 'bg-gradient-to-br from-[#581c87] via-[#9d174d] to-[#e11d48] text-white border-pink-400/30 shadow-[0_8px_24px_rgba(190,24,93,0.22)]',
              activeCls: 'bg-gradient-to-br from-[#4c0519] via-[#be185d] to-[#f43f5e] text-white border-pink-300 ring-2 ring-pink-400/50 shadow-[0_10px_30px_rgba(244,63,94,0.35)]',
              glowCls: 'bg-amber-300/25',
            },
          ].map((item) => {
            const isActive = genderQuery.toLowerCase() === item.key.toLowerCase();
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleGenderChange(item.key)}
                className={`relative overflow-hidden flex items-center justify-between gap-2 px-4 py-4 sm:px-5 sm:py-5 rounded-2xl border transition-all text-left active:scale-[0.98] ${isActive ? item.activeCls : item.idleCls
                  }`}
              >
                <div className={`absolute -right-5 -top-5 w-20 h-20 rounded-full blur-xl pointer-events-none ${item.glowCls}`} />
                <div className="min-w-0 flex-1 relative z-10">
                  <span className="text-base sm:text-lg font-extrabold tracking-tight block">{item.label}</span>
                  <p className="text-[11px] text-white/80 truncate mt-0.5">{item.subtitle}</p>
                </div>
                <ChevronRight className="w-5 h-5 shrink-0 text-white/90 relative z-10" />
              </button>
            );
          })}
        </div>

        {/* Dedicated Gender Filters: Categories -> Sub-categories -> Collections/Types */}
        {(genderQuery || categoryId !== 'all') && (() => {
          const effectiveGender = genderQuery || (currentCat?.gender && currentCat.gender !== 'Any' ? currentCat.gender : '');
          const isMen = effectiveGender.toLowerCase() === 'men';
          const menProductsAll = products.filter(p => String(p.gender || '').toLowerCase() === 'men');
          const menCatNames = new Set(menProductsAll.map(p => String(p.category || '').toLowerCase()).filter(Boolean));
          const realMenCats = categories.filter(c => String(c.gender || '').toLowerCase() === 'men' || menCatNames.has(String(c.name || '').toLowerCase()));

          const womenProductsAll = products.filter(p => ['women', 'any', ''].includes(String(p.gender || '').toLowerCase()));
          const womenCatNames = new Set(womenProductsAll.map(p => String(p.category || '').toLowerCase()).filter(Boolean));
          const realWomenCats = categories.filter(c => String(c.gender || '').toLowerCase() === 'women' || (!c.gender && womenCatNames.has(String(c.name || '').toLowerCase())));

          const sampleMenCats = [
            { id: 'men-shirts', name: 'Shirts', search: 'Shirt', image_url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=300&q=80' },
            { id: 'men-tshirts', name: 'T-Shirts', search: 'T-Shirt', image_url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=300&q=80' },
            { id: 'men-trousers', name: 'Trousers', search: 'Trouser', image_url: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=300&q=80' },
            { id: 'men-ethnic', name: 'Ethnic Wear', search: 'Kurta', image_url: 'https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?w=300&q=80' },
            { id: 'men-jeans', name: 'Jeans', search: 'Jeans', image_url: 'https://images.unsplash.com/photo-1542272604-787c3835535d?w=300&q=80' },
          ];

          const visibleCats = isMen ? (realMenCats.length > 0 ? realMenCats : sampleMenCats) : (realWomenCats.length > 0 ? realWomenCats : categories);
          const genderProductsPool = isMen ? menProductsAll : (effectiveGender ? womenProductsAll : products);
          const subCategoriesList = Array.from(
            new Set(
              genderProductsPool
                .flatMap(p => [p.subcategory, p.model])
                .map(s => (s || '').trim())
                .filter(Boolean)
            )
          ).slice(0, 12);

          const budgetOptions = [
            { id: 'under_500', label: 'Under ₹500' },
            { id: '500_1000', label: '₹500 - ₹1,000' },
            { id: '1000_2000', label: '₹1,000 - ₹2,000' },
            { id: '2000_3000', label: '₹2,000 - ₹3,000' },
            { id: '3000_5000', label: '₹3,000 - ₹5,000' },
            { id: 'above_5000', label: '₹5,000+' },
          ];

          return (
            <div className="space-y-4 mb-6">
              {/* 1. Gender Categories */}
              <div className="bg-white border border-gray-100 rounded-2xl px-3 py-3.5 overflow-x-auto hide-scrollbar shadow-xs">
                <div className="flex items-center justify-between px-1 mb-2">
                  <span className="text-xs font-extrabold text-[#012980] uppercase tracking-wider">
                    {isMen ? "Men's Categories" : genderQuery ? "Women's Categories" : 'Categories'}
                  </span>
                  {genderQuery && (
                    <button
                      type="button"
                      onClick={() => handleGenderChange('')}
                      className="text-[11px] font-bold text-gray-500 hover:text-[#012980]"
                    >
                      Show All
                    </button>
                  )}
                </div>
                <div className="flex gap-4 md:gap-6 justify-start min-w-max px-1">
                  <Link
                    to={`/category/all${genderQuery ? `?gender=${encodeURIComponent(genderQuery)}` : ''}`}
                    className="flex flex-col items-center gap-1.5 group"
                  >
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border overflow-hidden transition-all ${categoryId === 'all' ? 'border-[#012980] border-2 shadow-xs bg-blue-50/50' : 'border-gray-200 bg-white'}`}>
                      <div className={`font-extrabold text-[11px] text-center leading-tight ${categoryId === 'all' ? 'text-[#012980]' : 'text-gray-600'}`}>All<br />{genderQuery || 'Items'}</div>
                    </div>
                    <span className={`text-[11px] font-bold text-center ${categoryId === 'all' ? 'text-[#012980]' : 'text-gray-600'}`}>All</span>
                  </Link>
                  {visibleCats.map(cat => {
                    const targetUrl = cat.search
                      ? `/category/all?gender=${encodeURIComponent(genderQuery || 'Men')}&search=${encodeURIComponent(cat.search)}`
                      : `/category/${cat.id}${genderQuery ? `?gender=${encodeURIComponent(genderQuery)}` : ''}`;
                    const isCatActive = !cat.search && categoryId === cat.id.toString();
                    return (
                      <Link key={cat.id} to={targetUrl} className="flex flex-col items-center gap-1.5 group">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center border overflow-hidden transition-all ${isCatActive ? 'border-[#012980] border-2 shadow-xs bg-blue-50/50' : 'border-gray-200 bg-white p-0.5'}`}>
                          <img src={cat.image_url || imgAarti} alt={cat.name} className="w-full h-full object-cover rounded-xl" />
                        </div>
                        <span className={`text-[11px] font-bold text-center max-w-[64px] truncate ${isCatActive ? 'text-[#012980]' : 'text-gray-700'}`}>{cat.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* 2. Sub-categories Strip */}
              {subCategoriesList.length > 0 && (
                <div className="bg-white border border-gray-100 rounded-2xl px-3.5 py-3 shadow-xs">
                  <p className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider mb-2">Sub-Category</p>
                  <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-0.5">
                    {subCategoriesList.map(sub => {
                      const active = modelQuery.toLowerCase() === sub.toLowerCase();
                      return (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => handleModelChange(active ? '' : sub)}
                          className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${active
                            ? 'bg-[#012980] text-white border-[#012980]'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-[#012980]/50'
                            }`}
                        >
                          {sub}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. Gender-Dependent Collection & Type Filters */}
              {(() => {
                const genderCats = categories.filter(c => !effectiveGender || !c.gender || String(c.gender).toLowerCase() === effectiveGender.toLowerCase());
                const parseList = (v) => (Array.isArray(v) ? v : typeof v === 'string' ? (() => { try { return JSON.parse(v); } catch { return []; } })() : []);
                const collectionsList = Array.from(new Set([
                  ...genderCats.flatMap(c => parseList(c.collections)),
                  ...genderProductsPool.map(p => {
                    let attrs = p.custom_attributes || {};
                    if (typeof attrs === 'string') { try { attrs = JSON.parse(attrs); } catch { attrs = {}; } }
                    return attrs.collection || p.collection;
                  })
                ].map(x => (typeof x === 'string' ? x : x?.name || '').trim()).filter(Boolean))).slice(0, 12);

                const typesList = Array.from(new Set([
                  ...genderCats.flatMap(c => parseList(c.types)),
                  ...genderProductsPool.map(p => p.model)
                ].map(x => (typeof x === 'string' ? x : x?.name || '').trim()).filter(Boolean))).slice(0, 12);

                return (
                  <>
                    {collectionsList.length > 0 && (
                      <div className="bg-white border border-gray-100 rounded-2xl px-3.5 py-3 shadow-xs">
                        <p className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider mb-2">
                          {effectiveGender ? `${effectiveGender}'s Collections` : 'Collections'}
                        </p>
                        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-0.5">
                          {collectionsList.map(col => {
                            const active = collectionQuery.toLowerCase() === col.toLowerCase();
                            return (
                              <button
                                key={col}
                                type="button"
                                onClick={() => handleParamToggle('collection', col)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${active ? 'bg-purple-700 text-white border-purple-700' : 'bg-purple-50/50 text-purple-900 border-purple-200 hover:border-purple-500'
                                  }`}
                              >
                                {col}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {typesList.length > 0 && (
                      <div className="bg-white border border-gray-100 rounded-2xl px-3.5 py-3 shadow-xs">
                        <p className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider mb-2">Type / Style</p>
                        <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-0.5">
                          {typesList.map(t => {
                            const active = typeQuery.toLowerCase() === t.toLowerCase();
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() => handleParamToggle('type', t)}
                                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${active ? 'bg-[#012980] text-white border-[#012980]' : 'bg-gray-50 text-gray-700 border-gray-200 hover:border-[#012980]/50'
                                  }`}
                              >
                                {t}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                    {/* Shop by Price Strip */}
                    <div className="bg-white border border-gray-100 rounded-2xl px-3.5 py-3 shadow-xs">
                      <p className="text-[11px] font-extrabold text-gray-500 uppercase tracking-wider mb-2">Shop by Price</p>
                      <div className="flex gap-2 overflow-x-auto hide-scrollbar pb-0.5">
                        {budgetOptions.map(b => {
                          const active = priceQuery === b.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => handlePriceChange(b.id)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                                active ? 'bg-[#e85d2c] text-white border-[#e85d2c]' : 'bg-amber-50/50 text-gray-800 border-amber-200/70 hover:border-[#e85d2c]'
                              }`}
                            >
                              {b.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          );
        })()}

        {/* Ad Block */}
        {banners.length > 0 && (
          <div className="mb-6">
            <AdBanner
              imageUrl={banners[0].image_url}
              altText={banners[0].title || "Category Special Ad"}
              link={banners[0].link_url || ""}
            />
          </div>
        )}

        {/* Horizontal Women & Men Product Feeds when on default /category/all (Merged Shop Landing) */}
        {!genderQuery && categoryId === 'all' && !searchQuery && !modelQuery && !priceQuery && (() => {
          const womenFeed = products.filter(p => ['women', 'any', ''].includes(String(p.gender || '').toLowerCase())).slice(0, 12);
          const realMenFeed = products.filter(p => String(p.gender || '').toLowerCase() === 'men').slice(0, 12);
          const sampleMenItems = [
            { id: 'sample-men-1', name: 'Classic Linen Shirt', category: 'Shirts', price: 1299, mrp: 1999, image_url: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=400&q=80' },
            { id: 'sample-men-2', name: 'Cotton Polo T-Shirt', category: 'T-Shirts', price: 799, mrp: 1299, image_url: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&q=80' },
            { id: 'sample-men-3', name: 'Festive Silk Kurta', category: 'Ethnic Wear', price: 1899, mrp: 2999, image_url: 'https://images.unsplash.com/photo-1597983073493-88cd35cf93b0?w=400&q=80' },
            { id: 'sample-men-4', name: 'Slim Fit Chinos', category: 'Trousers', price: 1499, mrp: 2299, image_url: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=400&q=80' },
          ];

          return (
            <div className="space-y-7 mb-8">
              {/* Women's Horizontal Scrolling Products */}
              {womenFeed.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 font-serif">Women&apos;s Collection</h2>
                      <p className="text-xs text-gray-500">Trending sarees, kurtis &amp; ethnic wear</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleGenderChange('Women')}
                      className="text-xs font-bold text-[#012980] hover:underline flex items-center gap-0.5"
                    >
                      View All <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2 snap-x">
                    {womenFeed.map(product => (
                      <div key={product.id} className="w-[162px] sm:w-[190px] shrink-0 snap-start">
                        <ProductCard product={product} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Men's Horizontal Scrolling Products */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 font-serif">Men&apos;s Collection</h2>
                    <p className="text-xs text-gray-500">Shirts, kurtas, trousers &amp; casuals</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleGenderChange('Men')}
                    className="text-xs font-bold text-[#012980] hover:underline flex items-center gap-0.5"
                  >
                    View All <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2 snap-x">
                  {realMenFeed.length > 0 ? (
                    realMenFeed.map(product => (
                      <div key={product.id} className="w-[162px] sm:w-[190px] shrink-0 snap-start">
                        <ProductCard product={product} />
                      </div>
                    ))
                  ) : (
                    sampleMenItems.map(item => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleGenderChange('Men')}
                        className="w-[162px] sm:w-[190px] shrink-0 snap-start bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden text-left group"
                      >
                        <div className="aspect-[4/5] w-full overflow-hidden bg-gray-50 relative">
                          <img src={item.image_url} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          <span className="absolute top-2 left-2 bg-[#012980] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                            Men
                          </span>
                        </div>
                        <div className="p-2.5">
                          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{item.category}</p>
                          <h4 className="text-xs font-bold text-gray-900 truncate mt-0.5">{item.name}</h4>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-xs font-extrabold text-[#012980]">₹{item.price}</span>
                            <span className="text-[10px] text-gray-400 line-through">₹{item.mrp}</span>
                          </div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Merged / Similar Products Heading */}
              <div className="pt-1">
                <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 font-serif">All &amp; Similar Products</h2>
                <p className="text-xs text-gray-500">Explore more styles curated for you</p>
              </div>
            </div>
          );
        })()}

        {/* Listing Control Bar: Count + Filter Trigger + Active Chips */}
        <div className="mb-4 bg-white p-3 sm:p-4 rounded-2xl shadow-xs border border-gray-100 flex flex-col gap-3">
          <div className="flex items-center justify-between w-full">
            <span className="text-xs sm:text-sm font-extrabold text-[#012980] bg-blue-50/70 border border-blue-200/60 px-3.5 py-1.5 rounded-xl">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'Item' : 'Items'}
            </span>

            {/* Mobile Filter Trigger Button */}
            <div className="flex items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={openMobileFiltersModal}
                className="flex items-center gap-1.5 text-xs font-bold text-white bg-[#012980] hover:bg-blue-900 px-4 py-2 rounded-xl shadow-xs transition-all active:scale-95"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
                {activeFilterCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#fe6603] text-white text-[10px] font-extrabold flex items-center justify-center ml-0.5">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Desktop View Switcher */}
            <div className="hidden lg:flex items-center gap-4">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">View:</span>
              <div className="flex bg-gray-50 border border-gray-200 rounded-xl p-1">
                <button onClick={() => setLayout('grid')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${layout === 'grid' ? 'bg-[#012980] text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}>Grid</button>
                <button onClick={() => setLayout('list')} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${layout === 'list' ? 'bg-[#012980] text-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}>List</button>
              </div>
            </div>
          </div>

          {/* Active Filter Chips Strip */}
          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100">
              <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mr-1">Active:</span>
              {modelQuery && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-[#012980] border border-blue-200 rounded-full text-xs font-bold shadow-2xs">
                  <span>{modelQuery}</span>
                  <button
                    type="button"
                    onClick={() => handleModelChange('')}
                    className="hover:text-red-500 rounded-full p-0.5"
                    aria-label="Remove subcategory filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {priceQuery && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-[#012980] border border-blue-200 rounded-full text-xs font-bold shadow-2xs">
                  <span>{PRICE_RANGES.find(p => p.id === priceQuery)?.label || priceQuery}</span>
                  <button
                    type="button"
                    onClick={() => handlePriceChange('')}
                    className="hover:text-red-500 rounded-full p-0.5"
                    aria-label="Remove price filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {sortBy !== 'featured' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 text-[#012980] border border-blue-200 rounded-full text-xs font-bold shadow-2xs">
                  <span>{SORT_OPTIONS.find(s => s.id === sortBy)?.label || sortBy}</span>
                  <button
                    type="button"
                    onClick={() => setSortBy('featured')}
                    className="hover:text-red-500 rounded-full p-0.5"
                    aria-label="Reset sort"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchParams(searchQuery ? { search: searchQuery } : {});
                  setSortBy('featured');
                }}
                className="text-[11px] font-bold text-red-600 hover:text-red-800 underline ml-2"
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        <div className="flex gap-8 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-72 shrink-0 bg-white p-6 rounded-3xl shadow-sm border border-gray-100 sticky top-28">
            <FilterSidebarContent />
          </aside>

          {/* Product Grid */}
          <div className="flex-1 min-w-0">
            <div className={layout === 'grid' ? 'grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-6' : 'flex flex-col gap-4'}>
              {filteredProducts.map((product, index) => {
                const isAdSlot = (index + 1) % 14 === 0;
                return (
                  <React.Fragment key={product.id}>
                    <ProductCard product={product} layout={layout} />
                    {isAdSlot && (
                      <div className="col-span-full">
                        {banners.length > 1 ? (
                          <AdBanner
                            imageUrl={banners[1 % banners.length].image_url}
                            altText={banners[1 % banners.length].title || "In-Feed Ad"}
                            link={banners[1 % banners.length].link_url || "/category/all"}
                          />
                        ) : (
                          <AdBanner
                            imageUrl={imgAarti}
                            altText="In-Feed Ad"
                          />
                        )}
                      </div>
                    )}
                  </React.Fragment>
                );
              })}

              {filteredProducts.length === 0 && (
                <div className="col-span-full py-20 text-center flex flex-col items-center bg-white rounded-3xl shadow-xs border border-gray-100 px-4">
                  <div className="w-16 h-16 bg-blue-50 border border-blue-100 rounded-full flex items-center justify-center mb-4">
                    <Search className="w-7 h-7 text-[#012980]" />
                  </div>
                  <h3 className="text-2xl font-extrabold text-[#012980] mb-2 font-serif">Coming Soon</h3>
                  <p className="text-gray-500 text-xs sm:text-sm max-w-md">New products for this selection are coming soon! Check back shortly or explore other categories.</p>
                  <button
                    onClick={() => {
                      handleCategoryChange('all');
                      setSortBy('featured');
                    }}
                    className="mt-6 bg-[#012980] hover:bg-blue-900 text-white font-bold px-6 py-2.5 rounded-xl shadow-xs transition-all active:scale-95 text-xs sm:text-sm"
                  >
                    Explore All Products
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Ad Block */}
        {banners.length > 2 ? (
          <div className="mt-8">
            <AdBanner
              imageUrl={banners[2 % banners.length].image_url}
              altText={banners[2 % banners.length].title || "Category Bottom Ad"}
              link={banners[2 % banners.length].link_url || "/category/all"}
            />
          </div>
        ) : banners.length > 0 ? (
          <div className="mt-8">
            <AdBanner
              imageUrl={banners[0].image_url}
              altText={banners[0].title || "Category Bottom Ad"}
              link={banners[0].link_url || "/category/all"}
            />
          </div>
        ) : null}
      </div>

      {/* ======================================================== */}
      {/* MYNTRA-STYLE MULTI-FACET MOBILE FILTERS DRAWER / MODAL   */}
      {/* ======================================================== */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-[60] lg:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setShowMobileFilters(false)}
          />

          {/* Modal Panel */}
          <div className="relative ml-auto w-[92%] sm:w-[85%] max-w-md bg-white h-full flex flex-col shadow-2xl transition-transform">

            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-200 bg-white">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-[#012980]" />
                <h2 className="text-base font-extrabold text-gray-900 tracking-tight">Filters</h2>
                {activeDraftFilterCount > 0 && (
                  <span className="px-2 py-0.5 bg-[#fe6603] text-white rounded-full text-[10px] font-bold">
                    {activeDraftFilterCount} active
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowMobileFilters(false)}
                className="p-1.5 text-gray-500 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2-Column Body */}
            <div className="flex-1 flex min-h-0">

              {/* Left Column: Facet Tabs */}
              <div className="w-36 sm:w-40 bg-gray-50/80 border-r border-gray-200 flex flex-col overflow-y-auto">
                {[
                  { id: 'gender', label: 'Gender', activeDot: Boolean(stagedGender) },
                  { id: 'categories', label: 'Categories', activeDot: stagedCat !== 'all' },
                  { id: 'subcategories', label: 'Subcategories', activeDot: Boolean(stagedSub) },
                  { id: 'collections', label: 'Collections', activeDot: Boolean(stagedCollection) },
                  { id: 'types', label: 'Type / Style', activeDot: Boolean(stagedType) },
                  { id: 'price', label: 'Price Range', activeDot: Boolean(stagedPrice) },
                  { id: 'sort', label: 'Sort By', activeDot: stagedSort !== 'featured' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveFilterTab(t.id)}
                    className={`flex items-center justify-between p-3.5 text-left text-xs font-bold border-l-4 transition-colors ${activeFilterTab === t.id
                      ? 'bg-white text-[#012980] border-[#012980] shadow-2xs'
                      : 'border-transparent text-gray-600 hover:text-gray-900 hover:bg-gray-100/60'
                    }`}
                  >
                    <span>{t.label}</span>
                    {t.activeDot && <span className="w-2 h-2 rounded-full bg-[#012980]" />}
                  </button>
                ))}
              </div>

              {/* Right Column: Tab Content */}
              <div className="flex-1 p-3.5 overflow-y-auto bg-white custom-scrollbar">

                {/* GENDER CONTENT */}
                {activeFilterTab === 'gender' && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Select Gender</p>
                    {['', 'Women', 'Men'].map((g) => {
                      const isSel = stagedGender.toLowerCase() === g.toLowerCase();
                      return (
                        <button
                          key={g || 'all'}
                          type="button"
                          onClick={() => {
                            setStagedGender(g);
                            setStagedCat('all');
                            setStagedSub('');
                            setStagedCollection('');
                            setStagedType('');
                          }}
                          className={`w-full flex items-center justify-between p-3 rounded-xl border text-xs font-bold transition-all ${
                            isSel ? 'border-[#012980] bg-blue-50/60 text-[#012980]' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                        >
                          <span>{g || 'All Genders'}</span>
                          {isSel && <Check className="w-4 h-4 text-[#012980]" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* CATEGORIES CONTENT (Filtered by stagedGender) */}
                {activeFilterTab === 'categories' && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                      {stagedGender ? `${stagedGender}'s Categories` : 'Select Category'}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleStagedCategorySelect('all')}
                      className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all ${stagedCat === 'all'
                        ? 'border-[#012980] bg-blue-50/60 text-[#012980] font-bold'
                        : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                    >
                      <span>All Products</span>
                      {stagedCat === 'all' && <Check className="w-4 h-4 text-[#012980]" />}
                    </button>
                    {categories
                      .filter(c => !stagedGender || !c.gender || String(c.gender).toLowerCase() === stagedGender.toLowerCase())
                      .map(cat => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleStagedCategorySelect(cat.id.toString())}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all ${stagedCat === cat.id.toString()
                          ? 'border-[#012980] bg-blue-50/60 text-[#012980] font-bold'
                          : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {cat.image_url ? (
                            <img src={cat.image_url} alt="" className="w-6 h-6 rounded-md object-cover flex-shrink-0" />
                          ) : (
                            <div className="w-6 h-6 rounded-md bg-gray-100 flex-shrink-0" />
                          )}
                          <span className="truncate">{cat.name}</span>
                        </div>
                        {stagedCat === cat.id.toString() && <Check className="w-4 h-4 text-[#012980] flex-shrink-0 ml-2" />}
                      </button>
                    ))}
                  </div>
                )}

                {/* COLLECTIONS CONTENT (Filtered by stagedGender) */}
                {activeFilterTab === 'collections' && (() => {
                  const parseList = (v) => (Array.isArray(v) ? v : typeof v === 'string' ? (() => { try { return JSON.parse(v); } catch { return []; } })() : []);
                  const gCats = categories.filter(c => !stagedGender || !c.gender || String(c.gender).toLowerCase() === stagedGender.toLowerCase());
                  const gProds = products.filter(p => !stagedGender || String(p.gender || '').toLowerCase() === stagedGender.toLowerCase());
                  const cols = Array.from(new Set([
                    ...gCats.flatMap(c => parseList(c.collections)),
                    ...gProds.map(p => {
                      let attrs = p.custom_attributes || {};
                      if (typeof attrs === 'string') { try { attrs = JSON.parse(attrs); } catch { attrs = {}; } }
                      return attrs.collection || p.collection;
                    })
                  ].map(x => (typeof x === 'string' ? x : x?.name || '').trim()).filter(Boolean)));
                  return (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">
                        {stagedGender ? `${stagedGender}'s Collections` : 'Collections'}
                      </p>
                      {cols.length === 0 ? (
                        <p className="text-xs text-gray-500 py-6 text-center">No collections found.</p>
                      ) : cols.map((col) => {
                        const isSel = stagedCollection.toLowerCase() === col.toLowerCase();
                        return (
                          <button key={col} type="button" onClick={() => setStagedCollection(isSel ? '' : col)}
                            className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold ${isSel ? 'border-[#012980] bg-blue-50/60 text-[#012980] font-bold' : 'border-gray-200 text-gray-700'}`}>
                            <span>{col}</span>
                            {isSel && <Check className="w-4 h-4 text-[#012980]" />}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* TYPES CONTENT (Filtered by stagedGender/Category) */}
                {activeFilterTab === 'types' && (() => {
                  const parseList = (v) => (Array.isArray(v) ? v : typeof v === 'string' ? (() => { try { return JSON.parse(v); } catch { return []; } })() : []);
                  const gCats = categories.filter(c => (!stagedGender || !c.gender || String(c.gender).toLowerCase() === stagedGender.toLowerCase()) && (stagedCat === 'all' || c.id.toString() === stagedCat));
                  const gProds = products.filter(p => !stagedGender || String(p.gender || '').toLowerCase() === stagedGender.toLowerCase());
                  const types = Array.from(new Set([
                    ...gCats.flatMap(c => parseList(c.types)),
                    ...gProds.map(p => p.model)
                  ].map(x => (typeof x === 'string' ? x : x?.name || '').trim()).filter(Boolean)));
                  return (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Type / Style</p>
                      {types.length === 0 ? (
                        <p className="text-xs text-gray-500 py-6 text-center">No types found.</p>
                      ) : types.map((t) => {
                        const isSel = stagedType.toLowerCase() === t.toLowerCase();
                        return (
                          <button key={t} type="button" onClick={() => setStagedType(isSel ? '' : t)}
                            className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold ${isSel ? 'border-[#012980] bg-blue-50/60 text-[#012980] font-bold' : 'border-gray-200 text-gray-700'}`}>
                            <span>{t}</span>
                            {isSel && <Check className="w-4 h-4 text-[#012980]" />}
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* SUBCATEGORIES CONTENT */}
                {activeFilterTab === 'subcategories' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        {stagedCategoryObj ? `${stagedCategoryObj.name} Subcategories` : 'Subcategories'}
                      </p>
                      {stagedSub && (
                        <button
                          type="button"
                          onClick={() => setStagedSub('')}
                          className="text-[11px] text-[#fe6603] font-bold hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    {stagedSubcategories.length === 0 ? (
                      <div className="py-8 text-center px-2">
                        <p className="text-xs text-gray-500 font-medium leading-relaxed">
                          {stagedCat === 'all' ? 'Select a specific category on the left to see its subcategories.' : 'No subcategories found for this category.'}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {stagedSubcategories.map((sub, idx) => {
                          const isSelected = stagedSub.trim().toLowerCase() === sub.trim().toLowerCase();
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setStagedSub(isSelected ? '' : sub)}
                              className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all ${isSelected
                                ? 'border-[#012980] bg-blue-50/60 text-[#012980] font-bold'
                                : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                              <span className="capitalize">{sub}</span>
                              <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${isSelected ? 'border-[#012980] bg-[#012980]' : 'border-gray-300 bg-white'
                                }`}>
                                {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* PRICE RANGE CONTENT */}
                {activeFilterTab === 'price' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Price Range</p>
                      {stagedPrice && (
                        <button
                          type="button"
                          onClick={() => setStagedPrice('')}
                          className="text-[11px] text-[#fe6603] font-bold hover:underline"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {PRICE_RANGES.map(opt => {
                        const isSelected = stagedPrice === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setStagedPrice(isSelected ? '' : opt.id)}
                            className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all ${isSelected
                              ? 'border-[#012980] bg-blue-50/60 text-[#012980] font-bold'
                              : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                              }`}
                          >
                            <span>{opt.label}</span>
                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${isSelected ? 'border-[#012980] bg-[#012980]' : 'border-gray-300 bg-white'
                              }`}>
                              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SORT CONTENT */}
                {activeFilterTab === 'sort' && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2">Sort Order</p>
                    <div className="space-y-1.5">
                      {SORT_OPTIONS.map(opt => {
                        const isSelected = stagedSort === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setStagedSort(opt.id)}
                            className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold transition-all ${isSelected
                              ? 'border-[#012980] bg-blue-50/60 text-[#012980] font-bold'
                              : 'border-gray-200 text-gray-700 hover:bg-gray-50'
                              }`}
                          >
                            <span>{opt.label}</span>
                            <div className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${isSelected ? 'border-[#012980] bg-[#012980]' : 'border-gray-300 bg-white'
                              }`}>
                              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              </div>

            </div>

            {/* Modal Bottom Actions */}
            <div className="p-3 border-t border-gray-200 bg-gray-50 flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleResetFilters}
                className="flex-1 py-2.5 px-3 border border-gray-300 text-gray-700 hover:bg-gray-100 font-bold text-xs rounded-xl bg-white transition-colors"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={handleApplyFilters}
                className="flex-[2] py-2.5 px-4 bg-[#012980] hover:bg-blue-900 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Apply Filters</span>
                {activeDraftFilterCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-white/20 text-white text-[10px] flex items-center justify-center font-extrabold">
                    {activeDraftFilterCount}
                  </span>
                )}
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}