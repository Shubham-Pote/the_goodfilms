import { config } from "../config.js";

type AuthEmail = {
  to: string;
  subject: string;
  text: string;
};

/**
 * Sends transactional auth email through Resend when configured.
 *
 * Without a provider, development logs the message to the server console so
 * local flows stay usable. Production fails loudly instead of pretending the
 * email was delivered.
 */
export async function sendAuthEmail({ to, subject, text }: AuthEmail): Promise<void> {
  if (config.RESEND_API_KEY) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: config.EMAIL_FROM ?? "The Good Films <onboarding@resend.dev>",
        to: [to],
        subject,
        text,
      }),
    });

    if (!response.ok) {
      const details = await response.text();
      console.error("Auth email delivery failed", response.status, details.slice(0, 500));
      throw new Error("Could not send the email. Please try again later.");
    }
    return;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("Email delivery is not configured. Set RESEND_API_KEY and EMAIL_FROM.");
  }

  console.info(`[auth email] To: ${to}\nSubject: ${subject}\n\n${text}\n`);
}
