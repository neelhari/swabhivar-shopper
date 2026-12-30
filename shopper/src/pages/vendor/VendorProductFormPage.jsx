import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, Save, Send, Upload, X, Plus, ChevronRight,
  Package, FileText, Tag, Truck, CheckCircle2, Clock, Sparkles, Palette
} from 'lucide-react';
import { toast } from 'react-toastify';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000/api';

const STEPS = [
  { id: 1, label: 'Basics', icon: Package },
  { id: 2, label: 'Details', icon: FileText },
  { id: 3, label: 'Variants', icon: Palette },
  { id: 4, label: 'Package & Returns', icon: Truck },
  { id: 5, label: 'Review', icon: CheckCircle2 },
];

const WEAR_TYPE_OPTIONS = [
  'Top Outer Wear',
  'Ethnic Wear',
  'Bottom Wear',
  'Full Body / Dress',
  'Footwear',
  'Accessories',
];

const RETURN_DAY_PRESETS = [
  { days: 0, label: 'No Return (Sensitive Item)', badge: '0 Days' },
  { days: 3, label: '3 Days Return', badge: '3 Days' },
  { days: 5, label: '5 Days Return', badge: '5 Days' },
  { days: 7, label: '7 Days Return', badge: '7 Days' },
  { days: 10, label: '10 Days Return', badge: '10 Days' },
  { days: 15, label: '15 Days Return', badge: '15 Days' },
];

const parseArr = (v) => {
  if (Array.isArray(v)) return v;
  if (typeof v === 'string') {
    try { const p = JSON.parse(v); return Array.isArray(p) ? p : []; } catch { return []; }
  }
  return [];
};

const parseObj = (v) => {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  if (typeof v === 'string') {
    try { const p = JSON.parse(v); return p && typeof p === 'object' ? p : {}; } catch { return {}; }
  }
  return {};
};

export function VendorProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState(null);
  const [categories, setCategories] = useState([]);

  const [form, setForm] = useState({
    gender: 'Women',
    wear_type: 'Top Outer Wear',
    category: '',
    subcategory: '',
    type: '',
    collection: '',
    name: '',
    short_description: '',
    description: '',
    mrp: '',
    price: '',
    stock: '0',
    image_url: '',
    shipping_weight: '',
    length: '',
    width: '',
    height: '',
    return_days: '',
    return_policy: '',
    remarks: '',
  });

  // Color-wise variants: [{ color: 'Maroon', images: [...], sizes: [{ size: 'M', measurements: { Bust: '38', Waist: '32' }, stock: 10, price: '', mrp: '' }] }]
  const [variants, setVariants] = useState([
    {
      color: 'Default',
      images: [],
      sizes: [{ size: 'M', measurements: {}, stock: 10 }],
    },
  ]);

  const token = localStorage.getItem('vendor_token');
  const setField = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  // Fetch all platform categories configured by Admin
  useEffect(() => {
    fetch(`${BACKEND_URL}/general/categories`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.categories)) setCategories(d.categories);
      })
      .catch(() => {});
  }, []);

  // Load existing product if editing
  useEffect(() => {
    if (!isEdit) return;
    fetch(`${BACKEND_URL}/vendor/products/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((d) => {
        const p = d.product;
        if (!p) return;
        const attrs = parseObj(p.custom_attributes);
        const rDays = p.return_days !== undefined && p.return_days !== null
          ? Number(p.return_days)
          : (String(p.return_policy || attrs.return_policy || '').toLowerCase().includes('no return')
            ? 0
            : parseInt(String(p.return_policy || attrs.return_policy || '7').match(/(\d+)/)?.[1] || '7', 10));

        setForm({
          gender: p.gender === 'Men' ? 'Men' : 'Women',
          wear_type: attrs.wear_type || 'Top Outer Wear',
          category: p.category || '',
          subcategory: p.subcategory || attrs.subcategory || '',
          type: p.model || attrs.type || '',
          collection: attrs.collection || '',
          name: p.name || '',
          short_description: p.short_description || '',
          description: p.description || '',
          mrp: p.mrp ?? '',
          price: p.price ?? '',
          stock: String(p.stock ?? 0),
          image_url: p.image_url || '',
          shipping_weight: p.weight || attrs.shipping_weight || attrs.weight || '',
          length: p.length || attrs.length || '',
          width: p.width || attrs.width || '',
          height: p.height || attrs.height || '',
          return_days: isNaN(rDays) ? '' : rDays,
          return_policy: p.return_policy || attrs.return_policy || (rDays > 0 ? `${rDays} Days Return` : (rDays === 0 ? 'No Return' : '')),
          remarks: attrs.remarks || '',
        });

        const rawSizes = parseArr(p.sizes);
        if (rawSizes.length > 0 && Array.isArray(rawSizes[0].sizes)) {
          setVariants(
            rawSizes.map((v) => ({
              color: v.color || 'Default',
              images: parseArr(v.images),
              sizes: v.sizes.map((s) => ({
                size: s.size || 'Free Size',
                measurements: s.measurements || {},
                stock: Number(s.stock ?? 0),
                price: s.price ?? '',
                mrp: s.mrp ?? '',
              })),
            }))
          );
        } else {
          const imgs = parseArr(p.images);
          if (p.image_url && !imgs.includes(p.image_url)) imgs.unshift(p.image_url);
          setVariants([
            {
              color: 'Default',
              images: imgs,
              sizes: rawSizes.length > 0
                ? rawSizes.map((s) => ({ size: s.size || 'Standard', measurements: s.measurements || {}, stock: Number(s.stock ?? p.stock ?? 0) }))
                : [{ size: 'Free Size', measurements: {}, stock: Number(p.stock ?? 0) }],
            },
          ]);
        }
      })
      .catch(() => toast.error('Failed to load product'))
      .finally(() => setLoading(false));
  }, [id, isEdit, token]);

  const selectedCategoryObj = useMemo(
    () => categories.find((c) => String(c.name || '').toLowerCase() === String(form.category || '').toLowerCase()),
    [categories, form.category]
  );

  const filteredCategories = useMemo(() => {
    const byGender = categories.filter((c) => !c.gender || String(c.gender).toLowerCase() === form.gender.toLowerCase());
    return byGender.length > 0 ? byGender : categories;
  }, [categories, form.gender]);

  const wearTypeOptions = useMemo(() => {
    const fromCats = categories.map((c) => String(c.wear_type || '').trim()).filter(Boolean);
    return Array.from(new Set([...WEAR_TYPE_OPTIONS, ...fromCats]));
  }, [categories]);

  const subcategoryOptions = useMemo(() => parseArr(selectedCategoryObj?.subcategories).map((s) => (typeof s === 'string' ? s : s?.name)).filter(Boolean), [selectedCategoryObj]);
  const typeOptions = useMemo(() => {
    const t = parseArr(selectedCategoryObj?.types);
    return (t.length > 0 ? t : parseArr(selectedCategoryObj?.models)).map((x) => (typeof x === 'string' ? x : x?.name)).filter(Boolean);
  }, [selectedCategoryObj]);
  const collectionOptions = useMemo(() => parseArr(selectedCategoryObj?.collections).map((c) => (typeof c === 'string' ? c : c?.name)).filter(Boolean), [selectedCategoryObj]);

  const sizeConfig = useMemo(() => {
    const cfg = parseObj(selectedCategoryObj?.size_config);
    return {
      use_size: cfg.use_size !== undefined ? Boolean(cfg.use_size) : true,
      input_type: cfg.input_type || 'manual',
      measurement_fields: Array.isArray(cfg.measurement_fields) && cfg.measurement_fields.length > 0
        ? cfg.measurement_fields
        : ['Bust', 'Waist', 'Length'],
    };
  }, [selectedCategoryObj]);

  const mrpNum = parseFloat(form.mrp) || 0;
  const priceNum = parseFloat(form.price) || 0;
  const discountPercent = mrpNum > priceNum && mrpNum > 0 ? Math.round(((mrpNum - priceNum) / mrpNum) * 100) : 0;

  const totalVariantStock = useMemo(() => {
    return variants.reduce(
      (sum, v) => sum + (v.sizes || []).reduce((s2, sz) => s2 + Math.max(0, parseInt(sz.stock || 0, 10) || 0), 0),
      0
    );
  }, [variants]);

  const handleMainImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingKey('main_image');
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await fetch(`${BACKEND_URL}/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (data.url) {
        setField('image_url', data.url);
        toast.success('Main display image uploaded');
      } else {
        toast.error(data.error || 'Upload failed');
      }
    } catch {
      toast.error('Image upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  const handleVariantImageUpload = async (colorIdx, e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingKey(`color_${colorIdx}`);
    try {
      const uploadedUrls = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append('image', file);
        const res = await fetch(`${BACKEND_URL}/upload`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: fd,
        });
        const data = await res.json();
        if (data.url) uploadedUrls.push(data.url);
      }
      if (uploadedUrls.length > 0) {
        setVariants((prev) =>
          prev.map((v, idx) => (idx === colorIdx ? { ...v, images: [...(v.images || []), ...uploadedUrls] } : v))
        );
        toast.success(`Uploaded ${uploadedUrls.length} photo(s)`);
      }
    } catch {
      toast.error('Image upload failed');
    } finally {
      setUploadingKey(null);
    }
  };

  const addColorVariant = () => {
    setVariants((prev) => [
      ...prev,
      { color: '', images: [], sizes: [{ size: sizeConfig.input_type === 'free' ? 'Free Size' : 'M', measurements: {}, stock: 5 }] },
    ]);
  };

  const updateColorName = (cIdx, val) => {
    setVariants((prev) => prev.map((v, i) => (i === cIdx ? { ...v, color: val } : v)));
  };

  const removeColorVariant = (cIdx) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== cIdx));
  };

  const addSizeRow = (cIdx) => {
    setVariants((prev) =>
      prev.map((v, i) =>
        i === cIdx
          ? { ...v, sizes: [...(v.sizes || []), { size: 'L', measurements: {}, stock: 5 }] }
          : v
      )
    );
  };

  const updateSizeRow = (cIdx, sIdx, patch) => {
    setVariants((prev) =>
      prev.map((v, i) =>
        i === cIdx
          ? { ...v, sizes: v.sizes.map((s, j) => (j === sIdx ? { ...s, ...patch } : s)) }
          : v
      )
    );
  };

  const removeSizeRow = (cIdx, sIdx) => {
    setVariants((prev) =>
      prev.map((v, i) =>
        i === cIdx && v.sizes.length > 1
          ? { ...v, sizes: v.sizes.filter((_, j) => j !== sIdx) }
          : v
      )
    );
  };

  const validateStep = (targetStep) => {
    if (targetStep === 1) {
      if (!form.category.trim()) {
        toast.error('Please select a Category');
        return false;
      }
    }
    if (targetStep === 2) {
      if (!form.name.trim()) {
        toast.error('Please enter Product Name');
        return false;
      }
    }
    if (targetStep === 3) {
      if (!priceNum || priceNum <= 0) {
        toast.error('Please enter a valid Selling Price');
        return false;
      }
      const hasAnyImage = Boolean(form.image_url) || variants.some((v) => (v.images || []).length > 0);
      if (!hasAnyImage) {
        toast.error('Please upload a Main Display Image or at least 1 color photo');
        return false;
      }
    }
    if (targetStep === 4) {
      if (!form.shipping_weight || !form.length || !form.width || !form.height) {
        toast.error('Please enter Courier Package Weight and L×W×H dimensions');
        return false;
      }
      if (form.return_days === '' || form.return_days === null || form.return_days === undefined) {
        toast.error('Please select a Return Policy');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(5, s + 1));
  };

  const handleSubmit = async (submitStatus = 'pending') => {
    if (submitStatus === 'pending') {
      for (const s of [1, 2, 3, 4]) {
        if (!validateStep(s)) {
          setStep(s);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const variantImgs = variants.flatMap((v) => v.images || []);
      const mainImg = form.image_url || variantImgs[0] || '';
      const allImgs = Array.from(new Set([mainImg, ...variantImgs].filter(Boolean)));

      const normalizedVariants = variants.map((v) => ({
        color: v.color || 'Default',
        images: v.images || [],
        sizes: (v.sizes || []).map((s) => ({
          size: s.size || 'Free Size',
          measurements: s.measurements || {},
          stock: Math.max(0, parseInt(s.stock || 0, 10) || 0),
          price: priceNum,
          mrp: mrpNum > 0 ? mrpNum : priceNum,
        })),
      }));

      const returnPolicyLabel = form.return_days > 0 ? `${form.return_days} Days Return` : 'No Return';

      const payload = {
        name: form.name.trim(),
        slug: `${form.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
        short_description: form.short_description.trim(),
        description: form.description.trim(),
        gender: form.gender,
        category: form.category,
        subcategory: form.subcategory,
        model: form.type,
        price: priceNum,
        mrp: mrpNum > 0 ? mrpNum : priceNum,
        stock: totalVariantStock,
        image_url: mainImg,
        images: allImgs,
        variants: normalizedVariants,
        weight: form.shipping_weight,
        length: form.length,
        width: form.width,
        height: form.height,
        return_days: Number(form.return_days || 0),
        return_policy: returnPolicyLabel,
        status: submitStatus,
        custom_attributes: {
          wear_type: form.wear_type,
          subcategory: form.subcategory,
          fabric: form.subcategory,
          type: form.type,
          collection: form.collection,
          shipping_weight: form.shipping_weight,
          length: form.length,
          width: form.width,
          height: form.height,
          return_days: Number(form.return_days || 0),
          return_policy: returnPolicyLabel,
          remarks: form.remarks.trim(),
          size_chart_url: selectedCategoryObj?.vendor_size_chart_url || selectedCategoryObj?.customer_size_chart_url || '',
        },
      };

      const url = isEdit ? `${BACKEND_URL}/vendor/products/${id}` : `${BACKEND_URL}/vendor/products`;
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save product');

      toast.success(submitStatus === 'draft' ? 'Draft saved!' : 'Product submitted for Admin approval!');
      navigate('/vendor/products');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-gray-200 border-t-[#6d28d9] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto pb-16 space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#4c1d95] via-[#6d28d9] to-[#7c3aed] rounded-2xl p-5 text-white shadow-md flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/vendor/products')}
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold">
              {isEdit ? 'Edit Product' : 'Vendor App – Add Product'}
            </h1>
            <p className="text-xs text-purple-100">Enter product details step by step</p>
          </div>
        </div>
        <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold shrink-0">
          Step {step} of 5
        </span>
      </div>

      {/* 5-Step Progress Bar */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-2xs">
        <div className="flex items-center justify-between gap-1">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                className="flex-1 flex flex-col items-center gap-1.5 group"
              >
                <div
                  className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-extrabold border-2 transition-all ${
                    active
                      ? 'bg-[#6d28d9] border-[#6d28d9] text-white shadow-sm'
                      : done
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-gray-50 border-gray-200 text-gray-500'
                  }`}
                >
                  {done ? '✓' : s.id}
                </div>
                <span className={`text-[11px] font-bold text-center ${active ? 'text-[#6d28d9]' : 'text-gray-500'}`}>
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step Content Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-2xs space-y-5">
        {/* STEP 1: BASICS */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-extrabold text-gray-900">1. Product Classification</h2>

            {/* Gender (Men / Women ONLY) */}
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-2">Gender *</label>
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                {['Men', 'Women'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      setField('gender', g);
                      setField('category', '');
                      setField('subcategory', '');
                      setField('type', '');
                      setField('collection', '');
                    }}
                    className={`py-2.5 px-4 rounded-xl text-sm font-extrabold border-2 transition-all ${
                      form.gender === g
                        ? 'bg-[#6d28d9] text-white border-[#6d28d9] shadow-sm'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-purple-300'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Wear Type *</label>
                <select
                  value={wearTypeOptions.includes(form.wear_type) ? form.wear_type : '__other__'}
                  onChange={(e) => {
                    const v = e.target.value;
                    setField('wear_type', v === '__other__' ? '' : v);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm font-semibold"
                >
                  {wearTypeOptions.map((w) => (
                    <option key={w} value={w}>{w}</option>
                  ))}
                  <option value="__other__">Other (Type your own)</option>
                </select>
                {!wearTypeOptions.includes(form.wear_type) && (
                  <input
                    type="text"
                    value={form.wear_type}
                    onChange={(e) => setField('wear_type', e.target.value)}
                    placeholder="Type your wear type (e.g. Winter Wear, Sleepwear)"
                    className="mt-2 w-full px-3.5 py-2 rounded-xl border border-purple-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => {
                    setField('category', e.target.value);
                    setField('subcategory', '');
                    setField('type', '');
                    setField('collection', '');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm font-semibold"
                >
                  <option value="">Select Category</option>
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Subcategory (Fabric)</label>
                {subcategoryOptions.length > 0 ? (
                  <select
                    value={form.subcategory}
                    onChange={(e) => setField('subcategory', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm font-semibold"
                  >
                    <option value="">Select Fabric / Subcategory</option>
                    {subcategoryOptions.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                ) : (
                  <input
                    value={form.subcategory}
                    onChange={(e) => setField('subcategory', e.target.value)}
                    placeholder="e.g. Silk, Cotton"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Type (Style / Design)</label>
                {typeOptions.length > 0 ? (
                  <select
                    value={form.type}
                    onChange={(e) => setField('type', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm font-semibold"
                  >
                    <option value="">Select Type / Style</option>
                    {typeOptions.map((t) => <option key={t} value={t}>{t}</option>)}
                  </select>
                ) : (
                  <input
                    value={form.type}
                    onChange={(e) => setField('type', e.target.value)}
                    placeholder="e.g. A-Line, Banarasi"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm"
                  />
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Collection (Occasion)</label>
                {collectionOptions.length > 0 ? (
                  <select
                    value={form.collection}
                    onChange={(e) => setField('collection', e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm font-semibold"
                  >
                    <option value="">Select Collection</option>
                    {collectionOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                ) : (
                  <input
                    value={form.collection}
                    onChange={(e) => setField('collection', e.target.value)}
                    placeholder="e.g. Party Wear, Wedding Wear, Festive Wear"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: DETAILS */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-base font-extrabold text-gray-900">2. Product Details</h2>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Product Name *</label>
              <input
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="e.g. Kanchipuram Silk Saree with Zari Border"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Short Summary</label>
              <input
                value={form.short_description}
                onChange={(e) => setField('short_description', e.target.value)}
                placeholder="One-line highlight for customers"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Remarks (e.g. 1 Meter, 2 Meter, Blouse Piece)</label>
              <input
                value={form.remarks}
                onChange={(e) => setField('remarks', e.target.value)}
                placeholder="e.g. 1 Meter, 2 Meter, Unstitched 0.8m Blouse"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-600 uppercase mb-1.5">Product Description (Optional)</label>
              <textarea
                rows={5}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                placeholder="Describe fabric, work, fit, and care instructions (optional)..."
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm"
              />
            </div>
          </div>
        )}

        {/* STEP 3: PRICE, COLOR-WISE VARIANTS, MEASUREMENTS & STOCK */}
        {step === 3 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-extrabold text-gray-900">3. Price, Color &amp; Variants</h2>
              <span className="text-xs font-bold text-gray-500">
                Total Stock Across Variants: <strong className="text-[#6d28d9]">{totalVariantStock}</strong>
              </span>
            </div>

            {/* MRP + Selling Price + Live Discount Badge */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-purple-50/40 border border-purple-100 rounded-2xl p-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">MRP Price (₹) *</label>
                <input
                  type="number"
                  min="0"
                  value={form.mrp}
                  onChange={(e) => setField('mrp', e.target.value)}
                  placeholder="2999"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-600 uppercase mb-1">Selling Price (₹) *</label>
                <input
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => setField('price', e.target.value)}
                  placeholder="1999"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm font-bold"
                />
              </div>
              <div className="flex items-center">
                <div className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-sm font-extrabold text-center shadow-xs flex items-center justify-center gap-1.5">
                  <Tag className="w-4 h-4" />
                  {discountPercent > 0 ? `${discountPercent}% OFF` : '0% OFF'}
                </div>
              </div>
            </div>

            {/* Vendor Size Chart Preview if Admin attached one */}
            {selectedCategoryObj?.vendor_size_chart_url && (
              <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-200 flex items-center justify-between gap-3 text-xs">
                <span className="font-bold text-[#012980]">Reference Size Chart for {form.category}</span>
                <a href={selectedCategoryObj.vendor_size_chart_url} target="_blank" rel="noreferrer" className="font-extrabold text-[#012980] underline">
                  Open Size Chart
                </a>
              </div>
            )}

            {/* Main Display Image (Cover) */}
            <div className="p-4 rounded-2xl border border-purple-200 bg-purple-50/30 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-gray-900 uppercase">Main Display Image (Cover Photo) *</p>
                  <p className="text-[11px] text-gray-500">This primary photo appears on Home, Shop &amp; Search cards. You can also set any color photo below as Display.</p>
                </div>
              </div>
              <div className="flex items-center gap-3 pt-1">
                {form.image_url ? (
                  <div className="relative w-20 h-20 rounded-xl overflow-hidden border-2 border-[#6d28d9] bg-white shrink-0">
                    <img src={form.image_url} alt="Main Display" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setField('image_url', '')}
                      className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px]"
                    >
                      ✕
                    </button>
                  </div>
                ) : null}
                <label className="px-4 py-3 rounded-xl border-2 border-dashed border-purple-300 bg-white hover:bg-purple-50 flex items-center gap-2 cursor-pointer text-[#6d28d9] text-xs font-bold">
                  <input type="file" accept="image/*" onChange={handleMainImageUpload} className="hidden" />
                  <Upload className="w-4 h-4" />
                  {uploadingKey === 'main_image' ? 'Uploading...' : (form.image_url ? 'Change Display Image' : 'Upload Display Image')}
                </label>
              </div>
            </div>

            {/* Color-wise Variants */}
            <div className="space-y-4">
              {variants.map((variant, cIdx) => (
                <div key={cIdx} className="p-4 rounded-2xl border border-gray-200 bg-gray-50/50 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                      <span className="text-xs font-bold text-gray-500 shrink-0">Color *:</span>
                      <input
                        value={variant.color}
                        onChange={(e) => updateColorName(cIdx, e.target.value)}
                        placeholder="e.g. Maroon, Navy Blue"
                        className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-sm font-bold"
                      />
                    </div>
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeColorVariant(cIdx)}
                        className="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-lg bg-red-50 border border-red-200 text-xs font-bold text-red-600 hover:bg-red-100 transition"
                      >
                        Remove Color
                      </button>
                    )}
                  </div>

                  {/* Color Photos (All Images) */}
                  <div>
                    <p className="text-[11px] font-bold text-gray-500 uppercase mb-2">
                      Color Gallery Photos (All Images for {variant.color || `Color ${cIdx + 1}`})
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {(variant.images || []).map((img, iIdx) => {
                        const isCover = form.image_url === img;
                        return (
                        <div key={iIdx} className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 bg-white ${isCover ? 'border-[#6d28d9]' : 'border-gray-200'}`}>
                          <img src={img} alt="" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() =>
                              setVariants((prev) =>
                                prev.map((v, idx) =>
                                  idx === cIdx ? { ...v, images: v.images.filter((_, j) => j !== iIdx) } : v
                                )
                              )
                            }
                            className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-600 text-white rounded-full flex items-center justify-center text-[10px]"
                          >
                            ✕
                          </button>
                          <button
                            type="button"
                            onClick={() => setField('image_url', img)}
                            className={`absolute bottom-0 inset-x-0 py-0.5 text-[9px] font-extrabold text-center ${
                              isCover ? 'bg-[#6d28d9] text-white' : 'bg-black/60 text-white hover:bg-[#6d28d9]'
                            }`}
                          >
                            {isCover ? 'Display ★' : 'Set Display'}
                          </button>
                        </div>
                        );
                      })}
                      <label className="w-20 h-20 rounded-xl border-2 border-dashed border-purple-300 bg-white hover:bg-purple-50 flex flex-col items-center justify-center cursor-pointer text-[#6d28d9]">
                        <input
                          type="file"
                          multiple
                          accept="image/*"
                          onChange={(e) => handleVariantImageUpload(cIdx, e)}
                          className="hidden"
                        />
                        <Plus className="w-4 h-4" />
                        <span className="text-[10px] font-bold">{uploadingKey === `color_${cIdx}` ? '...' : 'Add Photos'}</span>
                      </label>
                    </div>
                  </div>

                  {/* Manual Size / Measurements & Stock Quantity */}
                  <div>
                    <p className="text-[11px] font-bold text-gray-500 uppercase mb-2">
                      {sizeConfig.input_type === 'free' ? 'Free Size & Quantity (Stock) *' : 'Sizes, Measurements & Quantity (Stock) *'}
                    </p>
                    <div className="space-y-2 overflow-x-auto">
                      {(sizeConfig.input_type === 'free' ? variant.sizes.slice(0, 1) : variant.sizes).map((sz, sIdx) => (
                        <div key={sIdx} className="flex flex-wrap items-center gap-2 bg-white p-2.5 rounded-xl border border-gray-200 text-xs">
                          {sizeConfig.input_type === 'free' ? (
                            <span className="px-3 py-1.5 rounded-lg bg-purple-50 border border-purple-200 text-[#6d28d9] font-extrabold">
                              Free Size
                            </span>
                          ) : (
                            <input
                              value={sz.size}
                              onChange={(e) => updateSizeRow(cIdx, sIdx, { size: e.target.value })}
                              placeholder="Size (S/M/L)"
                              className="w-20 px-2.5 py-1.5 rounded-lg border border-gray-200 font-bold"
                            />
                          )}
                          {sizeConfig.use_size && sizeConfig.input_type === 'manual' &&
                            sizeConfig.measurement_fields.map((mf) => (
                              <input
                                key={mf}
                                value={sz.measurements?.[mf] || ''}
                                onChange={(e) =>
                                  updateSizeRow(cIdx, sIdx, {
                                    measurements: { ...(sz.measurements || {}), [mf]: e.target.value },
                                  })
                                }
                                placeholder={`${mf} (in)`}
                                className="w-20 px-2 py-1.5 rounded-lg border border-gray-200"
                              />
                            ))}
                          <div className="flex items-center gap-1 ml-auto">
                            <span className="font-bold text-gray-500">Qty *:</span>
                            <input
                              type="number"
                              min="0"
                              value={sz.stock}
                              onChange={(e) => updateSizeRow(cIdx, sIdx, { stock: e.target.value })}
                              className="w-16 px-2 py-1.5 rounded-lg border border-gray-200 font-extrabold text-[#6d28d9]"
                            />
                            {sizeConfig.input_type !== 'free' && variant.sizes.length > 1 && (
                              <button type="button" onClick={() => removeSizeRow(cIdx, sIdx)} className="p-1 text-red-500">
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    {sizeConfig.input_type !== 'free' && (
                      <button
                        type="button"
                        onClick={() => addSizeRow(cIdx)}
                        className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-[#6d28d9] hover:underline"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Another Size
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addColorVariant}
                className="w-full py-2.5 rounded-xl border-2 border-dashed border-purple-300 text-[#6d28d9] text-xs font-extrabold hover:bg-purple-50 transition"
              >
                + Add Another Color
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: COURIER PACKAGE SIZE & RETURN DAYS */}
        {step === 4 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-base font-extrabold text-gray-900">4. Courier Package Size &amp; Return Policy</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Your pickup address is already saved in Vendor Profile. Enter parcel size for Shiprocket shipping and select return days.
              </p>
            </div>

            {/* Courier Package Measurements */}
            <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-3">
              <p className="text-xs font-extrabold text-gray-800 uppercase">Courier Package Size (Packed)</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">Weight (kg) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.shipping_weight}
                    onChange={(e) => setField('shipping_weight', e.target.value)}
                    placeholder="0.5"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">Length (cm) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.length}
                    onChange={(e) => setField('length', e.target.value)}
                    placeholder="25"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">Width (cm) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.width}
                    onChange={(e) => setField('width', e.target.value)}
                    placeholder="20"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-gray-600 mb-1">Height (cm) *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={form.height}
                    onChange={(e) => setField('height', e.target.value)}
                    placeholder="5"
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Structured Return Window Selector (Powers Payouts & Refer & Earn Unlock) */}
            <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-200 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-[#4c1d95] uppercase">Return Policy &amp; Return Days *</p>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#6d28d9] text-white">
                  {form.return_days === '' ? 'Select Return Days' : (Number(form.return_days) > 0 ? `${form.return_days} Days Return` : 'No Return (0 Days)')}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {RETURN_DAY_PRESETS.map((opt) => {
                  const selected = form.return_days !== '' && Number(form.return_days) === opt.days;
                  return (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() => {
                        setField('return_days', opt.days);
                        setField('return_policy', opt.days > 0 ? `${opt.days} Days Return` : 'No Return');
                      }}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${
                        selected
                          ? 'bg-[#6d28d9] text-white border-[#6d28d9] shadow-sm'
                          : 'bg-white text-gray-800 border-gray-200 hover:border-purple-300'
                      }`}
                    >
                      <p className="text-xs font-extrabold">{opt.badge}</p>
                      <p className={`text-[10px] mt-0.5 ${selected ? 'text-purple-100' : 'text-gray-500'}`}>{opt.label}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 pt-1">
                <label className="text-xs font-bold text-gray-700">Or enter custom return days:</label>
                <input
                  type="number"
                  min="0"
                  max="30"
                  value={form.return_days}
                  onChange={(e) => {
                    const d = Math.max(0, Math.min(30, parseInt(e.target.value || '0', 10) || 0));
                    setField('return_days', d);
                    setField('return_policy', d > 0 ? `${d} Days Return` : 'No Return');
                  }}
                  className="w-20 px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-sm font-bold text-center"
                />
                <span className="text-xs text-gray-500">days</span>
              </div>

              <div className="bg-white rounded-xl p-3 border border-purple-200/80 text-[11px] text-gray-700 flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#6d28d9] shrink-0 mt-0.5" />
                <span>
                  Both <strong>Vendor Settlement Payouts</strong> and <strong>Refer &amp; Earn Rewards</strong> remain held until the order is delivered and these <strong>{form.return_days} return day(s)</strong> finish without cancellation or return.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: REVIEW & SUBMIT */}
        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-base font-extrabold text-gray-900">5. Review &amp; Submit</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 p-4 rounded-2xl border border-gray-200">
              <div><span className="text-gray-400 block">Product Name</span><strong className="text-gray-900 text-sm">{form.name || '—'}</strong></div>
              <div><span className="text-gray-400 block">Classification</span><strong className="text-gray-900">{form.gender} • {form.wear_type} • {form.category}</strong></div>
              <div><span className="text-gray-400 block">Fabric / Type / Collection</span><strong className="text-gray-900">{[form.subcategory, form.type, form.collection].filter(Boolean).join(' • ') || '—'}</strong></div>
              <div><span className="text-gray-400 block">Price &amp; Discount</span><strong className="text-emerald-700">₹{priceNum} (MRP ₹{mrpNum || priceNum} • {discountPercent}% OFF)</strong></div>
              <div><span className="text-gray-400 block">Total Stock &amp; Colors</span><strong className="text-gray-900">{totalVariantStock} units across {variants.length} color(s)</strong></div>
              <div><span className="text-gray-400 block">Return Policy &amp; Parcel</span><strong className="text-gray-900">{Number(form.return_days) > 0 ? `${form.return_days} Days Return` : 'No Return'} • {form.shipping_weight}kg ({form.length}×{form.width}×{form.height}cm)</strong></div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          {step > 1 && (
            <button
              type="button"
              onClick={() => setStep((s) => s - 1)}
              className="px-5 py-3 rounded-xl border border-gray-200 bg-white text-gray-700 text-sm font-bold hover:bg-gray-50"
            >
              ← Back
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('draft')}
            className="px-5 py-3 rounded-xl border border-purple-200 bg-purple-50 text-[#6d28d9] text-sm font-bold hover:bg-purple-100 flex items-center gap-1.5"
          >
            <Save className="w-4 h-4" /> Save as Draft
          </button>
        </div>

        {step < 5 ? (
          <button
            type="button"
            onClick={handleNext}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-[#6d28d9] to-[#7c3aed] text-white text-sm font-extrabold shadow-md hover:opacity-95 flex items-center gap-1.5"
          >
            Next: {STEPS[step]?.label} <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSubmit('pending')}
            className="px-6 py-3 rounded-xl bg-[#036e26] hover:bg-[#025a1f] text-white text-sm font-extrabold shadow-md flex items-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> {saving ? 'Submitting...' : 'Submit for Approval'}
          </button>
        )}
      </div>
    </div>
  );
}
