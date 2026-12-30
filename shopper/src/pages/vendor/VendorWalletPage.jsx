import React, { useState, useEffect, useMemo } from 'react';
import {
  Wallet, IndianRupee, Landmark, ArrowUpRight, ArrowDownLeft,
  Clock, AlertCircle, Building2, CheckCircle2, AlertTriangle,
  Search, Filter, X, ShieldCheck, RefreshCw, FileText
} from 'lucide-react';
import { toast } from 'react-toastify';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:5000/api";

export function VendorWalletPage() {
  const [vendor, setVendor] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [overview, setOverview] = useState({
    items: [],
    requests: [],
    summary: {
      lockedHoldAmount: 0,
      eligibleToRequestAmount: 0,
      requestedInAdminBucketAmount: 0,
      totalPaidAmount: 0,
      cancelledAmount: 0
    }
  });
  const [requestingPayout, setRequestingPayout] = useState(false);
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  // Bank Edit Modal State
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [holderName, setHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [confirmAccountNumber, setConfirmAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankSubmitting, setBankSubmitting] = useState(false);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('vendor_token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [walletRes, txRes, ovRes] = await Promise.all([
        fetch(`${BACKEND_URL}/vendorAuth/me`, { headers }).then(r => r.json()),
        fetch(`${BACKEND_URL}/vendor/transactions`, { headers }).then(r => r.json()),
        fetch(`${BACKEND_URL}/vendor/settlements-overview`, { headers }).then(r => r.json()).catch(() => null)
      ]);

      if (ovRes && ovRes.summary) {
        setOverview({
          items: ovRes.items || [],
          requests: ovRes.requests || [],
          summary: ovRes.summary
        });
      }

      if (walletRes.vendor) {
        setVendor(walletRes.vendor);
        setHolderName(walletRes.vendor.bank_account_holder_name || walletRes.vendor.name || '');
        setBankName(walletRes.vendor.bank_name || '');
        setAccountNumber(walletRes.vendor.bank_account_number || '');
        setConfirmAccountNumber(walletRes.vendor.bank_account_number || '');
        setIfscCode(walletRes.vendor.bank_ifsc_code || '');
      }
      if (txRes.transactions) {
        setTransactions(txRes.transactions);
      }
    } catch (err) {
      toast.error('Failed to load wallet data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWalletData();
  }, []);

  // Summary Metrics computed from actual transactions
  const metrics = useMemo(() => {
    const totalCredits = transactions
      .filter(t => t.type === 'credit')
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

    const totalDebits = transactions
      .filter(t => t.type === 'debit')
      .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

    const totalCommission = transactions
      .filter(t => t.type === 'credit' && t.commission_amount != null)
      .reduce((sum, t) => sum + parseFloat(t.commission_amount || 0), 0);

    const totalGross = transactions
      .filter(t => t.type === 'credit')
      .reduce((sum, t) => sum + parseFloat(t.gross_amount || t.amount || 0), 0);

    return { totalCredits, totalDebits, totalCommission, totalGross };
  }, [transactions]);

  // Filtered transactions
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const matchesType = typeFilter === 'ALL' || t.type === typeFilter;
      const term = (searchTerm || '').trim().toLowerCase();
      const matchesSearch = !term ||
        (t.order_number && String(t.order_number).toLowerCase().includes(term)) ||
        (t.bank_reference && String(t.bank_reference).toLowerCase().includes(term)) ||
        (t.description && String(t.description).toLowerCase().includes(term));
      return matchesType && matchesSearch;
    });
  }, [transactions, typeFilter, searchTerm]);

  const handleRaisePayoutRequest = async () => {
    if (!vendor?.bank_account_number || !vendor?.bank_ifsc_code) {
      toast.warn('Please save your Payout Bank Account details first.');
      openBankModal();
      return;
    }
    if ((overview.summary?.eligibleToRequestAmount || 0) <= 0) {
      toast.info('No return-completed eligible items available to request yet.');
      return;
    }
    setRequestingPayout(true);
    try {
      const token = localStorage.getItem('vendor_token');
      const res = await fetch(`${BACKEND_URL}/vendor/settlements/request`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to raise payout request');
      toast.success(data.message || 'Payout request sent to Admin bucket!');
      await fetchWalletData();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRequestingPayout(false);
    }
  };

  // Open bank modal and pre-fill with saved details
  const openBankModal = () => {
    if (vendor) {
      setHolderName(vendor.bank_account_holder_name || vendor.name || '');
      setBankName(vendor.bank_name || '');
      setAccountNumber(vendor.bank_account_number || '');
      setConfirmAccountNumber(vendor.bank_account_number || '');
      setIfscCode(vendor.bank_ifsc_code || '');
    }
    setBankModalOpen(true);
  };

  // Handle Bank Details Submission
  const handleBankDetailsSubmit = async (e) => {
    e.preventDefault();
    if (!accountNumber.trim() || !ifscCode.trim()) {
      toast.error('Account number and IFSC code are required');
      return;
    }
    if (accountNumber.trim() !== confirmAccountNumber.trim()) {
      toast.error('Bank account numbers do not match');
      return;
    }

    const cleanIfsc = ifscCode.trim().toUpperCase();

    setBankSubmitting(true);
    try {
      const token = localStorage.getItem('vendor_token');
      const res = await fetch(`${BACKEND_URL}/vendor/bank-details`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          bank_account_holder_name: holderName.trim(),
          bank_name: bankName.trim(),
          bank_account_number: accountNumber.trim(),
          bank_ifsc_code: cleanIfsc
        })
      });

      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || 'Bank details saved successfully');
        if (data.vendor) {
          setVendor(prev => ({
            ...prev,
            ...data.vendor
          }));
        }
        setBankModalOpen(false);
        await fetchWalletData();
      } else {
        toast.error(data.error || 'Failed to save bank details');
      }
    } catch (err) {
      toast.error('Failed to communicate with server');
    } finally {
      setBankSubmitting(false);
    }
  };

  const balance = parseFloat(vendor?.wallet_balance || 0);
  const debt = parseFloat(vendor?.outstanding_debt || 0);
  const bankStatus = vendor?.bank_verification_status || 'not_provided';

  return (
    <div className="space-y-6 pb-12 font-sans text-slate-900">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Wallet className="w-7 h-7 text-[#fe6603]" />
            <span>My Settlements</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Product-related earnings, platform commission deductions, settlements, and payout bank details.
          </p>
        </div>
        <button
          onClick={fetchWalletData}
          disabled={loading}
          className="self-start md:self-auto flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Payout Eligibility & Cancellation Policy Note */}
      <div className="bg-blue-50/90 border border-blue-200 rounded-xl p-4 text-blue-950 text-xs flex items-start gap-3 shadow-2xs">
        <Clock className="w-4 h-4 text-[#012980] shrink-0 mt-0.5" />
        <div className="space-y-1 leading-relaxed font-medium">
          <p>
            <strong>Eligibility Rule:</strong> You become eligible to receive your payout amount only after the order is delivered and the product&apos;s applicable return period is completed. Once eligible, click <strong>&ldquo;Raise Payout Request&rdquo;</strong> below to send your request to Admin for bank settlement (credited within 1–7 days).
          </p>
          <p className="text-blue-800">
            <strong>Cancellation &amp; Return Rule:</strong> Commission is calculated strictly on product price only. If an order or individual item is cancelled or returned, the payout for that item is automatically cancelled.
          </p>
        </div>
      </div>

      {/* Outstanding Debt Notice (if applicable) */}
      {debt > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900 text-xs flex items-start gap-3 shadow-2xs">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-bold text-sm text-amber-800">
              Outstanding Debt: ₹{debt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-amber-700 leading-relaxed">
              This balance arises from an order cancelled after its earnings were paid out. To keep your account clear, this amount will automatically be recovered from your next customer sales before funds credit to your available wallet balance.
            </p>
          </div>
        </div>
      )}

      {/* 4 Summary Metric Cards (Request-Driven Workflow) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Eligible to Request Payout Card */}
        <div className="bg-gradient-to-br from-[#022A21] to-[#044a3b] p-5 rounded-2xl text-white shadow-sm relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-200">Eligible to Request</span>
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">
              <Wallet className="w-4 h-4 text-white" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-1">
              <span className="text-xl font-bold opacity-80">₹</span>
              <h2 className="text-3xl font-extrabold tracking-tight truncate">
                {loading ? '...' : (overview.summary.eligibleToRequestAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h2>
            </div>
            <p className="text-[11px] text-white/75 mt-1">Delivered &amp; return period completed</p>
            <button
              type="button"
              onClick={handleRaisePayoutRequest}
              disabled={requestingPayout || (overview.summary.eligibleToRequestAmount || 0) <= 0}
              className="mt-3 w-full py-2 px-3 rounded-xl bg-[#fe6603] hover:bg-orange-500 text-white text-xs font-extrabold shadow-sm transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {requestingPayout ? 'Submitting Request...' : 'Raise Payout Request →'}
            </button>
          </div>
        </div>

        {/* 2. In Return Window / Pending Delivery */}
        <div className="bg-white p-5 rounded-2xl border border-amber-200 bg-amber-50/20 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">In Progress / Return Hold</span>
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-slate-400">₹</span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-amber-700 tracking-tight truncate">
                {loading ? '...' : (overview.summary.lockedHoldAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Unlocks after delivery &amp; return window</p>
          </div>
        </div>

        {/* 3. Requested (In Admin Bucket) */}
        <div className="bg-white p-5 rounded-2xl border border-blue-200 bg-blue-50/20 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#012980]">Requested (Admin Bucket)</span>
            <div className="w-8 h-8 rounded-lg bg-blue-100 text-[#012980] flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-slate-400">₹</span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#012980] tracking-tight truncate">
                {loading ? '...' : (overview.summary.requestedInAdminBucketAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">Awaiting Admin bank transfer</p>
          </div>
        </div>

        {/* 4. Total Payouts Settled */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Payouts Received</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold text-slate-400">₹</span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-emerald-700 tracking-tight truncate">
                {loading ? '...' : Math.max(overview.summary.totalPaidAmount || 0, metrics.totalDebits || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Transferred to your bank account</p>
          </div>
        </div>
      </div>

      {/* Myntra-Style Per-Item Settlement Breakdown */}
      {overview.items.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/60 flex items-center justify-between">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Item-by-Item Order Settlements (Myntra Style)</h3>
              <p className="text-[11px] text-slate-500">Each dress/unit is tracked separately on product price only</p>
            </div>
            <span className="text-xs font-bold bg-slate-200 text-slate-700 px-2.5 py-0.5 rounded-full">
              {overview.items.length} items
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px]">
                <tr>
                  <th className="py-3 px-4">Order &amp; Item ID</th>
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-3">Product Price</th>
                  <th className="py-3 px-3">Commission</th>
                  <th className="py-3 px-3">Your Net</th>
                  <th className="py-3 px-3">Order Status</th>
                  <th className="py-3 px-4 text-right">Payout Eligibility</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.items.map((it) => {
                  const pStatus = it.vendor_payout_status;
                  return (
                    <tr key={it.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-slate-900">{it.order_number}</div>
                        <div className="text-[10px] text-slate-400 font-mono">Unit #{it.unit_index}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{it.product_name}</div>
                        {it.variant_label && <div className="text-[10px] text-slate-500">{it.variant_label}</div>}
                      </td>
                      <td className="py-3 px-3 font-semibold">₹{parseFloat(it.product_amount).toFixed(2)}</td>
                      <td className="py-3 px-3 text-slate-500">-₹{parseFloat(it.commission_amount).toFixed(2)} ({it.commission_percent}%)</td>
                      <td className="py-3 px-3 font-extrabold text-emerald-700">₹{parseFloat(it.vendor_net_amount).toFixed(2)}</td>
                      <td className="py-3 px-3 capitalize font-medium text-slate-700">{it.item_status}</td>
                      <td className="py-3 px-4 text-right">
                        {pStatus === 'eligible_to_request' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                            Ready to Request
                          </span>
                        ) : pStatus === 'requested' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-blue-100 text-[#012980]">
                            Requested (In Admin Bucket)
                          </span>
                        ) : pStatus === 'paid' ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-green-100 text-green-800">
                            Paid
                          </span>
                        ) : pStatus === 'cancelled' ? (
                          <div>
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-red-100 text-red-700">
                              Payout Cancelled
                            </span>
                            {it.cancellation_reason && <div className="text-[10px] text-red-500 mt-0.5">{it.cancellation_reason}</div>}
                          </div>
                        ) : (
                          <div>
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                              Locked ({it.return_days > 0 ? `${it.return_days}d Return Hold` : 'Pending Delivery'})
                            </span>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Beneficiary Bank Account Status Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-slate-600" />
            <h3 className="font-bold text-slate-900 text-sm">Payout Bank Account</h3>
            {vendor?.bank_account_number ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" /> Bank Added (Active)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
                Not Added
              </span>
            )}
          </div>
          {vendor?.bank_account_number ? (
            <p className="text-xs text-slate-600 font-mono">
              {vendor.bank_name || 'Bank'} •••• {vendor.bank_account_number.slice(-4)} (IFSC: {vendor.bank_ifsc_code}) • {vendor.bank_account_holder_name}
            </p>
          ) : (
            <p className="text-xs text-amber-700">
              You haven't provided your bank account details yet. Please add them below so the admin can settle your payouts.
            </p>
          )}
        </div>
        <button
          onClick={openBankModal}
          className="self-start md:self-auto px-4 py-2 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-xl transition-colors shadow-2xs"
        >
          {vendor?.bank_account_number ? 'Update Bank Details' : 'Add Bank Account'}
        </button>
      </div>

      {/* Transaction History Ledger Section */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        {/* Table Toolbar */}
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-slate-600" />
            <h3 className="font-bold text-slate-900 text-sm">Detailed Transaction Ledger</h3>
            <span className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded-full font-bold">
              {filteredTransactions.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {/* Search */}
            <div className="relative min-w-[200px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search order # or UTR..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#fe6603]"
              />
            </div>

            {/* Type Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-medium">Filter:</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none"
              >
                <option value="ALL">All Transactions</option>
                <option value="credit">Order Earnings (+)</option>
                <option value="debit">Payouts (-)</option>
                <option value="reversal">Order Reversals (-)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Transactions Table / Mobile Cards */}
        {loading ? (
          <div className="py-12 text-center text-slate-400 text-sm">
            <div className="w-8 h-8 border-3 border-gray-200 border-t-[#fe6603] rounded-full animate-spin mx-auto mb-2" />
            Loading your ledger...
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="py-12 text-center text-slate-400 px-4">
            <Wallet className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="font-semibold text-slate-700 text-sm">No transactions recorded yet</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Earnings from customer purchases will appear here.</p>
          </div>
        ) : (
          <>
            {/* 1. Mobile Cards View (md:hidden) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredTransactions.map(tx => {
                const isCredit = tx.type === 'credit';
                const isDebit = tx.type === 'debit';
                const isReversal = tx.type === 'reversal';
                const amt = parseFloat(tx.amount || 0);
                const gross = tx.gross_amount != null ? parseFloat(tx.gross_amount) : null;
                const commAmt = tx.commission_amount != null ? parseFloat(tx.commission_amount) : null;
                const debtRec = parseFloat(tx.debt_recovered || 0);

                return (
                  <div key={tx.id} className="p-4 space-y-2.5">
                    {/* Top Row: Type Badge + Order Reference + Date */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${isCredit
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : isReversal
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : tx.type === 'voided'
                              ? 'bg-slate-100 text-slate-500 border border-slate-300'
                              : 'bg-red-50 text-red-700 border border-red-200'
                          }`}>
                          {isCredit ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                          {isCredit ? 'Order Earning' : isReversal ? 'Order Reversal' : tx.type === 'voided' ? 'Voided' : 'Payout'}
                        </span>
                        {tx.order_number && (
                          <span className="bg-slate-100 text-slate-700 font-mono text-[10px] px-1.5 py-0.5 rounded font-bold">
                            #{tx.order_number}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {new Date(tx.created_at).toLocaleDateString('en-IN', {
                          day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
                    </div>

                    {/* Middle Row: Net Credited/Debited with Gross info */}
                    <div className="flex items-baseline justify-between">
                      <div className="text-xs text-slate-500">
                        {gross != null ? (
                          <span>Gross: ₹{gross.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                        ) : (
                          <span>{tx.description || 'Ledger entry'}</span>
                        )}
                        {commAmt != null && (
                          <span className="text-emerald-700 ml-1.5 font-semibold">
                            (Fee: -₹{commAmt.toLocaleString()})
                          </span>
                        )}
                      </div>
                      <span className={`font-extrabold text-base ${tx.type === 'voided' ? 'line-through text-slate-400' : isCredit ? 'text-green-700' : 'text-red-600'}`}>
                        {tx.type === 'voided' ? '' : isCredit ? '+' : '-'}₹{amt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>

                    {/* Bottom Details / Reference */}
                    {(tx.bank_reference || debtRec > 0) && (
                      <div className="bg-slate-50 p-2 rounded-lg border border-slate-100 flex items-center justify-between text-[11px]">
                        {tx.bank_reference ? (
                          <span className="font-mono text-[10px] text-slate-700">
                            <strong>UTR:</strong> {tx.bank_reference}
                          </span>
                        ) : <span />}
                        {debtRec > 0 && (
                          <span className="text-amber-700 font-bold text-[10px] bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                            Debt Recovered: ₹{debtRec.toLocaleString()}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* 2. Desktop Table View (hidden md:block) */}
            <div className="overflow-x-auto hidden md:block">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    <th className="px-5 py-3.5">Date & Time</th>
                    <th className="px-5 py-3.5">Type & Reference</th>
                    <th className="px-5 py-3.5 text-right">Gross Order</th>
                    <th className="px-5 py-3.5 text-right">Commission Rate & Amt</th>
                    <th className="px-5 py-3.5 text-right">Debt Recovered</th>
                    <th className="px-5 py-3.5 text-right">Net Credited / Debited</th>
                    <th className="px-5 py-3.5">Details / Transfer Ref</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map(tx => {
                    const isCredit = tx.type === 'credit';
                    const isDebit = tx.type === 'debit';
                    const isReversal = tx.type === 'reversal';
                    const amt = parseFloat(tx.amount || 0);
                    const gross = tx.gross_amount != null ? parseFloat(tx.gross_amount) : null;
                    const commAmt = tx.commission_amount != null ? parseFloat(tx.commission_amount) : null;
                    const debtRec = parseFloat(tx.debt_recovered || 0);

                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                        {/* Date */}
                        <td className="px-5 py-3.5 whitespace-nowrap text-slate-500 text-[11px]">
                          {new Date(tx.created_at).toLocaleDateString('en-IN', {
                            day: '2-digit', month: 'short', year: 'numeric',
                            hour: '2-digit', minute: '2-digit'
                          })}
                        </td>

                        {/* Type & Order Reference */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${isCredit
                              ? 'bg-green-50 text-green-700 border border-green-200'
                              : isReversal
                                ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                : tx.type === 'voided'
                                  ? 'bg-slate-100 text-slate-500 border border-slate-300'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                              }`}>
                              {isCredit ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                              {isCredit ? 'Order Earning' : isReversal ? 'Order Reversal' : tx.type === 'voided' ? 'Voided' : 'Payout'}
                            </span>
                            {tx.order_number && (
                              <span className="bg-slate-100 text-slate-700 font-mono text-[10px] px-1.5 py-0.5 rounded font-bold">
                                {tx.order_number}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Gross Order */}
                        <td className="px-5 py-3.5 text-right font-medium text-slate-800">
                          {gross != null ? (
                            `₹${gross.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          ) : isCredit ? (
                            `₹${amt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                          ) : (
                            '-'
                          )}
                        </td>

                        {/* Commission Rate & Amount */}
                        <td className="px-5 py-3.5 text-right">
                          {commAmt != null ? (
                            <div>
                              <span className="font-bold text-emerald-700">
                                -₹{commAmt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                              <span className="text-[10px] text-slate-400 ml-1">({tx.commission_percent}%)</span>
                            </div>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        {/* Debt Recovered */}
                        <td className="px-5 py-3.5 text-right">
                          {debtRec > 0 ? (
                            <span className="font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded text-[11px]">
                              ₹{debtRec.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>

                        {/* Net Amount */}
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <span className={`font-bold text-xs ${tx.type === 'voided' ? 'line-through text-slate-400' : isCredit ? 'text-green-700' : 'text-red-600'}`}>
                            {tx.type === 'voided' ? '' : isCredit ? '+' : '-'}₹{amt.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </td>

                        {/* Details / Bank Reference */}
                        <td className="px-5 py-3.5 text-slate-600 text-[11px]">
                          {tx.bank_reference ? (
                            <div className="flex items-center gap-1 font-mono text-[10px]">
                              <span className="font-bold text-slate-500">UTR:</span>
                              <span className="bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded font-bold text-slate-800">{tx.bank_reference}</span>
                            </div>
                          ) : tx.description ? (
                            <span className="text-[10px] text-slate-400 truncate max-w-[220px] block">{tx.description}</span>
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* UPDATE BANK DETAILS MODAL */}
      {bankModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <Building2 className="w-5 h-5 text-slate-700" />
                <h3 className="font-bold text-slate-900 text-sm">Beneficiary Bank Account</h3>
              </div>
              <button
                onClick={() => setBankModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleBankDetailsSubmit} className="p-6 space-y-4 text-xs">
              <p className="text-slate-500 text-[11px] leading-relaxed">
                Enter your genuine bank account details where payout funds should be settled by the platform admin.
              </p>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Account Holder Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rahul Sharma"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#fe6603]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Bank Name</label>
                <input
                  type="text"
                  placeholder="e.g. HDFC Bank / State Bank of India"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#fe6603]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Bank Account Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 50100234567890"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#fe6603]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Confirm Bank Account Number *</label>
                <input
                  type="text"
                  required
                  placeholder="Re-enter bank account number"
                  value={confirmAccountNumber}
                  onChange={(e) => setConfirmAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#fe6603]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">IFSC Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. HDFC0001234"
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#fe6603]"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex gap-3">
                <button
                  type="button"
                  onClick={() => setBankModalOpen(false)}
                  className="flex-1 py-2 text-slate-700 font-bold border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bankSubmitting}
                  className="flex-1 py-2 bg-[#fe6603] text-white font-bold rounded-lg hover:bg-[#e55c00] disabled:opacity-50 flex items-center justify-center gap-1.5"
                >
                  {bankSubmitting ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save Bank Details</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
