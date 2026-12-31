# Gia Sư Nhà Mình: thông tin và quy tắc dự án

Tài liệu này gồm hai phần, cùng được nạp khi làm việc:

- `CLAUDE.md` (file này): bức tranh chung, nghiệp vụ, quy trình làm việc, quy ước giao diện.
- `AGENTS.md`: bản đồ thư mục chi tiết, quy tắc bảo mật và dữ liệu.

@AGENTS.md

Mỗi quy tắc chỉ ghi ở một nơi. Khi code và tài liệu khác nhau, code là đúng; hãy sửa lại tài liệu trong cùng thay đổi.

## 1. Tổng quan

- **Sản phẩm:** kết nối người học tại Cần Thơ với gia sư tiếng Anh 1 kèm 1.
- **Cách vận hành:** nhóm tự xem yêu cầu và chọn gia sư. Hệ thống chỉ lọc và ghi nhận, không tự ghép.
- **Tên miền:** `https://giasunhaminh.id.vn` (khai báo ở `src/shared/config/site.ts`).
- **Triển khai:** Vercel. Nhánh `main` là bản chính thức.
- **Repo công khai:** không đưa thông tin cá nhân, khóa hay ảnh dữ liệu thật vào commit.

### Ai dùng phần nào

| Người dùng | Vào đâu | Làm gì |
|---|---|---|
| Khách | `/`, `/get-started`, `/become-a-tutor`, `/privacy`, `/terms` | Xem thông tin, gửi yêu cầu học, nộp hồ sơ gia sư |
| Người học | `/login`, `/account` | Xem lịch, điểm danh, lộ trình, điểm, nhận xét, gia sư và phí; xin nghỉ, báo điểm danh sai, chọn giờ rảnh |
| Gia sư | `/login`, `/account` | Dạy lớp của mình: điểm danh, lịch, lộ trình, điểm, nhận xét; sửa hồ sơ dạy |
| Quản trị viên | `/login`, `/admin` | Xử lý yêu cầu, duyệt hồ sơ, quản lý kết nối, thu phí, mở lớp, cài đặt |

## 2. Công nghệ

- Next.js 16 (App Router, build bằng webpack), React 19, TypeScript, Node.js 22.
- MongoDB với Mongoose 9; kiểm tra dữ liệu bằng Zod 4.
- CSS Modules, không dùng Tailwind hay thư viện giao diện.
- Font tự lưu trong repo, không tải từ mạng.
- Gửi email qua Resend. Đăng nhập Google theo OpenID Connect.
- Test bằng `node:test` và `mongodb-memory-server`; kiểm tra code bằng oxlint, oxfmt.

### Dữ liệu trong MongoDB

| Collection | Nội dung |
|---|---|
| `learner_requests` | Yêu cầu của người học |
| `tutor_applications`, `tutor_photos` | Hồ sơ và ảnh gia sư |
| `connections` | Kết nối giữa người học và gia sư, xác nhận, thu phí, lịch sử |
| `accounts` | Tài khoản người học và gia sư, kèm trạng thái khóa và lịch sử |
| `admin_users` | Tài khoản quản trị viên |
| `admin_settings` | Hạn liên hệ và phí kết nối của nhóm |
| `classes` | Lớp học: lịch, từng buổi và điểm danh, lộ trình, điểm, nhận xét, lịch sử mở và kết thúc |
| `holidays` | Ngày nghỉ, lịch lớp mới tự bỏ qua |

### Phiên đăng nhập

| Loại | Cookie | Thời hạn |
|---|---|---|
| Quản trị viên | `gsnm_admin` | 8 giờ |
| Người học, gia sư | `gsnm_account` | 7 ngày |

Hai loại phiên tách biệt. Phiên của người học hoặc gia sư không mở được trang quản trị.

## 3. Nghiệp vụ

### Quy trình chính

1. Người học gửi yêu cầu, hoặc gia sư nộp hồ sơ, qua biểu mẫu công khai.
2. Quản trị viên liên hệ người học trong hạn và ghi nhận đã liên hệ.
3. Quản trị viên kiểm tra danh tính, chứng chỉ, kinh nghiệm rồi duyệt hồ sơ gia sư.
4. Quản trị viên chọn gia sư phù hợp và tạo kết nối.
5. Người học và gia sư lần lượt xác nhận đồng ý. Khi đủ hai xác nhận, phí đến hạn. Hai bên chỉ thấy thông tin liên hệ của nhau trên `/account` sau khi phí được ghi nhận đã thu.
6. Nhóm cấp tài khoản qua email: gia sư sau khi được duyệt, người học sau khi hai bên đồng ý. Trang `/admin/accounts` dùng để theo dõi, gửi liên kết đặt lại mật khẩu, khóa, mở khóa và đóng tài khoản.
7. Ghi nhận đã bắt đầu học và đã thu phí.
8. Quản trị viên mở lớp ở `/admin/classes`. Hệ thống đề xuất lịch từ giờ rảnh của hai bên, bỏ ngày nghỉ và không để trùng với lớp khác của gia sư hoặc người học.
9. Gia sư điểm danh, dời hoặc xếp bù buổi, cập nhật lộ trình, điểm và nhận xét ở `/account/classes`. Quản trị viên xem được ở `/admin/classes` và trả lời đề nghị sửa hồ sơ ở trang gia sư.
10. Người học xem lớp của mình ở `/account`, gửi xin nghỉ hoặc báo điểm danh sai. Đề nghị thành việc cần làm của gia sư; buổi học chỉ đổi khi gia sư trả lời.

### Trạng thái

Khai báo duy nhất ở `src/shared/lib/workflow.ts`. Không bỏ qua bước, không ghi trạng thái trực tiếp vào database.

**Yêu cầu của người học**

| Mã | Tên hiển thị | Có thể chuyển sang |
|---|---|---|
| `NEW` | Mới nhận | `CONTACTED`, `CLOSED` |
| `CONTACTED` | Đã liên hệ | `SEARCHING`, `CLOSED` |
| `SEARCHING` | Đang tìm gia sư | `INTRODUCED`, `CLOSED` |
| `INTRODUCED` | Đã giới thiệu | `STARTED`, `SEARCHING`, `CLOSED` |
| `STARTED` | Đã bắt đầu học | `CLOSED` |
| `CLOSED` | Đã đóng (cần lý do) | Không |

**Hồ sơ gia sư**

| Mã | Tên hiển thị | Có thể chuyển sang |
|---|---|---|
| `NEW` | Mới nhận | `REVIEWING` |
| `REVIEWING` | Đang xem xét | `ELIGIBLE`, `INELIGIBLE` |
| `ELIGIBLE` | Đã duyệt | `REVIEWING`, `INELIGIBLE` |
| `INELIGIBLE` | Chưa đạt yêu cầu (cần lý do) | `REVIEWING` |

**Kết nối**

| Mã | Tên hiển thị | Có thể chuyển sang |
|---|---|---|
| `REVIEWING` | Đã đề xuất | `INTRODUCED`, `DECLINED` |
| `INTRODUCED` | Đã giới thiệu | `CONFIRMED`, `DECLINED` |
| `CONFIRMED` | Hai bên đồng ý | `STARTED`, `DECLINED` |
| `STARTED` | Đã bắt đầu học | Không |
| `DECLINED` | Không tiếp tục (cần lý do) | `REVIEWING` |

### Tên gọi thống nhất

- Các nhóm trang: "Yêu cầu của người học", "Hồ sơ gia sư", "Kết nối", "Lớp học".
- Bốn chỉ số ở Tổng quan: "Chờ liên hệ", "Liên hệ đúng hạn", "Kết nối đã đồng ý", "Phí đã thu".
- Chỉ số thống kê theo kỳ 7, 30 hoặc 90 ngày.

## 4. Quy trình làm việc

### Trước khi sửa

1. Đề xuất cách làm và chờ chủ dự án duyệt.
2. Thay đổi giao diện phải có hình hoặc bản mẫu để duyệt trước khi sửa code.
3. Chỉ sửa đúng phần được yêu cầu. Trang công khai chỉ đổi khi có yêu cầu riêng.
4. Trước khi viết code Next.js, đọc hướng dẫn liên quan trong `node_modules/next/dist/docs/`.

### Phải hỏi trước

- Xóa file hoặc dữ liệu.
- `push`, `force-push`, mở hoặc gộp PR, triển khai.
- Gửi email, tin nhắn hay đăng nội dung ra ngoài.
- Tạo tài khoản thật, đặt lại mật khẩu, thao tác trên database chính thức.
- Thêm thư viện mới.

### Git

- Làm trên nhánh riêng (`feat/...`, `fix/...`, `docs/...`), không commit thẳng vào `main`.
- Mỗi commit một việc. Tiêu đề tiếng Anh theo mẫu `feat(admin): ...`, `fix(auth): ...`, `docs: ...`.
- Stage từng file cụ thể, không dùng `git add .`.
- Commit chỉ mang tên tác giả; không thêm dòng đồng tác giả hay dòng ghi công cụ đã dùng.

### Kiểm tra trước khi báo xong

```bash
npm run lint
npm run fmt:check
npx tsc --noEmit
npm test
npm run test:db
npm run test:e2e
npm run build
```

- Thay đổi giao diện: xem trên trình duyệt ở 360, 800, 1440 và 1920px, cả nền sáng và nền tối, cả hai ngôn ngữ.
- Test dùng MongoDB tạm, không bao giờ dùng dữ liệu thật.
- File test mới phải được thêm vào lệnh tương ứng trong `package.json`.
- Khi báo cáo, nói rõ phần nào chưa kiểm tra và lỗi nào có từ trước.

## 5. Quy ước code

- Route trong `src/app/` chỉ nối các phần lại; logic nằm trong `src/features/`.
- Chỉ đưa vào `src/shared/` khi từ hai tính năng trở lên thật sự dùng chung.
- Kiểm tra dữ liệu bằng Zod ở server, kể cả khi biểu mẫu đã kiểm tra.
- API trả lỗi bằng câu hoặc mã cố định; giao diện dịch sang ngôn ngữ đang chọn.
- Mỗi thao tác ghi trong trang quản trị phải gọi `router.refresh()` sau khi lưu.
- Bình luận trong code viết tiếng Anh, ngắn, giải thích lý do.
- Tiền là số nguyên theo đồng, hiển thị bằng `moneyText` hoặc `formatVnd`.

## 6. Giao diện

### Phong cách

- Chuyên nghiệp, gọn, văn phong trang trọng. Không lặp lại một thông tin ở nhiều chỗ.
- Trang và email cho người học, gia sư: gọi tên "Gia Sư Nhà Mình", không dùng "nhóm" hay từ của quy trình nội bộ ("chờ thu", "ghi nhận").
- Trang quản trị mặc định tiếng Việt, có tiếng Anh, nền sáng và nền tối.
- Chữ mới phải có đủ hai ngôn ngữ trong `src/features/admin/i18n/messages/`.
- Danh sách dùng tab trạng thái, ô tìm kiếm và nút "Bộ lọc"; không có ô chọn nhiều dòng.

### Font và màu

- **Inter:** toàn bộ trang quản trị.
- **Be Vietnam Pro:** tên thương hiệu, trang đăng nhập, trang của người học và gia sư, trang công khai.
- Màu, cỡ chữ của trang quản trị là biến CSS ở đầu `src/features/admin/components/admin.module.css`. Dùng biến, không ghi mã màu trực tiếp; thêm màu thì khai báo cho cả nền tối.
- Trạng thái luôn có icon hoặc chữ đi kèm, không chỉ phân biệt bằng màu.

### Thành phần có sẵn

| Cần | Dùng |
|---|---|
| Logo và tên thương hiệu | `src/shared/brand/brand-lockup.tsx` |
| Icon trang quản trị | `src/features/admin/components/icons.tsx` |
| Trang danh sách | `list-view.tsx`, `list-controls.tsx` |
| Trang chi tiết | `detail-view.tsx`, `detail-controls.tsx` |
| Thông báo trong trang quản trị | `toast.tsx` (góc dưới bên trái) |
| Thông báo ở trang đăng nhập | `admin-auth/components/auth-toast.tsx` (góc trên bên phải) |
| Biểu mẫu nhiều bước công khai | `src/shared/forms/` |

Các file không ghi đường dẫn đầy đủ nằm trong `src/features/admin/components/`.

### Khả năng tiếp cận

- Chữ thường có độ tương phản tối thiểu 4,5:1; icon tối thiểu 3:1.
- Mọi nút chỉ có icon phải có nhãn cho trình đọc màn hình.
- Trên màn hình cảm ứng, vùng bấm cao ít nhất 44px.

## 7. Môi trường

Sao chép `.env.example` thành `.env.local` rồi điền giá trị. Không commit, không đọc hay in giá trị của file này ra màn hình.

| Biến | Dùng để |
|---|---|
| `MONGODB_URI` | Kết nối database |
| `ADMIN_SESSION_SECRET` | Ký phiên và liên kết, ít nhất 32 ký tự. Đổi giá trị sẽ kết thúc mọi phiên và làm hỏng liên kết chưa dùng |
| `ADMIN_ALLOWED_EMAILS` | Danh sách email được vào trang quản trị |
| `APP_URL` | Địa chỉ gốc cho liên kết trong email và đăng nhập Google, không có dấu `/` ở cuối |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Đăng nhập Google; để trống thì ẩn nút |
| `RESEND_API_KEY`, `EMAIL_FROM` | Gửi email. Khi chạy ở máy mà để trống, liên kết được in trong terminal |

Địa chỉ callback của Google: `<APP_URL>/api/auth/google/callback`. Máy cá nhân và bản chính thức cần khai báo riêng.

## 8. Giới hạn hiện tại

- Trang tìm kiếm (`/admin/search`) chỉ có tiếng Anh.
- Người học và gia sư chưa tự đóng được tài khoản; nhóm đóng giúp ở trang `/admin/accounts` khi có yêu cầu.
- Danh sách quản trị viên chỉ xem được trên web; thêm, bớt bằng `ADMIN_ALLOWED_EMAILS` và `scripts/create-admin.mjs`.
- Kiểu danh sách có chọn dòng (`record-list.tsx` và các file liên quan) không còn trang nào dùng.
