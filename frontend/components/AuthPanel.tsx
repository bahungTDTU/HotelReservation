"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { useState } from "react";
import { useRouter } from "next/navigation";

type FeedbackTone = "success" | "error";

function normalizeAuthMessage(message: string, mode: "login" | "register", language: "vi" | "en") {
  const normalized = message.trim().toLowerCase();

  if (normalized.includes("invalid") && normalized.includes("credential")) {
    return language === "vi" ? "Email hoặc mật khẩu chưa đúng." : "The email or password is incorrect.";
  }

  if (
    normalized.includes("already exists") ||
    normalized.includes("already registered") ||
    (normalized.includes("email") && normalized.includes("exists"))
  ) {
    return language === "vi"
      ? "Email này đã được sử dụng. Vui lòng chọn email khác."
      : "This email is already in use. Please choose another one.";
  }

  if (normalized.includes("forbidden")) {
    return language === "vi" ? "Tài khoản này không có quyền truy cập." : "This account does not have access.";
  }

  if (normalized.includes("request failed with status")) {
    if (mode === "register") {
      return language === "vi"
        ? "Không thể tạo tài khoản lúc này. Vui lòng thử lại sau."
        : "We cannot create your account right now. Please try again later.";
    }

    return language === "vi"
      ? "Không thể đăng nhập lúc này. Vui lòng thử lại sau."
      : "We cannot sign you in right now. Please try again later.";
  }

  return message;
}

function getSafeRedirectPath() {
  if (typeof window === "undefined") {
    return null;
  }

  const redirect = new URLSearchParams(window.location.search).get("redirect");
  if (!redirect || !redirect.startsWith("/") || redirect.startsWith("//") || redirect.startsWith("/login")) {
    return null;
  }

  return redirect;
}

export function AuthPanel() {
  const router = useRouter();
  const { language } = useLanguage();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "" });
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<FeedbackTone>("success");
  const [loading, setLoading] = useState(false);

  const copy = language === "vi"
    ? {
        login: "Đăng nhập",
        register: "Đăng ký",
        fullName: "Họ và tên",
        email: "Email",
        phone: "Số điện thoại",
        password: "Mật khẩu",
        loading: "Đang xử lý...",
        createAccount: "Tạo tài khoản",
        loginSuccess: (fullName: string) => `Chào mừng quay lại, ${fullName}.`,
        registerSuccess: (fullName: string) => `Tài khoản cho ${fullName} đã được tạo thành công. Vui lòng nhập OTP đã gửi qua email để xác minh tài khoản.`,
        registerFallback: "Không thể tạo tài khoản lúc này. Vui lòng kiểm tra backend ở cổng 8080.",
        loginFallback: "Không thể đăng nhập lúc này. Vui lòng kiểm tra backend ở cổng 8080."
      }
    : {
        login: "Log in",
        register: "Register",
        fullName: "Full name",
        email: "Email",
        phone: "Phone number",
        password: "Password",
        loading: "Processing...",
        createAccount: "Create account",
        loginSuccess: (fullName: string) => `Welcome back, ${fullName}.`,
        registerSuccess: (fullName: string) => `The account for ${fullName} has been created successfully. Enter the email OTP to verify the account.`,
        registerFallback: "We cannot create your account right now. Please check the backend on port 8080.",
        loginFallback: "We cannot sign you in right now. Please check the backend on port 8080."
      };

  const submit = async () => {
    setLoading(true);
    setMessage(null);
    setTone("success");

    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";
      const url = mode === "login" ? `${baseUrl}/auth/login` : `${baseUrl}/auth/register`;
      const body = mode === "login"
        ? { email: form.email, password: form.password }
        : { fullName: form.fullName, email: form.email, phone: form.phone, password: form.password };

      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });

      const contentType = res.headers.get("content-type") ?? "";
      const data = contentType.includes("application/json") ? await res.json() : null;

      if (!res.ok) {
        const serverMessage = data?.message ?? data?.error ?? `Request failed with status ${res.status}`;
        throw new Error(serverMessage);
      }

      localStorage.setItem("customerToken", data.token);
      localStorage.setItem("customerId", String(data.customerId));
      localStorage.setItem("userRole", data.role ?? "CUSTOMER");
      localStorage.setItem("emailVerified", String(Boolean(data.emailVerified)));
      window.dispatchEvent(new Event("auth-changed"));
      setMessage(mode === "login" ? copy.loginSuccess(data.fullName) : copy.registerSuccess(data.fullName));
      setTone("success");
      const redirectPath = mode === "login" ? getSafeRedirectPath() : null;
      router.push(data.role === "ADMIN" ? "/admin" : redirectPath ?? "/account");
    } catch (error) {
      const fallback = mode === "register"
        ? copy.registerFallback
        : copy.loginFallback;
      setMessage(error instanceof Error ? normalizeAuthMessage(error.message, mode, language) : fallback);
      setTone("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-[1.75rem] border border-slate-200 bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
      <div className="mb-5 flex gap-2 rounded-full bg-slate-100 p-1">
        <button
          type="button"
          className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
            mode === "login" ? "bg-slate-950 text-white" : "text-slate-600"
          }`}
          onClick={() => setMode("login")}
        >
          {copy.login}
        </button>
        <button
          type="button"
          className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition ${
            mode === "register" ? "bg-slate-950 text-white" : "text-slate-600"
          }`}
          onClick={() => setMode("register")}
        >
          {copy.register}
        </button>
      </div>

      <div className="grid gap-3">
        {mode === "register" && (
          <input
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
            placeholder={copy.fullName}
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        )}

        <input
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
          placeholder={copy.email}
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />

        {mode === "register" && (
          <input
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
            placeholder={copy.phone}
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        )}

        <input
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
          placeholder={copy.password}
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
      </div>

      <button
        type="button"
        className="mt-4 w-full rounded-2xl bg-[#0f172a] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:opacity-60"
        onClick={submit}
        disabled={loading}
      >
        {loading ? copy.loading : mode === "login" ? copy.login : copy.createAccount}
      </button>

      {message && (
        <div
          className={`mt-4 rounded-2xl px-4 py-3 text-sm ${
            tone === "success" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
          }`}
        >
          {message}
        </div>
      )}
    </div>
  );
}
