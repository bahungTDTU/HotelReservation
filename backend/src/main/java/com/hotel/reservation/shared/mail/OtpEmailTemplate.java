package com.hotel.reservation.shared.mail;

import java.math.BigDecimal;

public final class OtpEmailTemplate {

    private OtpEmailTemplate() {
    }

    public record Content(String plainText, String htmlText) {
    }

    public static Content accountVerification(String customerName, String otp, int expiryMinutes) {
        String intro = "Ma OTP xac minh tai khoan Global Hotel cua ban la:";
        String detail = "Ma nay het han sau " + expiryMinutes + " phut.";
        String warning = "Neu ban khong yeu cau xac minh, vui long bo qua email nay.";

        return build(customerName, "Ma OTP xac minh tai khoan", intro, otp, detail, warning);
    }

    public static Content bookingCancellation(String customerName, Integer bookingId, String otp, BigDecimal cancellationFee, int expiryMinutes) {
        String intro = "Ma OTP xac nhan huy dat phong #" + bookingId + " cua ban la:";
        String detail = "Phi huy du kien la " + cancellationFee.toPlainString() + " VND. Ma nay het han sau " + expiryMinutes + " phut.";
        String warning = "Neu ban khong yeu cau huy phong, vui long bo qua email nay.";

        return build(customerName, "Ma OTP huy dat phong", intro, otp, detail, warning);
    }

    private static Content build(String customerName, String title, String intro, String otp, String detail, String warning) {
        String safeName = normalize(customerName);
        String safeOtp = normalize(otp);
        String safeTitle = normalize(title);
        String safeIntro = normalize(intro);
        String safeDetail = normalize(detail);
        String safeWarning = normalize(warning);

        String plainText = """
                Xin chao %s,

                %s

                ===== MA OTP: %s =====

                %s

                %s
                """.formatted(safeName, safeIntro, safeOtp, safeDetail, safeWarning);

        String htmlText = """
                <!doctype html>
                <html>
                  <body style="margin:0;background:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#0f172a;">
                    <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="background:#f8fafc;padding:28px 0;">
                      <tr>
                        <td align="center" style="padding:0 16px;">
                          <table role="presentation" width="100%%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:18px;overflow:hidden;">
                            <tr>
                              <td style="padding:24px 28px;background:#0f172a;color:#ffffff;">
                                <div style="font-size:12px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#99f6e4;">Global Hotel</div>
                                <div style="margin-top:8px;font-size:22px;font-weight:800;line-height:1.3;">%s</div>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding:28px;">
                                <p style="margin:0 0 14px;font-size:16px;line-height:1.6;">Xin chao <strong>%s</strong>,</p>
                                <p style="margin:0;font-size:16px;line-height:1.6;color:#334155;">%s</p>
                                <div style="margin:24px 0;padding:22px 18px;border:2px solid #f59e0b;background:#fffbeb;border-radius:16px;text-align:center;">
                                  <div style="font-size:12px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;color:#92400e;">Ma OTP cua ban</div>
                                  <div style="margin-top:10px;font-family:'Courier New',Courier,monospace;font-size:42px;line-height:1;font-weight:900;letter-spacing:8px;color:#111827;">%s</div>
                                </div>
                                <p style="margin:0;font-size:15px;line-height:1.6;color:#475569;">%s</p>
                                <p style="margin:18px 0 0;font-size:14px;line-height:1.6;color:#64748b;">%s</p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                  </body>
                </html>
                """.formatted(
                escapeHtml(safeTitle),
                escapeHtml(safeName),
                escapeHtml(safeIntro),
                escapeHtml(safeOtp),
                escapeHtml(safeDetail),
                escapeHtml(safeWarning)
        );

        return new Content(plainText, htmlText);
    }

    private static String normalize(String value) {
        if (value == null || value.isBlank()) {
            return "quy khach";
        }

        return value.trim();
    }

    private static String escapeHtml(String value) {
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
