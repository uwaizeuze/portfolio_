import type { ContactFormData } from "@/lib/contact-schema";
import { personalInfo } from "@/data/portfolio";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMessageHtml(message: string): string {
  return escapeHtml(message).replace(/\r?\n/g, "<br />");
}

function renderRow(label: string, value: string, isHtml = false): string {
  return `
    <tr>
      <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-size:12px;color:#64748b;width:170px;vertical-align:top;text-transform:uppercase;letter-spacing:0.04em;">
        ${escapeHtml(label)}
      </td>
      <td style="padding:10px 14px;border-bottom:1px solid #e2e8f0;font-family:Inter,Arial,sans-serif;font-size:14px;color:#0f172a;vertical-align:top;">
        ${isHtml ? value : escapeHtml(value)}
      </td>
    </tr>
  `;
}

export function buildPortfolioNotificationEmail(
  data: ContactFormData,
  submittedAtIst: string,
  submittedAtIso: string
) {
  const emailSubject = `New Portfolio Enquiry — ${data.enquiryType} | ${data.subject}`;

  const optionalRows: string[] = [];
  if (data.companyName) {
    optionalRows.push(renderRow("Company", data.companyName));
  }
  if (data.phoneNumber) {
    optionalRows.push(
      renderRow(
        "Phone",
        `<a href="tel:${escapeHtml(data.phoneNumber.replace(/\s+/g, ""))}" style="color:#0284c7;text-decoration:none;">${escapeHtml(data.phoneNumber)}</a>`,
        true
      )
    );
  }
  if (data.estimatedBudget) {
    optionalRows.push(renderRow("Estimated Budget", data.estimatedBudget));
  }
  if (data.expectedTimeline) {
    optionalRows.push(renderRow("Expected Timeline", data.expectedTimeline));
  }
  if (data.requiredTechnologies) {
    optionalRows.push(renderRow("Technologies", data.requiredTechnologies));
  }

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
    <div style="background:#050505;padding:24px 28px;border-bottom:3px solid #00f0ff;">
      <p style="margin:0;font-family:monospace;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#00f0ff;">
        Portfolio Direct Enquiry
      </p>
      <h1 style="margin:8px 0 0 0;font-size:20px;line-height:1.35;color:#f8fafc;">
        ${escapeHtml(data.subject)}
      </h1>
      <p style="margin:6px 0 0 0;font-size:13px;color:#94a3b8;">
        Category: <strong style="color:#ffffff;">${escapeHtml(data.enquiryType)}</strong>
      </p>
    </div>

    <div style="padding:24px 28px;">
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;">
        ${renderRow("Visitor Name", data.fullName)}
        ${renderRow(
          "Email Address",
          `<a href="mailto:${escapeHtml(data.email)}" style="color:#0284c7;text-decoration:none;">${escapeHtml(data.email)}</a>`,
          true
        )}
        ${renderRow("Enquiry Type", data.enquiryType)}
        ${renderRow("Subject", data.subject)}
        ${optionalRows.join("")}
        ${renderRow("Submitted (IST)", `${submittedAtIst} (${submittedAtIso})`)}
      </table>

      <div style="margin-top:22px;padding:18px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">
        <p style="margin:0 0 8px 0;font-family:monospace;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#64748b;">
          Message / Requirements
        </p>
        <div style="font-size:14px;line-height:1.65;color:#0f172a;">
          ${formatMessageHtml(data.message)}
        </div>
      </div>

      <p style="margin:20px 0 0 0;font-size:12px;color:#64748b;">
        Reply directly to this email to respond to ${escapeHtml(data.fullName)} (${escapeHtml(data.email)}).
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();

  const textLines = [
    `NEW PORTFOLIO ENQUIRY`,
    `=====================`,
    `Subject: ${data.subject}`,
    `Category: ${data.enquiryType}`,
    `Visitor Name: ${data.fullName}`,
    `Email: ${data.email}`,
    data.companyName ? `Company: ${data.companyName}` : null,
    data.phoneNumber ? `Phone: ${data.phoneNumber}` : null,
    data.estimatedBudget ? `Estimated Budget: ${data.estimatedBudget}` : null,
    data.expectedTimeline ? `Expected Timeline: ${data.expectedTimeline}` : null,
    data.requiredTechnologies ? `Required Technologies: ${data.requiredTechnologies}` : null,
    `Submitted: ${submittedAtIst} (${submittedAtIso})`,
    ``,
    `Message:`,
    data.message,
  ].filter(Boolean);

  return {
    subject: emailSubject,
    html,
    text: textLines.join("\n"),
  };
}

export function buildVisitorAcknowledgementEmail(
  data: ContactFormData,
  submittedAtIst: string
) {
  const subject = `Thank you for contacting ${personalInfo.name} — Enquiry Received`;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8" /></head>
<body style="margin:0;padding:24px;background-color:#f8fafc;font-family:Inter,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
    <div style="background:#050505;padding:24px 28px;border-bottom:3px solid #00f0ff;">
      <p style="margin:0;font-family:monospace;font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#00f0ff;">
        ${escapeHtml(personalInfo.name)} • Confirmation
      </p>
      <h1 style="margin:8px 0 0 0;font-size:20px;color:#f8fafc;">
        We received your message
      </h1>
    </div>

    <div style="padding:24px 28px;font-size:14px;line-height:1.65;color:#334155;">
      <p style="margin:0 0 14px 0;">Hi ${escapeHtml(data.fullName)},</p>
      <p style="margin:0 0 16px 0;">
        Thank you for reaching out! Your message has been received and ${escapeHtml(personalInfo.name)} will review your enquiry and get back to you as soon as possible.
      </p>

      <div style="padding:16px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;margin-bottom:18px;">
        <p style="margin:0 0 6px 0;"><strong>Enquiry Type:</strong> ${escapeHtml(data.enquiryType)}</p>
        <p style="margin:0 0 6px 0;"><strong>Subject:</strong> ${escapeHtml(data.subject)}</p>
        <p style="margin:0;"><strong>Submitted:</strong> ${escapeHtml(submittedAtIst)}</p>
      </div>

      <p style="margin:0;font-size:13px;color:#64748b;">
        Need to add details urgently? Reply to this email or connect on WhatsApp at ${escapeHtml(personalInfo.whatsapp.number)}.<br />
        Based in ${escapeHtml(personalInfo.location)} (${escapeHtml(personalInfo.coordinates.timezone)}).
      </p>
    </div>
  </div>
</body>
</html>
  `.trim();

  const text = [
    `Hi ${data.fullName},`,
    ``,
    `Thank you for reaching out! Your message has been received and ${personalInfo.name} will get back to you as soon as possible.`,
    ``,
    `Enquiry Type: ${data.enquiryType}`,
    `Subject: ${data.subject}`,
    `Submitted: ${submittedAtIst}`,
    ``,
    `Direct Email: ${personalInfo.email}`,
    `WhatsApp: ${personalInfo.whatsapp.number}`,
    `Location: ${personalInfo.location}`,
  ].join("\n");

  return { subject, html, text };
}
