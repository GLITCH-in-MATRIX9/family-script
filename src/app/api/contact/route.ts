import { contactEmailHtml } from "@/lib/email-templates";
import { google } from "googleapis";
import { NextResponse } from "next/server";

const oauth2 = new google.auth.OAuth2(
  process.env.GMAIL_CLIENT_ID,
  process.env.GMAIL_CLIENT_SECRET
);
oauth2.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN });
const gmail = google.gmail({ version: "v1", auth: oauth2 });

function encodeHeader(v: string) {
  return `=?UTF-8?B?${Buffer.from(v).toString("base64")}?=`;
}

function buildRaw(o: {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  text: string;
  html: string;
}) {
  const boundary = `b_${Date.now()}`;
  const mime = [
    `From: ${o.from}`,
    `To: ${o.to}`,
    `Reply-To: ${o.replyTo}`,
    `Subject: ${encodeHeader(o.subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    o.text,
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "",
    o.html,
    `--${boundary}--`,
  ].join("\r\n");
  return Buffer.from(mime).toString("base64url");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const {
      firstName,
      lastName,
      email,
      phone,
      service,
      purpose,
      message,
    } = body;

    if (
      !firstName ||
      !email ||
      !phone ||
      !service ||
      !purpose
    ) {
      return NextResponse.json(
        { error: "Please fill in all required fields." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL ||
      process.env.CORS_ORIGIN ||
      "http://localhost:3000"
    ).replace(/\/$/, "");

    const text = `
New contact form submission

First Name: ${firstName}
Last Name: ${lastName || "Not provided"}
Email: ${email}
Phone: ${phone}
Service: ${service}
Documentation Purpose: ${purpose}

Message:
${message || "No message provided"}
      `;

    const html = contactEmailHtml(siteUrl, {
      firstName, lastName, email, phone, service, purpose, message,
    });

    const res = await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: buildRaw({
          from: `FamilyScript <${process.env.GMAIL_SENDER}>`,
          to: process.env.CONTACT_EMAIL!,
          replyTo: email,
          subject: `New FamilyScript Inquiry — ${firstName} ${lastName || ""}`,
          text,
          html,
        }),
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Your message has been sent successfully!",
        id: res.data.id,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Contact API error:", error);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}
