# Gia Sư Nhà Mình

Website của dịch vụ kết nối sinh viên tại Cần Thơ với gia sư tiếng Anh 1 kèm 1 theo mục tiêu, lịch học và ngân sách. Đội ngũ tiếp nhận và xử lý yêu cầu theo mô hình concierge, phản hồi trong 24 giờ. Ứng dụng Next.js (App Router) lưu yêu cầu người học vào MongoDB và có trang quản trị riêng.

## Commands

- `npm install` — cài dependency.
- `npm run dev` — chạy tại `http://localhost:3000`.
- `npm run lint` / `npm run fmt:check` — oxlint và oxfmt.
- `npm test` — test validation, form, nội dung landing, luồng trạng thái, bộ lọc, phiên và quyền truy cập admin.
- `npm run test:db`, `npm run test:e2e` — test với MongoDB tạm (cần tải MongoDB binary).
- `npm run build` — production build.
- `npm run admin:migrate-en` — chuyển chữ cố định tiếng Việt trong lịch sử admin cũ sang tiếng Anh (mặc định chạy thử; thêm `-- --apply` để ghi).

## Structure

Mã ứng dụng nằm trong `src/` (alias `@/*` → `src/*`); `public/`, `tests/`, `scripts/` và các file cấu hình ở thư mục gốc.

- `src/app/` — chỉ chứa route, layout, loading/error, route handler; logic nằm trong `src/features/`.
  - `page.tsx` — trang chủ; `get-started/` (biểu mẫu người học, API `api/requests/`); `become-a-tutor/` (biểu mẫu gia sư, API `api/tutor-applications/`); `privacy/`, `terms/`.
  - `admin/` — khu vực quản trị (tổng quan, yêu cầu học, hồ sơ gia sư, kết nối, lớp học, tài khoản, cài đặt); API ghi dữ liệu ở `api/admin/`. Không có liên kết công khai; chỉ người đã đăng nhập mới thấy nút "Vào quản trị". Trang đăng nhập chung cho quản trị viên, gia sư và người học ở `login/`, `forgot-password/`, `reset-password/`; trang kích hoạt ở `activate/`, trang của người học và gia sư ở `account/` (địa chỉ cũ dưới `/admin` và `/signin` tự chuyển tới đó, giữ nguyên tham số); `/dashboard` chuyển về admin; chưa đăng nhập thì `src/proxy.ts` giúp quay lại đúng trang qua `?next=`. Trình duyệt giữ lại trang quản trị đã tải trong 30–60 giây (`staleTimes` ở `next.config.ts`), nên thao tác lưu nào cũng phải gọi `router.refresh()`; liên kết hay dùng thì lấy `IntentLink` để tải trước khi rê chuột, liên kết trên thanh bên tải sẵn bằng `preload`; `KeepFresh` tự tải lại dữ liệu đã quá một phút khi chuyển trang. Liên kết chỉ đổi tham số của trang đang mở phải có `LinkPending` để mục vừa bấm sáng lên ngay. Hàm máy chủ chạy ở Singapore (`regions` trong `vercel.json`), cần đặt gần database. Trên trang công khai, liên kết chính tới `/login` và `/get-started` có `prefetch` để bấm là mở ngay; không dùng hiệu ứng chuyển trang.
- `src/features/` — mã theo tính năng. Thư mục `server/` chỉ chạy trên server (có `import "server-only"`); client component không được import từ đó.
  - `landing/` — `components/` (phong cách "trang vở" giống trang đăng nhập; `landing.module.css` giữ màu chung ở `.page` cho mọi trang công khai, `.grid` và `.sheet` được `shared/forms/form.module.css` dùng lại qua `composes`; `flight-path.tsx` cho máy bay bay theo cuộn trang), `hooks/`, `content.ts` (toàn bộ nội dung công khai), `fonts.ts`. Hiệu ứng chỉ là phần thêm: tắt JavaScript hoặc bật giảm chuyển động thì trang vẫn đủ nội dung.
  - `learner-requests/`, `tutor-applications/` — biểu mẫu nhiều bước: `components/` (+ `steps/`), `form-model.ts` (state, bước), `form-validation.ts`, `submit.ts`, `validation.ts` (zod, dùng cho API), `server/model.ts`.
  - `admin-auth/` — đăng nhập bằng email + mật khẩu hoặc Google, phiên, mật khẩu, email đặt lại; `server/guard.ts` cấp `AdminActor`.
  - `accounts/` — tài khoản người học và gia sư: cấp và gửi liên kết (`server/access.ts`), kích hoạt, đăng nhập, phiên (`server/accounts.ts`, `server/session.ts`), danh sách và thao tác khóa, mở khóa, đóng, gửi liên kết đặt lại mật khẩu cho trang quản trị (`manage.ts`, `server/manage.ts`), trang riêng của từng vai trò (`server/portal.ts`, `components/*-portal.tsx`).
  - `classes/` — lớp 1 kèm 1: xếp lịch và tìm buổi trùng (`timetable.ts`, hàm thuần, mọi giờ tính theo +07:00), tiến độ và cảnh báo (`progress.ts`), mở và kết thúc lớp (`server/service.ts`), các lớp đang chiếm giờ của một người (`server/busy.ts`), ngày nghỉ (`server/holidays.ts`), giờ rảnh do người học và gia sư tự chọn (`server/hours.ts`). Mọi biểu mẫu dùng `FormModal` (`components/modal.tsx`): hộp thoại giữa màn hình, hỏi lại trước khi bỏ thay đổi chưa lưu.
  - `admin/` — giao diện quản trị song ngữ, mặc định tiếng Việt, có tiếng Anh; lựa chọn lưu bằng cookie `gsnm-admin-lang`, nội dung ở `i18n/messages/`. Đã chuyển các trang đăng nhập, quên và đặt lại mật khẩu (`admin-auth/components/`, khung `auth-layout.tsx`), khung chung, trang Tổng quan, trang Cài đặt và các nhóm trang "Yêu cầu của người học", "Hồ sơ gia sư", "Kết nối", "Lớp học", "Tài khoản"; các trang khác còn tiếng Anh. Chuyển một trang: đưa chữ vào một file trong `i18n/messages/` (đủ hai ngôn ngữ, khai báo ở `index.ts`), đọc bằng `getAdminMessages` (server) hoặc `useT` (client), rồi thêm đường dẫn vào `i18n/routes.ts`. Mỗi trang có `h1` riêng (`PageHeader`), trừ trang Cài đặt dùng tiêu đề trên thanh đầu trang (`components/breadcrumb.tsx`). Thành phần dùng chung cho cả trang đã và chưa chuyển nhận `locale` (server, mặc định tiếng Anh) hoặc dùng `usePageT` (client); nhãn, tiền và thời hạn theo ngôn ngữ ở `i18n/format.ts`, lỗi từ API ở `i18n/api-errors.ts` (đối chiếu theo câu tiếng Anh của server, sửa câu thì sửa cả hai nơi), lịch sử đồng ý và thu phí lưu bằng câu tiếng Anh cố định được dịch ở `i18n/connection-history.ts`. Bốn trang danh sách có 10, 15 hoặc 20 dòng tùy chiều cao cửa sổ (`rowsForHeight` ở `preferences.ts`, trình duyệt ghi vào cookie `gsnm-admin-rows`; liên kết chuyển trang mang theo `rows` để không bỏ sót dòng khi đổi kích thước cửa sổ), dựng từ `components/list-view.tsx` (tab có số đếm, khung bảng) và `components/list-controls.tsx` (tìm kiếm, ô lọc, phân trang). Kiểu danh sách có chọn dòng và tùy chỉnh cột (`record-list.tsx`, `request-list.tsx`, `tutor-list.tsx`, `connection-list.tsx`, `list-preferences.ts`) hiện không trang nào dùng. Font Inter cho trang quản trị; Be Vietnam Pro cho tên thương hiệu, trang đăng nhập và trang của người học, gia sư (`fonts.ts`); icon Hugeicons vẽ sẵn trong `components/icons.tsx`, trang chưa chuyển còn dùng `lucide-react`. Nhãn tiếng Anh cho các lựa chọn của biểu mẫu ở `labels.ts` (biểu mẫu công khai và file CSV vẫn dùng tiếng Việt). `settings.ts`, `server/settings.ts` (hạn liên hệ, phí kết nối), `components/`, `server/queries.ts` (đọc, phân trang), `server/service.ts` (ghi), `server/api.ts`, `matching.ts` (bộ lọc gia sư hỗ trợ, không chấm điểm), `validation.ts`, `types.ts`.
- `src/shared/` — chỉ những thứ dùng chung thật sự: `forms/` (khung wizard, trường nhập), `lib/` (`workflow.ts` trạng thái và hạn liên hệ, `options.ts` theo phiếu khảo sát Chương 2, `format.ts`), `config/site.ts` (tên miền, Facebook, mô tả), `server/` (MongoDB, helper API).
- `tests/` — node:test (chạy với `--conditions=react-server` để import được module `server-only`).

## Rules

- Không công bố số liệu, testimonial hoặc hồ sơ gia sư chưa được kiểm chứng.
- Không sử dụng hồ sơ giả hoặc ngôn ngữ khiến người dùng hiểu nhầm rằng việc so khớp được tự động hóa.
- Các tuyên bố công khai phải nhất quán với những gì nhóm đã xác nhận: phản hồi trong 24 giờ và kiểm tra danh tính, chứng chỉ, kinh nghiệm của gia sư. Phí đã chốt: người học trả 50.000 đồng một lần sau khi cả hai bên xác nhận sẽ học; không thu của gia sư.
- Hạn liên hệ và phí kết nối trong admin là cài đặt chung của nhóm (Cài đặt > Quy trình, mặc định 24 giờ và 50.000đ); đọc bằng `getAdminSettings`, không ghi cố định trong code. Trang công khai không đổi theo: vẫn cam kết 24 giờ; mức phí đã chốt vẫn là 50.000đ (`PUBLIC_CONNECTION_FEE` ở `config/site.ts`, dùng cho trang chủ và Điều khoản).
- Tên thương hiệu luôn viết là "Gia Sư Nhà Mình", kể cả trong admin tiếng Anh.
- Chỉ hiển thị kênh liên hệ đã được xác nhận; Facebook chính thức là `https://facebook.com/giasunhaminh`.
- Không đưa đường dẫn, ảnh chụp hoặc mô tả trang quản trị lên trang công khai.
- Admin: yêu cầu chỉ được tính là đã liên hệ khi đội ngũ ghi nhận `CONTACTED` (`contactedAt`); việc form được lưu không phải là liên hệ. Hồ sơ gia sư chỉ `ELIGIBLE` sau khi ghi nhận riêng danh tính, chứng chỉ, kinh nghiệm. Tạo kết nối không tự gửi tin hay tiết lộ thông tin liên hệ, và không tự đổi trạng thái yêu cầu.
- Mọi API và trang admin phải kiểm tra phiên ở phía server (`requireAdminPage`, `requireAdminApi`), không chỉ ẩn nút. Lớp dữ liệu admin (`queries.ts`, `service.ts`) nhận `AdminActor` do các guard cấp và từ chối chạy nếu thiếu; chỉ truyền cho Client Component những giá trị đơn giản cần hiển thị, không truyền document Mongoose.
- Đăng nhập admin: email + mật khẩu (scrypt, tài khoản được cấp bằng `scripts/create-admin.mjs`) hoặc Google (`api/auth/google/`, chỉ bật và hiện nút khi có `GOOGLE_CLIENT_ID` và `GOOGLE_CLIENT_SECRET`). Chỉ email trong `ADMIN_ALLOWED_EMAILS` được vào; kiểm tra lại mỗi request. Mật khẩu dùng chung bị vô hiệu hóa. Không tự tạo tài khoản thật hoặc đặt lại mật khẩu nếu chưa được yêu cầu.
- Tài khoản người học và gia sư do nhóm cấp, không có trang đăng ký. Chỉ cấp cho gia sư `ELIGIBLE` và người học có kết nối mà hai bên đã đồng ý. Liên kết kích hoạt chỉ gửi khi quản trị viên bấm nút, hiệu lực 7 ngày, dùng một lần; kích hoạt bằng Google phải đúng email được mời. Lưu ở collection `accounts`, dùng cookie `gsnm_account` riêng; phiên này không bao giờ được mở trang hay API quản trị.
- Khóa tài khoản (`suspendedAt`, bắt buộc có lý do) làm mất hiệu lực mọi phiên ngay và chặn cả hai cách đăng nhập; chỉ báo "đã bị khóa" sau khi mật khẩu đúng. Đóng tài khoản xóa bản ghi `accounts` nhưng giữ hồ sơ, yêu cầu và kết nối; hồ sơ được đánh dấu `accountClosedAt` để không hiện lại ở mục "Cần cấp". Trang Tài khoản chỉ cho xem quản trị viên, không sửa.
- Trang `/account` chỉ đọc hồ sơ thuộc tài khoản đang đăng nhập (`server/portal.ts`). Kết nối chỉ hiện khi đang ở `CONFIRMED` hoặc `STARTED` và có `confirmedAt`; số điện thoại, email và kênh liên hệ của bên kia chỉ được gửi xuống trình duyệt khi phí đã ghi nhận `PAID`; ghi chú nội bộ, lý do từ chối, lịch sử và mã giao dịch không bao giờ được trả về. Người học tự đổi được giờ rảnh; gia sư chỉ tự đổi được giờ dạy và việc nhận người học, khi hồ sơ là `ELIGIBLE`.
- Lớp học (`classes`): chỉ mở được khi kết nối đã `PAID`, mỗi kết nối có tối đa một lớp đang mở. Server luôn kiểm tra trùng lịch của cả gia sư lẫn người học khi lưu, kể cả lịch tự chọn; buổi trực tiếp cần cách buổi khác 30 phút. Không hủy ghi nhận phí khi lớp còn mở. Lớp đã kết thúc chỉ để xem. Lịch mới bỏ qua các ngày trong `holidays`; thêm ngày nghỉ không tự dời buổi đã xếp.
- Kết nối: ghi nhận riêng xác nhận người học và gia sư; `CONFIRMED` khác `STARTED`. Phí chỉ đến hạn khi đủ hai xác nhận; chỉ `PAID` được tính doanh thu. Ghi nhận/hủy thu phí có lịch sử, chống lưu trùng bằng revision. Tạo kết nối mới chỉ dùng gia sư `ELIGIBLE` và `acceptingStudents=true`.
- Giữ khả năng sử dụng bằng bàn phím, focus state, label, `prefers-reduced-motion` và dialog semantics khi chỉnh UI.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
