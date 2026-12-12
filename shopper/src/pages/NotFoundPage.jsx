import React from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Home } from 'lucide-react';
import { Header } from '../components/Header';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#f9f9f9] pb-20">
      <Header title="Page Not Found" showShare={false} />
      <div className="flex flex-col items-center justify-center min-h-[65vh] px-6 text-center">
        <div className="w-16 h-16 rounded-full bg-brand-navy/10 flex items-center justify-center mb-4">
          <AlertCircle className="w-8 h-8 text-brand-navy" />
        </div>
        <h1 className="text-xl font-bold text-gray-900 font-serif mb-2">Page Not Found</h1>
        <p className="text-gray-500 text-sm max-w-xs mb-6">
          The page you are trying to view is unavailable or may have been moved.
        </p>
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-2 bg-brand-navy hover:bg-blue-900 text-white px-6 py-3 rounded-xl text-sm font-bold shadow-sm transition-all active:scale-95"
        >
          <Home className="w-4 h-4" />
          Go to Home
        </button>
      </div>
    </div>
  );
}
