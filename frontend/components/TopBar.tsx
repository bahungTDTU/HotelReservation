"use client";

import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/components/LanguageProvider";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export function TopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { language } = useLanguage();
  const [loggedIn, setLoggedIn] = useState(false);
  const [role, setRole] = useState<string | null>(null);

  const copy = language === "vi"
    ? {
        navigation: [
          { href: "/", label: "Trang chủ" },
          { href: "/hotels", label: "Khách sạn" },
          { href: "/search", label: "Tìm phòng" },
          { href: "/account", label: "Tài khoản" },
          { href: "/history", label: "Lịch sử" }
        ],
        subtitle: "Nền tảng đặt phòng",
        admin: "Quản trị",
        logout: "Đăng xuất",
        login: "Đăng nhập"
      }
    : {
        navigation: [
          { href: "/", label: "Home" },
          { href: "/hotels", label: "Hotels" },
          { href: "/search", label: "Search" },
          { href: "/account", label: "Account" },
          { href: "/history", label: "History" }
        ],
        subtitle: "Reservation Platform",
        admin: "Admin",
        logout: "Log out",
        login: "Log in"
      };

  useEffect(() => {
    const syncSession = () => {
      setLoggedIn(Boolean(localStorage.getItem("customerToken")));
      setRole(localStorage.getItem("userRole"));
    };

    syncSession();
    window.addEventListener("storage", syncSession);
    window.addEventListener("auth-changed", syncSession);
    return () => {
      window.removeEventListener("storage", syncSession);
      window.removeEventListener("auth-changed", syncSession);
    };
  }, [pathname]);

  const handleLogout = () => {
    localStorage.removeItem("customerToken");
    localStorage.removeItem("customerId");
    localStorage.removeItem("userRole");
    localStorage.removeItem("emailVerified");
    setLoggedIn(false);
    setRole(null);
    window.dispatchEvent(new Event("auth-changed"));
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <Link href="/" className="flex min-w-0 items-center gap-3 sm:gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(135deg,#0f172a,#0f766e)] text-lg font-semibold text-white shadow-lg">
            GH
          </div>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.28em] text-[#0f766e] sm:tracking-[0.4em]">Global Hotel</p>
            <h1 className="truncate text-base font-semibold text-slate-950 sm:text-lg">{copy.subtitle}</h1>
          </div>
        </Link>

        <nav className="flex w-full items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 text-sm [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:w-auto lg:flex-wrap lg:justify-end lg:overflow-visible lg:pb-0">
          <LanguageSwitcher />

          {copy.navigation.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 rounded-full px-4 py-2 transition ${
                  active ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {item.label}
              </Link>
            );
          })}

          {role === "ADMIN" && (
            <Link href="/admin" className="shrink-0 rounded-full bg-rose-500 px-4 py-2 font-semibold text-white">
              {copy.admin}
            </Link>
          )}

          {loggedIn ? (
            <button onClick={handleLogout} className="shrink-0 rounded-full border border-slate-300 px-4 py-2 font-semibold text-slate-700">
              {copy.logout}
            </button>
          ) : (
            <Link href="/login" className="shrink-0 rounded-full bg-[#0f766e] px-4 py-2 font-semibold text-white">
              {copy.login}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
