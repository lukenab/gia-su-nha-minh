import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";

const root = join(import.meta.dirname, "..");
const landingDir = join(root, "src/features/landing");
const sources = readdirSync(landingDir, { recursive: true, encoding: "utf8" })
  .map((file) => file.replaceAll("\\", "/"))
  .filter((file) => /\.(ts|tsx)$/.test(file))
  .map((file) => ({
    file,
    text: readFileSync(join(landingDir, file), "utf8"),
  }));

test("CTAs point to the existing form routes", () => {
  const site = readFileSync(join(root, "src/shared/config/site.ts"), "utf8");
  assert.match(site, /LEARNER_REQUEST_HREF = "\/get-started"/);
  assert.match(site, /TUTOR_APPLICATION_HREF = "\/become-a-tutor"/);
  assert.ok(existsSync(join(root, "src/app/get-started/page.tsx")));
  assert.ok(existsSync(join(root, "src/app/become-a-tutor/page.tsx")));
});

test("the home page uses the approved copy", () => {
  const content = readFileSync(join(landingDir, "content.ts"), "utf8");
  for (const phrase of [
    "Gia sư tiếng Anh 1 kèm 1 tại Cần Thơ",
    "Học tiếng Anh",
    "theo nhịp của bạn.",
    "Chia sẻ mục tiêu, lịch học và ngân sách.",
    "Gửi yêu cầu tìm gia sư",
    "Từ yêu cầu đến buổi học đầu tiên",
    "Phản hồi trong 24 giờ",
    "Hồ sơ gia sư được kiểm tra",
    "Bạn là người quyết định",
    "Gia sư không phải trả phí kết nối.",
  ]) {
    assert.ok(content.includes(phrase), `Missing approved copy: ${phrase}`);
  }
});

test("landing copy keeps the formal voice", () => {
  const content = readFileSync(join(landingDir, "content.ts"), "utf8");
  assert.doesNotMatch(content, /\b(rep|verify|match|buddy)\b/i);
  assert.doesNotMatch(content, /(^|\s)nha([\s.,!?"]|$)/m);
  for (const { file, text } of sources)
    assert.doesNotMatch(text, /\p{Emoji_Presentation}/u, `${file} has emoji`);
});

test("the home page and the terms state the same agreed fee", () => {
  const site = readFileSync(join(root, "src/shared/config/site.ts"), "utf8");
  assert.match(site, /PUBLIC_CONNECTION_FEE = "50\.000đ"/);
  for (const file of [
    "src/features/landing/content.ts",
    "src/app/terms/page.tsx",
  ]) {
    const text = readFileSync(join(root, file), "utf8");
    assert.match(text, /\{PUBLIC_CONNECTION_FEE\}/, file);
    assert.match(text, /sau khi( cả)?\s+(cả )?hai bên xác nhận/, file);
  }
});

test("every section named in the menus is on the home page", () => {
  const text = sources.map((source) => source.text).join("\n");
  const targets = new Set(
    [...text.matchAll(/"\/#([a-z-]+)"/g)].map((m) => m[1]),
  );
  assert.ok(targets.size >= 4);
  for (const id of targets) assert.ok(text.includes(`id="${id}"`), id);
});

test("legal pages linked from the landing page exist", () => {
  assert.ok(existsSync(join(root, "src/app/privacy/page.tsx")));
  assert.ok(existsSync(join(root, "src/app/terms/page.tsx")));
});

test("landing copy avoids claims the product does not support", () => {
  const forbidden = [
    /\bAI\b/,
    /thanh toán (trực tuyến|online|qua)/i,
    /ứng dụng di động/i,
    /sắp phát triển/i,
    /đánh giá gia sư/i,
    /tự động ghép/i,
    /miễn phí|không thu phí|chưa thu phí/i,
  ];
  for (const { file, text } of sources) {
    for (const pattern of forbidden) {
      assert.doesNotMatch(text, pattern, `${file} matches ${pattern}`);
    }
  }
});

test("public landing does not expose internal tools or demo data", () => {
  // The shortcut renders nothing unless the visitor already has a valid admin session.
  const shortcut = readFileSync(
    join(landingDir, "components/admin-shortcut.tsx"),
    "utf8",
  );
  assert.match(shortcut, /\/api\/admin\/session/);
  assert.match(shortcut, /if \(!visible\) return null/);
  for (const { file, text } of sources) {
    if (file === "components/admin-shortcut.tsx") continue;
    assert.doesNotMatch(text, /["'`]\/admin/, `${file} links to /admin`);
    assert.doesNotMatch(
      text,
      /DEMO|quản trị/i,
      `${file} mentions internal tools`,
    );
  }
});

test("the sign-in and request pages load before they are opened", () => {
  const header = readFileSync(
    join(root, "src/features/landing/components/landing-header.tsx"),
    "utf8",
  );
  assert.match(header, /href=\{LOGIN_HREF\}\s+prefetch=\{prefetch\}/);
  assert.match(header, /href=\{LEARNER_REQUEST_HREF\}\s+prefetch=\{prefetch\}/);
});

test("the brand of the sign-in pages leads to the home page", () => {
  const layout = readFileSync(
    join(root, "src/features/admin-auth/components/auth-layout.tsx"),
    "utf8",
  );
  assert.match(layout, /<Link href="\/"[^>]*>\s*<BrandLockup \/>/);
  assert.doesNotMatch(layout, /<footer/);
});
