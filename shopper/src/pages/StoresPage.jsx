import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Store, Search, MapPin, RefreshCw } from 'lucide-react';
import { Header } from '../components/Header';
import { VendorCartoonAvatar } from '../components/VendorCartoonAvatar';
import { useStoreData } from '../store/useStoreData';

export function StoresPage() {
  const { vendors, loading, error, fetchData } = useStoreData();
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get('q') || '');

  const filteredVendors = (vendors || []).filter((v) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return [v.business_name, v.store_name, v.name, v.city, v.district, v.state, v.address, v.pincode]
      .some((f) => f && String(f).toLowerCase().includes(q));
  });

  if (loading && (!vendors || vendors.length === 0)) {
    return (
      <div className="min-h-screen bg-[#f9f9f9] pb-20">
        <Header title="All Stores" showShare={false} />
        <div className="flex flex-col items-center justify-center min-h-[60vh]">
          <div className="w-8 h-8 border-4 border-brand-navy/20 border-t-brand-navy rounded-full animate-spin mb-3" />
          <p className="text-gray-500 text-sm font-medium">Loading stores...</p>
        </div>
      </div>
    );
  }

  if (error && (!vendors || vendors.length === 0)) {
    return (
      <div className="min-h-screen bg-[#f9f9f9] pb-20">
        <Header title="All Stores" showShare={false} />
        <div className="flex flex-col items-center justify-center min-h-[60vh] px-4 text-center">
          <Store className="w-12 h-12 text-gray-300 mb-3" />
          <p className="text-gray-800 font-bold mb-1 text-base font-serif">Unable to load stores</p>
          <p className="text-gray-500 text-xs mb-5 max-w-xs">{error}</p>
          <button
            onClick={() => fetchData(true)}
            className="inline-flex items-center gap-2 bg-brand-navy hover:bg-blue-900 text-white px-6 py-2.5 rounded-xl text-sm font-bold shadow-sm transition-all active:scale-95"
          >
            <RefreshCw className="w-4 h-4" />
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f9f9f9] pb-24">
      <Header title="All Stores" showShare={false} />

      <div className="max-w-[1280px] mx-auto px-4 pt-5">
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 font-serif mb-1">Shop by Store</h1>
          <p className="text-gray-500 text-sm">Browse verified boutiques and sellers directly</p>
        </div>

        <div className="relative mb-6 max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stores by name or city..."
            className="w-full bg-white border border-gray-200 rounded-full py-3 pl-11 pr-4 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-brand-navy focus:ring-1 focus:ring-brand-navy shadow-sm"
          />
        </div>

        {filteredVendors.length === 0 ? (
          <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center shadow-sm">
            <Store className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-800 font-bold text-base mb-1">No stores found</p>
            <p className="text-gray-500 text-sm">
              {query ? `No stores match "${query}". Try a different search.` : 'New stores are being onboarded. Please check back soon.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
            {filteredVendors.map((vendor, i) => (
              <Link
                key={vendor.id}
                to={`/store/${vendor.id}`}
                className="flex flex-col group bg-white rounded-3xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
              >
                <div className="w-full aspect-square relative overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 flex items-center justify-center">
                  {vendor.store_image ? (
                    <img
                      src={vendor.store_image}
                      alt={vendor.business_name || vendor.store_name || 'Vendor Shop'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <VendorCartoonAvatar index={vendor.id || i} size="lg" />
                  )}
                  <div className="absolute bottom-2 left-2 bg-black/60 backdrop-blur-md text-white text-[10px] font-medium px-2.5 py-1 rounded-full">
                    Verified
                  </div>
                </div>
                <div className="p-3.5">
                  <h4 className="font-bold text-gray-900 text-sm truncate">
                    {vendor.business_name || vendor.store_name || vendor.name || 'Vendor Shop'}
                  </h4>
                  <p className="mt-1 text-[11px] text-gray-500 truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {vendor.address || ['Kanchipuram, TN', 'Varanasi, UP', 'Jaipur, RJ', 'Surat, GJ'][i % 4]}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
