import { useEffect, useState } from 'react';

const STORAGE_KEY = 'lakshyaco-language';
export const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'हिन्दी' },
];

export function normalizeLanguage(language) {
  return LANGUAGE_OPTIONS.some((option) => option.value === language) ? language : 'en';
}

export function useLanguagePreference(defaultLanguage = 'en') {
  const [language, setLanguageState] = useState(() => {
    if (typeof window === 'undefined') return normalizeLanguage(defaultLanguage);
    return normalizeLanguage(localStorage.getItem(STORAGE_KEY) || defaultLanguage);
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
  }, [language]);

  const setLanguage = (nextLanguage) => setLanguageState(normalizeLanguage(nextLanguage));

  return [language, setLanguage];
}