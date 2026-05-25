import nodemailer from 'nodemailer';
import config from '../config/index.js';
import logger from '../config/logger.js';

// Setup connection transporter using configuration values
const transporter = nodemailer.createTransport({
  host: config.mail.host,
  port: config.mail.port,
  auth: {
    user: config.mail.user,
    pass: config.mail.pass,
  },
});

export const sendEmail = async ({ to, subject, html }) => {
  try {
    const mailOptions = {
      from: `"${config.mail.fromName}" <${config.mail.fromEmail}>`,
      to,
      subject,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info(`📧 Email sent successfully to ${to}. MessageId: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error(`❌ Error sending email to ${to}: ${error.message}`);
    // Do not crash the process; return null so the calling routine can react
    return null;
  }
};
