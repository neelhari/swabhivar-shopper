import React, { useEffect, useState } from "react";
import { Users, Mail, Phone, Calendar, Search, MessageCircle, MapPin } from "lucide-react";
import { motion } from "framer-motion";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api";

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerDetails, setCustomerDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch(`${BACKEND_URL}/admin/users`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((d) => {
        if (d.users) setCustomers(d.users);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCustomerClick = async (customer) => {
    setSelectedCustomer(customer);
    setDetailsLoading(true);
    setCustomerDetails(null);
    try {
      const token = localStorage.getItem("token");
      // Fallback to customer object if endpoint fails, but try fetching detailed data
      const res = await fetch(`${BACKEND_URL}/admin/users/${customer.id}`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setCustomerDetails(data);
      } else {
        setCustomerDetails({ ...customer, fallback: true });
      }
    } catch (e) {
      setCustomerDetails({ ...customer, fallback: true });
    } finally {
      setDetailsLoading(false);
    }
  };

  const filtered = customers.filter(c => {
    const loc = locationFilter.trim().toLowerCase();
    const active = c.active_address || {};
    const activeLocText = `${active.state || c.state || ""} ${active.city || c.city || ""} ${active.line1 || ""} ${active.pincode || c.pincode || ""}`.toLowerCase();
    if (loc && !activeLocText.includes(loc)) return false;
    if (!search) return true;
    const term = search.toLowerCase();
    return (
      (c.name && String(c.name).toLowerCase().includes(term)) ||
      (c.email && String(c.email).toLowerCase().includes(term)) ||
      (c.phone && String(c.phone).includes(term))
    );
  });

  if (loading) return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-4 border-gray-200 border-t-[#036e26] rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customers</h1>
          <p className="text-gray-400 text-xs mt-0.5">
            {customers.length} total users {locationFilter ? `• ${filtered.length} matching "${locationFilter}"` : ''}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search customers by name, email, or phone..."
            className="w-full pl-9 pr-4 py-3 rounded-xl bg-white border border-gray-100 text-gray-900 text-sm focus:outline-none focus:border-brand-navy/30 shadow-sm" />
        </div>
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} placeholder="Search by Active Address State / City..."
            className="w-full pl-9 pr-4 py-3 rounded-xl bg-white border border-gray-100 text-gray-900 text-sm focus:outline-none focus:border-brand-navy/30 shadow-sm" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[680px]">
            <thead>
              <tr className="bg-white text-gray-900/60 text-xs uppercase tracking-wider border-b border-gray-100">
                <th className="text-left py-4 px-4 sm:px-6 font-semibold">Name</th>
                <th className="text-left py-4 px-4 sm:px-6 font-semibold">Contact</th>
                <th className="text-left py-4 px-4 sm:px-6 font-semibold">Addresses (Up to 3)</th>
                <th className="text-left py-4 px-4 sm:px-6 font-semibold">Role</th>
                <th className="text-left py-4 px-4 sm:px-6 font-semibold">Joined</th>
                <th className="text-right py-4 px-4 sm:px-6 font-semibold">WhatsApp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#036e26]/5">
              {filtered.map((customer, i) => (
                <motion.tr key={customer.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}
                  onClick={() => handleCustomerClick(customer)}
                  className="hover:bg-gray-50 transition-colors cursor-pointer">
                  <td className="py-4 px-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-900 font-bold">
                        {String(customer.name?.trim() || "U")[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{customer.name || "Unknown User"}</p>
                        {customer.is_verified ? (
                          <span className="text-[10px] text-green-600 bg-green-50 px-1.5 py-0.5 rounded flex items-center gap-1 w-fit mt-0.5">
                            Verified
                          </span>
                        ) : (
                          <span className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded flex items-center gap-1 w-fit mt-0.5">
                            Unverified
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4 sm:px-6 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs text-gray-700">
                      <Mail className="w-3.5 h-3.5" /> {customer.email}
                    </div>
                    {customer.phone && (
                      <div className="flex items-center gap-1.5 text-xs text-gray-700">
                        <Phone className="w-3.5 h-3.5" /> {customer.phone}
                      </div>
                    )}
                  </td>
                  <td className="py-4 px-4 sm:px-6 max-w-[240px]">
                    {Array.isArray(customer.addresses) && customer.addresses.length > 0 ? (
                      <div className="space-y-1 text-[11px]">
                        {customer.addresses.slice(0, 3).map((addr, aIdx) => (
                          <p key={addr.id || aIdx} className={`truncate ${aIdx === 0 ? 'font-bold text-gray-900' : 'text-gray-500'}`}>
                            {aIdx === 0 ? '★ ' : `${aIdx + 1}. `}
                            {[addr.line1, addr.city, addr.state, addr.pincode].filter(Boolean).join(', ')}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs text-gray-400">No address saved</span>
                    )}
                  </td>
                  <td className="py-4 px-4 sm:px-6">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      customer.role === "admin" ? "bg-purple-100 text-purple-700" : "bg-blue-100 text-blue-700"
                    }`}>
                      {customer.role || "user"}
                    </span>
                  </td>
                  <td className="py-4 px-4 sm:px-6 text-xs text-gray-900/60">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(customer.created_at).toLocaleDateString("en-IN")}
                    </div>
                  </td>
                  <td className="py-4 px-4 sm:px-6 text-right" onClick={(e) => e.stopPropagation()}>
                    {customer.phone ? (
                      <a
                        href={`https://wa.me/91${String(customer.phone).replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hi ${customer.name || 'Customer'}, greeting from SWABHIVAR Shopper!`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-bold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                      </a>
                    ) : <span className="text-xs text-gray-400">—</span>}
                  </td>
                </motion.tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-500">
                    No customers found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Details Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-xl relative">
            <button onClick={() => setSelectedCustomer(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-900">
              ✕
            </button>
            <div className="p-6">
              <h2 className="text-xl font-bold mb-4">Customer Details</h2>
              {detailsLoading ? (
                <div className="flex justify-center py-10">
                  <div className="w-8 h-8 border-4 border-gray-200 border-t-[#036e26] rounded-full animate-spin" />
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Basic Info */}
                  <div className="bg-gray-50 p-4 rounded-xl flex gap-4 items-center">
                    <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-2xl font-bold text-gray-600">
                      {String(selectedCustomer.name?.trim() || "U")[0].toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">{selectedCustomer.name}</h3>
                      <p className="text-sm text-gray-500">{selectedCustomer.email}</p>
                      <p className="text-sm text-gray-500">{selectedCustomer.phone}</p>
                    </div>
                  </div>
                  
                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-gray-50 p-4 rounded-xl text-center">
                      <p className="text-xs text-gray-500 mb-1">Status</p>
                      <p className="font-semibold text-sm">{selectedCustomer.is_verified ? "Verified" : "Unverified"}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-xl text-center">
                      <p className="text-xs text-gray-500 mb-1">Rating</p>
                      <p className="font-semibold text-sm">{customerDetails?.rating || "N/A"}</p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-xl text-center">
                      <p className="text-xs text-gray-500 mb-1">Referred By</p>
                      <p className="font-semibold text-sm truncate" title={customerDetails?.referred_by || "None"}>
                        {customerDetails?.referred_by || "None"}
                      </p>
                    </div>
                    <div className="bg-gray-50 p-4 rounded-xl text-center">
                      <p className="text-xs text-gray-500 mb-1">Referral Earnings</p>
                      <p className="font-semibold text-sm text-green-600">₹{customerDetails?.referral_earnings || "0"}</p>
                    </div>
                  </div>

                  {/* Order History */}
                  <div>
                    <h3 className="font-bold text-gray-900 mb-3">Order History</h3>
                    <div className="bg-gray-50 rounded-xl p-4">
                      {customerDetails?.orders && customerDetails.orders.length > 0 ? (
                        <div className="space-y-3">
                          {customerDetails.orders.map((order, idx) => (
                            <div key={idx} className="flex justify-between items-center text-sm border-b border-gray-200 pb-2 last:border-0 last:pb-0">
                              <div>
                                <p className="font-medium">Order #{order.id}</p>
                                <p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString()}</p>
                              </div>
                              <div className="text-right">
                                <p className="font-medium">₹{order.total}</p>
                                <p className="text-xs text-gray-500">{order.status}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gray-500 text-center py-4">No orders found.</p>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
