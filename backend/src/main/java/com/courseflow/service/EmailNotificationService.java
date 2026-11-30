package com.courseflow.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailNotificationService {

    private static final Logger log = LoggerFactory.getLogger(EmailNotificationService.class);

    private final JavaMailSender mailSender;
    private final boolean mailEnabled;
    private final String fromAddress;

    public EmailNotificationService(
            ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${app.mail.enabled:false}") boolean mailEnabled,
            @Value("${app.mail.from:no-reply@courseflow.local}") String fromAddress) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.mailEnabled = mailEnabled;
        this.fromAddress = fromAddress;
    }

    public boolean sendProfileChangeApprovedEmail(String toEmail, String previousEmail, String newName, String newEmail) {
        String subject = "CourseFlow: Your Profile Change Request Has Been Approved";
        String body = """
                Hello %s,

                Your profile change request has been approved by the CourseFlow Administrator.

                Updated Account Details:
                - Name: %s
                - Email ID: %s

                Please use your new email ID (%s) the next time you sign in to CourseFlow.

                Regards,
                CourseFlow Admin Team
                """.formatted(newName, newName, newEmail, newEmail);

        boolean sentToNew = sendEmail(toEmail, subject, body);
        if (previousEmail != null && !previousEmail.equalsIgnoreCase(toEmail)) {
            sendEmail(previousEmail, subject, body);
        }
        return sentToNew;
    }

    public boolean sendProfileChangeRejectedEmail(String toEmail, String userName, String reviewNote) {
        String subject = "CourseFlow: Update on Your Profile Change Request";
        String noteLine = (reviewNote != null && !reviewNote.isBlank())
                ? "\nAdmin Note: " + reviewNote + "\n"
                : "\n";
        String body = """
                Hello %s,

                Your profile change request was not approved by the CourseFlow Administrator.%s
                Your existing account name and email remain unchanged.

                Regards,
                CourseFlow Admin Team
                """.formatted(userName, noteLine);

        return sendEmail(toEmail, subject, body);
    }

    public boolean sendPasswordChangedEmail(String toEmail, String userName) {
        String subject = "CourseFlow: Password Changed Confirmation";
        String body = """
                Hello %s,

                Your CourseFlow account password has been updated successfully.
                If you did not make this change, please contact your administrator immediately.

                Regards,
                CourseFlow Security Team
                """.formatted(userName);

        return sendEmail(toEmail, subject, body);
    }

    private boolean sendEmail(String to, String subject, String body) {
        if (!mailEnabled || mailSender == null) {
            log.info("[MAIL-PREVIEW] To: {} | Subject: {} | Body:\n{}", to, subject, body);
            return false;
        }
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(fromAddress);
            message.setTo(to);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            log.info("Email sent to {} with subject '{}'", to, subject);
            return true;
        } catch (Exception ex) {
            log.warn("Failed to send email to {}: {}", to, ex.getMessage());
            return false;
        }
    }
}
