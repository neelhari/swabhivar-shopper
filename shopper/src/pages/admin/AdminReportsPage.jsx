import React, { useEffect, useState, useMemo } from "react";
import { Download, DollarSign, ShoppingBag, Store, Users, Calendar, Percent } from "lucide-react";

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api";

export function AdminReportsPage() {
  const [activeTab, setActiveTab] = useState("financial"); // 'financial' | 'vendors' | 'customers'
  const [financialSubTab, setFinancialSubTab] = useState("successful"); // 'successful' | 'cancelled' | 'returned'
  const [periodFilter, setPeriodFilter] = useState("monthly"); // 'daily' | 'monthly' | 'yearly' | 'custom'
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [orders, setOrders] = useState([]);
  const [returns, setReturns] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    const headers = { Authorization: `Bearer ${token}` };

    Promise.all([
      fetch(`${BACKEND_URL}/admin/orders`, { headers }).then(r => r.json()).catch(() => ({})),
      fetch(`${BACKEND_URL}/returns/admin/list`, { headers }).then(r => r.json()).catch(() => ({})),
      fetch(`${BACKEND_URL}/admin/vendors`, { headers }).then(r => r.json()).catch(() => ({})),
      fetch(`${BACKEND_URL}/admin/users`, { headers }).then(r => r.json()).catch(() => ({})),
    ])
      .then(([ordData, retData, venData, custData]) => {
        setOrders(ordData?.orders || []);
        setReturns(retData?.returns || []);
        setVendors(venData?.vendors || []);
        setCustomers(custData?.users || custData?.customers || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter(o => {
      const d = new Date(o.created_at);
      if (periodFilter === "daily") {
        return d.toDateString() === now.toDateString();
      }
      if (periodFilter === "monthly") {
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      }
      if (periodFilter === "yearly") {
        return d.getFullYear() === now.getFullYear();
      }
      if (periodFilter === "custom") {
        if (startDate && d < new Date(startDate)) return false;
        if (endDate && d > new Date(`${endDate}T23:59:59`)) return false;
      }
      return true;
    });
  }, [orders, periodFilter, startDate, endDate]);

  const financialRows = useMemo(() => {
    const isCancelled = (o) => String(o.status || "").toLowerCase() === "cancelled";
    const isReturned = (o) => String(o.status || "").toLowerCase().includes("return");

    const list = filteredOrders.filter(o => {
      if (financialSubTab === "cancelled") return isCancelled(o);
      if (financialSubTab === "returned") return isReturned(o);
      return !isCancelled(o) && !isReturned(o);
    });

    return list.map(o => {
      const paid = parseFloat(o.total || 0);
      const delivery = parseFloat(o.delivery_charge || o.shipping_fee || 0);
      const productAmt = Math.max(0, paid - delivery);
      const referral = parseFloat(o.referral_commission || 0);
      const offerExpense = parseFloat(o.offer_discount_amount || o.offer_wallet_credit || 0);

      if (financialSubTab === "cancelled") {
        const deduction4 = Number((productAmt * 0.04).toFixed(2));
        const totalDeductions = Number((delivery + deduction4).toFixed(2));
        const refundAmt = String(o.payment_method || "").toLowerCase() === "cod" ? 0 : Number(Math.max(0, productAmt - deduction4).toFixed(2));
        return {
          id: o.order_number || o.id,
          products: (o.items || []).map(i => `${i.product?.name || i.name || "Item"} ×${i.qty || 1}`).join(", ") || "Order Items",
          paid,
          vendorAmt: 0,
          commission: deduction4,
          referral: 0,
          delivery,
          deductions: totalDeductions,
          refund: refundAmt,
          platformRevenue: Number((deduction4 - offerExpense).toFixed(2)),
          offerExpense,
        };
      }

      if (financialSubTab === "returned") {
        const returnDelivery = parseFloat(o.return_delivery_charge || delivery);
        const deduction8 = Number((productAmt * 0.08).toFixed(2));
        const totalDeductions = Number((delivery + returnDelivery + deduction8).toFixed(2));
        const refundAmt = Number(Math.max(0, paid - totalDeductions).toFixed(2));
        return {
          id: o.order_number || o.id,
          products: (o.items || []).map(i => `${i.product?.name || i.name || "Item"} ×${i.qty || 1}`).join(", ") || "Order Items",
          paid,
          vendorAmt: 0,
          commission: deduction8,
          referral: 0,
          delivery: Number((delivery + returnDelivery).toFixed(2)),
          deductions: totalDeductions,
          refund: refundAmt,
          platformRevenue: Number((deduction8 - offerExpense).toFixed(2)),
          offerExpense,
        };
      }

      // Successful Order (5% Commission)
      const commission = Number((productAmt * 0.05).toFixed(2));
      const vendorAmt = Number(Math.max(0, productAmt - commission).toFixed(2));
      const totalDeductions = Number((commission + referral + delivery + offerExpense).toFixed(2));
      const platformRevenue = Number((commission - referral - offerExpense).toFixed(2));
      return {
        id: o.order_number || o.id,
        products: (o.items || []).map(i => `${i.product?.name || i.name || "Item"} ×${i.qty || 1}`).join(", ") || "Order Items",
        paid,
        vendorAmt,
        commission,
        referral,
        delivery,
        deductions: totalDeductions,
        refund: 0,
        platformRevenue,
        offerExpense,
      };
    });
  }, [filteredOrders, financialSubTab]);

  const summary = useMemo(() => {
    return financialRows.reduce(
      (acc, r) => ({
        paid: acc.paid + r.paid,
        vendorAmt: acc.vendorAmt + r.vendorAmt,
        commission: acc.commission + r.commission,
        offerExpense: acc.offerExpense + r.offerExpense,
        platformRevenue: acc.platformRevenue + r.platformRevenue,
      }),
      { paid: 0, vendorAmt: 0, commission: 0, offerExpense: 0, platformRevenue: 0 }
    );
  }, [financialRows]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-4 border-gray-200 border-t-[#036e26] rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">Financial Reports & Performance</h1>
          <p className="text-gray-500 text-xs mt-0.5">Order-level financial breakdown, offer expenses, vendor &amp; customer performance</p>
        </div>

        {/* Main Section Tabs */}
        <div className="flex bg-white border border-gray-200 rounded-xl p-1 gap-1 shadow-2xs">
          {[
            { id: "financial", label: "Financial Reports" },
            { id: "vendors", label: "Vendor Performance" },
            { id: "customers", label: "Customer Performance" },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                activeTab === t.id ? "bg-[#012980] text-white" : "text-gray-600 hover:bg-gray-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Period Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-2xs flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600">
          <Calendar className="w-4 h-4 text-[#012980]" />
          <span>Period:</span>
        </div>
        {["daily", "monthly", "yearly", "custom"].map(p => (
          <button
            key={p}
            onClick={() => setPeriodFilter(p)}
            className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize border transition-colors ${
              periodFilter === p
                ? "bg-[#012980] text-white border-[#012980]"
                : "bg-gray-50 text-gray-700 border-gray-200 hover:border-gray-300"
            }`}
          >
            {p === "custom" ? "Custom Date Range" : p}
          </button>
        ))}
        {periodFilter === "custom" && (
          <div className="flex items-center gap-2 text-xs">
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="border border-gray-200 rounded-lg px-2.5 py-1.5" />
            <span className="text-gray-400">to</span>
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="border border-gray-200 rounded-lg px-2.5 py-1.5" />
          </div>
        )}
      </div>

      {activeTab === "financial" && (
        <>
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
              <p className="text-[11px] font-bold text-gray-400 uppercase">Customer Paid</p>
              <p className="text-2xl font-black text-gray-900 mt-1">₹{summary.paid.toLocaleString("en-IN")}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
              <p className="text-[11px] font-bold text-gray-400 uppercase">Vendor Amount</p>
              <p className="text-2xl font-black text-blue-700 mt-1">₹{summary.vendorAmt.toLocaleString("en-IN")}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs">
              <p className="text-[11px] font-bold text-gray-400 uppercase flex items-center gap-1"><Percent className="w-3 h-3" /> Offer Expenses</p>
              <p className="text-2xl font-black text-orange-600 mt-1">₹{summary.offerExpense.toLocaleString("en-IN")}</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-emerald-200 bg-emerald-50/30 shadow-2xs">
              <p className="text-[11px] font-bold text-emerald-700 uppercase">Final Platform Revenue</p>
              <p className="text-2xl font-black text-emerald-700 mt-1">₹{summary.platformRevenue.toLocaleString("en-IN")}</p>
            </div>
          </div>

          {/* 3 Subsections: Successful / Cancelled / Returned */}
          <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-gray-50/60">
              <div className="flex gap-2">
                {[
                  { id: "successful", label: "Successful Orders" },
                  { id: "cancelled", label: "Cancelled Orders" },
                  { id: "returned", label: "Returned Orders" },
                ].map(st => (
                  <button
                    key={st.id}
                    onClick={() => setFinancialSubTab(st.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                      financialSubTab === st.id
                        ? "bg-[#036e26] text-white border-[#036e26]"
                        : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
              <span className="text-xs font-bold text-gray-500">{financialRows.length} orders</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Order ID &amp; Product</th>
                    <th className="py-3 px-3">Paid</th>
                    <th className="py-3 px-3">Vendor Amt</th>
                    <th className="py-3 px-3">Commission</th>
                    <th className="py-3 px-3">Referral</th>
                    <th className="py-3 px-3">Delivery</th>
                    <th className="py-3 px-3">Deductions</th>
                    <th className="py-3 px-3">Refund</th>
                    <th className="py-3 px-4 text-right">Platform Rev</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {financialRows.length === 0 ? (
                    <tr><td colSpan="9" className="py-10 text-center text-gray-400">No orders in this period.</td></tr>
                  ) : financialRows.map((r, i) => (
                    <tr key={`${r.id}-${i}`} className="hover:bg-gray-50/70">
                      <td className="py-3 px-4 max-w-[240px]">
                        <div className="font-bold text-gray-900 font-mono">{r.id}</div>
                        <div className="text-[11px] text-gray-500 truncate">{r.products}</div>
                      </td>
                      <td className="py-3 px-3 font-bold">₹{r.paid}</td>
                      <td className="py-3 px-3 text-blue-700 font-semibold">₹{r.vendorAmt}</td>
                      <td className="py-3 px-3">₹{r.commission}</td>
                      <td className="py-3 px-3">₹{r.referral}</td>
                      <td className="py-3 px-3">₹{r.delivery}</td>
                      <td className="py-3 px-3 text-amber-700 font-semibold">₹{r.deductions}</td>
                      <td className="py-3 px-3 text-rose-700 font-semibold">₹{r.refund}</td>
                      <td className="py-3 px-4 text-right font-extrabold text-emerald-700">₹{r.platformRevenue}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === "vendors" && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Store className="w-4 h-4 text-[#012980]" />
            <h2 className="font-bold text-gray-900 text-sm">Vendor Performance</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Vendor Store</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4">Fulfilment Rate</th>
                  <th className="py-3 px-4">Returns</th>
                  <th className="py-3 px-4">Avg Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {vendors.length === 0 ? (
                  <tr><td colSpan="5" className="py-10 text-center text-gray-400">No vendor performance data yet.</td></tr>
                ) : vendors.map(v => {
                  const vOrders = filteredOrders.filter(o => Number(o.vendor_id) === Number(v.id));
                  const vDelivered = vOrders.filter(o => String(o.status).toLowerCase() === "delivered").length;
                  const vReturns = returns.filter(r => Number(r.vendor_id) === Number(v.id)).length;
                  const rate = vOrders.length > 0 ? Math.round((vDelivered / vOrders.length) * 100) : 100;
                  return (
                    <tr key={v.id} className="hover:bg-gray-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-gray-900">{v.business_name || v.store_name || v.name}</p>
                        <p className="text-[11px] text-gray-500">{v.name} • {v.phone || v.email}</p>
                        {(v.pickup_city || v.pickup_state || v.address) && (
                          <p className="text-[10px] text-gray-400">{[v.pickup_city, v.pickup_state].filter(Boolean).join(', ') || v.address}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold">{vOrders.length}</td>
                      <td className="py-3 px-4 text-emerald-700 font-bold">{rate}%</td>
                      <td className="py-3 px-4 text-amber-700 font-semibold">{vReturns}</td>
                      <td className="py-3 px-4 font-bold">★ {v.rating || "4.5"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "customers" && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center gap-2">
            <Users className="w-4 h-4 text-[#012980]" />
            <h2 className="font-bold text-gray-900 text-sm">Customer Performance</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Total Orders</th>
                  <th className="py-3 px-4">Returns</th>
                  <th className="py-3 px-4">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customers.length === 0 ? (
                  <tr><td colSpan="4" className="py-10 text-center text-gray-400">No customer data yet.</td></tr>
                ) : customers.map(c => {
                  const cOrders = filteredOrders.filter(o => Number(o.user_id) === Number(c.id));
                  const cReturns = returns.filter(r => Number(r.user_id) === Number(c.id)).length;
                  const spent = cOrders.reduce((s, o) => s + parseFloat(o.total || 0), 0);
                  return (
                    <tr key={c.id} className="hover:bg-gray-50/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-gray-900">{c.name || c.email}</p>
                        <p className="text-[11px] text-gray-500">{c.email}{c.phone ? ` • ${c.phone}` : ''}</p>
                        {(c.city || c.state || c.address) && (
                          <p className="text-[10px] text-gray-400">{[c.city, c.state].filter(Boolean).join(', ') || c.address}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-semibold">{cOrders.length}</td>
                      <td className="py-3 px-4 text-amber-700 font-semibold">{cReturns}</td>
                      <td className="py-3 px-4 font-extrabold text-[#012980]">₹{spent.toLocaleString("en-IN")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
