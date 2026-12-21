package com.donddok.reports.notification;

import jakarta.mail.BodyPart;
import jakarta.mail.Multipart;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Properties;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.*;

class ReportNotificationServiceTest {

    @Test
    void sendDailyReportNotificationAsync_sendsHtmlMailAndLogsSent() throws Exception {
        ReportNotificationRepository repository = mock(ReportNotificationRepository.class);
        JavaMailSender mailSender = mock(JavaMailSender.class);
        MimeMessage mimeMessage = new MimeMessage(Session.getInstance(new Properties()));
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

        ReportNotificationService service = new ReportNotificationService(
                repository,
                Optional.of(mailSender),
                "smtp.gmail.com",
                "sender@example.com",
                "noreply@example.com",
                "http://localhost:3000/"
        );

        when(repository.findActiveUserNotificationInfo(1L))
                .thenReturn(Optional.of(new ReportNotificationRepository.UserNotificationInfo(1L, "user@example.com", true)));
        when(repository.existsSentLogOnDate(eq(1L), eq(NotificationType.DAILY_REPORT), any(LocalDate.class)))
                .thenReturn(false);

        service.sendDailyReportNotificationAsync(1L, LocalDate.of(2026, 12, 20));

        ArgumentCaptor<MimeMessage> messageCaptor = ArgumentCaptor.forClass(MimeMessage.class);
        verify(mailSender).send(messageCaptor.capture());

        MimeMessage sent = messageCaptor.getValue();
        sent.saveChanges();
        assertThat(sent.getFrom()[0].toString()).contains("noreply@example.com");
        assertThat(sent.getAllRecipients()[0].toString()).isEqualTo("user@example.com");
        assertThat(sent.getSubject()).isEqualTo("[돈독] 12월 20일 데일리 리포트가 생성되었습니다");

        String bodyDump = extractTextContent(sent.getContent());
        assertThat(bodyDump).contains("http://localhost:3000/reports?date=2026-12-20");
        assertThat(bodyDump).contains("오늘의 데일리 리포트가 도착했습니다");
        assertThat(bodyDump).contains("#3157D5");

        verify(repository).insertNotificationLog(
                eq(1L),
                eq(NotificationType.DAILY_REPORT),
                eq(NotificationStatus.SENT),
                any(LocalDateTime.class),
                isNull()
        );
    }

    @Test
    void sendDailyReportNotificationAsync_skipsWhenAlreadySentToday() {
        ReportNotificationRepository repository = mock(ReportNotificationRepository.class);
        JavaMailSender mailSender = mock(JavaMailSender.class);
        ReportNotificationService service = new ReportNotificationService(
                repository,
                Optional.of(mailSender),
                "smtp.gmail.com",
                "sender@example.com",
                "",
                "http://localhost:3000"
        );

        when(repository.findActiveUserNotificationInfo(1L))
                .thenReturn(Optional.of(new ReportNotificationRepository.UserNotificationInfo(1L, "user@example.com", true)));
        when(repository.existsSentLogOnDate(eq(1L), eq(NotificationType.DAILY_REPORT), any(LocalDate.class)))
                .thenReturn(true);

        service.sendDailyReportNotificationAsync(1L, LocalDate.of(2026, 12, 20));

        verifyNoInteractions(mailSender);
        verify(repository, never()).insertNotificationLog(any(), any(), any(), any(), any());
    }

    @Test
    void sendDailyReportNotificationAsync_logsFailedWhenMailSendThrows() {
        ReportNotificationRepository repository = mock(ReportNotificationRepository.class);
        JavaMailSender mailSender = mock(JavaMailSender.class);
        when(mailSender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));

        ReportNotificationService service = new ReportNotificationService(
                repository,
                Optional.of(mailSender),
                "smtp.gmail.com",
                "sender@example.com",
                "",
                "http://localhost:3000"
        );

        when(repository.findActiveUserNotificationInfo(1L))
                .thenReturn(Optional.of(new ReportNotificationRepository.UserNotificationInfo(1L, "user@example.com", true)));
        when(repository.existsSentLogOnDate(eq(1L), eq(NotificationType.DAILY_REPORT), any(LocalDate.class)))
                .thenReturn(false);
        doThrow(new MailSendException("SMTP error for user@example.com")).when(mailSender).send(any(MimeMessage.class));

        service.sendDailyReportNotificationAsync(1L, LocalDate.of(2026, 12, 20));

        ArgumentCaptor<String> errorCaptor = ArgumentCaptor.forClass(String.class);
        verify(repository).insertNotificationLog(
                eq(1L),
                eq(NotificationType.DAILY_REPORT),
                eq(NotificationStatus.FAILED),
                any(LocalDateTime.class),
                errorCaptor.capture()
        );
        assertThat(errorCaptor.getValue()).contains("MailSendException");
        assertThat(errorCaptor.getValue()).doesNotContain("user@example.com");
    }

    private String extractTextContent(Object content) throws Exception {
        if (content instanceof String s) {
            return s;
        }
        if (content instanceof Multipart multipart) {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < multipart.getCount(); i++) {
                BodyPart part = multipart.getBodyPart(i);
                sb.append(extractTextContent(part.getContent())).append("\n");
            }
            return sb.toString();
        }
        return String.valueOf(content);
    }
}
