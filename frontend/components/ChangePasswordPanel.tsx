"use client";

import { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";

type FeedbackTone = "success" | "error";

type Props = {
  className?: string;
  defaultOpen?: boolean;
  onAuthExpired?: () => void;
};

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";

function normalizePasswordMessage(message: string, language: "vi" | "en") {
  const normalized = message.trim().toLowerCase();

  if (normalized.includes("current password") || normalized.includes("mật khẩu hiện tại")) {
    return language === "vi" ? "Mật khẩu hiện tại chưa đúng." : "The current password is incorrect.";
  }

  if (normalized.includes("different")) {
    return language === "vi"
      ? "Mật khẩu mới phải khác mật khẩu hiện tại."
      : "The new password must be different from the current password.";
  }

  if (normalized.includes("auth_expired") || normalized.includes("unauthorized") || normalized.includes("forbidden")) {
    return language === "vi" ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại." : "Your session has expired. Please sign in again.";
  }

  if (normalized.includes("request failed") || normalized.includes("validation")) {
    return language === "vi" ? "Chưa thể đổi mật khẩu. Vui lòng kiểm tra lại thông tin." : "The password could not be changed. Please check the details.";
  }

  return message;
}

function clearSession() {
  localStorage.removeItem("customerToken");
  localStorage.removeItem("customerId");
  localStorage.removeItem("userRole");
  localStorage.removeItem("emailVerified");
  window.dispatchEvent(new Event("auth-changed"));
}

export function ChangePasswordPanel({ className = "", defaultOpen = false, onAuthExpired }: Props) {
  const { language } = useLanguage();
  const [open, setOpen] = useState(defaultOpen);
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<FeedbackTone>("success");

  const copy = language === "vi"
    ? {
        title: "Bảo mật tài khoản",
        description: "Đổi mật khẩu bằng mật khẩu hiện tại. Mật khẩu mới sẽ được lưu mã hóa ở backend.",
        open: "Đổi mật khẩu",
        close: "Ẩn đổi mật khẩu",
        currentPassword: "Mật khẩu hiện tại",
        newPassword: "Mật khẩu mới",
        confirmPassword: "Nhập lại mật khẩu mới",
        mismatch: "Mật khẩu mới nhập lại chưa khớp.",
        samePassword: "Mật khẩu mới phải khác mật khẩu hiện tại.",
        missingToken: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
        submit: "Lưu mật khẩu mới",
        submitting: "Đang lưu...",
        success: "Đã đổi mật khẩu thành công."
      }
    : {
        title: "Account security",
        description: "Change your password using the current password. The new password is stored as a backend hash.",
        open: "Change password",
        close: "Hide password change",
        currentPassword: "Current password",
        newPassword: "New password",
        confirmPassword: "Confirm new password",
        mismatch: "The new password confirmation does not match.",
        samePassword: "The new password must be different from the current password.",
        missingToken: "Your session has expired. Please sign in again.",
        submit: "Save new password",
        submitting: "Saving...",
        success: "Your password has been changed."
      };

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const handleAuthExpired = () => {
    clearSession();
    setMessage(copy.missingToken);
    setTone("error");
    onAuthExpired?.();
  };

  const submit = async () => {
    setMessage(null);
    setTone("success");

    if (form.newPassword !== form.confirmPassword) {
      setMessage(copy.mismatch);
      setTone("error");
      return;
    }

    if (form.currentPassword === form.newPassword) {
      setMessage(copy.samePassword);
      setTone("error");
      return;
    }

    const token = localStorage.getItem("customerToken");
    if (!token) {
      handleAuthExpired();
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/profile/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword: form.currentPassword,
          newPassword: form.newPassword
        })
      });

      const contentType = response.headers.get("content-type") ?? "";
      const data = contentType.includes("application/json") ? await response.json() : null;

      if (response.status === 401 || response.status === 403) {
        throw new Error("AUTH_EXPIRED");
      }

      if (!response.ok) {
        throw new Error(data?.message ?? data?.error ?? `Request failed with status ${response.status}`);
      }

      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setMessage(copy.success);
      setTone("success");
    } catch (error) {
      if (error instanceof Error && error.message === "AUTH_EXPIRED") {
        handleAuthExpired();
      } else {
        setMessage(error instanceof Error ? normalizePasswordMessage(error.message, language) : copy.missingToken);
        setTone("error");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="change-password" className={`rounded-[2rem] bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)] ${className}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.28em] text-[#0f766e]">{copy.title}</p>
          <p className="mt-3 text-sm leading-6 text-slate-600">{copy.description}</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="shrink-0 rounded-2xl border border-[#0f766e] px-4 py-3 text-sm font-semibold text-[#0f766e] transition hover:bg-[#ecfeff]"
        >
          {open ? copy.close : copy.open}
        </button>
      </div>

      {open && (
        <div className="mt-5 grid gap-4">
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-slate-700">{copy.currentPassword}</span>
            <input
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
              type="password"
              autoComplete="current-password"
              value={form.currentPassword}
              onChange={(event) => updateField("currentPassword", event.target.value)}
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-slate-700">{copy.newPassword}</span>
            <input
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
              type="password"
              autoComplete="new-password"
              value={form.newPassword}
              onChange={(event) => updateField("newPassword", event.target.value)}
            />
          </label>
          <label className="grid gap-2">
            <span className="text-sm font-semibold text-slate-700">{copy.confirmPassword}</span>
            <input
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(event) => updateField("confirmPassword", event.target.value)}
            />
          </label>
          <button
            type="button"
            onClick={submit}
            disabled={loading || !form.currentPassword || !form.newPassword || !form.confirmPassword}
            className="rounded-2xl bg-[#0f172a] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? copy.submitting : copy.submit}
          </button>
        </div>
      )}

      {message && (
        <div className={`mt-4 rounded-2xl px-4 py-3 text-sm ${
          tone === "success" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
        }`}>
          {message}
        </div>
      )}
    </section>
  );
}
