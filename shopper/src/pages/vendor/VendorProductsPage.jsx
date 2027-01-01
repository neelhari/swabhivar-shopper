import React, { useState, useEffect } from 'react';
import { Search, Plus, PackageSearch, Edit2, Trash2, Clock, CheckCircle, XCircle, FileText, Archive, AlertCircle, Info } from 'lucide-react';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api";

const STATUS_CONFIG = {
  pending: { label: 'Pending Review', icon: Clock, cls: 'bg-amber-100 text-amber-700' },
  approved: { label: 'Live', icon: CheckCircle, cls: 'bg-green-100 text-green-700' },
  rejected: { label: 'Rejected', icon: XCircle, cls: 'bg-red-100 text-red-600' },
  draft: { label: 'Draft', icon: FileText, cls: 'bg-gray-100 text-gray-600' },
  archived: { label: 'Archived', icon: Archive, cls: 'bg-purple-100 text-purple-700 border-purple-200' },
};

export function VendorProductsPage() {
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [vendor, setVendor] = useState(null);
  const [subStats, setSubStats] = useState(null);
  const [activeTab, setActiveTab] = useState('active'); // 'active' | 'archived'
  const [activeCount, setActiveCount] = useState(0);
  const [archivedCount, setArchivedCount] = useState(0);
  const [stockDrafts, setStockDrafts] = useState({});
  const [selectedVariantDraft, setSelectedVariantDraft] = useState({});
  const [savingStockId, setSavingStockId] = useState(null);

  const getProductVariantRows = (product) => {
    let parsed = [];
    try { parsed = typeof product.sizes === 'string' ? JSON.parse(product.sizes) : (Array.isArray(product.sizes) ? product.sizes : []); } catch {}
    const rows = [];
    parsed.forEach((v) => {
      if (Array.isArray(v?.sizes)) {
        v.sizes.forEach((sz) => rows.push({
          key: `${v.color || 'Default'}|||${sz.size || 'Std'}`,
          color: v.color || 'Default',
          size: sz.size || 'Std',
          label: `${v.color || 'Default'} (${sz.size || 'Std'})`,
          stock: Number(sz.stock ?? 0),
        }));
      } else if (v?.size) {
        rows.push({
          key: `|||${v.size}`,
          color: '',
          size: v.size,
          label: v.size,
          stock: Number(v.stock ?? 0),
        });
      }
    });
    return rows;
  };

  const handleQuickStockUpdate = async (product) => {
    const vRows = getProductVariantRows(product);
    const activeKey = selectedVariantDraft[product.id] || vRows[0]?.key || '';
    const activeRow = vRows.find((r) => r.key === activeKey);
    const draftKey = activeRow ? `${product.id}_${activeKey}` : String(product.id);
    const raw = stockDrafts[draftKey];
    const nextStock = Number(raw !== undefined ? raw : (activeRow ? activeRow.stock : (product.stock ?? 0)));
    if (isNaN(nextStock) || nextStock < 0) {
      toast.error('Please enter a valid stock count');
      return;
    }
    setSavingStockId(product.id);
    try {
      const token = localStorage.getItem('vendor_token');
      const res = await fetch(`${BACKEND_URL}/vendor/products/${product.id}/stock`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          stock: nextStock,
          ...(activeRow ? { color: activeRow.color, size: activeRow.size } : {}),
        })
      });
      const data = await res.json();
      if (res.ok) {
        toast.success('Stock updated directly without re-approval!');
        setProducts(prev => prev.map(p => p.id === product.id ? {
          ...p,
          stock: data.product?.stock ?? nextStock,
          sizes: data.product?.sizes ?? p.sizes,
        } : p));
      } else {
        toast.error(data.error || 'Failed to update stock');
      }
    } catch {
      toast.error('Network error updating stock');
    } finally {
      setSavingStockId(null);
    }
  };

  const fetchProducts = async (tab = activeTab) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('vendor_token');
      const url = tab === 'archived'
        ? `${BACKEND_URL}/vendor/products?status=archived`
        : `${BACKEND_URL}/vendor/products`;
      const res = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setProducts(data.products || []);
        if (data.activeCount !== undefined) setActiveCount(data.activeCount);
        if (data.archivedCount !== undefined) setArchivedCount(data.archivedCount);
        if (data.subscriptionStats) setSubStats(data.subscriptionStats);
      }
    } catch { toast.error('Failed to load products'); }
    finally { setLoading(false); }
  };

  const fetchProfile = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/vendorAuth/me`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('vendor_token')}` }
      });
      const data = await res.json();
      if (res.ok && data.vendor) setVendor(data.vendor);
    } catch { }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  useEffect(() => {
    fetchProducts(activeTab);
  }, [activeTab]);

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    try {
      const token = localStorage.getItem('vendor_token');
      const res = await fetch(`${BACKEND_URL}/vendor/products/${id}`, {
        method: 'DELETE', headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        toast.success('Product deleted');
        fetchProducts(activeTab);
      }
    } catch { toast.error('Failed to delete'); }
  };

  const filteredProducts = products.filter(p => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      (p.name && String(p.name).toLowerCase().includes(term)) ||
      (p.category && String(p.category).toLowerCase().includes(term))
    );
  });

  let canAddProduct = true;
  let limitMessage = '';

  if (subStats && !subStats.isUnlimited) {
    if (subStats.remaining <= 0) {
      canAddProduct = false;
      limitMessage = `Subscription limit of ${subStats.max} products reached.`;
    }
  } else if (vendor?.sub_features?.product_limit) {
    // Fallback if subStats not present for some reason
    const limit = parseInt(vendor.sub_features.product_limit, 10);
    if (!isNaN(limit) && products.length >= limit) {
      canAddProduct = false;
      limitMessage = `Subscription limit of ${limit} products reached.`;
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-4 border-gray-200 border-t-[#012980] rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">My Products</h1>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-2">
            <span className="text-xs font-bold text-gray-700 bg-white px-3 py-1 rounded-full border border-gray-200 shadow-sm">
              {activeTab === 'active' ? `${activeCount} Active` : `${archivedCount} Archived`}
            </span>
            {subStats && activeTab === 'active' && (
              <span className={`text-xs font-bold px-3 py-1 rounded-full border shadow-sm ${subStats.isUnlimited
                ? 'text-green-700 bg-green-50 border-green-200'
                : subStats.remaining === 0
                  ? 'text-red-700 bg-red-50 border-red-200'
                  : 'text-blue-700 bg-blue-50 border-blue-200'
                }`}>
                {subStats.isUnlimited ? 'Unlimited Plan' : `${subStats.remaining} Remaining in Plan`}
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-center w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search products..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-12 pr-4 py-2.5 sm:py-3 bg-white border border-gray-200 rounded-[16px] focus:outline-none focus:ring-2 focus:ring-[#012980]/50 focus:border-[#012980] w-full text-sm font-medium shadow-[0_4px_20px_rgb(0,0,0,0.03)] transition-all"
            />
          </div>
          {activeTab === 'active' && (
            <div className="flex flex-col items-end gap-1 w-full sm:w-auto">
              <button
                onClick={() => navigate('/vendor/products/new')}
                disabled={!canAddProduct}
                title={limitMessage}
                className="w-full sm:w-auto bg-gradient-to-r from-[#012980] to-[#ff7b23] text-white px-5 py-2.5 sm:py-3 rounded-[16px] text-sm font-bold hover:shadow-[0_8px_20px_rgba(254,102,3,0.3)] hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:transform-none disabled:hover:shadow-none"
              >
                <Plus className="w-5 h-5" /> Add Product
              </button>
              {!canAddProduct && <span className="text-xs text-red-500 font-bold px-2">{limitMessage}</span>}
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-gray-200 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('active')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${activeTab === 'active'
            ? 'bg-[#012980] text-white shadow-sm'
            : 'text-gray-600 hover:bg-gray-100'
            }`}
        >
          Active Products
          <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'active' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
            }`}>
            {activeCount}
          </span>
        </button>
        <button
          onClick={() => setActiveTab('archived')}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${activeTab === 'archived'
            ? 'bg-[#012980] text-white shadow-sm'
            : 'text-gray-600 hover:bg-gray-100'
            }`}
        >
          <Archive className="w-4 h-4" />
          Archived Products
          <span className={`text-xs px-2 py-0.5 rounded-full ${activeTab === 'archived' ? 'bg-white/20 text-white' : 'bg-gray-200 text-gray-700'
            }`}>
            {archivedCount}
          </span>
        </button>
      </div>

      {activeTab === 'archived' && (
        <div className="p-4 bg-purple-50 border border-purple-200 rounded-2xl flex items-start gap-3 text-sm text-purple-900">
          <Info className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Archived Category Products</p>
            <p className="text-purple-700 mt-0.5 text-xs sm:text-sm">
              These products belong to categories you removed or replaced. They are preserved for order records and invoices, but are automatically hidden from customer search and marketplace listings.
            </p>
          </div>
        </div>
      )}

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filteredProducts.map(product => {
          const status = product.status || 'draft';
          const StatusIcon = STATUS_CONFIG[status]?.icon || FileText;
          const displayPrice = product.price || 0;

          return (
            <div key={product.id} className="bg-white rounded-[24px] shadow-[0_4px_20px_rgb(0,0,0,0.03)] border border-gray-100 overflow-hidden hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 group flex flex-col h-full">
              {/* Image */}
              <div className="aspect-[4/3] bg-gray-50/50 relative overflow-hidden">
                {product.image_url ? (
                  <img src={product.image_url} alt={product.name} className="w-full h-full object-contain p-4 group-hover:scale-110 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-300 bg-gray-100/50">
                    <PackageSearch className="w-12 h-12" />
                  </div>
                )}
                {/* Category badge */}
                <div className="absolute top-4 left-4">
                  <span className="bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-xl text-[10px] font-bold text-gray-700 shadow-sm border border-gray-100/50 uppercase tracking-wider">
                    {product.category || 'No Category'}
                  </span>
                </div>
                {/* Status badge */}
                <div className="absolute top-4 right-4">
                  <span className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider shadow-sm border border-white/50 backdrop-blur-md ${STATUS_CONFIG[status]?.cls || 'bg-white/90 text-gray-600'}`}>
                    <StatusIcon className="w-3.5 h-3.5" />
                    {STATUS_CONFIG[status]?.label || status}
                  </span>
                </div>
              </div>

              {/* Info */}
              <div className="p-5 flex-1 flex flex-col gap-2">
                <h3 className="font-bold text-gray-900 text-base leading-snug line-clamp-2">{product.name}</h3>
                {product.brand && <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{product.brand}</p>}
                <div className="flex items-end justify-between mt-auto pt-4">
                  <p className="text-xl font-extrabold text-[#012980] tracking-tight">₹{displayPrice}</p>
                  {product.stock != null && (
                    <span className="text-xs font-bold text-gray-400 bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">Total: {product.stock}</span>
                  )}
                </div>
                {(() => {
                  let parsed = [];
                  try { parsed = typeof product.sizes === 'string' ? JSON.parse(product.sizes) : (Array.isArray(product.sizes) ? product.sizes : []); } catch { }
                  const breakdown = [];
                  parsed.forEach((v) => {
                    if (Array.isArray(v?.sizes)) {
                      v.sizes.forEach((sz) => breakdown.push(`${v.color || 'Default'} (${sz.size || 'Std'}) – ${sz.stock ?? 0}`));
                    } else if (v?.size) {
                      breakdown.push(`${v.size} – ${v.stock ?? 0}`);
                    }
                  });
                  return breakdown.length > 0 ? (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {breakdown.map((lbl, idx) => (
                        <span key={idx} className="text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200/70 px-2 py-0.5 rounded-md">
                          {lbl}
                        </span>
                      ))}
                    </div>
                  ) : null;
                })()}
              </div>

              {/* Quick Stock Update (per Color & Size, no re-approval required) */}
              {status !== 'archived' && (() => {
                const vRows = getProductVariantRows(product);
                const activeKey = selectedVariantDraft[product.id] || vRows[0]?.key || '';
                const activeRow = vRows.find((r) => r.key === activeKey);
                const draftKey = activeRow ? `${product.id}_${activeKey}` : String(product.id);
                const currentVal = stockDrafts[draftKey] !== undefined
                  ? stockDrafts[draftKey]
                  : (activeRow ? activeRow.stock : (product.stock ?? 0));

                return (
                  <div className="px-4 py-2.5 bg-blue-50/40 border-t border-gray-100 space-y-2">
                    {vRows.length > 0 && (
                      <select
                        value={activeKey}
                        onChange={(e) => setSelectedVariantDraft(prev => ({ ...prev, [product.id]: e.target.value }))}
                        className="w-full px-2.5 py-1.5 text-xs font-bold text-gray-800 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#012980]"
                      >
                        {vRows.map((r) => (
                          <option key={r.key} value={r.key}>{r.label} — Current: {r.stock}</option>
                        ))}
                      </select>
                    )}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-gray-600 shrink-0">Stock:</span>
                      <input
                        type="number"
                        min="0"
                        value={currentVal}
                        onChange={(e) => setStockDrafts(prev => ({ ...prev, [draftKey]: e.target.value }))}
                        className="w-20 px-2 py-1 text-xs font-bold text-gray-900 bg-white border border-gray-200 rounded-lg focus:outline-none focus:border-[#012980]"
                      />
                      <button
                        type="button"
                        onClick={() => handleQuickStockUpdate(product)}
                        disabled={savingStockId === product.id}
                        className="ml-auto px-3 py-1 bg-[#012980] hover:bg-blue-900 text-white text-[11px] font-bold rounded-lg transition-colors disabled:opacity-50"
                      >
                        {savingStockId === product.id ? 'Saving...' : 'Update Stock'}
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Actions */}
              <div className="px-5 py-4 bg-gray-50/50 border-t border-gray-100 flex gap-3">
                {status === 'archived' ? (
                  <span className="w-full text-center py-2.5 text-xs font-bold text-purple-700 bg-purple-50 rounded-[12px] border border-purple-200 flex items-center justify-center gap-1.5">
                    <Archive className="w-3.5 h-3.5" /> Archived (Category Removed)
                  </span>
                ) : (
                  <>
                    <button
                      onClick={() => navigate(`/vendor/products/${product.id}/edit`)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-gray-700 bg-white border border-gray-200 rounded-[12px] hover:bg-gray-50 hover:border-gray-300 hover:text-[#012980] transition-all"
                    >
                      <Edit2 className="w-4 h-4" /> Edit
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-red-500 bg-white border border-red-100 rounded-[12px] hover:bg-red-500 hover:text-white transition-all shadow-sm"
                    >
                      <Trash2 className="w-4 h-4" /> Delete
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <PackageSearch className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">
            {searchTerm ? 'No products match your search' : 'No products yet'}
          </h2>
          <p className="text-gray-500 mb-6">
            {searchTerm ? 'Try a different search term.' : 'Start selling by adding your first product!'}
          </p>
          {!searchTerm && canAddProduct && (
            <button onClick={() => navigate('/vendor/products/new')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#012980] text-white font-semibold rounded-xl hover:bg-[#e55c02] transition-colors">
              <Plus className="w-4 h-4" /> Add Your First Product
            </button>
          )}
        </div>
      )}
    </div>
  );
}
