import React, { useEffect, useState } from 'react';
import { CheckCircle2, Percent, Save, ShieldCheck, Store, Infinity as InfinityIcon } from 'lucide-react';
import { toast } from 'react-toastify';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000/api';

export function AdminSubscriptionsPage() {
  const [settings, setSettings] = useState({
    free_plan_active: true,
    free_registration: true,
    unlimited_products: true,
    default_commission_percent: 5,
  });
  const [vendors, setVendors] = useState([]);
  const [vendorCommDrafts, setVendorCommDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingVendorId, setSavingVendorId] = useState(null);

  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sRes, vRes] = await Promise.all([
        fetch(`${BACKEND_URL}/subscriptions/settings`).then((r) => r.json()).catch(() => ({})),
        fetch(`${BACKEND_URL}/admin/vendors`, { headers: { Authorization: `Bearer ${token}` } }).then((r) => r.json()).catch(() => ({})),
      ]);
      if (sRes?.settings) {
        setSettings({
          free_plan_active: Boolean(sRes.settings.free_plan_active),
          free_registration: Boolean(sRes.settings.free_registration),
          unlimited_products: Boolean(sRes.settings.unlimited_products),
          default_commission_percent: Number(sRes.settings.default_commission_percent ?? 5),
        });
      }
      setVendors(vRes?.vendors || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSaveSettings = async (patch = settings) => {
    setSavingSettings(true);
    try {
      const res = await fetch(`${BACKEND_URL}/subscriptions/admin/settings`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update settings');
      setSettings({
        free_plan_active: Boolean(data.settings.free_plan_active),
        free_registration: Boolean(data.settings.free_registration),
        unlimited_products: Boolean(data.settings.unlimited_products),
        default_commission_percent: Number(data.settings.default_commission_percent ?? 5),
      });
      toast.success('Subscription & Commission settings saved!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleUpdateVendorCommission = async (vendor) => {
    const raw = vendorCommDrafts[vendor.id];
    const pct = Number(raw !== undefined ? raw : (vendor.commission_percent ?? settings.default_commission_percent));
    if (isNaN(pct) || pct < 0 || pct > 100) {
      return toast.error('Enter a valid commission percentage (0–100)');
    }
    setSavingVendorId(vendor.id);
    try {
      const res = await fetch(`${BACKEND_URL}/subscriptions/admin/vendor-commission/${vendor.id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ commission_percent: pct }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update vendor commission');
      setVendors((prev) => prev.map((v) => (v.id === vendor.id ? { ...v, commission_percent: pct } : v)));
      toast.success(`Commission updated to ${pct}% for ${vendor.store_name || vendor.name}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingVendorId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-gray-200 border-t-[#036e26] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900">Subscription &amp; Commission Management</h1>
        <p className="text-gray-500 text-xs mt-1">
          Simple Free Registration &amp; Unlimited Products plan (no subscription period) and Vendor Commission control.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Single Simple Free Plan */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 mb-2">
                <InfinityIcon className="w-3.5 h-3.5" /> Active Platform Plan
              </span>
              <h2 className="text-lg font-extrabold text-gray-900">Free Registration &amp; Unlimited Products</h2>
              <p className="text-xs text-gray-500 mt-0.5">₹0 Registration • ₹0 Subscription • No Expiry Period</p>
            </div>
            <button
              type="button"
              disabled={savingSettings}
              onClick={() => handleSaveSettings({ ...settings, free_plan_active: !settings.free_plan_active })}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition ${
                settings.free_plan_active
                  ? 'bg-[#036e26] text-white border-[#036e26]'
                  : 'bg-gray-100 text-gray-600 border-gray-200'
              }`}
            >
              {settings.free_plan_active ? 'Activated' : 'Inactive'}
            </button>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-gray-100 text-xs">
            <label className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100 cursor-pointer">
              <span className="font-bold text-gray-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Show Free Registration in Vendor App
              </span>
              <input
                type="checkbox"
                checked={settings.free_registration}
                onChange={(e) => setSettings((p) => ({ ...p, free_registration: e.target.checked }))}
                className="w-4 h-4 accent-[#036e26]"
              />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100 cursor-pointer">
              <span className="font-bold text-gray-800 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" /> Show Unlimited Products in Vendor App
              </span>
              <input
                type="checkbox"
                checked={settings.unlimited_products}
                onChange={(e) => setSettings((p) => ({ ...p, unlimited_products: e.target.checked }))}
                className="w-4 h-4 accent-[#036e26]"
              />
            </label>
          </div>

          <button
            type="button"
            disabled={savingSettings}
            onClick={() => handleSaveSettings(settings)}
            className="w-full py-2.5 bg-[#036e26] hover:bg-[#025a1f] text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> {savingSettings ? 'Saving...' : 'Save Plan Settings'}
          </button>
        </div>

        {/* 2. Commission Management */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-2xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#012980] flex items-center justify-center">
                <Percent className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-gray-900">Commission Management</h2>
                <p className="text-xs text-gray-500">Set default &amp; per-vendor commission percentage on product price</p>
              </div>
            </div>

            <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">Default Platform Commission (%)</label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  value={settings.default_commission_percent}
                  onChange={(e) => setSettings((p) => ({ ...p, default_commission_percent: e.target.value }))}
                  className="w-28 px-3 py-2 rounded-xl border border-gray-200 bg-white text-base font-extrabold text-[#012980]"
                />
                <span className="text-xs text-gray-600">% applied to successful order product price</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={savingSettings}
            onClick={() => handleSaveSettings(settings)}
            className="w-full py-2.5 bg-[#012980] hover:bg-blue-900 text-white text-xs font-extrabold rounded-xl flex items-center justify-center gap-1.5 transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> Update Default Commission
          </button>
        </div>
      </div>

      {/* Vendor-wise Commission Table */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-2xs">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2 bg-gray-50/60">
          <Store className="w-4 h-4 text-[#012980]" />
          <h2 className="font-bold text-sm text-gray-900">Vendor Commission Rates ({vendors.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 border-b border-gray-100 text-gray-500 uppercase text-[10px] font-bold">
              <tr>
                <th className="py-3 px-4">Vendor / Store</th>
                <th className="py-3 px-4">Plan</th>
                <th className="py-3 px-4">Commission %</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {vendors.map((v) => (
                <tr key={v.id} className="hover:bg-gray-50/70">
                  <td className="py-3 px-4">
                    <p className="font-bold text-gray-900">{v.store_name || v.business_name || v.name}</p>
                    <p className="text-[11px] text-gray-500">{v.name} • {v.phone || v.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Free Unlimited
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={vendorCommDrafts[v.id] !== undefined ? vendorCommDrafts[v.id] : (v.commission_percent ?? settings.default_commission_percent)}
                      onChange={(e) => setVendorCommDrafts((p) => ({ ...p, [v.id]: e.target.value }))}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white font-bold text-gray-900"
                    />
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      disabled={savingVendorId === v.id}
                      onClick={() => handleUpdateVendorCommission(v)}
                      className="px-3 py-1.5 rounded-lg bg-[#012980] hover:bg-blue-900 text-white font-bold text-[11px] disabled:opacity-50"
                    >
                      {savingVendorId === v.id ? 'Saving...' : 'Save %'}
                    </button>
                  </td>
                </tr>
              ))}
              {vendors.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-10 text-center text-gray-400">No vendors found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
