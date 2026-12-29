import React, { useEffect, useState } from "react";
import { MapPin, Plus, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import { toast } from "react-toastify";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api";

export function AdminAreasPage() {
  const [areas, setAreas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stateName, setStateName] = useState("");
  const [districtName, setDistrictName] = useState("");
  const [townName, setTownName] = useState("");
  const [saving, setSaving] = useState(false);

  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  const fetchAreas = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_URL}/admin/areas`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok) setAreas(data.areas || []);
    } catch {
      toast.error("Failed to load serviceable areas");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAreas();
  }, []);

  const handleAddArea = async (e) => {
    e.preventDefault();
    if (!stateName.trim() || !districtName.trim() || !townName.trim()) {
      return toast.error("State, District, and Town/Village are all required.");
    }
    setSaving(true);
    try {
      const res = await fetch(`${BACKEND_URL}/admin/areas`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          state: stateName.trim(),
          district: districtName.trim(),
          town: townName.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add area");
      toast.success("Serviceable area added!");
      setTownName("");
      fetchAreas();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteArea = async (id) => {
    if (!confirm("Remove this serviceable area?")) return;
    try {
      const res = await fetch(`${BACKEND_URL}/admin/areas/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        toast.success("Area removed");
        setAreas(prev => prev.filter(a => a.id !== id));
      }
    } catch {
      toast.error("Failed to remove area");
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 pb-12">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
          <MapPin className="w-6 h-6 text-[#036e26]" />
          Manage Serviceable Areas
        </h1>
        <p className="text-xs text-gray-500 mt-1">
          Vendors can register only in Admin-approved State → District → Town/Village locations.
        </p>
      </div>

      {/* Add Area Form */}
      <form onSubmit={handleAddArea} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-2xs space-y-4">
        <h2 className="font-bold text-sm text-gray-900">Add Approved Location</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="State (e.g. Telangana)"
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            className="px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#036e26]"
          />
          <input
            type="text"
            placeholder="District (e.g. Jagtial)"
            value={districtName}
            onChange={(e) => setDistrictName(e.target.value)}
            className="px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#036e26]"
          />
          <input
            type="text"
            placeholder="Town / Village (e.g. Koratla)"
            value={townName}
            onChange={(e) => setTownName(e.target.value)}
            className="px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#036e26]"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#036e26] hover:bg-[#025a1f] text-white text-xs font-bold rounded-xl transition disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          {saving ? "Adding..." : "Add Location"}
        </button>
      </form>

      {/* Areas List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between bg-gray-50/60">
          <span className="font-bold text-sm text-gray-900">Approved Areas ({areas.length})</span>
        </div>
        {loading ? (
          <div className="p-10 text-center text-xs text-gray-400">Loading serviceable areas...</div>
        ) : areas.length === 0 ? (
          <div className="p-10 text-center text-xs text-gray-400">
            No serviceable areas added yet. Add a State, District, and Town above.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {areas.map(area => (
              <div key={area.id} className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-gray-50/60">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-gray-900">{area.town}</p>
                    <p className="text-xs text-gray-500">{area.district}, {area.state}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteArea(area.id)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                  aria-label="Remove area"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
