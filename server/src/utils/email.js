// Отправка писем (подтверждение почты, сброс пароля).
// Если SMTP не настроен, письмо выводится в консоль, а вызывающий код может вернуть dev-ссылку.
function isEmailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);
}

async function sendEmail({ to, subject, text, html }) {
  if (!isEmailConfigured()) {
    console.log(`[email:dev] Кому: ${to}\nТема: ${subject}\n${text}`);
    return { delivered: false };
  }

  try {
    // nodemailer подключается лениво, чтобы сервер работал и без него в dev-режиме
    // eslint-disable-next-line global-require
    const nodemailer = require('nodemailer');
    const port = Number(process.env.SMTP_PORT || 587);
    const secure = process.env.SMTP_SECURE === 'true' || port === 465;
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure,
      auth:
        process.env.SMTP_USER && process.env.SMTP_PASS
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
    });

    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      text,
      html,
    });
    return { delivered: true };
  } catch (err) {
    console.error('Email send error:', err.message);
    return { delivered: false };
  }
}

module.exports = { isEmailConfigured, sendEmail };
