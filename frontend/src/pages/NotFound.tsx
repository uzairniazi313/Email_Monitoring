import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass, ArrowLeft, Home } from 'lucide-react';

export default function NotFound({ message }: { message?: string }) {
  const navigate = useNavigate();

  return (
    <div className="min-h-[75vh] flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="relative mb-6">
        <div className="w-28 h-28 rounded-3xl bg-brand-navy/5 border border-brand-navy/10 flex items-center justify-center text-brand-navy shadow-inner">
          <Compass className="w-14 h-14 text-brand-navy/60 animate-pulse" />
        </div>
        <span className="absolute -bottom-2 -right-2 bg-brand-yellow text-brand-navy text-xs font-black px-2.5 py-1 rounded-full shadow-md uppercase tracking-wider">
          404 Error
        </span>
      </div>

      <h1 className="text-4xl sm:text-5xl font-black text-brand-navy tracking-tight mb-3">
        Page Not Found
      </h1>

      <p className="text-brand-navy/60 text-sm sm:text-base max-w-md mx-auto mb-8 leading-relaxed">
        {message || "The page you are looking for doesn't exist, has been removed, or is not accessible."}
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2.5 bg-white border border-brand-navy/15 hover:bg-brand-navy/5 text-brand-navy rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Go Back
        </button>
        <button
          onClick={() => navigate('/dashboard')}
          className="px-5 py-2.5 bg-brand-navy hover:bg-brand-navy/90 text-white rounded-xl text-xs font-bold transition-all shadow-md hover:shadow-lg flex items-center gap-2 cursor-pointer"
        >
          <Home className="w-4 h-4 text-brand-yellow" />
          Return to Dashboard
        </button>
      </div>
    </div>
  );
}
