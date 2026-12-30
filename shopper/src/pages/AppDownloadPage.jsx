import React, { useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Smartphone, Store, ShoppingBag, Download, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';
import logo from '../assets/logo.png';

export function AppDownloadPage() {
  const [searchParams] = useSearchParams();
  const role = (searchParams.get('role') || 'customer').toLowerCase() === 'vendor' ? 'vendor' : 'customer';
  const refCode = (searchParams.get('ref') || searchParams.get('referral') || '').trim();

  useEffect(() => {
    if (refCode) {
      try {
        localStorage.setItem('pending_referral_code', refCode);
      } catch {}
    }
  }, [refCode]);

  const isVendor = role === 'vendor';
  const playStoreUrl = isVendor
    ? `https://play.google.com/store/apps/details?id=com.swabhivar.vendor${refCode ? `&referrer=${encodeURIComponent(`ref=${refCode}`)}` : ''}`
    : `https://play.google.com/store/apps/details?id=com.swabhivar.shoppers${refCode ? `&referrer=${encodeURIComponent(`ref=${refCode}`)}` : ''}`;

  const webSignupPath = isVendor
    ? `/vendor-signup${refCode ? `?ref=${encodeURIComponent(refCode)}` : ''}`
    : `/signup${refCode ? `?ref=${encodeURIComponent(refCode)}` : ''}`;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0b162c] via-[#012980] to-[#023e8a] flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-white/20 text-center space-y-5">
        <div className="flex justify-center">
          <img src={logo} alt="Swabhivar" className="h-16 w-auto object-contain" />
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 text-[#012980] text-xs font-extrabold border border-blue-200">
          {isVendor ? <Store className="w-4 h-4 text-[#e85d2c]" /> : <ShoppingBag className="w-4 h-4 text-[#e85d2c]" />}
          <span>{isVendor ? 'SWABHIVAR VENDOR APP' : 'SWABHIVAR SHOPPER APP'}</span>
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 font-serif">
            {isVendor ? 'Grow More. Reach More. Earn More.' : 'Shop More. Save More. Earn More.'}
          </h1>
          <p className="text-sm text-gray-600 mt-2 leading-relaxed">
            {isVendor
              ? 'Register your shop for ₹0, list unlimited products, and reach customers nationwide.'
              : 'Discover authentic local shops, enjoy 1st & 3rd checkout offers, weekend deals & wallet rewards.'}
          </p>
        </div>

        {refCode && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 flex items-center justify-center gap-2 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Referral Invite Applied Automatically</span>
          </div>
        )}

        <div className="bg-gray-50 rounded-2xl p-4 text-left space-y-2 border border-gray-100 text-xs text-gray-700">
          <p className="font-extrabold text-gray-900 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-amber-500" />
            {isVendor ? 'Vendor Benefits' : 'Customer Benefits'}
          </p>
          {isVendor ? (
            <ul className="space-y-1 text-gray-600 list-disc list-inside">
              <li>Free ₹0 registration &amp; unlimited product listings</li>
              <li>Nationwide delivery integration &amp; online payments</li>
              <li>Dedicated digital shop &amp; referral wallet rewards</li>
            </ul>
          ) : (
            <ul className="space-y-1 text-gray-600 list-disc list-inside">
              <li>1st &amp; 3rd Order of Every Month Wallet Cashback</li>
              <li>Saturday &amp; Sunday Special Offers + Festival Deals</li>
              <li>Zero Platform Fee &amp; direct local shop discovery</li>
            </ul>
          )}
        </div>

        <div className="space-y-3 pt-1">
          <a
            href={playStoreUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-[#012980] to-[#0240be] hover:opacity-95 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.99]"
          >
            <Download className="w-4 h-4" />
            <span>Download {isVendor ? 'Vendor' : 'Shopper'} App</span>
            <Smartphone className="w-4 h-4" />
          </a>

          <Link
            to={webSignupPath}
            className="w-full py-3 px-5 rounded-2xl bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold text-xs flex items-center justify-center gap-1.5 transition"
          >
            <span>Continue on Web Instead</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
