import React, { useState } from 'react';
import { Download, Share2, Store, ShoppingBag } from 'lucide-react';
import { toast } from 'react-toastify';

export function BrandedQrCard({ referralCode, onShareModalOpen, defaultRole = 'customer' }) {
  const [qrTarget, setQrTarget] = useState(defaultRole);

  const code = (referralCode || '').trim();
  const isVendor = qrTarget === 'vendor';
  const appLabel = isVendor ? 'SWABHIVAR VENDOR' : 'SWABHIVAR SHOPPER';
  const tagline = isVendor
    ? 'Grow More. Reach More. Earn More.'
    : 'Shop More. Save More. Earn More.';

  const qrJoinUrl = code
    ? `https://swabhivar.com/app-download?role=${qrTarget}&ref=${encodeURIComponent(code)}`
    : 'https://swabhivar.com/app-download';

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=8&data=${encodeURIComponent(qrJoinUrl)}`;

  const buildBrandedCanvasBlob = () =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 820;
        const ctx = canvas.getContext('2d');

        // Background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Top PhonePe-style header
        const grad = ctx.createLinearGradient(0, 0, 640, 170);
        grad.addColorStop(0, isVendor ? '#7c2d12' : '#0b162c');
        grad.addColorStop(1, isVendor ? '#e85d2c' : '#012980');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 640, 165);

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 34px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(appLabel, 320, 74);

        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 20px sans-serif';
        ctx.fillText(tagline, 320, 118);

        // QR Frame
        ctx.strokeStyle = '#E5E7EB';
        ctx.lineWidth = 4;
        ctx.strokeRect(120, 210, 400, 400);
        ctx.drawImage(img, 140, 230, 360, 360);

        // Footer text
        ctx.fillStyle = '#111827';
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText('Scan to Download App & Join', 320, 675);

        if (code) {
          ctx.fillStyle = '#012980';
          ctx.font = 'bold 26px monospace';
          ctx.fillText(`Code: ${code}`, 320, 725);
        }

        ctx.fillStyle = '#6B7280';
        ctx.font = '18px sans-serif';
        ctx.fillText('swabhivar.com', 320, 775);

        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Canvas export failed'));
        }, 'image/png');
      };
      img.onerror = () => reject(new Error('QR image load failed'));
      img.src = qrImageUrl;
    });

  const handleDownloadQr = async () => {
    try {
      const blob = await buildBrandedCanvasBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `swabhivar-${qrTarget}-qr.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`${appLabel} QR downloaded!`);
    } catch {
      window.open(qrImageUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const handleShareQr = async () => {
    const shareText = isVendor
      ? `Grow More. Reach More. Earn More! Register your shop for ₹0 on Swabhivar Vendor App & list unlimited products:\n${qrJoinUrl}`
      : `Shop More. Save More. Earn More! Join Swabhivar Shopper for 1st & 3rd Checkout Offers, Weekend Deals & Wallet Cashback:\n${qrJoinUrl}`;

    try {
      if (navigator.share) {
        try {
          const blob = await buildBrandedCanvasBlob();
          const file = new File([blob], `swabhivar-${qrTarget}-qr.png`, { type: 'image/png' });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: appLabel, text: shareText, files: [file] });
            return;
          }
        } catch {}
        await navigator.share({ title: appLabel, text: shareText, url: qrJoinUrl });
        return;
      }
    } catch (err) {
      if (err?.name === 'AbortError') return;
    }

    if (onShareModalOpen) {
      onShareModalOpen();
    } else {
      navigator.clipboard?.writeText(shareText);
      toast.success('Referral invite copied!');
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
      {/* PhonePe-style Branded Header */}
      <div className={`px-5 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isVendor ? 'bg-gradient-to-r from-[#7c2d12] to-[#e85d2c]' : 'bg-gradient-to-r from-[#0b162c] to-[#012980]'
      }`}>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">Official Invite QR</p>
          <h3 className="text-lg font-extrabold tracking-tight">{appLabel}</h3>
          <p className="text-xs text-white/85">{tagline}</p>
        </div>

        {/* Shopper / Vendor Toggle */}
        <div className="inline-flex bg-black/25 p-1 rounded-xl self-start sm:self-center">
          <button
            type="button"
            onClick={() => setQrTarget('customer')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
              !isVendor ? 'bg-white text-[#012980] shadow-xs' : 'text-white/85 hover:text-white'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Shopper
          </button>
          <button
            type="button"
            onClick={() => setQrTarget('vendor')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
              isVendor ? 'bg-white text-[#e85d2c] shadow-xs' : 'text-white/85 hover:text-white'
            }`}
          >
            <Store className="w-3.5 h-3.5" />
            Vendor
          </button>
        </div>
      </div>

      {/* QR Body + Direct Download & Share Buttons */}
      <div className="p-6 flex flex-col items-center text-center space-y-4">
        <div className="w-48 h-48 rounded-2xl border-2 border-gray-200 p-2.5 bg-white shadow-xs flex items-center justify-center">
          <img src={qrImageUrl} alt={`${appLabel} QR Code`} className="w-full h-full object-contain" />
        </div>

        <p className="text-xs text-gray-500 max-w-xs">
          Scan this QR to open the <strong>{appLabel}</strong> download page directly.
        </p>

        <div className="flex items-center gap-3 w-full max-w-xs">
          <button
            type="button"
            onClick={handleDownloadQr}
            className="flex-1 py-2.5 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-900 text-xs font-extrabold flex items-center justify-center gap-1.5 transition active:scale-95"
          >
            <Download className="w-4 h-4" />
            Download QR
          </button>
          <button
            type="button"
            onClick={handleShareQr}
            className={`flex-1 py-2.5 px-4 rounded-xl text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition active:scale-95 ${
              isVendor ? 'bg-[#e85d2c] hover:bg-[#d94e1f]' : 'bg-[#012980] hover:bg-blue-900'
            }`}
          >
            <Share2 className="w-4 h-4" />
            Share QR
          </button>
        </div>
      </div>
    </div>
  );
}
