import React from 'react';

export function AdBanner({ imageUrl, altText, link = "" }) {
  const hasLink = Boolean(link && link !== "#");
  const inner = (
    <>
      <div className="absolute inset-0 bg-gradient-to-r from-brand-navy/20 to-brand-green/20 animate-pulse -z-10" />
      <img 
        src={imageUrl} 
        alt={altText || "Advertisement"} 
        className="w-full h-32 md:h-48 object-cover group-hover:scale-[1.02] transition-transform duration-500" 
      />
      <div className="absolute top-2 right-2 bg-black/40 backdrop-blur-sm text-white text-[10px] uppercase font-bold px-2 py-0.5 rounded-full">
        Ad
      </div>
    </>
  );

  return (
    <div className={`w-full my-6 overflow-hidden rounded-2xl shadow-sm border border-brand-navy/10 group relative ${hasLink ? 'cursor-pointer' : ''}`}>
      {hasLink ? (
        <a href={link} className="block w-full h-full">
          {inner}
        </a>
      ) : (
        <div className="block w-full h-full">{inner}</div>
      )}
    </div>
  );
}
