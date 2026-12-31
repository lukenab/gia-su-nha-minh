/** Sign-in, password and activation pages, shared by everyone. */
const vi = {
  metaTitle: (page: string) => `${page} | Gia Sư Nhà Mình`,
  language: "Ngôn ngữ",
  toDark: "Chuyển sang giao diện tối",
  toLight: "Chuyển sang giao diện sáng",
  home: "Gia Sư Nhà Mình, về trang chủ",
  dismiss: "Đóng thông báo",
  email: "Email",
  emailPlaceholder: "Nhập địa chỉ email",
  showPassword: "Hiện mật khẩu",
  hidePassword: "Ẩn mật khẩu",
  capsLock: "Caps Lock đang bật.",
  backToSignIn: "Quay lại đăng nhập",
  /** Words on the paper notes beside the form. */
  notes: {
    hello: "xin chào",
    practice: "luyện tập",
    together: "cùng nhau",
  },
  login: {
    failed: "Chưa đăng nhập được",
    done: "Hoàn tất",
    title: "Đăng nhập",
    description: "Chào mừng bạn quay lại.",
    password: "Mật khẩu",
    passwordPlaceholder: "Nhập mật khẩu",
    forgot: "Quên mật khẩu?",
    submit: "Đăng nhập",
    submitting: "Đang đăng nhập...",
    noAccount: "Nhóm cấp tài khoản qua email. Chưa có tài khoản?",
    findTutor: "Tìm gia sư",
    or: "hoặc",
    becomeTutor: "đăng ký làm gia sư",
    notConfigured:
      "Chưa cấu hình đăng nhập. Cần đặt ADMIN_SESSION_SECRET và ADMIN_ALLOWED_EMAILS trước khi sử dụng.",
    passwordSet: "Đã cập nhật mật khẩu. Vui lòng đăng nhập.",
    signedOut: "Đã đăng xuất.",
    google: "Tiếp tục với Google",
    googleNotAllowed:
      "Email Google này chưa có tài khoản. Vui lòng liên hệ Gia Sư Nhà Mình để được hỗ trợ.",
    notActivated:
      "Tài khoản này chưa được kích hoạt. Vui lòng mở liên kết kích hoạt trong email.",
    suspended: "Tài khoản này đang bị khóa. Vui lòng liên hệ Gia Sư Nhà Mình.",
    googleCancelled: "Đã hủy đăng nhập bằng Google.",
    googleFailed: "Không thể đăng nhập bằng Google. Vui lòng thử lại.",
    googleUnavailable:
      "Chưa hỗ trợ đăng nhập bằng Google. Vui lòng dùng email và mật khẩu.",
  },
  forgot: {
    failed: "Chưa gửi được liên kết",
    title: "Quên mật khẩu",
    description: "Nhập email của tài khoản để nhận liên kết đặt mật khẩu mới.",
    submit: "Gửi liên kết",
    submitting: "Đang gửi...",
    sent: (email: string) =>
      `Nếu ${email} có tài khoản, liên kết đặt mật khẩu đã được gửi. Liên kết có hiệu lực trong 30 phút.`,
    noEmail: "Chưa nhận được email? Kiểm tra thư rác hoặc",
    again: "gửi lại",
  },
  reset: {
    failed: "Chưa lưu được mật khẩu",
    title: "Đặt mật khẩu mới",
    firstTitle: "Tạo mật khẩu",
    description:
      "Dùng ít nhất 10 ký tự. Nên chọn một cụm từ dễ nhớ với bạn nhưng khó đoán với người khác.",
    name: "Tên hiển thị",
    nameHint: "Hiện trong lịch sử xử lý, ví dụ “Thanh Trà”.",
    password: "Mật khẩu mới",
    confirm: "Nhập lại mật khẩu",
    submit: "Lưu mật khẩu",
    submitting: "Đang lưu...",
    invalidTitle: "Liên kết không còn hiệu lực",
    invalid:
      "Liên kết đặt mật khẩu đã hết hạn hoặc đã được sử dụng. Vui lòng yêu cầu liên kết mới.",
    checkFailed: "Không thể kiểm tra liên kết. Vui lòng thử lại sau.",
    requestNew: "Yêu cầu liên kết mới",
  },
  activate: {
    failed: "Chưa kích hoạt được",
    title: "Kích hoạt tài khoản",
    description: {
      learner:
        "Bạn và gia sư đã đồng ý kết nối. Đặt mật khẩu hoặc dùng Google để hoàn tất.",
      tutor:
        "Hồ sơ của bạn đã được duyệt. Đặt mật khẩu hoặc dùng Google để hoàn tất.",
    },
    role: "Vai trò",
    roles: { learner: "Người học", tutor: "Gia sư" },
    password: "Mật khẩu",
    passwordHint: "Ít nhất 10 ký tự",
    submitting: "Đang kích hoạt...",
    terms: {
      before: "Khi tiếp tục, bạn đồng ý với",
      terms: "Điều khoản",
      and: "và",
      privacy: "Chính sách bảo mật",
    },
    wrongEmail: (email: string) =>
      `Vui lòng chọn đúng tài khoản Google có email ${email}, hoặc đặt mật khẩu bên dưới.`,
    invalidTitle: "Liên kết không còn hiệu lực",
    invalid:
      "Liên kết kích hoạt đã hết hạn hoặc đã được sử dụng. Nếu đã kích hoạt, bạn có thể đăng nhập. Nếu chưa, vui lòng liên hệ Gia Sư Nhà Mình để nhận liên kết mới.",
  },
  errors: {
    network:
      "Không thể kết nối đến máy chủ. Kiểm tra kết nối mạng rồi thử lại.",
    unavailable: "Chưa thể xử lý yêu cầu. Vui lòng thử lại sau.",
    missing: "Nhập email và mật khẩu.",
    wrong: "Email hoặc mật khẩu không đúng.",
    suspended: "Tài khoản này đang bị khóa. Vui lòng liên hệ Gia Sư Nhà Mình.",
    locked: (minutes: number) =>
      `Đăng nhập sai quá nhiều lần. Thử lại sau ${minutes} phút hoặc đặt lại mật khẩu.`,
    link: "Liên kết không hợp lệ hoặc đã hết hạn.",
    name: "Nhập tên hiển thị từ 2 đến 60 ký tự.",
    tooShort: "Mật khẩu cần ít nhất 10 ký tự.",
    tooLong: "Mật khẩu có tối đa 128 ký tự.",
    containsEmail: "Mật khẩu không được chứa tên email của bạn.",
    tooEasy: "Mật khẩu quá dễ đoán.",
    mismatch: "Hai mật khẩu chưa khớp.",
  },
};

const en: typeof vi = {
  metaTitle: (page) => `${page} | Gia Sư Nhà Mình`,
  language: "Language",
  toDark: "Switch to dark theme",
  toLight: "Switch to light theme",
  home: "Gia Sư Nhà Mình, home page",
  dismiss: "Dismiss message",
  email: "Email",
  emailPlaceholder: "Enter your email address",
  showPassword: "Show password",
  hidePassword: "Hide password",
  capsLock: "Caps Lock is on.",
  backToSignIn: "Back to sign in",
  notes: {
    hello: "a greeting",
    practice: "to do it again",
    together: "with each other",
  },
  login: {
    failed: "Could not sign in",
    done: "Done",
    title: "Sign in",
    description: "Welcome back.",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    forgot: "Forgot password?",
    submit: "Sign in",
    submitting: "Signing in...",
    noAccount: "The team sends accounts by email. No account yet?",
    findTutor: "Find a tutor",
    or: "or",
    becomeTutor: "apply as a tutor",
    notConfigured:
      "Sign-in is not configured. Set ADMIN_SESSION_SECRET and ADMIN_ALLOWED_EMAILS before using it.",
    passwordSet: "Your password was updated. You can sign in now.",
    signedOut: "You have signed out.",
    google: "Continue with Google",
    googleNotAllowed:
      "This Google email does not have an account yet. Contact Gia Sư Nhà Mình for help.",
    notActivated:
      "This account is not active yet. Open the activation link in your email.",
    suspended: "This account is suspended. Please contact Gia Sư Nhà Mình.",
    googleCancelled: "You cancelled signing in with Google.",
    googleFailed: "Could not sign in with Google. Please try again.",
    googleUnavailable:
      "Signing in with Google is not available. Use your email and password.",
  },
  forgot: {
    failed: "Link not sent",
    title: "Forgot password",
    description:
      "Enter your account email to receive a link for a new password.",
    submit: "Send link",
    submitting: "Sending...",
    sent: (email) =>
      `If ${email} has an account, a password link has been sent. The link is valid for 30 minutes.`,
    noEmail: "No email? Check your spam folder or",
    again: "send it again",
  },
  reset: {
    failed: "Password not saved",
    title: "Set a new password",
    firstTitle: "Set up your password",
    description:
      "Use at least 10 characters. A phrase that is easy for you to remember but hard for others to guess works well.",
    name: "Display name",
    nameHint: "Shown in the handling history, for example “Thanh Trà”.",
    password: "New password",
    confirm: "Confirm password",
    submit: "Save password",
    submitting: "Saving...",
    invalidTitle: "This link is no longer valid",
    invalid:
      "This password link has expired or was already used. Request a new link.",
    checkFailed: "Could not check the link. Please try again later.",
    requestNew: "Request a new link",
  },
  activate: {
    failed: "Not activated yet",
    title: "Activate your account",
    description: {
      learner:
        "You and your tutor agreed to connect. Set a password or use Google to finish.",
      tutor:
        "Your profile was approved. Set a password or use Google to finish.",
    },
    role: "Role",
    roles: { learner: "Learner", tutor: "Tutor" },
    password: "Password",
    passwordHint: "At least 10 characters",
    submitting: "Activating...",
    terms: {
      before: "By continuing, you agree to the",
      terms: "Terms",
      and: "and",
      privacy: "Privacy Policy",
    },
    wrongEmail: (email) =>
      `Choose the Google account with the email ${email}, or set a password below.`,
    invalidTitle: "This link is no longer valid",
    invalid:
      "This activation link has expired or was already used. If your account is active, you can sign in. If not, contact Gia Sư Nhà Mình for a new link.",
  },
  errors: {
    network: "Could not reach the server. Check your connection and try again.",
    unavailable: "Could not handle the request. Please try again later.",
    missing: "Enter your email and password.",
    wrong: "The email or password is incorrect.",
    suspended: "This account is suspended. Please contact Gia Sư Nhà Mình.",
    locked: (minutes) =>
      `Too many failed sign-ins. Try again in ${minutes} minutes or reset your password.`,
    link: "The link is not valid or has expired.",
    name: "Enter a display name of 2 to 60 characters.",
    tooShort: "The password needs at least 10 characters.",
    tooLong: "The password can have at most 128 characters.",
    containsEmail: "The password should not contain your email name.",
    tooEasy: "The password is too easy to guess.",
    mismatch: "The two passwords do not match.",
  },
};

export const auth = { vi, en };
