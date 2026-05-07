"use client";

import { useLanguage } from "@/components/LanguageProvider";

const labels = {
  vi: {
    vi: "VI",
    en: "EN"
  },
  en: {
    vi: "VI",
    en: "EN"
  }
} as const;

export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();
  const copy = labels[language];

  return (
    <div className="inline-flex shrink-0 rounded-full border border-slate-200 bg-white/80 p-1 backdrop-blur">
      <button
        type="button"
        onClick={() => setLanguage("vi")}
        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
          language === "vi" ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"
        }`}
      >
        {copy.vi}
      </button>
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
          language === "en" ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100"
        }`}
      >
        {copy.en}
      </button>
    </div>
  );
}
