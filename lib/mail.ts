import nodemailer from 'nodemailer';

// These should be configured via environment variables
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendPriceAlert(to: string, itemName: string, currentPrice: number, threshold: number, url: string) {
  const mailOptions = {
    from: `"Pitstop Alerts" <${process.env.SMTP_USER}>`,
    to,
    subject: `🔥 Price Drop Alert: ${itemName}`,
    html: `
      <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
        <h2 style="color: #ff3d00;">Price Drop Detected!</h2>
        <p>Good news! The price for <strong>${itemName}</strong> has dropped below your threshold of ₹${threshold}.</p>
        <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <p style="margin: 0; font-size: 18px;">Current Price: <strong>₹${currentPrice}</strong></p>
        </div>
        <a href="${url}" style="display: inline-block; background: #ff3d00; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold;">View on Marketplace</a>
        <p style="margin-top: 30px; font-size: 12px; color: #888;">You are receiving this because you set a price alert on Pitstop.</p>
      </div>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`Alert sent to ${to} for ${itemName}`);
  } catch (error) {
    console.error('Error sending email:', error);
  }
}
