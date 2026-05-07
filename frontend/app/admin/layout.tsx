// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
"use client";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/components/LanguageProvider";
import Link from "next/link";
import { ReactNode, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { language } = useLanguage();
  const [checked, setChecked] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  const copy = language === "vi"
    ? {
        eyebrow: "Cổng quản trị",
        title: "Bảng điều hành",
        back: "Về trang khách"
      }
    : {
        eyebrow: "Admin Portal",
        title: "Control Center",
        back: "Back to guest site"
      };

  useEffect(() => {
    const isAdmin = localStorage.getItem("userRole") === "ADMIN";
    if (!isAdmin) {
      router.replace("/login");
      setChecked(true);
      return;
    }

    setAuthorized(true);
    setChecked(true);
  }, [router]);

  if (!checked || !authorized) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_#0f172a,_#0b3b36_55%,_#08141f_100%)] text-white">
      <header className="border-b border-white/10 bg-slate-950/60 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 lg:px-10">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-amber-200">{copy.eyebrow}</p>
            <h1 className="text-lg font-semibold">{copy.title}</h1>
          </div>
          <nav className="flex items-center gap-3 text-sm">
            <LanguageSwitcher />
            <Link href="/" className="rounded-full bg-white/10 px-4 py-2">{copy.back}</Link>
          </nav>
        </div>
      </header>
      {children}
    </div>
  );
}
