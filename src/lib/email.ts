import { invitationEmailHtml, resetEmailHtml } from "./email-templates";

import { google } from "googleapis";
import { randomUUID } from "node:crypto";

import { ownTreePath } from "@/lib/auth/return-path";
import { env } from "@/config/env";

type PasswordResetEmailInput = {
  email: string;
  resetUrl: string;
};

type TreeInvitationEmailInput = {
  email: string;
  inviterName: string;
  inviterEmail: string;
  treeName: string;
  role: string;
  kind?: "TREE_MEMBER" | "NODE_LINK";
  invitationUrl: string;
  expiresAt: Date;
};

type AlternativeEmailInput = {
  email: string;
  subject: string;
  text: string;
  html: string;
  configurationErrorMessage?: string;
};

export class EmailConfigurationError extends Error {
  constructor(
    message = "Email delivery is unavailable: configure the Gmail email environment variables.",
  ) {
    super(message);
    this.name = "EmailConfigurationError";
  }
}

function getGmailConfig(
  errorMessage = "Email delivery is unavailable: configure the Gmail email environment variables.",
) {
  const {
    GMAIL_CLIENT_ID: clientId,
    GMAIL_CLIENT_SECRET: clientSecret,
    GMAIL_REFRESH_TOKEN: refreshToken,
    GMAIL_SENDER: sender,
  } = env;

  if (!clientId || !clientSecret || !refreshToken || !sender) {
    throw new EmailConfigurationError(errorMessage);
  }

  return { clientId, clientSecret, refreshToken, sender };
}

export function assertEmailDeliveryConfigured(errorMessage?: string) {
  getGmailConfig(errorMessage);
}

function encodeHeader(value: string) {
  return `=?UTF-8?B?${Buffer.from(value).toString("base64")}?=`;
}

function buildRawEmail(input: AlternativeEmailInput) {
  const { sender } = getGmailConfig(input.configurationErrorMessage);
  const boundary = `family-script-${randomUUID()}`;
  const message = [
    `From: ${sender}`,
    `To: ${input.email}`,
    `Subject: ${encodeHeader(input.subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    "Content-Type: text/plain; charset=UTF-8",
    "",
    input.text,
    `--${boundary}`,
    "Content-Type: text/html; charset=UTF-8",
    "",
    input.html,
    `--${boundary}--`,
  ].join("\r\n");

  return Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function buildRawMessage(input: PasswordResetEmailInput) {
  const text = [
    "Reset your FamilyScript password",
    "",
    "We received a request to reset your FamilyScript password.",
    "Use the link below to choose a new password.",
    "This link expires in 1 hour and can only be used once.",
    "",
    input.resetUrl,
    "",
    "If you did not request a password reset, you can safely ignore this email.",
  ].join("\n");

  const html = resetEmailHtml(input.resetUrl);

  return buildRawEmail({
    email: input.email,
    subject: "Reset your FamilyScript password",
    text,
    html,
    configurationErrorMessage:
      "Password reset email is unavailable: configure the Gmail email environment variables.",
  });
}

async function sendRawEmail(raw: string, configurationErrorMessage?: string) {
  const { clientId, clientSecret, refreshToken } = getGmailConfig(configurationErrorMessage);
  const oauth2 = new google.auth.OAuth2(
    clientId,
    clientSecret,
  );

  oauth2.setCredentials({
    refresh_token: refreshToken,
  });

  await google.gmail({
    version: "v1",
    auth: oauth2,
  }).users.messages.send({
    userId: "me",
    requestBody: {
      raw,
    },
  });
}

export async function sendPasswordResetEmail(input: PasswordResetEmailInput) {
  const configurationErrorMessage =
    "Password reset email is unavailable: configure the Gmail email environment variables.";
  await sendRawEmail(buildRawMessage(input), configurationErrorMessage);
}

function buildTreeInvitationMessage(input: TreeInvitationEmailInput) {
  const isNodeLink = input.kind === "NODE_LINK";
  const role = input.role === "EDITOR" ? "Memory Keeper" : input.role[0] + input.role.slice(1).toLowerCase();
  const expiry = input.expiresAt.toLocaleDateString("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });
  const sender = isNodeLink ? input.inviterName : `${input.inviterName} - ${input.inviterEmail}`;

  const ownUrl = new URL(ownTreePath, input.invitationUrl).href;

  const instructions = "Sign in or register with your email address, then accept the invitation to view the tree. You can also find it under the notification bell in your dashboard.";
  const ownTreeMessage = "You are encouraged to create your own tree with us.";

  const text = [
    isNodeLink
      ? `${input.inviterName} invited you to link your profile to a FamilyScript tree`
      : `You have an invitation from ${sender} to view their family tree.`,
    "",
    isNodeLink
      ? `${input.inviterName} invited you to appear as a person in "${input.treeName}". Review the request and choose whether to share your tree, what access to grant, and who can see it.`
      : `Tree: ${input.treeName} | Access: ${role}`,
    ...(isNodeLink ? ["Sign in to FamilyScript to review the request and choose whether to approve it."] : []),
    "",
    isNodeLink ? 'Review invitation' : 'View tree',
    input.invitationUrl,
    ...(isNodeLink ? [] : ["", instructions, "", "Create my own tree", ownUrl, ownTreeMessage]),
    "",
    `This invitation expires on ${expiry}.`,
    "If you do not recognize this invitation, you can ignore this email.",
  ].join("\n");

  const html = invitationEmailHtml({
    invitationUrl: input.invitationUrl, treeName: input.treeName,
    sender, role, expiry, isNodeLink, ownUrl, instructions,
  });

  return { text, html };
}

export async function sendTreeInvitationEmail(input: TreeInvitationEmailInput) {
  const { text, html } = buildTreeInvitationMessage(input);

  await sendRawEmail(
    buildRawEmail({
      email: input.email,
      subject: input.kind === "NODE_LINK"
        ? `${input.inviterName} requested a FamilyScript profile link`
        : `${input.inviterName} invited you to a FamilyScript tree`,
      text,
      html,
    }),
  );
}
