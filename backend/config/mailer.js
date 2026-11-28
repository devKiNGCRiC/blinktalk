// ============================================
// Mailer
// ============================================
// Sends email over SMTP when SMTP_HOST is set.
// Without SMTP (local development and tests) the email is printed to the
// server console instead, so password reset still works on your machine.

const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
    if (!process.env.SMTP_HOST) return null;
    if (!transporter) {
        const port = Number(process.env.SMTP_PORT) || 587;
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465,
            auth: process.env.SMTP_USER
                ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
                : undefined
        });
    }
    return transporter;
}

/**
 * Send a plain text email
 * @param {Object} message - { to, subject, text }
 */
async function sendMail({ to, subject, text }) {
    const smtp = getTransporter();
    if (smtp) {
        await smtp.sendMail({
            from: process.env.MAIL_FROM || 'BlinkTalk <no-reply@blinktalk.app>',
            to,
            subject,
            text
        });
        return;
    }

    if (process.env.NODE_ENV === 'production') {
        console.warn(`[mail] SMTP is not configured, so "${subject}" to ${to} was not sent`);
        return;
    }
    console.log(`[mail] To: ${to}\n[mail] Subject: ${subject}\n[mail] ${text.replace(/\n/g, '\n[mail] ')}`);
}

module.exports = { sendMail };
