import React, { useEffect, useState } from "react";
import { Plus, Trash2, Edit2, X, Save, Upload, FolderTree, Layers, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "react-toastify";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api";

const WEAR_TYPE_OPTIONS = [
  "Top Outer Wear",
  "Ethnic Wear",
  "Bottom Wear",
  "Full Body / Dress",
  "Footwear",
  "Accessories",
];

const DEFAULT_MEASUREMENT_FIELDS = ["Bust", "Waist", "Hip", "Length", "Shoulder"];

const EMPTY_FORM = {
  name: "",
  gender: "Women",
  wear_type: "Top Outer Wear",
  image_url: "",
  customer_size_chart_url: "",
  vendor_size_chart_url: "",
  subcategories: [],
  types: [],
  collections: [],
  models: [],
  custom_fields: [],
  size_config: {
    use_size: true,
    input_type: "manual", // 'manual' | 'free'
    measurement_fields: ["Bust", "Waist", "Length"],
  },
};

export function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editCategory, setEditCategory] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [newSub, setNewSub] = useState("");
  const [newType, setNewType] = useState("");
  const [newCollection, setNewCollection] = useState("");
  const [newMeasureField, setNewMeasureField] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isNew, setIsNew] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${BACKEND_URL}/admin/categories`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (data.categories) setCategories(data.categories);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFieldImageUpload = async (e, fieldKey) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const token = localStorage.getItem("token");
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch(`${BACKEND_URL}/admin/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });
      const data = await res.json();
      if (data.url) {
        setFormData((prev) => ({ ...prev, [fieldKey]: data.url }));
      } else {
        toast.error("Upload failed");
      }
    } catch {
      toast.error("Upload error");
    } finally {
      setUploading(false);
    }
  };

  const handleAdd = () => {
    setFormData(EMPTY_FORM);
    setNewSub("");
    setNewType("");
    setNewCollection("");
    setNewMeasureField("");
    setEditCategory({});
    setIsNew(true);
  };

  const handleEdit = (cat) => {
    const parseArr = (v) => (Array.isArray(v) ? v : typeof v === "string" ? (() => { try { return JSON.parse(v); } catch { return []; } })() : []);
    const rawSizeCfg = typeof cat.size_config === "string" ? (() => { try { return JSON.parse(cat.size_config); } catch { return {}; } })() : (cat.size_config || {});
    setFormData({
      name: cat.name || "",
      gender: cat.gender === "Men" ? "Men" : "Women",
      wear_type: cat.wear_type || "Top Outer Wear",
      image_url: cat.image_url || "",
      customer_size_chart_url: cat.customer_size_chart_url || "",
      vendor_size_chart_url: cat.vendor_size_chart_url || "",
      subcategories: parseArr(cat.subcategories),
      types: parseArr(cat.types).length > 0 ? parseArr(cat.types) : parseArr(cat.models),
      collections: parseArr(cat.collections),
      models: parseArr(cat.models),
      custom_fields: parseArr(cat.custom_fields),
      size_config: {
        use_size: rawSizeCfg.use_size !== undefined ? Boolean(rawSizeCfg.use_size) : true,
        input_type: rawSizeCfg.input_type || "manual",
        measurement_fields: Array.isArray(rawSizeCfg.measurement_fields) && rawSizeCfg.measurement_fields.length > 0
          ? rawSizeCfg.measurement_fields
          : ["Bust", "Waist", "Length"],
      },
    });
    setNewSub("");
    setNewType("");
    setNewCollection("");
    setNewMeasureField("");
    setEditCategory(cat);
    setIsNew(false);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this category?")) return;
    try {
      const token = localStorage.getItem("token");
      await fetch(`${BACKEND_URL}/admin/categories/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      toast.success("Category deleted");
      fetchCategories();
    } catch {
      toast.error("Delete failed");
    }
  };

  const addChip = (field, value, setter) => {
    const t = value.trim();
    if (!t) return;
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field]?.includes(t) ? prev[field] : [...(prev[field] || []), t],
    }));
    setter("");
  };

  const removeChip = (field, val) => {
    setFormData((prev) => ({
      ...prev,
      [field]: (prev[field] || []).filter((item) => item !== val),
    }));
  };

  const toggleMeasurementField = (field) => {
    setFormData((prev) => {
      const cur = prev.size_config?.measurement_fields || [];
      const next = cur.includes(field) ? cur.filter((f) => f !== field) : [...cur, field];
      return { ...prev, size_config: { ...prev.size_config, measurement_fields: next } };
    });
  };

  const addCustomMeasurementField = () => {
    const t = newMeasureField.trim();
    if (!t) return;
    setFormData((prev) => {
      const cur = prev.size_config?.measurement_fields || [];
      return {
        ...prev,
        size_config: {
          ...prev.size_config,
          measurement_fields: cur.includes(t) ? cur : [...cur, t],
        },
      };
    });
    setNewMeasureField("");
  };

  const handleSave = async () => {
    if (!formData.name.trim()) return toast.error("Category name is required");
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const url = isNew ? `${BACKEND_URL}/admin/categories` : `${BACKEND_URL}/admin/categories/${editCategory.id}`;
      const payload = {
        ...formData,
        name: formData.name.trim(),
        models: formData.types, // keep models synced for backward compatibility
      };
      const res = await fetch(url, {
        method: isNew ? "POST" : "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Save failed");
      toast.success(isNew ? "Category created!" : "Category updated!");
      setEditCategory(null);
      fetchCategories();
    } catch {
      toast.error("Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-gray-200 border-t-[#036e26] rounded-full animate-spin" />
      </div>
    );
  }

  const allMeasurementOptions = Array.from(
    new Set([...DEFAULT_MEASUREMENT_FIELDS, ...(formData.size_config?.measurement_fields || [])])
  );

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Category &amp; Product Structure</h1>
          <p className="text-gray-500 text-xs mt-0.5">
            Configure Gender (Men / Women), Wear Type, Subcategories (Fabric), Types, Collections &amp; Size Rules
          </p>
        </div>
        <button
          onClick={handleAdd}
          className="flex items-center gap-2 bg-[#012980] hover:bg-blue-900 text-white px-5 py-2.5 rounded-xl text-sm font-bold transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add New Category
        </button>
      </div>

      {/* Category Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {categories.map((cat) => {
          const subs = Array.isArray(cat.subcategories) ? cat.subcategories : [];
          const types = Array.isArray(cat.types) && cat.types.length > 0 ? cat.types : (Array.isArray(cat.models) ? cat.models : []);
          const cols = Array.isArray(cat.collections) ? cat.collections : [];
          return (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs"
            >
              <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-3 min-w-0">
                  {cat.image_url ? (
                    <img src={cat.image_url} alt={cat.name} className="w-11 h-11 rounded-xl object-cover border border-gray-200 shrink-0" />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#012980] flex items-center justify-center shrink-0">
                      <FolderTree className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-extrabold text-gray-900 truncate">{cat.name}</h3>
                      {cat.gender && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800">
                          {cat.gender}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 truncate">{cat.wear_type || "General Apparel"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => handleEdit(cat)} className="p-2 text-gray-500 hover:text-[#012980] rounded-lg hover:bg-blue-50">
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(cat.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-5 space-y-3 text-xs">
                <div>
                  <span className="font-bold text-gray-400 uppercase text-[10px] block mb-1">Subcategories (Fabric)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {subs.length > 0 ? subs.map((s, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold">{s}</span>
                    )) : <span className="text-gray-400 italic">None</span>}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-gray-400 uppercase text-[10px] block mb-1">Types (Style / Design)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {types.length > 0 ? types.map((t, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 font-semibold">{t}</span>
                    )) : <span className="text-gray-400 italic">None</span>}
                  </div>
                </div>
                <div>
                  <span className="font-bold text-gray-400 uppercase text-[10px] block mb-1">Collections (Occasion)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {cols.length > 0 ? cols.map((c, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-semibold">{c}</span>
                    )) : <span className="text-gray-400 italic">None</span>}
                  </div>
                </div>
              </div>
            </motion.div>
          );
        })}

        {categories.length === 0 && (
          <div className="col-span-full bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-500">
            No categories created yet. Click &ldquo;Add New Category&rdquo; to get started.
          </div>
        )}
      </div>

      {/* Category Setup + Live Structure Preview Modal */}
      {editCategory && (
        <div className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-3 sm:p-5">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] overflow-hidden flex flex-col shadow-2xl"
          >
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-[#4c1d95] via-[#6d28d9] to-[#7c3aed] text-white flex items-center justify-between shrink-0">
              <div>
                <h2 className="text-lg font-extrabold">{isNew ? "Add New Category (Complete Setup)" : `Edit Category: ${formData.name}`}</h2>
                <p className="text-xs text-purple-100">Create • Configure • Control (Categories, Subcategories, Types, Collections, Size Rules)</p>
              </div>
              <button onClick={() => setEditCategory(null)} className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body: Left Setup Form + Right Live Preview */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left 8 cols: 5-part setup */}
              <div className="lg:col-span-8 space-y-5">
                {/* 1. Category Basic Details */}
                <div className="p-4 rounded-2xl border border-gray-200 bg-gray-50/40 space-y-4">
                  <h3 className="text-xs font-extrabold text-purple-900 uppercase tracking-wider">1. Category Basic Details</h3>
                  <div>
                    <label className="text-xs font-bold text-gray-700 block mb-1.5">Gender * (Men / Women only)</label>
                    <div className="grid grid-cols-2 gap-2.5 max-w-xs">
                      {["Men", "Women"].map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => setFormData((p) => ({ ...p, gender: g }))}
                          className={`py-2 px-4 rounded-xl text-xs font-extrabold border transition-all ${
                            formData.gender === g
                              ? "bg-[#6d28d9] text-white border-[#6d28d9] shadow-sm"
                              : "bg-white text-gray-700 border-gray-200 hover:border-purple-300"
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Wear Type *</label>
                      <select
                        value={WEAR_TYPE_OPTIONS.includes(formData.wear_type) ? formData.wear_type : "__other__"}
                        onChange={(e) => {
                          const v = e.target.value;
                          setFormData((p) => ({ ...p, wear_type: v === "__other__" ? "" : v }));
                        }}
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-gray-200 text-sm font-semibold"
                      >
                        {WEAR_TYPE_OPTIONS.map((w) => (
                          <option key={w} value={w}>{w}</option>
                        ))}
                        <option value="__other__">Other (Type your own)</option>
                      </select>
                      {!WEAR_TYPE_OPTIONS.includes(formData.wear_type) && (
                        <input
                          type="text"
                          value={formData.wear_type}
                          onChange={(e) => setFormData((p) => ({ ...p, wear_type: e.target.value }))}
                          placeholder="Type your wear type (e.g. Winter Wear, Sleepwear)"
                          className="mt-2 w-full px-3 py-2 rounded-xl bg-white border border-purple-300 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                        />
                      )}
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-700 block mb-1">Category Name *</label>
                      <input
                        value={formData.name}
                        onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                        placeholder="e.g. Dress, Saree, Kurta"
                        className="w-full px-3 py-2.5 rounded-xl bg-white border border-gray-200 text-sm"
                      />
                    </div>
                  </div>

                  {/* Category Image + Customer/Vendor Size Charts */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="p-2.5 bg-white rounded-xl border border-gray-200">
                      <label className="text-[11px] font-bold text-gray-700 block mb-1">Category Image</label>
                      {formData.image_url && <img src={formData.image_url} alt="" className="w-full h-16 object-cover rounded-lg mb-1.5" />}
                      <label className="inline-flex items-center gap-1 text-xs font-bold text-[#6d28d9] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> {uploading ? "Uploading..." : "Upload Image"}
                        <input type="file" accept="image/*" onChange={(e) => handleFieldImageUpload(e, "image_url")} className="hidden" />
                      </label>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl border border-gray-200">
                      <label className="text-[11px] font-bold text-gray-700 block mb-1">Customer Size Chart</label>
                      {formData.customer_size_chart_url && <img src={formData.customer_size_chart_url} alt="" className="w-full h-16 object-contain rounded-lg mb-1.5" />}
                      <label className="inline-flex items-center gap-1 text-xs font-bold text-[#6d28d9] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> Upload Chart
                        <input type="file" accept="image/*" onChange={(e) => handleFieldImageUpload(e, "customer_size_chart_url")} className="hidden" />
                      </label>
                    </div>
                    <div className="p-2.5 bg-white rounded-xl border border-gray-200">
                      <label className="text-[11px] font-bold text-gray-700 block mb-1">Vendor Size Chart</label>
                      {formData.vendor_size_chart_url && <img src={formData.vendor_size_chart_url} alt="" className="w-full h-16 object-contain rounded-lg mb-1.5" />}
                      <label className="inline-flex items-center gap-1 text-xs font-bold text-[#6d28d9] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" /> Upload Chart
                        <input type="file" accept="image/*" onChange={(e) => handleFieldImageUpload(e, "vendor_size_chart_url")} className="hidden" />
                      </label>
                    </div>
                  </div>
                </div>

                {/* 2. Subcategories (Fabric / Material) */}
                <div className="p-4 rounded-2xl border border-gray-200 space-y-3">
                  <h3 className="text-xs font-extrabold text-purple-900 uppercase tracking-wider">2. Add Subcategories (Fabric / Material)</h3>
                  <div className="flex gap-2">
                    <input
                      value={newSub}
                      onChange={(e) => setNewSub(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChip("subcategories", newSub, setNewSub); } }}
                      placeholder="e.g. Cotton, Silk, Linen, Rayon"
                      className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm"
                    />
                    <button type="button" onClick={() => addChip("subcategories", newSub, setNewSub)} className="px-4 py-2 bg-[#6d28d9] text-white rounded-xl text-xs font-bold">+ Add</button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {formData.subcategories.map((s) => (
                      <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 border border-purple-200 text-xs font-semibold text-purple-800">
                        {s}
                        <button type="button" onClick={() => removeChip("subcategories", s)}><X className="w-3 h-3 text-red-500" /></button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* 3. Types (Style / Design) */}
                <div className="p-4 rounded-2xl border border-gray-200 space-y-3">
                  <h3 className="text-xs font-extrabold text-purple-900 uppercase tracking-wider">3. Add Types (Style / Design)</h3>
                  <div className="flex gap-2">
                    <input
                      value={newType}
                      onChange={(e) => setNewType(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChip("types", newType, setNewType); } }}
                      placeholder="e.g. A-Line, Anarkali, Maxi, Straight Cut"
                      className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm"
                    />
                    <button type="button" onClick={() => addChip("types", newType, setNewType)} className="px-4 py-2 bg-[#6d28d9] text-white rounded-xl text-xs font-bold">+ Add</button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {formData.types.map((t) => (
                      <span key={t} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-800">
                        {t}
                        <button type="button" onClick={() => removeChip("types", t)}><X className="w-3 h-3 text-red-500" /></button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* 4. Collections (Use / Occasion) */}
                <div className="p-4 rounded-2xl border border-gray-200 space-y-3">
                  <h3 className="text-xs font-extrabold text-purple-900 uppercase tracking-wider">4. Add Collections (Use / Occasion)</h3>
                  <div className="flex gap-2">
                    <input
                      value={newCollection}
                      onChange={(e) => setNewCollection(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addChip("collections", newCollection, setNewCollection); } }}
                      placeholder="e.g. Casual Wear, Party Wear, Wedding Wear, Festive Wear"
                      className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm"
                    />
                    <button type="button" onClick={() => addChip("collections", newCollection, setNewCollection)} className="px-4 py-2 bg-[#6d28d9] text-white rounded-xl text-xs font-bold">+ Add</button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {formData.collections.map((c) => (
                      <span key={c} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800">
                        {c}
                        <button type="button" onClick={() => removeChip("collections", c)}><X className="w-3 h-3 text-red-500" /></button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* 5. Size & Measurement Rules */}
                <div className="p-4 rounded-2xl border border-gray-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold text-purple-900 uppercase tracking-wider">5. Size &amp; Options (for this Category)</h3>
                    <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.size_config?.use_size}
                        onChange={(e) => setFormData((p) => ({ ...p, size_config: { ...p.size_config, use_size: e.target.checked } }))}
                        className="w-4 h-4 accent-[#6d28d9]"
                      />
                      Use Size?
                    </label>
                  </div>

                  {formData.size_config?.use_size && (
                    <div className="space-y-3 pt-1">
                      <div className="flex flex-wrap gap-4 text-xs font-semibold">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="sizeInputType"
                            checked={formData.size_config?.input_type === "manual"}
                            onChange={() => setFormData((p) => ({ ...p, size_config: { ...p.size_config, input_type: "manual" } }))}
                            className="accent-[#6d28d9]"
                          />
                          Manual Measurements (Vendor enters Bust/Waist/Length etc.)
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="sizeInputType"
                            checked={formData.size_config?.input_type === "free"}
                            onChange={() => setFormData((p) => ({ ...p, size_config: { ...p.size_config, input_type: "free" } }))}
                            className="accent-[#6d28d9]"
                          />
                          Free Size (One size for all)
                        </label>
                      </div>

                      {formData.size_config?.input_type === "manual" && (
                        <div className="space-y-2">
                          <p className="text-[11px] font-bold text-gray-500">Measurement Fields (Select / Add):</p>
                          <div className="flex flex-wrap gap-2">
                            {allMeasurementOptions.map((mf) => {
                              const checked = (formData.size_config?.measurement_fields || []).includes(mf);
                              return (
                                <label key={mf} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${checked ? "bg-purple-50 border-purple-400 text-purple-900" : "bg-white border-gray-200 text-gray-600"}`}>
                                  <input type="checkbox" checked={checked} onChange={() => toggleMeasurementField(mf)} className="accent-[#6d28d9]" />
                                  {mf}
                                </label>
                              );
                            })}
                          </div>
                          <div className="flex gap-2 max-w-xs pt-1">
                            <input
                              value={newMeasureField}
                              onChange={(e) => setNewMeasureField(e.target.value)}
                              placeholder="Custom field (e.g. Sleeve)"
                              className="flex-1 px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs"
                            />
                            <button type="button" onClick={addCustomMeasurementField} className="px-3 py-1.5 bg-gray-900 text-white rounded-lg text-xs font-bold">
                              + Add Field
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right 4 cols: Live Category Preview (Structure) */}
              <div className="lg:col-span-4">
                <div className="sticky top-0 rounded-2xl border border-purple-200 bg-purple-50/40 p-4 space-y-4">
                  <div className="flex items-center gap-2 border-b border-purple-200/70 pb-3">
                    <Sparkles className="w-4 h-4 text-[#6d28d9]" />
                    <h3 className="font-extrabold text-sm text-[#4c1d95]">Category Preview (Structure)</h3>
                  </div>
                  <div className="bg-white rounded-xl p-3.5 border border-purple-100 space-y-3 text-xs">
                    <div>
                      <p className="font-extrabold text-base text-gray-900">{formData.name || "Category Name"}</p>
                      <p className="text-[11px] text-purple-700 font-bold">{formData.gender} • {formData.wear_type}</p>
                    </div>
                    <div>
                      <p className="font-bold text-gray-500 uppercase text-[10px]">Subcategories (Fabric)</p>
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-gray-700">
                        {formData.subcategories.length > 0 ? formData.subcategories.map((s) => <li key={s}>{s}</li>) : <li className="text-gray-400 italic">None added</li>}
                      </ul>
                    </div>
                    <div>
                      <p className="font-bold text-gray-500 uppercase text-[10px]">Types (Style)</p>
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-gray-700">
                        {formData.types.length > 0 ? formData.types.map((t) => <li key={t}>{t}</li>) : <li className="text-gray-400 italic">None added</li>}
                      </ul>
                    </div>
                    <div>
                      <p className="font-bold text-gray-500 uppercase text-[10px]">Collections (Occasion)</p>
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-gray-700">
                        {formData.collections.length > 0 ? formData.collections.map((c) => <li key={c}>{c}</li>) : <li className="text-gray-400 italic">None added</li>}
                      </ul>
                    </div>
                    <div className="pt-2 border-t border-gray-100">
                      <p className="font-bold text-gray-500 uppercase text-[10px]">Size Rule</p>
                      <p className="font-semibold text-gray-800 mt-0.5">
                        {!formData.size_config?.use_size
                          ? "No Size Required"
                          : formData.size_config?.input_type === "free"
                          ? "Free Size (One size for all)"
                          : `Manual: ${(formData.size_config?.measurement_fields || []).join(", ")}`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3 shrink-0">
              <button type="button" onClick={() => setEditCategory(null)} className="px-5 py-2.5 rounded-xl border border-gray-200 bg-white text-gray-700 text-xs font-bold">
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving || uploading || !formData.name.trim()}
                className="px-6 py-2.5 rounded-xl bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-xs font-extrabold flex items-center gap-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : isNew ? "Create Category" : "Save Category"}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
