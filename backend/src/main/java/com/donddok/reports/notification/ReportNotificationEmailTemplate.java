package com.donddok.reports.notification;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

final class ReportNotificationEmailTemplate {

    private static final DateTimeFormatter DISPLAY_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyy년 M월 d일");
    private static final DateTimeFormatter SHORT_DATE_FORMAT = DateTimeFormatter.ofPattern("M월 d일");

    private ReportNotificationEmailTemplate() {}

    static String buildSubject(LocalDate reportDate) {
        return String.format("[돈독] %s 데일리 리포트가 생성되었습니다", reportDate.format(SHORT_DATE_FORMAT));
    }

    static String buildPlainText(LocalDate reportDate, String reportUrl) {
        return reportDate.format(DISPLAY_DATE_FORMAT) + " 데일리 리포트가 생성되었습니다.\n\n"
                + "시장 브리핑, 내 포트폴리오 맞춤 분석, AI 음성 브리핑을 확인해 보세요.\n"
                + reportUrl + "\n\n"
                + "알림은 리포트 화면의 종 모양 버튼에서 끌 수 있습니다.";
    }

    static String buildHtml(LocalDate reportDate, String reportUrl) {
        String displayDate = escapeHtml(reportDate.format(DISPLAY_DATE_FORMAT));
        String safeUrl = escapeHtml(reportUrl);

        return """
                <!DOCTYPE html>
                <html lang="ko">
                <head>
                  <meta charset="UTF-8" />
                  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                  <title>돈독 데일리 리포트</title>
                </head>
                <body style="margin:0;padding:0;background-color:#F6F8FC;font-family:'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',Arial,sans-serif;color:#172033;">
                  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
                    %s 시장 브리핑과 내 포트폴리오 맞춤 분석이 준비되었습니다.
                  </div>
                  <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F6F8FC;padding:36px 16px;">
                    <tr>
                      <td align="center">
                        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #E6EAF0;border-radius:16px;overflow:hidden;">
                          <!-- Top Accent Bar -->
                          <tr>
                            <td style="height:4px;background-color:#3157D5;font-size:0;line-height:0;">&nbsp;</td>
                          </tr>
                          <!-- Header -->
                          <tr>
                            <td style="padding:28px 32px 20px 32px;border-bottom:1px solid #E6EAF0;">
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                  <td align="left" valign="middle">
                                    <span style="display:inline-block;padding:6px 12px;background-color:#3157D5;color:#FFFFFF;font-size:13px;font-weight:700;border-radius:8px;letter-spacing:-0.2px;">돈독 DonDDok</span>
                                  </td>
                                  <td align="right" valign="middle">
                                    <span style="display:inline-block;padding:5px 10px;background-color:#EEF2FF;color:#3157D5;font-size:12px;font-weight:600;border-radius:999px;">데일리 리포트</span>
                                  </td>
                                </tr>
                              </table>
                            </td>
                          </tr>
                          <!-- Main Content -->
                          <tr>
                            <td style="padding:32px;">
                              <p style="margin:0 0 8px 0;font-size:13px;font-weight:600;color:#3157D5;">%s</p>
                              <h1 style="margin:0 0 14px 0;font-size:22px;line-height:1.35;font-weight:700;color:#172033;letter-spacing:-0.3px;">
                                오늘의 데일리 리포트가 도착했습니다
                              </h1>
                              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.65;color:#667085;">
                                전일 글로벌·국내 시황 요약부터 보유 종목 기반 포트폴리오 영향 분석까지 한눈에 확인해 보세요.
                              </p>

                              <!-- Highlights Box -->
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="background-color:#F8FAFD;border:1px solid #E6EAF0;border-radius:12px;margin-bottom:28px;">
                                <tr>
                                  <td style="padding:18px 20px;">
                                    <p style="margin:0 0 10px 0;font-size:13px;font-weight:700;color:#172033;">오늘 리포트에 담긴 내용</p>
                                    <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                      <tr>
                                        <td style="padding:4px 0;font-size:14px;line-height:1.5;color:#667085;">• 주요 지수·업종 흐름 및 핵심 뉴스 브리핑</td>
                                      </tr>
                                      <tr>
                                        <td style="padding:4px 0;font-size:14px;line-height:1.5;color:#667085;">• 내 포트폴리오 기여도·리스크 요인 맞춤 분석</td>
                                      </tr>
                                      <tr>
                                        <td style="padding:4px 0;font-size:14px;line-height:1.5;color:#667085;">• 이동 중에도 바로 듣는 AI 음성 브리핑</td>
                                      </tr>
                                    </table>
                                  </td>
                                </tr>
                              </table>

                              <!-- CTA Button -->
                              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0">
                                <tr>
                                  <td align="center">
                                    <a href="%s" target="_blank" rel="noopener noreferrer"
                                       style="display:inline-block;padding:14px 28px;background-color:#3157D5;color:#FFFFFF;font-size:15px;font-weight:600;text-decoration:none;border-radius:10px;">
                                      데일리 리포트 보러가기 &rarr;
                                    </a>
                                  </td>
                                </tr>
                              </table>

                              <!-- Fallback Link -->
                              <p style="margin:20px 0 0 0;font-size:12px;line-height:1.5;color:#98A2B3;text-align:center;word-break:break-all;">
                                버튼이 열리지 않으면 아래 링크를 복사해 접속해 주세요.<br />
                                <a href="%s" target="_blank" rel="noopener noreferrer" style="color:#3157D5;text-decoration:underline;">%s</a>
                              </p>
                            </td>
                          </tr>
                          <!-- Footer -->
                          <tr>
                            <td style="padding:20px 32px;background-color:#F8FAFD;border-top:1px solid #E6EAF0;">
                              <p style="margin:0 0 6px 0;font-size:12px;line-height:1.5;color:#667085;text-align:center;">
                                이메일 알림은 리포트 화면 상단의 <strong>종 모양 버튼</strong>에서 언제든지 끄실 수 있습니다.
                              </p>
                              <p style="margin:0;font-size:11px;line-height:1.4;color:#98A2B3;text-align:center;">
                                DonDDok · 나만의 AI 투자 리포트
                              </p>
                            </td>
                          </tr>
                        </table>
                      </td>
                    </tr>
                  </table>
                </body>
                </html>
                """.formatted(displayDate, displayDate, safeUrl, safeUrl, safeUrl);
    }

    private static String escapeHtml(String value) {
        if (value == null) {
            return "";
        }
        return value.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }
}
