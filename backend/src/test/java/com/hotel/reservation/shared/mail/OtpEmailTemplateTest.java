package com.hotel.reservation.shared.mail;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class OtpEmailTemplateTest {

    @Test
    void accountVerificationHighlightsOtpInHtmlAndPlainText() {
        OtpEmailTemplate.Content content = OtpEmailTemplate.accountVerification("Ba Hung", "941570", 10);

        assertThat(content.plainText()).contains("MA OTP: 941570");
        assertThat(content.htmlText())
                .contains("Ma OTP cua ban")
                .contains("941570")
                .contains("font-size:42px")
                .contains("background:#fffbeb")
                .contains("border:2px solid #f59e0b");
    }

    @Test
    void bookingCancellationIncludesBookingAndFee() {
        OtpEmailTemplate.Content content = OtpEmailTemplate.bookingCancellation(
                "Ba Hung",
                1004,
                "123456",
                new BigDecimal("1960000.00"),
                10
        );

        assertThat(content.plainText())
                .contains("huy dat phong #1004")
                .contains("MA OTP: 123456")
                .contains("1960000.00 VND");
        assertThat(content.htmlText())
                .contains("huy dat phong #1004")
                .contains("123456")
                .contains("1960000.00 VND");
    }

    @Test
    void htmlEscapesCustomerName() {
        OtpEmailTemplate.Content content = OtpEmailTemplate.accountVerification("A&B <Guest>", "654321", 10);

        assertThat(content.htmlText()).contains("A&amp;B &lt;Guest&gt;");
        assertThat(content.htmlText()).doesNotContain("A&B <Guest>");
    }
}
