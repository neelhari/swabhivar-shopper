import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Share2, Heart, ShoppingCart, Star, MapPin, Zap, X, ChevronLeft, ChevronRight, Lock, RefreshCcw, ShieldCheck, Package, CheckCircle2, Truck, Tag, Layers, Sparkles, Store, FileText } from 'lucide-react';
import { Header } from '../components/Header';
import { ProductCard } from '../components/ProductCard';
import { useCartStore } from '../store/useCartStore';
import { useWishlistStore } from '../store/useWishlistStore';
import { useStoreData } from '../store/useStoreData';
import { useAuthStore } from '../store/useAuthStore';
import { registerModal, navigateBackSafe } from '../utils/backNavigation';
import { toast } from 'react-toastify';
import { motion, AnimatePresence } from 'framer-motion';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { products, categories = [], vendors = [], loading, fetchSingleProduct } = useStoreData();
  const product = products.find(p => p.id.toString() === id);
  const productVendor = product?.vendor_id ? vendors.find(v => String(v.id) === String(product.vendor_id)) : null;
  const { addToCart, items: cartItems } = useCartStore();
  const { toggleWishlist, items: wishlistItems } = useWishlistStore();
  const { token } = useAuthStore();

  useEffect(() => {
    if (id) {
      fetchSingleProduct(id);
    }
  }, [id]);

  const handleProductBack = () => {
    // If opened directly without local history, fallback to category or shop page
    const cat = categories.find(c => c.name?.toLowerCase() === product?.category?.toLowerCase());
    const fallbackPath = cat ? `/category/${cat.id}` : (product?.category ? `/category/all?search=${encodeURIComponent(product.category)}` : '/category/all');
    navigateBackSafe(navigate, fallbackPath);
  };

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [pincode, setPincode] = useState('');
  const [pincodeStatus, setPincodeStatus] = useState(null);
  const [checkingPincode, setCheckingPincode] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);

  const handleCheckPincode = async () => {
    const clean = (pincode || '').replace(/\D/g, '');
    if (!/^\d{6}$/.test(clean)) {
      setPincodeStatus({ ok: false, message: 'Please enter a valid 6-digit PIN code.' });
      return;
    }
    setCheckingPincode(true);
    setPincodeStatus(null);
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${clean}`);
      const data = await res.json();
      const post = data?.[0];
      if (post?.Status === 'Success' && post?.PostOffice?.length > 0) {
        const po = post.PostOffice[0];
        setPincodeStatus({
          ok: true,
          message: `Delivery available to ${po.District}, ${po.State} (${clean}) by ${deliveryDate}.`,
        });
      } else {
        setPincodeStatus({ ok: false, message: `PIN code ${clean} was not found. Please check and try again.` });
      }
    } catch {
      setPincodeStatus({
        ok: true,
        message: `Delivery available to PIN ${clean} by ${deliveryDate}.`,
      });
    } finally {
      setCheckingPincode(false);
    }
  };
  const [imgError, setImgError] = useState(false);

  // Close image zoom modal on back action
  useEffect(() => {
    if (!isImageModalOpen) return;
    return registerModal(() => setIsImageModalOpen(false));
  }, [isImageModalOpen]);

  const isWishlisted = product ? wishlistItems.includes(product.id) : false;
  const relatedProducts = product ? products.filter(p => p.category === product.category && p.id !== product.id).slice(0, 10) : [];

  let parsedSizes = [];
  try {
    if (typeof product?.sizes === 'string') parsedSizes = JSON.parse(product.sizes);
    else if (Array.isArray(product?.sizes)) parsedSizes = product.sizes;
  } catch (e) { }

  const isHierarchical = parsedSizes.length > 0 && Array.isArray(parsedSizes[0].sizes);
  const currentVariant = isHierarchical ? parsedSizes[selectedVariantIdx] : null;
  const currentSizesArray = isHierarchical ? currentVariant.sizes : parsedSizes;
  const selectedSizeObj = currentSizesArray && currentSizesArray.length > 0
    ? currentSizesArray[selectedSizeIdx]
    : { size: 'Standard', price: product?.price || 0 };

  const productImages = (currentVariant?.images?.length > 0)
    ? currentVariant.images
    : (product ? (product.images?.length > 0 ? product.images : (product.image_url ? [product.image_url] : [])) : []);

  const variantWithColor = {
    ...selectedSizeObj,
    color: parsedSizes[selectedVariantIdx]?.color || '',
    stock: (selectedSizeObj && selectedSizeObj.stock !== undefined && selectedSizeObj.stock !== null && selectedSizeObj.stock !== '')
      ? parseInt(selectedSizeObj.stock, 10)
      : (product?.stock !== null && product?.stock !== undefined ? parseInt(product.stock, 10) : 999),
  };
  const maxStock = variantWithColor.stock;
  const isOutOfStock = maxStock <= 0;

  useEffect(() => {
    setQuantity(1);
  }, [selectedVariantIdx, selectedSizeIdx, id]);
  const isAdded = cartItems?.some(item =>
    item.product.id === product?.id &&
    item.variant?.size === variantWithColor.size &&
    item.variant?.color === variantWithColor.color
  );

  const [mainImg, setMainImg] = useState(null);

  useEffect(() => {
    if (productImages.length > 0 && !productImages.includes(mainImg)) {
      setMainImg(productImages[0]);
      setImgError(false);
    }
  }, [productImages, selectedVariantIdx]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-brand-navy/20 border-t-brand-navy rounded-full animate-spin" />
          <p className="text-gray-500 text-sm font-medium">Loading product...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 gap-4">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center">
          <Package className="w-10 h-10 text-gray-400" />
        </div>
        <p className="text-lg font-bold text-gray-700">Product not found</p>
        <button onClick={() => navigate('/')} className="bg-[#0b162c] text-white px-6 py-3 rounded-2xl font-semibold hover:bg-[#1a2d52] transition-all shadow-md">
          Go Home
        </button>
      </div>
    );
  }

  const handleAddToCart = () => {
    if (isOutOfStock) {
      toast.error("This product is currently out of stock");
      return;
    }
    if (quantity > maxStock) {
      toast.error(`Only ${maxStock} unit(s) available in stock`);
      return;
    }
    if (!token) {
      toast.error("Please login to add items to your cart", { icon: "🔒" });
      navigate('/login');
      return;
    }
    const variantWithColor = { ...selectedSizeObj, color: parsedSizes[selectedVariantIdx]?.color || '' };
    addToCart(product, variantWithColor, quantity);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) {
      toast.error("This product is currently out of stock");
      return;
    }
    if (quantity > maxStock) {
      toast.error(`Only ${maxStock} unit(s) available in stock`);
      return;
    }
    if (!token) {
      toast.error("Please login to purchase items", { icon: "🔒" });
      navigate('/login');
      return;
    }
    const variantWithColor = { ...selectedSizeObj, color: parsedSizes[selectedVariantIdx]?.color || '' };
    addToCart(product, variantWithColor, quantity);
    navigate('/cart');
  };

  const handleShare = async (e) => {
    e.preventDefault(); e.stopPropagation();
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({ title: product.name, text: `Check out ${product.name} on SWABHIVAR!`, url }).catch(console.error);
    } else {
      navigator.clipboard.writeText(url);
    }
  };

  const currentPrice = Number(selectedSizeObj?.price ?? product?.price ?? 0);
  const originalPrice = Number(selectedSizeObj?.mrp ?? product?.mrp ?? currentPrice);
  const discountAmount = originalPrice > currentPrice ? (originalPrice - currentPrice) : 0;
  const discountPercent = selectedSizeObj?.discount_percent !== undefined
    ? Number(selectedSizeObj.discount_percent)
    : (product?.discount_percent !== undefined
      ? Number(product.discount_percent)
      : (originalPrice > currentPrice ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100) : 0));

  let customAttrs = {};
  try {
    customAttrs = typeof product.custom_attributes === 'string' ? JSON.parse(product.custom_attributes) : product.custom_attributes || {};
  } catch (e) { }

  const deliveryDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });

  // Prepare all available specs
  const allSpecs = {
    ...(product.brand && { Brand: product.brand }),
    ...(product.sku && { SKU: product.sku }),
    ...(product.gender && product.gender !== 'Any' && { Gender: product.gender }),
    ...(product.category && { Category: product.category }),
    ...(currentVariant?.color && { Color: currentVariant.color }),
    ...customAttrs
  };

  const hiddenKeys = ['seo_title', 'seo_keywords', 'meta_description', 'search_tags', 'delivery_cod', 'contact_number', 'whatsapp_number', 'vendor_email', 'refund_available', 'pickup_location', 'warehouse', 'available_cities', 'shop_name', 'shop_location'];

  const specGroups = [
    { title: "Basic Information", keys: ['Brand', 'SKU', 'Gender', 'Category', 'Color', 'product_code', 'condition', 'product_type'] },
    { title: "Physical Attributes", keys: ['weight', 'shipping_weight', 'length', 'width', 'height', 'material'] },
    { title: "Policies & Delivery", keys: ['warranty_period', 'return_policy', 'replacement_policy', 'shipping_charge', 'free_shipping', 'cod_available'] },
    { title: "Manufacturing Details", keys: ['manufacturer_name', 'country_of_origin', 'hsn_code', 'gst_number'] },
    { title: "Documents & Resources", keys: ['user_manual_url', 'brochure_url', 'certificate_urls'] }
  ];

  const groupedSpecs = specGroups.map(group => {
    const items = [];
    group.keys.forEach(k => {
      if (allSpecs[k]) {
        items.push({ k, v: allSpecs[k] });
        delete allSpecs[k];
      }
    });
    return { ...group, items };
  }).filter(g => g.items.length > 0);

  const remainingItems = Object.entries(allSpecs)
    .filter(([k, v]) => !hiddenKeys.includes(k) && v !== '' && v !== null && v !== undefined)
    .map(([k, v]) => ({ k, v }));

  if (remainingItems.length > 0) {
    groupedSpecs.push({ title: "Other Details", items: remainingItems });
  }
  const PLACEHOLDER = 'https://placehold.co/400x400/f5f5f5/999?text=No+Image';

  return (
    <div className="min-h-screen bg-[#f5f5f5] pb-40 md:pb-12">
      <div className="hidden md:block">
        <Header />
      </div>

      {/* ── MOBILE: Full-width image section ── */}
      <div className="md:hidden">
        {/* Image container */}
        <div className="relative w-full aspect-[3/4] bg-gray-100">
          {/* Back + actions */}
          <div className="absolute top-safe pt-4 left-0 right-0 z-20 flex items-center justify-between px-4">
            <button onClick={handleProductBack}
              className="w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm"
              aria-label="Back">
              <ChevronLeft className="w-6 h-6 text-gray-800" />
            </button>
            <div className="flex gap-3">
              <button onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
                className="w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm">
                <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-brand-navy text-brand-navy' : 'text-gray-800'}`} strokeWidth={isWishlisted ? 0 : 1.5} />
              </button>
              <button onClick={handleShare}
                className="w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center shadow-sm">
                <Share2 className="w-5 h-5 text-gray-800" strokeWidth={1.5} />
              </button>
            </div>
          </div>

          {/* Main image */}
          <div className="w-full h-full bg-gradient-to-b from-slate-50 via-white to-slate-100 flex items-center justify-center p-4" onClick={() => setIsImageModalOpen(true)}>
            <img
              src={imgError ? PLACEHOLDER : (mainImg || productImages[0] || PLACEHOLDER)}
              alt={product.name}
              onError={() => setImgError(true)}
              className="w-full h-full object-contain rounded-2xl drop-shadow-md"
            />
          </div>
        </div>

        {/* Mobile thumbnail row */}
        {productImages.length > 1 && (
          <div className="flex gap-2 px-4 py-3 bg-white border-b border-gray-100 overflow-x-auto hide-scrollbar">
            {productImages.map((img, i) => (
              <button key={i} onClick={() => { setMainImg(img); setImgError(false); }}
                className={`w-16 h-16 rounded-xl flex-shrink-0 overflow-hidden border-2 transition-all ${mainImg === img ? 'border-brand-navy' : 'border-transparent'}`}>
                <img src={img} alt={`thumb-${i}`} className="w-full h-full object-cover" onError={(e) => { e.target.src = PLACEHOLDER; }} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Desktop Top Breadcrumbs & Back */}
      <div className="hidden md:flex items-center gap-3 max-w-[1400px] mx-auto px-8 lg:px-12 pt-6 pb-2">
        <button
          onClick={handleProductBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-gray-50 text-gray-700 hover:text-gray-900 text-xs font-semibold rounded-full border border-gray-200 transition-colors shadow-xs"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back</span>
        </button>
        <span className="text-gray-300">/</span>
        <button
          onClick={() => navigate('/category/all')}
          className="text-xs text-gray-500 hover:text-brand-navy transition-colors font-medium"
        >
          Shop
        </button>
        {product?.category && (
          <>
            <span className="text-gray-300">/</span>
            <span className="text-xs text-gray-700 font-semibold">{product.category}</span>
          </>
        )}
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="max-w-[1400px] mx-auto md:px-8 lg:px-12 md:pt-4 md:pb-16 md:grid md:grid-cols-[45%_55%] md:gap-8 lg:gap-12">

        {/* ── DESKTOP LEFT: Images ── */}
        <div className="hidden md:block">
          <div className="sticky top-[100px] flex gap-3">
            {/* Thumbnails */}
            {productImages.length > 1 && (
              <div className="flex flex-col gap-2 w-[72px]">
                {productImages.map((img, i) => (
                  <button key={i} onClick={() => setMainImg(img)}
                    className={`w-16 h-16 rounded-xl border-2 p-1 flex-shrink-0 transition-all overflow-hidden ${mainImg === img ? 'border-brand-navy shadow-sm bg-blue-50' : 'border-gray-200 bg-white hover:border-brand-navy'}`}>
                    <img src={img} alt={`thumb-${i}`} className="w-full h-full object-cover rounded-lg"
                      onError={(e) => { e.target.src = PLACEHOLDER; }} />
                  </button>
                ))}
              </div>
            )}
            {/* Main */}
            <div className="flex-1 relative bg-gradient-to-br from-slate-50 via-white to-blue-50/30 rounded-3xl overflow-hidden border border-gray-200/80 shadow-[0_12px_40px_rgba(1,41,128,0.08)] aspect-square flex items-center justify-center cursor-zoom-in group p-6"
              onClick={() => setIsImageModalOpen(true)}>
              <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
                <button onClick={(e) => { e.stopPropagation(); toggleWishlist(product.id); }}
                  className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-gray-200 hover:scale-110 hover:border-red-400 transition-all shadow-sm">
                  <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-500'}`} strokeWidth={isWishlisted ? 0 : 1.5} />
                </button>
                <button onClick={handleShare}
                  className="w-10 h-10 bg-white rounded-full flex items-center justify-center border border-gray-200 hover:scale-110 hover:border-brand-navy transition-all shadow-sm">
                  <Share2 className="w-5 h-5 text-gray-500" strokeWidth={1.5} />
                </button>
              </div>
              {discountPercent > 0 && (
                <div className="absolute top-4 left-4 bg-green-500 text-white text-xs font-bold px-2.5 py-1 rounded-full shadow z-10">
                  {discountPercent}% OFF
                </div>
              )}
              <img src={mainImg || productImages[0] || PLACEHOLDER} alt={product.name}
                className="w-5/6 h-5/6 object-contain group-hover:scale-105 transition-transform duration-500"
                onError={(e) => { e.target.src = PLACEHOLDER; }} />
            </div>
          </div>

          {/* Desktop action buttons */}
          <div className="flex gap-3 mt-5">
            <button
              onClick={isAdded ? () => navigate('/cart') : handleAddToCart}
              disabled={isOutOfStock}
              className={`flex-1 border-2 font-bold py-4 rounded-2xl text-[15px] flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95 ${isOutOfStock
                ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
                : isAdded
                  ? 'border-green-600 bg-green-50 text-green-700 hover:bg-green-100'
                  : 'border-brand-navy text-brand-navy hover:bg-blue-50'
                }`}
            >
              {isOutOfStock ? (
                'Out of Stock'
              ) : isAdded ? (
                <>
                  <CheckCircle2 className="w-5 h-5" /> Added to Cart
                </>
              ) : (
                <>
                  <ShoppingCart className="w-5 h-5" /> Add to Cart
                </>
              )}
            </button>
            <button
              onClick={handleBuyNow}
              disabled={isOutOfStock}
              className={`flex-[1.4] font-bold py-4 rounded-2xl text-[15px] flex items-center justify-center gap-2 shadow-md transition-all active:scale-95 ${isOutOfStock
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : 'bg-gradient-to-r from-brand-navy to-yellow-400 text-white hover:shadow-[0_8px_25px_rgba(254,102,3,0.4)] hover:-translate-y-0.5'
                }`}
            >
              <Zap className="w-5 h-5 fill-white" /> Buy Now
            </button>
          </div>
        </div>

        {/* ── RIGHT / MOBILE BOTTOM: Product Info ── */}
        <div className="bg-white md:rounded-3xl md:shadow-md md:border md:border-gray-100 px-4 py-5 md:p-8 mt-0 md:mt-0">

          {/* Category tag */}
          {product.category && (
            <div className="text-gray-500 text-[11px] font-semibold mb-1 uppercase tracking-wide">
              {product.category}
            </div>
          )}

          {/* Title */}
          <h1 className="text-[22px] md:text-3xl font-bold text-gray-900 leading-snug tracking-tight mb-2" style={{ fontFamily: 'Georgia, serif' }}>
            {product.name}
          </h1>

          {/* Vendor Remarks (plain text only, no "Remarks" label) */}
          {(() => {
            const pAttrs = typeof product.custom_attributes === 'string'
              ? (() => { try { return JSON.parse(product.custom_attributes); } catch { return {}; } })()
              : (product.custom_attributes || {});
            return pAttrs.remarks ? (
              <p className="text-xs sm:text-sm font-semibold text-gray-600 mb-2">{pAttrs.remarks}</p>
            ) : null;
          })()}

          {/* Ratings */}
          <div className="flex items-center gap-1.5 mb-3">
            <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
            <span className="text-gray-900 font-bold text-[13px]">4.7</span>
            <span className="text-gray-500 text-[13px]">(214 reviews)</span>
          </div>

          {/* Price & Stock */}
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-gray-900">₹{currentPrice.toLocaleString('en-IN')}</span>
              {originalPrice > currentPrice && discountPercent > 0 && (
                <>
                  <span className="text-sm text-gray-400 line-through">₹{originalPrice.toLocaleString('en-IN')}</span>
                  <span className="text-[10px] font-bold text-white bg-rose-600 px-2 py-0.5 rounded-md ml-1">{discountPercent}% OFF</span>
                </>
              )}
            </div>
            <div>
              {isOutOfStock ? (
                <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-2.5 py-1 rounded-full">
                  Out of Stock {currentVariant?.color || selectedSizeObj?.size ? `(${[currentVariant?.color, selectedSizeObj?.size].filter(Boolean).join(' • ')})` : ''}
                </span>
              ) : maxStock <= 5 ? (
                <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                  Only {maxStock} left {[currentVariant?.color, selectedSizeObj?.size].filter(Boolean).length > 0 ? `(${[currentVariant?.color, selectedSizeObj?.size].filter(Boolean).join(' • ')})` : 'in stock'}
                </span>
              ) : (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                  In Stock: {maxStock} {[currentVariant?.color, selectedSizeObj?.size].filter(Boolean).length > 0 ? `(${[currentVariant?.color, selectedSizeObj?.size].filter(Boolean).join(' • ')})` : 'available'}
                </span>
              )}
            </div>
          </div>

          {originalPrice > currentPrice && (
            <div className="mb-5 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs font-bold text-emerald-800">
              <Tag className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>You Save ₹{(originalPrice - currentPrice).toLocaleString('en-IN')} ({discountPercent}%)</span>
            </div>
          )}

          {/* No-Return Sensitive Item Notice */}
          {(product.is_returnable === false ||
            product.is_returnable === 0 ||
            Number(product.return_days) === 0 ||
            String(product.return_policy || '').toLowerCase().includes('no return')) && (
              <div className="mb-4 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 text-xs font-semibold text-rose-800">
                <RefreshCcw className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>This product is a sensitive item and does not have any return option.</span>
              </div>
            )}

          {/* 4 Trust Badges */}
          <div className="grid grid-cols-4 gap-2 mb-5 pb-5 border-b border-gray-100">
            {[
              { icon: <Truck className="w-4 h-4 text-[#012980]" />, label: product.free_shipping ? 'Free Delivery' : 'Fast Delivery' },
              { icon: <RefreshCcw className="w-4 h-4 text-amber-600" />, label: product.return_policy || 'Easy Returns' },
              { icon: <ShieldCheck className="w-4 h-4 text-blue-600" />, label: 'Secure Payments' },
              { icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />, label: 'Authentic Quality' },
            ].map(b => (
              <div key={b.label} className="flex flex-col items-center gap-1 bg-gray-50 rounded-xl p-2 text-center border border-gray-100">
                {b.icon}
                <span className="text-[10px] font-semibold text-gray-700 leading-tight line-clamp-2">{b.label}</span>
              </div>
            ))}
          </div>

          {/* Category, Sub Category, Fabric, Type & Collection Grid */}
          {(() => {
            const attrs = typeof product.custom_attributes === 'string'
              ? (() => { try { return JSON.parse(product.custom_attributes); } catch { return {}; } })()
              : (product.custom_attributes || {});
            const fabricVal = product.material || attrs.fabric || attrs.Fabric;
            const typeVal = product.model || attrs.type || attrs.Type || attrs.work || attrs.Work;
            const collectionVal = attrs.collection || attrs.Collection || product.badge;
            const specPills = [
              { label: 'Category', value: product.category, icon: <Tag className="w-3.5 h-3.5 text-rose-500" /> },
              { label: 'Sub Category', value: product.subcategory, icon: <Layers className="w-3.5 h-3.5 text-purple-600" /> },
              { label: 'Fabric', value: fabricVal, icon: <Sparkles className="w-3.5 h-3.5 text-indigo-600" /> },
              { label: 'Type', value: typeVal, icon: <Package className="w-3.5 h-3.5 text-pink-600" /> },
              { label: 'Collection', value: collectionVal, icon: <Star className="w-3.5 h-3.5 text-amber-500" /> },
            ].filter(s => s.value);

            return specPills.length > 0 ? (
              <div className="mb-5 bg-rose-50/40 border border-rose-100 rounded-2xl p-3.5 grid grid-cols-2 sm:grid-cols-3 gap-3">
                {specPills.map(item => (
                  <div key={item.label} className="flex items-start gap-2">
                    <div className="mt-0.5 shrink-0">{item.icon}</div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-500 font-medium block">{item.label}</span>
                      <span className="text-xs font-bold text-gray-900 truncate block">{item.value}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : null;
          })()}

          {/* Visit Shop Card */}
          {product.vendor_id && (
            <div className="mb-5 bg-amber-50/40 border border-amber-200/70 rounded-2xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#012980] text-white flex items-center justify-center shrink-0 overflow-hidden">
                  {productVendor?.store_image ? (
                    <img src={productVendor.store_image} alt={productVendor.store_name || 'Shop'} className="w-full h-full object-cover" />
                  ) : (
                    <Store className="w-5 h-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-gray-900 truncate flex items-center gap-1">
                    {productVendor?.business_name || productVendor?.store_name || 'Swabhivar Verified Store'}
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  </h4>
                  <p className="text-[11px] text-gray-500 truncate flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {productVendor?.address || 'Verified Seller'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate(`/store/${product.vendor_id}`)}
                className="px-3.5 py-2 rounded-xl bg-white border border-gray-200 hover:border-[#012980] text-xs font-bold text-[#012980] flex items-center gap-1 shrink-0 shadow-2xs transition-colors"
              >
                Visit Shop <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Colors */}
          {isHierarchical && parsedSizes.length > 0 && (
            <div className="mb-5 pb-5 border-b border-gray-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-bold text-gray-700 uppercase tracking-wide">Color</span>
                {currentVariant?.color && <span className="text-sm text-gray-500">{currentVariant.color}</span>}
              </div>
              <div className="flex flex-wrap gap-2">
                {parsedSizes.map((variant, idx) => (
                  <button key={idx}
                    onClick={() => { setSelectedVariantIdx(idx); setSelectedSizeIdx(0); }}
                    className={`px-4 py-2 rounded-xl border-2 transition-all text-sm font-semibold ${selectedVariantIdx === idx
                      ? 'border-brand-navy text-brand-navy bg-blue-50'
                      : 'border-gray-200 text-gray-600 hover:border-brand-navy/50'}`}>
                    {variant.color}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sizes + Vendor Manual Measurements + Size Chart */}
          {(() => {
            const allCats = useStoreData.getState().categories || [];
            const matchedCat = allCats.find(c => String(c.name || '').toLowerCase() === String(product.category || '').toLowerCase());
            const pAttrs = typeof product.custom_attributes === 'string'
              ? (() => { try { return JSON.parse(product.custom_attributes); } catch { return {}; } })()
              : (product.custom_attributes || {});
            const sizeChartImg = product.size_chart_url || pAttrs.size_chart_url || matchedCat?.customer_size_chart_url || null;
            const measurementsObj = (selectedSizeObj?.measurements && typeof selectedSizeObj.measurements === 'object')
              ? Object.entries(selectedSizeObj.measurements).filter(([, v]) => String(v || '').trim() !== '')
              : [];

            return (
              <>
                {currentSizesArray && currentSizesArray.length > 0 && (
                  <div className="mb-5 pb-5 border-b border-gray-100">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-bold text-gray-700 uppercase tracking-wide">Product Size</span>
                      <div className="flex items-center gap-3">
                        {selectedSizeObj?.size && <span className="text-sm text-gray-500">{selectedSizeObj.size}</span>}
                        {sizeChartImg && (
                          <button
                            type="button"
                            onClick={() => setSizeChartOpen(true)}
                            className="text-xs font-extrabold text-[#012980] underline hover:opacity-80"
                          >
                            View Size Chart
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {currentSizesArray.map((sizeObj, idx) => (
                        <button key={idx}
                          onClick={() => setSelectedSizeIdx(idx)}
                          className={`px-4 py-2 rounded-xl border-2 transition-all text-sm font-semibold ${selectedSizeIdx === idx
                            ? 'border-brand-navy text-brand-navy bg-blue-50'
                            : 'border-gray-200 text-gray-600 hover:border-brand-navy/50'}`}>
                          {sizeObj.size}
                        </button>
                      ))}
                    </div>

                    {/* Vendor Manual Measurements for selected size */}
                    {measurementsObj.length > 0 && (
                      <div className="mt-3 p-3 rounded-xl bg-blue-50/50 border border-blue-100">
                        <span className="text-[11px] font-bold text-[#012980] uppercase tracking-wide block mb-1.5">
                          Size {selectedSizeObj?.size} Measurements
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {measurementsObj.map(([field, val]) => (
                            <span key={field} className="text-xs font-semibold text-gray-800 bg-white border border-blue-200/80 px-2.5 py-1 rounded-lg">
                              {field}: <strong>{val}&rdquo;</strong>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {sizeChartOpen && sizeChartImg && (
                  <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setSizeChartOpen(false)}>
                    <div className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-3" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-between border-b pb-2">
                        <h3 className="font-bold text-sm text-gray-900">Size Chart — {product.category || product.name}</h3>
                        <button type="button" onClick={() => setSizeChartOpen(false)} className="text-gray-400 hover:text-gray-700 font-bold">✕</button>
                      </div>
                      <img src={sizeChartImg} alt="Size Chart" className="w-full max-h-[70vh] object-contain rounded-xl" />
                    </div>
                  </div>
                )}
              </>
            );
          })()}

          {/* Quantity */}
          <div className="mb-5 pb-5 border-b border-gray-100">
            <span className="text-sm font-bold text-gray-700 uppercase tracking-wide block mb-3">Quantity</span>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantity(q => Math.max(1, q - 1))}
                disabled={isOutOfStock || quantity <= 1}
                className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center font-bold text-xl transition-all ${isOutOfStock || quantity <= 1
                  ? 'border-gray-200 text-gray-300 cursor-not-allowed bg-gray-50'
                  : 'border-gray-200 text-gray-700 hover:border-brand-navy hover:text-brand-navy'
                  }`}
                aria-label="Decrease quantity"
              >−</button>
              <span className="text-lg font-bold text-gray-900 w-8 text-center">{quantity}</span>
              <button
                onClick={() => {
                  if (quantity >= maxStock) {
                    toast.error(`Only ${maxStock} unit(s) available in stock`);
                    return;
                  }
                  setQuantity(q => q + 1);
                }}
                disabled={isOutOfStock || quantity >= maxStock}
                className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center font-bold text-xl transition-all ${isOutOfStock || quantity >= maxStock
                  ? 'border-gray-200 text-gray-300 cursor-not-allowed bg-gray-50'
                  : 'border-gray-200 text-gray-700 hover:border-brand-navy hover:text-brand-navy'
                  }`}
                aria-label="Increase quantity"
              >+</button>
            </div>
            {quantity >= maxStock && !isOutOfStock && (
              <p className="text-xs text-amber-700 font-semibold mt-2">
                Maximum available stock reached ({maxStock})
              </p>
            )}
          </div>

          {/* Delivery */}
          <div className="mb-5 pb-5 border-b border-gray-100">
            <span className="text-sm font-bold text-gray-700 uppercase tracking-wide block mb-3">Delivery</span>
            <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-2 focus-within:border-[#0b162c] transition-colors">
              <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
              <input
                type="text"
                placeholder="Enter pincode to check delivery"
                value={pincode}
                onChange={(e) => {
                  setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
                  if (pincodeStatus) setPincodeStatus(null);
                }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleCheckPincode(); } }}
                className="flex-1 outline-none text-sm placeholder-gray-400 font-medium bg-transparent text-gray-900"
                maxLength={6}
              />
              <button
                type="button"
                onClick={handleCheckPincode}
                disabled={checkingPincode}
                className="text-brand-navy font-bold text-sm hover:opacity-80 transition-opacity disabled:opacity-50"
              >
                {checkingPincode ? 'Checking...' : 'Check'}
              </button>
            </div>
            {pincodeStatus && (
              <p className={`text-xs font-semibold mb-2 ${pincodeStatus.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                {pincodeStatus.message}
              </p>
            )}
            <p className="text-sm text-gray-700 font-medium">
              Delivery by <span className="font-bold text-gray-900">{deliveryDate}</span>
            </p>
            <p className="text-xs text-gray-400 mt-1">If ordered before 4:00 PM</p>
          </div>

          {/* Product Description */}
          <div className="mb-5 pb-5 border-b border-gray-100">
            <h2 className="font-bold text-sm text-gray-900 mb-2 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#012980]" />
              Product Description
            </h2>
            {product.short_description && (
              <p className="text-[14px] font-semibold text-gray-800 mb-1.5 leading-snug">{product.short_description}</p>
            )}
            <p className="text-[13px] text-gray-600 leading-relaxed whitespace-pre-line bg-gray-50/70 rounded-xl p-3 border border-gray-100">
              {product.description || 'Experience the perfect blend of tradition and quality. Carefully crafted for comfort and durability.'}
            </p>
          </div>

          {/* Product Details */}
          {groupedSpecs.length > 0 && (
            <div className="mb-4">
              <h2 className="font-bold text-sm text-gray-900 mb-3 flex items-center gap-2">
                <Package className="w-4 h-4 text-[#012980]" />
                Product Details
              </h2>

              <div className="flex flex-col gap-4">
                {groupedSpecs.map((group, gIdx) => (
                  <div key={gIdx}>
                    <div className="rounded-2xl overflow-hidden border border-gray-100 shadow-2xs">
                      {group.items.map((row, i) => (
                        <div key={row.k} className={`flex gap-4 px-4 py-2.5 text-xs ${i % 2 === 0 ? 'bg-gray-50' : 'bg-white'}`}>
                          <span className="text-gray-500 w-2/5 shrink-0 capitalize font-medium">
                            {row.k.replace(/_/g, ' ')}
                          </span>
                          <span className="text-gray-900 font-semibold w-3/5 break-words">
                            {String(row.v).startsWith('http')
                              ? <a href={row.v} target="_blank" rel="noreferrer" className="text-brand-navy hover:underline truncate block">View Document</a>
                              : row.v}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="max-w-[1400px] mx-auto px-4 md:px-8 lg:px-12 mt-8">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-xl font-bold text-gray-900" style={{ fontFamily: 'Georgia, serif' }}>You may also like</h2>
          </div>
          <div className="flex overflow-x-auto gap-4 hide-scrollbar pb-4 snap-x">
            {relatedProducts.map(rp => (
              <div key={rp.id} className="w-[160px] md:w-[200px] flex-shrink-0 snap-start">
                <ProductCard product={rp} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── MOBILE sticky action bar ── */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-gray-100 p-4 md:hidden z-40 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
        <div className="flex gap-3 max-w-[1400px] mx-auto">
          <button
            onClick={isAdded ? () => navigate('/cart') : handleAddToCart}
            disabled={isOutOfStock}
            className={`flex-1 border-2 font-bold py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 transition-all ${isOutOfStock
              ? 'border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed'
              : isAdded
                ? 'border-green-600 bg-green-50 text-green-700'
                : 'border-brand-navy text-brand-navy'
              }`}
          >
            {isOutOfStock ? (
              'Out of Stock'
            ) : isAdded ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Added
              </>
            ) : (
              <>
                <ShoppingCart className="w-4 h-4" /> Add to Cart
              </>
            )}
          </button>
          <button
            onClick={handleBuyNow}
            disabled={isOutOfStock}
            className={`flex-1 font-semibold py-3.5 rounded-full text-[15px] active:scale-95 transition-transform shadow-md ${isOutOfStock
              ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
              : 'bg-brand-navy text-white shadow-brand-navy/20'
              }`}
          >
            Buy Now
          </button>
        </div>
      </div>

      {/* ── Image Zoom Modal ── */}
      <AnimatePresence>
        {isImageModalOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center"
            onClick={() => setIsImageModalOpen(false)}>
            <button onClick={() => setIsImageModalOpen(false)}
              className="absolute top-4 right-4 text-white p-2 hover:bg-white/10 rounded-full transition-colors z-[101]">
              <X className="w-8 h-8" />
            </button>
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="w-full max-w-2xl px-4 flex flex-col items-center gap-4"
              onClick={e => e.stopPropagation()}>
              <img src={mainImg || productImages[0] || PLACEHOLDER} alt={product.name}
                className="w-full max-h-[70vh] object-contain rounded-2xl"
                onError={(e) => { e.target.src = PLACEHOLDER; }} />
              {productImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto hide-scrollbar max-w-full pb-2">
                  {productImages.map((img, i) => (
                    <button key={i} onClick={() => setMainImg(img)}
                      className={`w-14 h-14 rounded-xl border-2 p-0.5 flex-shrink-0 overflow-hidden transition-all ${mainImg === img ? 'border-brand-navy' : 'border-white/20'}`}>
                      <img src={img} alt={`thumb-${i}`} className="w-full h-full object-cover rounded-lg"
                        onError={(e) => { e.target.src = PLACEHOLDER; }} />
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
