import type { RequestHandler } from "express";
import nodemailer from "nodemailer";

const codes = new Map<string, { code: string; expires: number }>();

function genCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function transporter() {
  const user = process.env.MAIL_USER;
  const pass = process.env.MAIL_PASSWORD;
  if (!user || !pass) throw new Error("MAIL_USER/MAIL_PASSWORD not configured");
  return nodemailer.createTransport({
    service: "gmail",
    auth: { user, pass },
  });
}

export const sendCode: RequestHandler = async (req, res) => {
  try {
    const { email } = req.body as { email?: string };
    if (!email) return res.status(400).json({ error: "email required" });

    const code = genCode();
    const expires = Date.now() + 10 * 60 * 1000; // 10 minutes
    codes.set(email, { code, expires });

    const t = transporter();
    await t.sendMail({
      from: process.env.MAIL_USER,
      to: email,
      subject: "Your Nivaran verification code",
      text: `Your verification code is ${code}. It expires in 10 minutes.`,
      html: `<div style="font-family:system-ui,Segoe UI,Arial">Your verification code is <b style="font-size:18px">${code}</b>.<br/>It expires in 10 minutes.</div>`,
    });

    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err?.message ?? "send failed" });
  }
};

export const verifyCode: RequestHandler = async (req, res) => {
  try {
    const { email, code } = req.body as { email?: string; code?: string };
    if (!email || !code) return res.status(400).json({ error: "email and code required" });

    const entry = codes.get(email);
    if (!entry) return res.status(400).json({ error: "no code sent" });
    if (Date.now() > entry.expires) return res.status(400).json({ error: "code expired" });
    if (entry.code !== code) return res.status(400).json({ error: "invalid code" });

    codes.delete(email);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err?.message ?? "verify failed" });
  }
};
