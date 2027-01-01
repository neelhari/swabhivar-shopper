import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Header } from '../components/Header';
import { ProductCard } from '../components/ProductCard';
import { VendorCartoonAvatar } from '../components/VendorCartoonAvatar';
import { useStoreData } from '../store/useStoreData';
import { matchesGender } from '../utils/genderFilter';
import { registerModal } from '../utils/backNavigation';
import { MapPin, Star, Search, SlidersHorizontal, X, Check } from 'lucide-react';

const STORE_PRICE_RANGES = [
  { id: 'under_500', label: 'Under ₹500' },
  { id: '500_1000', label: '₹500 - ₹1,000' },
  { id: '1000_2000', label: '₹1,000 - ₹2,000' },
  { id: '2000_5000', label: '₹2,000 - ₹5,000' },
  { id: 'above_5000', label: 'Above ₹5,000' },
];

const STORE_SORT_OPTIONS = [
  { id: 'featured', label: 'Featured / Recommended' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
];

export function StorePage() {
  const { storeId } = useParams();
  const navigate = useNavigate();
  const { products, vendors, categories, loading } = useStoreData();
  
  const storeIdNum = parseInt(storeId);
  const vendor = vendors?.find(v => v.id === storeIdNum);
  const storeProducts = useMemo(() => products.filter(p => p.vendor_id === storeIdNum), [products, storeIdNum]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGender, setSelectedGender] = useState('');
  const [selectedCat, setSelectedCat] = useState('');
  const [selectedSub, setSelectedSub] = useState('');
  const [selectedCollection, setSelectedCollection] = useState('');
  const [selectedType, setSelectedType] = useState('');
  const [selectedPrice, setSelectedPrice] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  const [showFilters, setShowFilters] = useState(false);
  const [activeTab, setActiveTab] = useState('gender');
  const [stagedGender, setStagedGender] = useState('');
  const [stagedCat, setStagedCat] = useState('');
  const [stagedSub, setStagedSub] = useState('');
  const [stagedCollection, setStagedCollection] = useState('');
  const [stagedType, setStagedType] = useState('');
  const [stagedPrice, setStagedPrice] = useState('');
  const [stagedSort, setStagedSort] = useState('featured');

  useEffect(() => {
    if (showFilters) {
      document.body.style.overflow = 'hidden';
      const unregister = registerModal(() => setShowFilters(false));
      return () => {
        document.body.style.overflow = 'unset';
        unregister();
      };
    }
    document.body.style.overflow = 'unset';
  }, [showFilters]);

  const openFilters = () => {
    setStagedGender(selectedGender);
    setStagedCat(selectedCat);
    setStagedSub(selectedSub);
    setStagedCollection(selectedCollection);
    setStagedType(selectedType);
    setStagedPrice(selectedPrice);
    setStagedSort(sortBy);
    setActiveTab('gender');
    setShowFilters(true);
  };

  const applyFilters = () => {
    setSelectedGender(stagedGender);
    setSelectedCat(stagedCat);
    setSelectedSub(stagedSub);
    setSelectedCollection(stagedCollection);
    setSelectedType(stagedType);
    setSelectedPrice(stagedPrice);
    setSortBy(stagedSort);
    setShowFilters(false);
  };

  const clearAllFilters = () => {
    setStagedGender('');
    setStagedCat('');
    setStagedSub('');
    setStagedCollection('');
    setStagedType('');
    setStagedPrice('');
    setStagedSort('featured');
    setSelectedGender('');
    setSelectedCat('');
    setSelectedSub('');
    setSelectedCollection('');
    setSelectedType('');
    setSelectedPrice('');
    setSortBy('featured');
    setSearchQuery('');
    setShowFilters(false);
  };

  const getProductPrice = (p) => {
    let price = p.price || 0;
    try {
      let parsedSizes = typeof p.sizes === 'string' ? JSON.parse(p.sizes) : p.sizes;
      if (Array.isArray(parsedSizes) && parsedSizes.length > 0) {
        if (Array.isArray(parsedSizes[0].sizes) && parsedSizes[0].sizes.length > 0) {
          price = parsedSizes[0].sizes[0].price || price;
        } else if (parsedSizes[0].price) {
          price = parsedSizes[0].price || price;
        }
      }
    } catch (_) {}
    return Number(price);
  };

  const filterOptions = useMemo(() => {
    const gFiltered = stagedGender ? storeProducts.filter(p => matchesGender(p, stagedGender)) : storeProducts;
    const catSet = new Set();
    const subSet = new Set();
    const colSet = new Set();
    const typeSet = new Set();

    gFiltered.forEach(p => {
      if (p.category) catSet.add(String(p.category).trim());
      let attrs = p.custom_attributes || {};
      if (typeof attrs === 'string') { try { attrs = JSON.parse(attrs); } catch { attrs = {}; } }
      if (p.subcategory) subSet.add(String(p.subcategory).trim());
      if (attrs.fabric) subSet.add(String(attrs.fabric).trim());
      if (attrs.collection || p.collection) colSet.add(String(attrs.collection || p.collection).trim());
      if (p.model || attrs.type) typeSet.add(String(p.model || attrs.type).trim());
    });

    (categories || []).forEach(c => {
      if (stagedGender && c.gender && c.gender !== 'Any' && String(c.gender).toLowerCase() !== stagedGender.toLowerCase()) return;
      if (catSet.size === 0 && c.name) catSet.add(c.name);
    });

    return {
      categories: Array.from(catSet).filter(Boolean),
      subcategories: Array.from(subSet).filter(Boolean),
      collections: Array.from(colSet).filter(Boolean),
      types: Array.from(typeSet).filter(Boolean),
    };
  }, [storeProducts, categories, stagedGender]);

  const filteredProducts = useMemo(() => {
    let list = storeProducts.filter(p => {
      if (searchQuery) {
        const q = searchQuery.trim().toLowerCase();
        const attrsStr = typeof p.custom_attributes === 'string' ? p.custom_attributes.toLowerCase() : JSON.stringify(p.custom_attributes || {}).toLowerCase();
        const matchSearch =
          (p.name && p.name.toLowerCase().includes(q)) ||
          (p.category && p.category.toLowerCase().includes(q)) ||
          (p.subcategory && p.subcategory.toLowerCase().includes(q)) ||
          (p.model && p.model.toLowerCase().includes(q)) ||
          attrsStr.includes(q);
        if (!matchSearch) return false;
      }
      if (selectedGender && !matchesGender(p, selectedGender)) return false;
      if (selectedCat && String(p.category || '').trim().toLowerCase() !== selectedCat.trim().toLowerCase()) return false;

      let attrs = p.custom_attributes || {};
      if (typeof attrs === 'string') { try { attrs = JSON.parse(attrs); } catch { attrs = {}; } }

      if (selectedSub) {
        const subQ = selectedSub.trim().toLowerCase();
        const pSub = String(p.subcategory || attrs.fabric || '').trim().toLowerCase();
        if (pSub !== subQ && !pSub.includes(subQ)) return false;
      }
      if (selectedCollection) {
        const colQ = selectedCollection.trim().toLowerCase();
        const pCol = String(attrs.collection || p.collection || '').trim().toLowerCase();
        if (pCol !== colQ && !pCol.includes(colQ)) return false;
      }
      if (selectedType) {
        const typeQ = selectedType.trim().toLowerCase();
        const pType = String(p.model || attrs.type || '').trim().toLowerCase();
        if (pType !== typeQ && !pType.includes(typeQ)) return false;
      }
      if (selectedPrice) {
        const price = getProductPrice(p);
        if (selectedPrice === 'under_500' && !(price < 500)) return false;
        if (selectedPrice === '500_1000' && !(price >= 500 && price <= 1000)) return false;
        if (selectedPrice === '1000_2000' && !(price >= 1000 && price <= 2000)) return false;
        if (selectedPrice === '2000_5000' && !(price > 2000 && price <= 5000)) return false;
        if (selectedPrice === 'above_5000' && !(price > 5000)) return false;
      }
      return true;
    });

    if (sortBy === 'price_asc') return [...list].sort((a, b) => getProductPrice(a) - getProductPrice(b));
    if (sortBy === 'price_desc') return [...list].sort((a, b) => getProductPrice(b) - getProductPrice(a));
    return list;
  }, [storeProducts, searchQuery, selectedGender, selectedCat, selectedSub, selectedCollection, selectedType, selectedPrice, sortBy]);

  const activeFilterCount = [selectedGender, selectedCat, selectedSub, selectedCollection, selectedType, selectedPrice, sortBy !== 'featured' ? sortBy : ''].filter(Boolean).length;

  const storeInfo = {
    name: vendor?.business_name || vendor?.store_name || vendor?.name || 'Store Not Found',
    rating: 4.8, // Mock rating for now
    reviews: 124,
    address: vendor?.address || 'Address not available',
    timing: '10:00 AM - 9:00 PM (Open Now)', // Mock timing
    phone: vendor?.phone || 'Phone not available',
    coverImage: vendor?.store_image || 'https://images.unsplash.com/photo-1441984904996-e0b6ba687e04?w=800&q=80',
    logo: 'https://images.unsplash.com/photo-1542204165-65bf26472b9b?w=200&q=80'
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f9f9f9]">
        <div className="w-8 h-8 border-4 border-brand-navy/20 border-t-brand-navy rounded-full animate-spin" />
      </div>
    );
  }

  if (!loading && !vendor) {
    return (
      <div className="min-h-screen bg-[#f9f9f9] pb-20">
        <Header title="Store Not Found" showShare={false} />
        <div className="flex flex-col items-center justify-center pt-32 px-4 text-center">
          <p className="text-gray-500 font-medium">The store you are looking for does not exist.</p>
          <button onClick={() => navigate('/')} className="mt-6 px-6 py-2 bg-brand-orange text-white font-semibold rounded-xl">Go Home</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9f9f9] pb-20">
      <Header title={storeInfo.name} showShare={true} />
      
      {/* Store Hero Banner */}
      <div className="relative bg-white shadow-sm border-b border-gray-100 z-10 -mt-1 rounded-b-3xl overflow-hidden pb-6">
        <div className="h-40 md:h-64 w-full relative">
          <img 
            src={storeInfo.coverImage} 
            alt={storeInfo.name} 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"></div>
          
          <div className="absolute bottom-0 left-0 w-full p-4 md:p-8 flex items-end gap-4">
            <VendorCartoonAvatar index={storeIdNum} size="lg" />
            <div className="text-white pb-1 flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="bg-brand-navy text-white text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Premium Vendor</span>
                <div className="flex items-center gap-1 bg-white/20 backdrop-blur-sm px-2 py-0.5 rounded-full">
                  <Star className="w-3 h-3 text-yellow-400 fill-yellow-400" />
                  <span className="text-xs font-bold">{storeInfo.rating}</span>
                </div>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold font-serif leading-tight">{storeInfo.name}</h1>
            </div>
          </div>
        </div>
        
        {/* Store Details Box */}
        <div className="max-w-7xl mx-auto px-4 mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="flex items-center gap-3 bg-gray-50 px-4 py-3 rounded-2xl border border-gray-100">
            <div className="w-8 h-8 rounded-full bg-[#0b162c]/10 flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4 text-[#0b162c]" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wide">Location</p>
              <p className="text-sm font-semibold text-gray-900 truncate">{storeInfo.address}</p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Store Products */}
      <div className="max-w-7xl mx-auto px-4 mt-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <h2 className="text-xl md:text-2xl font-bold text-[#0b162c] font-serif flex items-center gap-2">
            <span className="w-1.5 h-6 bg-brand-navy rounded-full inline-block shadow-sm"></span>
            Products from {storeInfo.name.split(' ')[0]} ({filteredProducts.length})
          </h2>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in store..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-brand-navy"
              />
            </div>
            <button
              type="button"
              onClick={openFilters}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-[#012980] shadow-sm hover:border-[#012980] transition shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="bg-[#012980] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Quick Gender Pills */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          {['', 'Women', 'Men'].map((g) => (
            <button
              key={g || 'all'}
              type="button"
              onClick={() => setSelectedGender(g)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
                selectedGender === g
                  ? 'bg-[#012980] text-white border-[#012980]'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
              }`}
            >
              {g || 'All Genders'}
            </button>
          ))}
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="px-3 py-1.5 rounded-full text-xs font-bold text-red-600 bg-red-50 border border-red-200 hover:bg-red-100 transition"
            >
              Clear All
            </button>
          )}
        </div>
        
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-3xl border border-gray-100 shadow-sm">
            <p className="text-gray-800 font-bold text-lg">No matching products found</p>
            <p className="text-gray-500 text-sm mt-1">Try adjusting your filters or search query.</p>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-4 px-5 py-2 bg-[#012980] text-white text-xs font-bold rounded-full"
              >
                Reset Filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Customer-style Filters Drawer */}
      {showFilters && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end md:items-center justify-center">
          <div className="bg-white w-full md:max-w-2xl md:rounded-3xl rounded-t-3xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-[#012980]" />
                <h3 className="font-extrabold text-gray-900 text-base">Store Filters</h3>
              </div>
              <button type="button" onClick={() => setShowFilters(false)} className="p-1.5 rounded-full hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex flex-1 min-h-0 overflow-hidden">
              <div className="w-36 sm:w-44 bg-gray-50 border-r border-gray-100 overflow-y-auto">
                {[
                  { id: 'gender', label: 'Gender', active: Boolean(stagedGender) },
                  { id: 'categories', label: 'Categories', active: Boolean(stagedCat) },
                  { id: 'subcategories', label: 'Subcategories', active: Boolean(stagedSub) },
                  { id: 'collections', label: 'Collections', active: Boolean(stagedCollection) },
                  { id: 'types', label: 'Type / Style', active: Boolean(stagedType) },
                  { id: 'price', label: 'Price Range', active: Boolean(stagedPrice) },
                  { id: 'sort', label: 'Sort By', active: stagedSort !== 'featured' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`w-full text-left px-4 py-3.5 text-xs font-bold flex items-center justify-between border-l-4 transition ${
                      activeTab === tab.id
                        ? 'bg-white text-[#012980] border-[#012980]'
                        : 'text-gray-600 border-transparent hover:bg-gray-100/70'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.active && <span className="w-2 h-2 rounded-full bg-[#012980]" />}
                  </button>
                ))}
              </div>

              <div className="flex-1 p-4 overflow-y-auto space-y-2">
                {activeTab === 'gender' && ['All Genders', 'Women', 'Men'].map((g) => {
                  const val = g === 'All Genders' ? '' : g;
                  const checked = stagedGender === val;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setStagedGender(val)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-semibold ${
                        checked ? 'border-[#012980] bg-blue-50/50 text-[#012980]' : 'border-gray-200 text-gray-700'
                      }`}
                    >
                      <span>{g}</span>
                      {checked && <Check className="w-4 h-4" />}
                    </button>
                  );
                })}

                {activeTab === 'categories' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setStagedCat('')}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-semibold ${
                        !stagedCat ? 'border-[#012980] bg-blue-50/50 text-[#012980]' : 'border-gray-200 text-gray-700'
                      }`}
                    >
                      <span>All Categories</span>
                      {!stagedCat && <Check className="w-4 h-4" />}
                    </button>
                    {filterOptions.categories.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setStagedCat(stagedCat === c ? '' : c)}
                        className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-semibold ${
                          stagedCat === c ? 'border-[#012980] bg-blue-50/50 text-[#012980]' : 'border-gray-200 text-gray-700'
                        }`}
                      >
                        <span>{c}</span>
                        {stagedCat === c && <Check className="w-4 h-4" />}
                      </button>
                    ))}
                  </>
                )}

                {activeTab === 'subcategories' && (
                  filterOptions.subcategories.length === 0 ? (
                    <p className="text-xs text-gray-400 py-6 text-center">No subcategories available for this selection.</p>
                  ) : filterOptions.subcategories.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setStagedSub(stagedSub === s ? '' : s)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-semibold ${
                        stagedSub === s ? 'border-[#012980] bg-blue-50/50 text-[#012980]' : 'border-gray-200 text-gray-700'
                      }`}
                    >
                      <span>{s}</span>
                      {stagedSub === s && <Check className="w-4 h-4" />}
                    </button>
                  ))
                )}

                {activeTab === 'collections' && (
                  filterOptions.collections.length === 0 ? (
                    <p className="text-xs text-gray-400 py-6 text-center">No collections available for this selection.</p>
                  ) : filterOptions.collections.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setStagedCollection(stagedCollection === c ? '' : c)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-semibold ${
                        stagedCollection === c ? 'border-[#012980] bg-blue-50/50 text-[#012980]' : 'border-gray-200 text-gray-700'
                      }`}
                    >
                      <span>{c}</span>
                      {stagedCollection === c && <Check className="w-4 h-4" />}
                    </button>
                  ))
                )}

                {activeTab === 'types' && (
                  filterOptions.types.length === 0 ? (
                    <p className="text-xs text-gray-400 py-6 text-center">No types/styles available for this selection.</p>
                  ) : filterOptions.types.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setStagedType(stagedType === t ? '' : t)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-semibold ${
                        stagedType === t ? 'border-[#012980] bg-blue-50/50 text-[#012980]' : 'border-gray-200 text-gray-700'
                      }`}
                    >
                      <span>{t}</span>
                      {stagedType === t && <Check className="w-4 h-4" />}
                    </button>
                  ))
                )}

                {activeTab === 'price' && STORE_PRICE_RANGES.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => setStagedPrice(stagedPrice === pr.id ? '' : pr.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-semibold ${
                      stagedPrice === pr.id ? 'border-[#012980] bg-blue-50/50 text-[#012980]' : 'border-gray-200 text-gray-700'
                    }`}
                  >
                    <span>{pr.label}</span>
                    {stagedPrice === pr.id && <Check className="w-4 h-4" />}
                  </button>
                ))}

                {activeTab === 'sort' && STORE_SORT_OPTIONS.map((so) => (
                  <button
                    key={so.id}
                    type="button"
                    onClick={() => setStagedSort(so.id)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm font-semibold ${
                      stagedSort === so.id ? 'border-[#012980] bg-blue-50/50 text-[#012980]' : 'border-gray-200 text-gray-700'
                    }`}
                  >
                    <span>{so.label}</span>
                    {stagedSort === so.id && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-gray-100 flex items-center gap-3 bg-white">
              <button
                type="button"
                onClick={clearAllFilters}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={applyFilters}
                className="flex-1 py-2.5 rounded-xl bg-[#012980] text-white text-sm font-bold hover:bg-blue-900"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
