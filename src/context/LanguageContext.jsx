import React, { createContext, useContext, useState, useEffect } from 'react';
import { initialLanguage } from '../firstPaint';
import { translations } from '../locales/translations';

const LanguageContext = createContext(null);

const META_BY_LANG = {
  id: {
    locale: 'id_ID',
    title: 'Raka Alpiansyah | Software & AI Engineer di Bandung',
    description:
      'Portofolio Raka Alpiansyah, Software & AI Engineer di Bandung. Lihat proyek backend Laravel dan FastAPI, transkripsi rapat dengan AI, dan aplikasi Flutter.',
  },
  en: {
    locale: 'en_US',
    title: 'Raka Alpiansyah | Software & AI Engineer in Bandung',
    description:
      'Explore projects by Raka Alpiansyah, a Software & AI Engineer in Bandung building Laravel and FastAPI backends, AI meeting transcription tools and Flutter apps.',
  },
};

export function LanguageProvider({ children, initialLang }) {
  const [lang, setLangState] = useState(() => initialLang || initialLanguage());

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
      const { title, description, locale } = META_BY_LANG[lang];
      document.title = title;
      const updateMeta = (selector, content) => {
        document.querySelectorAll(selector).forEach(tag => { tag.content = content; });
      };
      updateMeta('meta[property="og:title"], meta[name="twitter:title"]', title);
      updateMeta('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', description);
      updateMeta('meta[property="og:locale"]', locale);
      updateMeta('meta[property="og:locale:alternate"]', META_BY_LANG[lang === 'id' ? 'en' : 'id'].locale);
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
