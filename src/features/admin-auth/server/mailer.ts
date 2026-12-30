/*
 * Transactional email through Resend's HTTP API (no SDK needed).
 * Requires RESEND_API_KEY and EMAIL_FROM, e.g.
 * EMAIL_FROM="Gia Sư Nhà Mình <no-reply@giasunhaminh.vn>".
 */
import "server-only";

export function emailIsConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY?.trim() && process.env.EMAIL_FROM?.trim(),
  );
}

type Message = {
  lang: "vi" | "en";
  subject: string;
  /** Plain text; escaped before it goes into the HTML version. */
  before: string[];
  button: string;
  after: string[];
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

/** One message with one link. Returns whether the service accepted it. */
async function send(to: string, link: string, message: Message) {
  if (!emailIsConfigured()) {
    if (process.env.NODE_ENV === "development") {
      // Local development only: the link is printed instead of emailed.
      console.info(
        `[email] ${message.button} (shown only when running locally): ${link}`,
      );
      return true;
    }
    console.error(
      "[email] Email is not configured (RESEND_API_KEY, EMAIL_FROM).",
    );
    return false;
  }

  const { lang, subject, before, button, after } = message;
  const text = [...before, `${button}: ${link}`, ...after].join("\n\n");
  const paragraphs = (lines: string[]) =>
    lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("\n");
  const html = `<div lang="${lang}" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1c1e22;max-width:520px">
${paragraphs(before)}
<p><a href="${escapeHtml(link)}" style="display:inline-block;padding:12px 20px;border-radius:10px;background:#2d6fd2;color:#fff;text-decoration:none;font-weight:bold">${escapeHtml(button)}</a></p>
${paragraphs(after)}
</div>`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject,
        text,
        html,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok)
      console.error(
        `[email] Sending the email failed (HTTP ${response.status}).`,
      );
    return response.ok;
  } catch {
    console.error("[email] Could not reach the email service.");
    return false;
  }
}

/** Administrators get English, learners and tutors get Vietnamese. */
export function sendPasswordResetEmail(
  to: string,
  link: string,
  minutes: number,
  audience: "admin" | "account" = "admin",
) {
  return send(
    to,
    link,
    audience === "admin"
      ? {
          lang: "en",
          subject: "Set your Gia Sư Nhà Mình admin password",
          before: [
            "Hello,",
            "We received a request to set the password for your Gia Sư Nhà Mình admin account.",
          ],
          button: "Set password",
          after: [
            `The link is valid for ${minutes} minutes and can only be used once.`,
            "If you did not ask for this, ignore this email. Your current password will not change.",
          ],
        }
      : {
          lang: "vi",
          subject: "Đặt mật khẩu mới cho tài khoản Gia Sư Nhà Mình",
          before: [
            "Chào bạn,",
            "Nhóm nhận được yêu cầu đặt mật khẩu mới cho tài khoản Gia Sư Nhà Mình của bạn.",
          ],
          button: "Đặt mật khẩu",
          after: [
            `Liên kết có hiệu lực trong ${minutes} phút và chỉ dùng được một lần.`,
            "Nếu bạn không gửi yêu cầu này, vui lòng bỏ qua email. Mật khẩu hiện tại không thay đổi.",
          ],
        },
  );
}

/** Sent only when an administrator presses the button. */
export function sendInviteEmail(
  to: string,
  invite: {
    name: string;
    role: "learner" | "tutor";
    link: string;
    days: number;
  },
) {
  return send(to, invite.link, {
    lang: "vi",
    subject: "Kích hoạt tài khoản Gia Sư Nhà Mình",
    before: [
      `Chào ${invite.name},`,
      invite.role === "tutor"
        ? "Hồ sơ gia sư của bạn đã được duyệt. Nhóm đã tạo tài khoản để bạn theo dõi hồ sơ và các kết nối."
        : "Bạn và gia sư đã đồng ý kết nối. Nhóm đã tạo tài khoản để bạn theo dõi quá trình học.",
    ],
    button: "Kích hoạt tài khoản",
    after: [
      `Liên kết có hiệu lực trong ${invite.days} ngày và chỉ dùng được một lần. Vui lòng không chuyển tiếp email này.`,
      "Nếu bạn không gửi thông tin cho Gia Sư Nhà Mình, vui lòng bỏ qua email.",
    ],
  });
}
