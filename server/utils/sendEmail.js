import nodemailer from "nodemailer";

const sendEmail = async ({ emailTo, subject, code, content }) => {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_USER,
    to: emailTo,
    subject,
    html: `
    <div>
      <h2>Use this bellow code to ${content}</h2>
      <p><strong>Code:</strong> ${code}</p>
    </div>
  `,
  });
};

export default sendEmail;
