import React from 'react';
import { LANGUAGE_OPTIONS } from '../../hooks/useLanguagePreference';

export default function LanguageSelector({ value, onChange, className = '' }) {
  return (
    <label className={`inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 backdrop-blur-md ${className}`}>
      <span className="text-slate-500">Lang</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Language selector"
        className="bg-transparent text-xs font-semibold text-slate-900 dark:text-white outline-none"
      >
        {LANGUAGE_OPTIONS.map((option) => (
          <option key={option.value} value={option.value} className="bg-white dark:bg-ink-900 text-slate-900 dark:text-white">
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}