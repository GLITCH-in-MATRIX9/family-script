function escapeHtml(value: unknown) {
  return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

type Email = {
  origin: string;
  category: string;
  title: string;
  content: string;
  note: string;
  action?: { url: string; label: string };
  secondary?: string;
};

function layout({ origin, category, title, content, note, action, secondary }: Email) {
  const logo = new URL("/favicon/web-app-manifest-192x192.png", origin);
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>FamilyScript | ${title}</title>
  <style>
    @media only screen and (max-width:480px) {
      .card { padding:30px 20px !important }
      .outer { padding:24px 12px !important }
      h1 { font-size:28px !important }
    }
  </style>
</head>
<body style="margin:0;background:#F7F4ED">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F7F4ED">
<tr><td class="outer" align="center" style="padding:40px 16px;font-family:Arial,Helvetica,sans-serif;color:#30271F">
  <img src="${escapeHtml(logo)}" alt="FamilyScript" width="96" height="96" style="display:block;margin:0 auto 26px;border:0;border-radius:50%">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:auto;background:#FFFEFA;border:1px solid #DED3BC;border-radius:8px">
  <tr><td class="card" align="center" style="padding:42px 40px;overflow-wrap:anywhere;word-break:break-word">
    <div style="margin:0 auto 22px;width:42px;border-top:2px solid #AE9562"></div>
    <p style="margin:0 0 12px;color:#826634;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase">${category}</p>
    <h1 style="margin:0 0 20px;font:normal 34px/1.2 Georgia,serif;color:#38291F">${title}</h1>
    <div style="font:16px/1.65 Arial,sans-serif;color:#584C40">${content}</div>
    ${action ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:26px auto 0">
      <tr><td align="center" bgcolor="#806438" style="border-radius:5px">
        <a href="${escapeHtml(action.url)}" style="display:inline-block;padding:16px 26px;color:#FFFFFF;font:bold 13px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;text-decoration:none">${action.label}</a>
      </td></tr>
    </table>` : ""}
    ${secondary ? `<p style="margin:20px 0 0"><a href="${escapeHtml(secondary)}" style="color:#765B31;font-size:14px">Create my own tree</a></p>` : ""}
    <p style="margin:28px 0 0;padding-top:20px;border-top:1px solid #EAE2D3;color:#726555;font:13px/1.7 Arial,sans-serif">${note}</p>
  </td></tr>
  </table>
  <p style="margin:24px 0 8px;font:italic 17px/1.4 Georgia,serif;color:#806438">Every story deserves to be remembered.</p>
  <p style="margin:0;font-size:11px;color:#786D60">&copy; FamilyScript. All rights reserved.</p>
</td></tr>
</table>
</body>
</html>`;
}

export function resetEmailHtml(resetUrl: string) {
  return layout({
    origin: resetUrl,
    category: "Account security",
    title: "Reset your password",
    content: "We received a request to reset your FamilyScript password. Choose a new password using the link below.",
    action: { url: resetUrl, label: "Reset password" },
    note: "This link works once and expires in one hour.<br>If you didn’t request a reset, you can ignore this email. Your password will stay the same.",
  });
}

export function invitationEmailHtml(input: {
  invitationUrl: string; sender: string; treeName: string; role: string;
  expiry: string; isNodeLink: boolean; ownUrl: string; instructions: string;
}) {
  const { invitationUrl, sender, treeName, role, expiry, isNodeLink, ownUrl, instructions } = input;
  const inviter = `<strong>${escapeHtml(sender)}</strong>`;
  const tree = `<strong>${escapeHtml(treeName)}</strong>`;
  return layout({
    origin: invitationUrl,
    category: isNodeLink ? "Profile link" : "Family tree",
    title: isNodeLink ? "Review a profile link request" : "Your family tree invitation",
    content: isNodeLink
      ? `${inviter} invited you to appear in ${tree}.<br><br>Choose whether to share your tree, what access to grant, and who can see it. Nothing is shared until you approve.`
      : `${inviter} invited you to view ${tree}.<br>Your access is <strong>${escapeHtml(role)}</strong>.<br><br>${escapeHtml(instructions)}`,
    action: { url: invitationUrl, label: isNodeLink ? "Review invitation" : "View tree" },
    secondary: isNodeLink ? undefined : ownUrl,
    note: `This invitation expires on ${escapeHtml(expiry)}.<br>If you don’t recognize it, you can ignore this email.`,
  });
}

export function contactEmailHtml(siteUrl: string, input: {
  firstName: string; lastName?: string; email: string; phone: string;
  service: string; purpose: string; message?: string;
}) {
  const rows = [
    ["Name", [input.firstName, input.lastName].filter(Boolean).join(" ")],
    ["Email", input.email],
    ["Phone", input.phone],
    ["Service", input.service],
    ["Purpose", input.purpose],
    ["Message", input.message || "No message provided"],
  ].map(([label, value]) => `<tr><td style="padding:10px 0;border-bottom:1px solid #EAE2D3;text-align:left">
    <div style="font:bold 11px/1.6 Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;color:#826634">${label}</div>
    ${label === "Email" ? `<a style="color:#584C40" href="mailto:${escapeHtml(value)}">${escapeHtml(value)}</a>` : escapeHtml(value).replace(/\r?\n/g, "<br>")}
  </td></tr>`).join("\n");
  return layout({
    origin: siteUrl,
    category: "Website contact form",
    title: "New inquiry",
    content: `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="table-layout:fixed;font:15px/1.5 Arial,sans-serif;color:#584C40">${rows}</table>`,
    note: `Reply directly to this email to respond to ${escapeHtml(input.firstName)}.`,
  });
}
