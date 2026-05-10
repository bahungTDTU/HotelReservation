// Author: Nguyen Bao Long (523K0014) - Module: Full Frontend & NoSQL Integration
"use client";

import { useEffect, useState } from "react";
import { AuthPanel } from "@/components/AuthPanel";
import { ChangePasswordPanel } from "@/components/ChangePasswordPanel";
import { useLanguage } from "@/components/LanguageProvider";
import { TopBar } from "@/components/TopBar";

type CustomerProfile = {
  customerId: number;
  fullName: string;
  email: string;
  phone: string;
  token?: string | null;
  role: string;
  emailVerified: boolean;
};

type FeedbackTone = "success" | "error";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api";
const OTP_RESEND_COOLDOWN_SECONDS = 60;

function normalizeAccountMessage(message: string, language: "vi" | "en") {
  const normalized = message.trim().toLowerCase();

  if (normalized.includes("email already exists")) {
    return language === "vi" ? "Email này đã được sử dụng." : "This email is already in use.";
  }

  if (normalized.includes("otp") && normalized.includes("expired")) {
    return language === "vi" ? "Mã OTP đã hết hạn. Vui lòng gửi lại mã mới." : "The OTP has expired. Please request a new code.";
  }

  if (normalized.includes("otp") && normalized.includes("invalid")) {
    return language === "vi" ? "Mã OTP chưa đúng." : "The OTP is incorrect.";
  }

  if (normalized.includes("cannot send")) {
    return language === "vi"
      ? "Chưa thể gửi OTP qua email. Vui lòng kiểm tra cấu hình SMTP hoặc thử lại sau."
      : "The OTP email could not be sent. Check SMTP configuration or try again later.";
  }

  if (normalized.includes("request failed")) {
    return language === "vi" ? "Yêu cầu chưa thành công. Vui lòng thử lại." : "The request could not be completed. Please try again.";
  }

  return message;
}

export default function AccountPage() {
  const { language } = useLanguage();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [form, setForm] = useState({ email: "", phone: "" });
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [otpCooldownRemaining, setOtpCooldownRemaining] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<FeedbackTone>("success");

  const copy = language === "vi"
    ? {
        signedOutEyebrow: "Tài khoản khách hàng",
        signedOutTitle: "Đăng nhập hoặc tạo tài khoản để tiếp tục đặt phòng",
        eyebrow: "Tài khoản của bạn",
        title: "Thông tin tài khoản và xác minh email",
        description: "Bạn có thể cập nhật email hoặc số điện thoại tại đây. Email phải được xác minh bằng OTP trước khi đặt phòng.",
        loading: "Đang tải thông tin tài khoản...",
        customerId: "Mã khách hàng",
        fullName: "Họ và tên",
        email: "Email",
        phone: "Số điện thoại",
        role: "Vai trò",
        verified: "Đã xác minh",
        notVerified: "Chưa xác minh",
        verifiedHint: "Tài khoản này đã có thể đặt phòng.",
        notVerifiedHint: "Tài khoản này chưa thể đặt phòng cho đến khi xác minh OTP.",
        accountInfo: "Thông tin hiện tại",
        editTitle: "Cập nhật liên hệ",
        save: "Lưu thay đổi",
        saving: "Đang lưu...",
        otpTitle: "Xác minh bằng OTP",
        otpDescription: "Hệ thống sẽ gửi mã gồm 6 chữ số tới email hiện tại của bạn.",
        sendOtp: "Gửi OTP",
        sendingOtp: "Đang gửi OTP...",
        sendOtpCooldown: (seconds: number) => `Gửi lại sau ${seconds}s`,
        otpPlaceholder: "Nhập mã OTP 6 số",
        confirmOtp: "Xác minh tài khoản",
        verifyingOtp: "Đang xác minh...",
        profileSaved: "Đã cập nhật thông tin tài khoản.",
        profileSavedEmailChanged: "Đã cập nhật email và gửi OTP xác minh tới email mới.",
        otpSent: "OTP đã được gửi tới email của bạn.",
        otpConfirmed: "Tài khoản đã được xác minh. Bạn có thể đặt phòng.",
        authExpired: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
      }
    : {
        signedOutEyebrow: "Guest Account",
        signedOutTitle: "Sign in or create an account to continue your booking",
        eyebrow: "Your Account",
        title: "Account details and email verification",
        description: "You can update your email or phone number here. Your email must be verified by OTP before booking.",
        loading: "Loading account details...",
        customerId: "Customer ID",
        fullName: "Full name",
        email: "Email",
        phone: "Phone number",
        role: "Role",
        verified: "Verified",
        notVerified: "Not verified",
        verifiedHint: "This account can book rooms.",
        notVerifiedHint: "This account cannot book until OTP verification is complete.",
        accountInfo: "Current details",
        editTitle: "Update contact details",
        save: "Save changes",
        saving: "Saving...",
        otpTitle: "Verify by OTP",
        otpDescription: "The system sends a 6-digit code to your current email address.",
        sendOtp: "Send OTP",
        sendingOtp: "Sending OTP...",
        sendOtpCooldown: (seconds: number) => `Send again in ${seconds}s`,
        otpPlaceholder: "Enter 6-digit OTP",
        confirmOtp: "Verify account",
        verifyingOtp: "Verifying...",
        profileSaved: "Account details have been updated.",
        profileSavedEmailChanged: "Email updated and a verification OTP was sent to the new address.",
        otpSent: "The OTP has been sent to your email.",
        otpConfirmed: "The account is verified. You can now book rooms.",
        authExpired: "Your session has expired. Please sign in again."
      };

  const applyProfile = (nextProfile: CustomerProfile) => {
    setProfile(nextProfile);
    setForm({ email: nextProfile.email, phone: nextProfile.phone });
    localStorage.setItem("emailVerified", String(Boolean(nextProfile.emailVerified)));
    if (nextProfile.token) {
      localStorage.setItem("customerToken", nextProfile.token);
    }
    window.dispatchEvent(new Event("auth-changed"));
  };

  const handleAuthExpired = () => {
    localStorage.removeItem("customerToken");
    localStorage.removeItem("customerId");
    localStorage.removeItem("userRole");
    localStorage.removeItem("emailVerified");
    setProfile(null);
    setMessage(copy.authExpired);
    setTone("error");
    window.dispatchEvent(new Event("auth-changed"));
  };

  const readJson = async (response: Response) => {
    const contentType = response.headers.get("content-type") ?? "";
    return contentType.includes("application/json") ? response.json() : null;
  };

  const requestWithAuth = async (path: string, init: RequestInit = {}) => {
    const token = localStorage.getItem("customerToken");
    if (!token) {
      throw new Error("AUTH_EXPIRED");
    }

    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
    const data = await readJson(response);

    if ((response.status === 401 || response.status === 403) && data?.code !== "ACCOUNT_NOT_VERIFIED") {
      throw new Error("AUTH_EXPIRED");
    }

    if (!response.ok) {
      throw new Error(data?.message ?? data?.error ?? `Request failed with status ${response.status}`);
    }

    return data;
  };

  const loadProfile = async () => {
    const token = localStorage.getItem("customerToken");
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const data = await requestWithAuth("/auth/profile");
      applyProfile(data as CustomerProfile);
    } catch (error) {
      if (error instanceof Error && error.message === "AUTH_EXPIRED") {
        handleAuthExpired();
      } else {
        setMessage(error instanceof Error ? normalizeAccountMessage(error.message, language) : copy.authExpired);
        setTone("error");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    if (otpCooldownRemaining <= 0) {
      return;
    }

    const timer = window.setTimeout(() => {
      setOtpCooldownRemaining((current) => Math.max(0, current - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [otpCooldownRemaining]);

  const saveProfile = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const emailChanged = profile ? profile.email.toLowerCase() !== form.email.trim().toLowerCase() : false;
      const data = await requestWithAuth("/auth/profile", {
        method: "PUT",
        body: JSON.stringify({ email: form.email, phone: form.phone })
      });
      applyProfile(data as CustomerProfile);
      if (emailChanged) {
        setOtpCooldownRemaining(OTP_RESEND_COOLDOWN_SECONDS);
      }
      setMessage(emailChanged ? copy.profileSavedEmailChanged : copy.profileSaved);
      setTone("success");
    } catch (error) {
      if (error instanceof Error && error.message === "AUTH_EXPIRED") {
        handleAuthExpired();
      } else {
        setMessage(error instanceof Error ? normalizeAccountMessage(error.message, language) : copy.authExpired);
        setTone("error");
      }
    } finally {
      setSaving(false);
    }
  };

  const sendOtp = async () => {
    if (sendingOtp || otpCooldownRemaining > 0) {
      return;
    }

    setSendingOtp(true);
    setMessage(null);
    try {
      await requestWithAuth("/auth/verification/send", { method: "POST" });
      setOtpCooldownRemaining(OTP_RESEND_COOLDOWN_SECONDS);
      setMessage(copy.otpSent);
      setTone("success");
    } catch (error) {
      if (error instanceof Error && error.message === "AUTH_EXPIRED") {
        handleAuthExpired();
      } else {
        setMessage(error instanceof Error ? normalizeAccountMessage(error.message, language) : copy.authExpired);
        setTone("error");
      }
    } finally {
      setSendingOtp(false);
    }
  };

  const confirmOtp = async () => {
    setVerifyingOtp(true);
    setMessage(null);
    try {
      const data = await requestWithAuth("/auth/verification/confirm", {
        method: "POST",
        body: JSON.stringify({ otp })
      });
      applyProfile(data as CustomerProfile);
      setOtp("");
      setOtpCooldownRemaining(0);
      setMessage(copy.otpConfirmed);
      setTone("success");
    } catch (error) {
      if (error instanceof Error && error.message === "AUTH_EXPIRED") {
        handleAuthExpired();
      } else {
        setMessage(error instanceof Error ? normalizeAccountMessage(error.message, language) : copy.authExpired);
        setTone("error");
      }
    } finally {
      setVerifyingOtp(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#ffffff,_#dceee8)]">
        <TopBar />
        <div className="mx-auto max-w-4xl px-6 py-12 lg:px-10">
          <div className="rounded-[2rem] bg-white p-8 text-slate-600 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
            {copy.loading}
          </div>
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#ffffff,_#dceee8)]">
        <TopBar />
        <div className="mx-auto max-w-4xl px-6 py-12 lg:px-10">
          <div className="mb-6 rounded-[2rem] bg-white p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
            <p className="text-sm uppercase tracking-[0.35em] text-[#0f766e]">{copy.signedOutEyebrow}</p>
            <h1 className="mt-3 text-3xl font-semibold text-slate-950">{copy.signedOutTitle}</h1>
          </div>
          <AuthPanel />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_#ffffff,_#dceee8)]">
      <TopBar />
      <div className="mx-auto max-w-6xl px-6 py-12 lg:px-10">
        <section className="rounded-[2rem] bg-white p-8 shadow-[0_24px_70px_rgba(15,23,42,0.08)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-[#0f766e]">{copy.eyebrow}</p>
              <h1 className="mt-3 text-3xl font-semibold text-slate-950">{copy.title}</h1>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{copy.description}</p>
            </div>
            <div className={`rounded-2xl px-5 py-4 text-sm ${
              profile.emailVerified ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"
            }`}>
              <div className="font-semibold">{profile.emailVerified ? copy.verified : copy.notVerified}</div>
              <p className="mt-1 leading-6">{profile.emailVerified ? copy.verifiedHint : copy.notVerifiedHint}</p>
            </div>
          </div>
        </section>

        {message && (
          <div className={`mt-6 rounded-2xl px-5 py-4 text-sm ${
            tone === "success" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-700"
          }`}>
            {message}
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <section className="rounded-[2rem] bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
            <p className="text-sm uppercase tracking-[0.28em] text-[#0f766e]">{copy.accountInfo}</p>
            <div className="mt-5 grid gap-4">
              {[
                [copy.customerId, profile.customerId],
                [copy.fullName, profile.fullName],
                [copy.email, profile.email],
                [copy.phone, profile.phone],
                [copy.role, profile.role]
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-2xl bg-slate-50 px-5 py-4">
                  <span className="text-xs uppercase tracking-[0.25em] text-slate-500">{label}</span>
                  <p className="mt-2 break-words text-lg font-semibold text-slate-950">{value}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-6">
            <div className="rounded-[2rem] bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
              <p className="text-sm uppercase tracking-[0.28em] text-[#0f766e]">{copy.editTitle}</p>
              <div className="mt-5 grid gap-4">
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-slate-700">{copy.email}</span>
                  <input
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                    value={form.email}
                    onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                  />
                </label>
                <label className="grid gap-2">
                  <span className="text-sm font-semibold text-slate-700">{copy.phone}</span>
                  <input
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                    value={form.phone}
                    onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                  />
                </label>
                <button
                  type="button"
                  onClick={saveProfile}
                  disabled={saving}
                  className="rounded-2xl bg-[#0f172a] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#0f766e] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? copy.saving : copy.save}
                </button>
              </div>
            </div>

            <ChangePasswordPanel onAuthExpired={handleAuthExpired} />

            {!profile.emailVerified && (
              <div className="rounded-[2rem] bg-white p-6 shadow-[0_18px_50px_rgba(15,23,42,0.08)]">
                <p className="text-sm uppercase tracking-[0.28em] text-[#0f766e]">{copy.otpTitle}</p>
                <p className="mt-3 text-sm leading-6 text-slate-600">{copy.otpDescription}</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-[auto_1fr]">
                  <button
                    type="button"
                    onClick={sendOtp}
                    disabled={sendingOtp || otpCooldownRemaining > 0}
                    className="rounded-2xl border border-[#0f766e] px-4 py-3 text-sm font-semibold text-[#0f766e] transition hover:bg-[#ecfeff] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {sendingOtp
                      ? copy.sendingOtp
                      : otpCooldownRemaining > 0
                        ? copy.sendOtpCooldown(otpCooldownRemaining)
                        : copy.sendOtp}
                  </button>
                  <input
                    className="w-full rounded-2xl border border-slate-200 px-4 py-3 tracking-[0.3em] outline-none transition focus:border-[#0f766e] focus:ring-2 focus:ring-[#99f6e4]"
                    value={otp}
                    maxLength={6}
                    inputMode="numeric"
                    placeholder={copy.otpPlaceholder}
                    onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                </div>
                <button
                  type="button"
                  onClick={confirmOtp}
                  disabled={verifyingOtp || otp.length !== 6}
                  className="mt-4 w-full rounded-2xl bg-[#0f766e] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#115e59] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {verifyingOtp ? copy.verifyingOtp : copy.confirmOtp}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
