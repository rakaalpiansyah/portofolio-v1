import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../locales/translations';

const LanguageContext = createContext(null);

const META_BY_LANG = {
  id: {
    title: 'Raka Alpiansyah (rakaalpiansyah) | Software & AI Engineer Portfolio',
    description:
      'Portofolio resmi Raka Alpiansyah (rakaalpiansyah), Software Engineer dan AI Engineer di Bandung, Indonesia. Spesialis Backend Architecture (Laravel, FastAPI), AI Engineering, Blockchain, dan Flutter.',
  },
  en: {
    title: 'Raka Alpiansyah (rakaalpiansyah) | Software & AI Engineer Portfolio',
    description:
      'Official portfolio of Raka Alpiansyah (rakaalpiansyah), Software & AI Engineer in Bandung, Indonesia specializing in Laravel & FastAPI Backend Architecture, AI Pipelines, Hyperledger Blockchain, and Flutter.',
  },
};

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const paramLang = new URLSearchParams(window.location.search).get('lang');
        if (paramLang === 'id' || paramLang === 'en') {
          return paramLang;
        }
      } catch (err) {
        // Ignore URL parsing issue
      }

      try {
        const saved = localStorage.getItem('portfolio_lang');
        if (saved === 'id' || saved === 'en') {
          return saved;
        }
      } catch (err) {
        // Ignore storage restriction
      }
    }

    // Default to device / browser language setting
    if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
      const primaryLang = (
        (navigator.languages && navigator.languages[0]) ||
        navigator.language ||
        navigator.userLanguage ||
        'id'
      ).toLowerCase();
      return primaryLang.startsWith('id') ? 'id' : 'en';
    }

    return 'id';
  });

  const setLang = (newLang) => {
    if (newLang === 'id' || newLang === 'en') {
      setLangState(newLang);
      try {
        localStorage.setItem('portfolio_lang', newLang);
      } catch (err) {
        // Ignore storage restriction
      }
    }
  };

  const toggleLang = () => {
    const nextLang = lang === 'id' ? 'en' : 'id';
    setLang(nextLang);
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
      const metaCfg = META_BY_LANG[lang] || META_BY_LANG.id;
      document.title = metaCfg.title;
      const descEl = document.querySelector('meta[name="description"]');
      if (descEl) {
        descEl.setAttribute('content', metaCfg.description);
      }
    }
  }, [lang]);

  const t = translations[lang] || translations.id;

  return (
    <LanguageContext.Provider value={{ lang, language: lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
