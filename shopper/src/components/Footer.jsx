import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ChevronRight, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-toastify';
import logoUrl from '../assets/logo.png';

export function Footer() {
  const [subEmail, setSubEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    const trimmed = subEmail.trim();
    if (!trimmed || !trimmed.includes('@')) {
      toast.error('Please enter a valid email address.');
      return;
    }
    setSubscribed(true);
    setSubEmail('');
    toast.success('Subscribed! Welcome to the Swabhivar VIP Club.');
  };
  return (
    <footer className="hidden md:block bg-[#012980] border-t-2 border-brand-navy/40 mt-12 w-full relative overflow-hidden">
      {/* Decorative Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-brand-navy/10 blur-[120px] pointer-events-none rounded-full" />
      
      {/* Newsletter Section */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-16 pb-12 border-b border-[#001d5a] relative z-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-8 bg-[#033429] p-8 md:p-10 rounded-3xl border border-[#065A46] shadow-xl">
          <div className="max-w-xl text-center md:text-left">
            <h3 className="text-2xl md:text-3xl font-bold text-white mb-3" style={{ fontFamily: 'Georgia, serif' }}>Join the SWABHIVAR VIP Club</h3>
            <p className="text-gray-300 text-sm md:text-base">Subscribe to get exclusive access to premium collections, special offers, and styling tips directly to your inbox.</p>
          </div>
          <form onSubmit={handleSubscribe} className="w-full md:w-auto flex-1 max-w-md flex items-center gap-2 relative">
            <input 
              type="email"
              value={subEmail}
              onChange={(e) => { setSubEmail(e.target.value); if (subscribed) setSubscribed(false); }}
              placeholder={subscribed ? "Subscribed! Thank you" : "Enter your email address..."}
              className="w-full bg-[#012980]/80 border border-white/20 rounded-full py-3.5 pl-6 pr-32 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#FBBF24] transition-all"
            />
            <button type="submit" className="absolute right-1.5 top-1.5 bottom-1.5 bg-gradient-to-r from-[#FBBF24] to-yellow-600 hover:from-yellow-400 hover:to-yellow-500 text-[#012980] font-bold px-6 rounded-full text-sm transition-all shadow-lg hover:shadow-[#FBBF24]/30 flex items-center gap-1.5">
              {subscribed ? <><CheckCircle2 className="w-4 h-4" /> Joined</> : 'Subscribe'}
            </button>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 pt-12 pb-24 md:pb-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 md:gap-12">
          
          {/* Brand Info */}
          <div className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white font-serif" style={{ fontFamily: 'Georgia, serif' }}>
                SWABHIVAR
              </h2>
            </div>
            <p className="text-[14px] text-gray-300 leading-relaxed pr-4">
              Your ultimate online shopping destination for premium ethnic wear and modern fashion. Experience quality and luxury delivered to your doorstep.
            </p>
            <div className="text-xs text-gray-400 mt-1">
              Trusted Indian marketplace · Fast delivery
            </div>
          </div>

          {/* Quick Links */}
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-white mb-2 relative inline-block">
              Quick Links
              <span className="absolute -bottom-1 left-0 w-8 h-1 bg-[#FBBF24] rounded-full"></span>
            </h3>
            {[
              { name: 'Home', path: '/' },
              { name: 'Shop All', path: '/category/all' },
              { name: 'My Account', path: '/profile' },
              { name: 'Order Tracking', path: '/my-orders' },
              { name: 'Festive Collection', path: '/category/all' }
            ].map(link => (
              <Link key={link.name} to={link.path} className="group flex items-center text-[14px] text-gray-300 hover:text-[#FBBF24] transition-colors w-fit">
                <ChevronRight className="w-4 h-4 mr-1 opacity-0 -ml-5 group-hover:opacity-100 group-hover:ml-0 transition-all text-[#FBBF24]" />
                <span className="group-hover:translate-x-1 transition-transform">{link.name}</span>
              </Link>
            ))}
          </div>

          {/* Customer Service */}
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-white mb-2 relative inline-block">
              Customer Service
              <span className="absolute -bottom-1 left-0 w-8 h-1 bg-[#FBBF24] rounded-full"></span>
            </h3>
            {[
              { name: 'Contact Us', path: '/contact' },
              { name: 'About Us', path: '/about' },
              { name: 'Shipping Policy', path: '/shipping-policy' },
              { name: 'Replacements & Exchanges', path: '/returns-policy' },
              { name: 'FAQs', path: '/faqs' }
            ].map(link => (
              <Link key={link.name} to={link.path} className="group flex items-center text-[14px] text-gray-300 hover:text-[#FBBF24] transition-colors w-fit">
                <ChevronRight className="w-4 h-4 mr-1 opacity-0 -ml-5 group-hover:opacity-100 group-hover:ml-0 transition-all text-[#FBBF24]" />
                <span className="group-hover:translate-x-1 transition-transform">{link.name}</span>
              </Link>
            ))}
          </div>

          {/* Contact Info */}
          <div className="flex flex-col gap-5">
            <h3 className="text-lg font-bold text-white mb-1 relative inline-block">
              Contact Us
              <span className="absolute -bottom-1 left-0 w-8 h-1 bg-[#FBBF24] rounded-full"></span>
            </h3>
            <div className="flex items-start gap-3 text-[14px] text-gray-300 group cursor-default mt-2">
              <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-[#FBBF24] group-hover:border-[#FBBF24] transition-all text-[#FBBF24] group-hover:text-[#012980]">
                <MapPin className="w-4 h-4" />
              </div>
              <span className="leading-relaxed mt-1 group-hover:text-white transition-colors">1-1-738, Vinayaka temple road,<br/>Koratla, Telangana, India<br/><span className="text-[11px] text-[#FBBF24] font-medium tracking-wider">GSTIN: 36BANPK1643M1ZC</span></span>
            </div>
            <div className="flex items-center gap-3 text-[14px] text-gray-300 group cursor-default">
              <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-[#FBBF24] group-hover:border-[#FBBF24] transition-all text-[#FBBF24] group-hover:text-[#012980]">
                <Phone className="w-4 h-4" />
              </div>
              <span className="font-medium group-hover:text-white transition-colors">+91 90326 75205</span>
            </div>
            <div className="flex items-center gap-3 text-[14px] text-gray-300 group cursor-default">
              <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0 group-hover:bg-[#FBBF24] group-hover:border-[#FBBF24] transition-all text-[#FBBF24] group-hover:text-[#012980]">
                <Mail className="w-4 h-4" />
              </div>
              <span className="font-medium group-hover:text-white transition-colors">swabhivarshoppers@gmail.com</span>
            </div>
          </div>

        </div>

        <div className="mt-12 pt-6 border-t border-[#001d5a] flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-[14px] text-gray-400 font-medium tracking-wide">
            &copy; {new Date().getFullYear()} SWABHIVAR SHOPPER. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link to="/privacy-policy" className="text-[14px] text-gray-400 hover:text-brand-navy transition-colors font-medium">Privacy Policy</Link>
            <Link to="/terms" className="text-[14px] text-gray-400 hover:text-brand-navy transition-colors font-medium">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
