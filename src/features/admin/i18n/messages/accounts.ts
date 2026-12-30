/*
 * Text of the accounts page: the list, one account and what the team can do
 * with it. English must have exactly the shape of Vietnamese, so a key
 * missing in either is a type error.
 */
const vi = {
  description: "Tài khoản đăng nhập của người học, gia sư và quản trị viên.",
  loadListError:
    "Không thể tải danh sách tài khoản. Vui lòng kiểm tra kết nối mạng và tải lại trang.",
  loadError: "Không thể tải tài khoản. Vui lòng thử lại sau.",
  noun: { one: "tài khoản", many: "tài khoản" },
  views: { label: "Nhóm tài khoản", all: "Tất cả", admins: "Quản trị viên" },
  states: {
    needs: "Cần cấp",
    waiting: "Chờ kích hoạt",
    active: "Đã kích hoạt",
    suspended: "Đã khóa",
  },
  roles: { learner: "Người học", tutor: "Gia sư" },
  search: {
    label: "Tìm theo tên hoặc email",
    placeholder: "Tìm tên hoặc email",
  },
  filter: { role: "Vai trò", anyRole: "Mọi vai trò" },
  columns: {
    account: "Tài khoản",
    email: "Email",
    role: "Vai trò",
    status: "Trạng thái",
    method: "Cách đăng nhập",
    lastLogin: "Đăng nhập gần nhất",
  },
  hints: {
    learner: "Hai bên đã đồng ý",
    tutor: "Hồ sơ đã duyệt",
    daysLeft: (days: number) => `Còn ${days} ngày`,
    lastDay: "Hết hạn trong 24 giờ",
    expired: "Liên kết hết hạn",
  },
  never: "Chưa đăng nhập",
  noName: "Chưa có tên",
  methods: { password: "Mật khẩu", google: "Google" },
  admins: {
    note: "Danh sách email được vào trang quản trị được thay đổi trong cấu hình máy chủ. Trang này chỉ hiển thị.",
    used: "Đang sử dụng",
    unused: "Chưa sử dụng",
  },
  empty: {
    title: "Chưa có tài khoản",
    body: "Gia sư đã duyệt và người học có kết nối được hai bên đồng ý sẽ xuất hiện tại đây.",
    filteredTitle: "Không có tài khoản phù hợp",
    filteredBody: "Vui lòng thử từ khóa khác hoặc bỏ bớt bộ lọc.",
    tabTitle: "Không có tài khoản trong nhóm này",
  },
  detail: {
    signIn: "Thông tin đăng nhập",
    email: "Email đăng nhập",
    password: "Mật khẩu",
    passwordSet: "Đã đặt",
    passwordNone: "Chưa đặt",
    activatedAt: "Kích hoạt lúc",
    notActivated: "Chưa kích hoạt",
    lastLogin: "Đăng nhập gần nhất",
    lastLoginWith: (time: string, method: string) => `${time} · ${method}`,
    records: "Hồ sơ liên quan",
    tutorRecord: "Hồ sơ gia sư",
    learnerRecord: "Yêu cầu học",
    tutorConnected: "Người học đang kết nối",
    learnerConnected: "Gia sư đang kết nối",
    state: "Trạng thái tài khoản",
    issuedBy: "Người cấp",
    issuedAt: "Ngày cấp",
    link: "Liên kết kích hoạt",
    cannotSend:
      "Chưa thể gửi liên kết mới: hồ sơ gia sư không còn ở trạng thái “Đã duyệt”, hoặc kết nối đã kết thúc.",
  },
  history: {
    title: "Lịch sử tài khoản",
    issued: "Gửi liên kết kích hoạt",
    resent: "Gửi lại liên kết kích hoạt",
    linked: "Thêm yêu cầu học mới vào tài khoản",
    activated: "Kích hoạt tài khoản",
    password_link: "Gửi liên kết đặt lại mật khẩu",
    suspended: "Khóa tài khoản",
    restored: "Mở khóa tài khoản",
  },
  actions: {
    more: "Thao tác khác",
    openTutor: "Mở hồ sơ gia sư",
    openRequest: "Mở yêu cầu học",
    reason: "Lý do (bắt buộc)",
    reasonHint: "Chỉ thành viên nhóm xem được, trong lịch sử tài khoản.",
    reasonMissing: "Vui lòng nhập lý do, tối thiểu 3 ký tự.",
    working: "Đang xử lý...",
    password_link: {
      label: "Gửi liên kết đặt lại mật khẩu",
      help: (email: string) =>
        `Liên kết sẽ được gửi đến ${email}, có hiệu lực 30 phút và chỉ dùng được một lần. Mật khẩu hiện tại vẫn dùng được cho đến khi đặt mật khẩu mới.`,
      submit: "Gửi liên kết",
      done: "Đã gửi liên kết đặt lại mật khẩu.",
    },
    suspend: {
      label: "Khóa tài khoản",
      help: (email: string) =>
        `${email} sẽ bị đăng xuất ngay và không thể đăng nhập cho đến khi được mở khóa. Hồ sơ và kết nối không thay đổi.`,
      submit: "Khóa tài khoản",
      done: "Đã khóa tài khoản.",
    },
    restore: {
      label: "Mở khóa tài khoản",
      help: (email: string) =>
        `${email} có thể đăng nhập lại bằng mật khẩu hoặc Google như trước.`,
      submit: "Mở khóa",
      done: "Đã mở khóa tài khoản.",
    },
    close: {
      label: "Đóng tài khoản",
      help: (email: string) =>
        `Tài khoản ${email} cùng mật khẩu và lịch sử tài khoản sẽ bị xóa. Thao tác này không thể hoàn tác. Hồ sơ và kết nối vẫn được giữ; muốn dùng lại, nhóm phải cấp tài khoản mới.`,
      submit: "Đóng tài khoản",
      done: "Đã đóng tài khoản.",
    },
  },
};

const en: typeof vi = {
  description: "Sign-in accounts of learners, tutors and administrators.",
  loadListError:
    "Could not load the accounts. Check your connection and reload the page.",
  loadError: "Could not load the account. Please try again later.",
  noun: { one: "account", many: "accounts" },
  views: { label: "Account groups", all: "All", admins: "Administrators" },
  states: {
    needs: "To issue",
    waiting: "Awaiting activation",
    active: "Active",
    suspended: "Suspended",
  },
  roles: { learner: "Learner", tutor: "Tutor" },
  search: {
    label: "Search by name or email",
    placeholder: "Search name or email",
  },
  filter: { role: "Role", anyRole: "All roles" },
  columns: {
    account: "Account",
    email: "Email",
    role: "Role",
    status: "Status",
    method: "Signs in with",
    lastLogin: "Last sign-in",
  },
  hints: {
    learner: "Both sides agreed",
    tutor: "Profile approved",
    daysLeft: (days) => (days === 1 ? "1 day left" : `${days} days left`),
    lastDay: "Expires within 24 hours",
    expired: "Link expired",
  },
  never: "Never signed in",
  noName: "No name yet",
  methods: { password: "Password", google: "Google" },
  admins: {
    note: "The emails allowed into the admin area are changed in the server configuration. This page only shows them.",
    used: "In use",
    unused: "Not used yet",
  },
  empty: {
    title: "No accounts yet",
    body: "Approved tutors and learners whose connection both sides agreed to appear here.",
    filteredTitle: "No matching accounts",
    filteredBody: "Try another search or remove a filter.",
    tabTitle: "No accounts in this group",
  },
  detail: {
    signIn: "Sign-in details",
    email: "Sign-in email",
    password: "Password",
    passwordSet: "Set",
    passwordNone: "Not set",
    activatedAt: "Activated",
    notActivated: "Not activated",
    lastLogin: "Last sign-in",
    lastLoginWith: (time, method) => `${time} · ${method}`,
    records: "Related records",
    tutorRecord: "Tutor profile",
    learnerRecord: "Learning request",
    tutorConnected: "Connected learners",
    learnerConnected: "Connected tutors",
    state: "Account status",
    issuedBy: "Issued by",
    issuedAt: "Issued on",
    link: "Activation link",
    cannotSend:
      "A new link cannot be sent: the tutor profile is no longer “Approved”, or the connection has ended.",
  },
  history: {
    title: "Account history",
    issued: "Activation link sent",
    resent: "Activation link sent again",
    linked: "New learning request added to the account",
    activated: "Account activated",
    password_link: "Password reset link sent",
    suspended: "Account suspended",
    restored: "Account reopened",
  },
  actions: {
    more: "More actions",
    openTutor: "Open tutor profile",
    openRequest: "Open learning request",
    reason: "Reason (required)",
    reasonHint: "Only the team can see this, in the account history.",
    reasonMissing: "Please give a reason (at least 3 characters).",
    working: "Working...",
    password_link: {
      label: "Send password reset link",
      help: (email) =>
        `The link will be sent to ${email}. It is valid for 30 minutes and can only be used once. The current password keeps working until a new one is set.`,
      submit: "Send link",
      done: "Password reset link sent.",
    },
    suspend: {
      label: "Suspend account",
      help: (email) =>
        `${email} will be signed out at once and cannot sign in until the account is reopened. Records and connections do not change.`,
      submit: "Suspend account",
      done: "Account suspended.",
    },
    restore: {
      label: "Reopen account",
      help: (email) =>
        `${email} can sign in again with the password or Google as before.`,
      submit: "Reopen",
      done: "Account reopened.",
    },
    close: {
      label: "Close account",
      help: (email) =>
        `The account ${email}, its password and its history will be deleted. This cannot be undone. Records and connections are kept; to use the site again, the team must issue a new account.`,
      submit: "Close account",
      done: "Account closed.",
    },
  },
};

export const accounts = { vi, en };
