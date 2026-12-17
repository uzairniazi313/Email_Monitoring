import React, { useState, useRef, useEffect } from 'react';

interface Option {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (val: string) => void;
  options: Option[];
  className?: string;
}

export default function CustomSelect({ value, onChange, options, className = '' }: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find(o => o.value === value) || options[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        className="macos-dropdown-btn w-full h-full flex items-center justify-between py-2 px-3 bg-white border border-brand-navy/15 hover:border-brand-navy/35 rounded-lg text-sm font-semibold text-brand-navy focus:outline-none focus:ring-2 focus:ring-brand-yellow/50 transition-all cursor-pointer shadow-2xs hover:shadow-xs"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="truncate pr-3">{selectedOption?.label}</span>
        <svg className={`w-4 h-4 text-brand-navy/60 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-brand-navy' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1.5 bg-white border border-brand-navy/15 rounded-xl shadow-xl p-1.5 overflow-hidden min-w-max animate-in fade-in zoom-in-95 duration-150">
          <ul className="max-h-60 overflow-y-auto overflow-x-hidden space-y-1 p-0.5">
            {options.map((option) => (
              <li
                key={option.value}
                className={`macos-dropdown-option px-3 py-2 text-xs font-semibold cursor-pointer rounded-lg flex items-center justify-between transition-all ${
                  value === option.value 
                    ? 'bg-brand-navy text-white shadow-xs' 
                    : 'text-brand-navy hover:bg-brand-navy/10 hover:text-brand-navy'
                }`}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
              >
                <span>{option.label}</span>
                {value === option.value && (
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-yellow shrink-0 ml-2" />
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
