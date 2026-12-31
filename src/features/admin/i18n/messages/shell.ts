/*
 * Text around every admin page: navigation, header, menus. English must have
 * exactly the shape of Vietnamese, so a key missing in either is a type error.
 */
const vi = {
  metaTitle: "Quản trị | Gia Sư Nhà Mình",
  /** The brand, which leads to the overview. */
  home: "Gia Sư Nhà Mình, về trang Tổng quan",
  skip: "Chuyển đến nội dung chính",
  breadcrumb: "Đường dẫn",
  nav: {
    label: "Điều hướng quản trị",
    workflow: "Quy trình",
    training: "Đào tạo",
    system: "Hệ thống",
  },
  /** `title`: full name. `nav`: sidebar. `tab`: bottom bar on phones. */
  pages: {
    overview: { title: "Tổng quan", nav: "Tổng quan", tab: "Tổng quan" },
    reports: { title: "Báo cáo", nav: "Báo cáo", tab: "Báo cáo" },
    requests: {
      title: "Yêu cầu của người học",
      nav: "Yêu cầu người học",
      tab: "Yêu cầu",
    },
    tutors: { title: "Hồ sơ gia sư", nav: "Hồ sơ gia sư", tab: "Gia sư" },
    connections: { title: "Kết nối", nav: "Kết nối", tab: "Kết nối" },
    classes: { title: "Lớp học", nav: "Lớp học", tab: "Lớp học" },
    accounts: { title: "Tài khoản", nav: "Tài khoản", tab: "Tài khoản" },
    settings: { title: "Cài đặt", nav: "Cài đặt", tab: "Cài đặt" },
  },
  badge: {
    requests: (waiting: number, overdue: number, hours: number) =>
      overdue
        ? `${waiting} chưa liên hệ, trong đó ${overdue} đã quá ${hours} giờ`
        : `${waiting} chưa liên hệ`,
    tutors: (count: number) => `${count} hồ sơ mới`,
    classes: (count: number) => `${count} lớp cần kiểm tra`,
  },
  sidebar: {
    label: "Thanh bên",
    collapse: "Thu gọn thanh bên",
    expand: "Mở rộng thanh bên",
  },
  drawer: {
    label: "Menu điều hướng",
    open: "Mở menu điều hướng",
    close: "Đóng menu điều hướng",
  },
  search: {
    title: "Tìm kiếm",
    open: "Mở ô tìm kiếm",
    label: "Tìm theo mã hoặc tên",
    placeholder: "Tìm kiếm",
  },
  theme: {
    toDark: "Chuyển sang giao diện tối",
    toLight: "Chuyển sang giao diện sáng",
  },
  notifications: {
    title: "Thông báo",
    trigger: (unread: number) => `Thông báo, ${unread} chưa đọc`,
    markAllRead: "Đánh dấu tất cả đã đọc",
    empty: "Không có công việc nào đang chờ xử lý.",
    loading: "Đang tải...",
    error: "Không thể tải thông báo. Vui lòng thử lại.",
    unread: "Chưa đọc",
  },
  account: {
    label: "Tài khoản",
    /** Contains the visible name of the button. */
    trigger: (name: string) => `Tài khoản của ${name}`,
    profile: "Tài khoản của tôi",
    accounts: "Quản lý tài khoản",
    settings: "Cài đặt",
    publicSite: "Trang công khai",
    newTab: "(mở trong thẻ mới)",
    signOut: "Đăng xuất",
    signingOut: "Đang đăng xuất...",
    signOutError: "Không thể đăng xuất. Vui lòng thử lại.",
    localSignIn: "Đăng nhập cục bộ",
  },
  toast: { label: "Thông báo", dismiss: "Đóng thông báo" },
  loading: "Đang tải dữ liệu...",
  error: {
    title: "Không thể hiển thị trang này",
    body: "Đã xảy ra lỗi khi tải dữ liệu. Nội dung đã lưu không bị ảnh hưởng.",
    retry: "Thử lại",
  },
};

const en: typeof vi = {
  metaTitle: "Admin | Gia Sư Nhà Mình",
  home: "Gia Sư Nhà Mình, overview",
  skip: "Skip to main content",
  breadcrumb: "Breadcrumb",
  nav: {
    label: "Admin navigation",
    workflow: "Workflow",
    training: "Teaching",
    system: "System",
  },
  pages: {
    overview: { title: "Overview", nav: "Overview", tab: "Overview" },
    reports: { title: "Reports", nav: "Reports", tab: "Reports" },
    requests: {
      title: "Learner requests",
      nav: "Learner requests",
      tab: "Requests",
    },
    tutors: { title: "Tutor profiles", nav: "Tutor profiles", tab: "Tutors" },
    connections: {
      title: "Connections",
      nav: "Connections",
      tab: "Connections",
    },
    classes: { title: "Classes", nav: "Classes", tab: "Classes" },
    accounts: { title: "Accounts", nav: "Accounts", tab: "Accounts" },
    settings: { title: "Settings", nav: "Settings", tab: "Settings" },
  },
  badge: {
    requests: (waiting, overdue, hours) =>
      overdue
        ? `${waiting} not contacted, ${overdue} past ${hours} hours`
        : `${waiting} not contacted`,
    tutors: (count) => `${count} new`,
    classes: (count) => `${count} to check`,
  },
  sidebar: {
    label: "Sidebar",
    collapse: "Collapse sidebar",
    expand: "Expand sidebar",
  },
  drawer: {
    label: "Navigation",
    open: "Open navigation",
    close: "Close navigation",
  },
  search: {
    title: "Search",
    open: "Open search",
    label: "Search by code or name",
    placeholder: "Search",
  },
  theme: {
    toDark: "Switch to dark mode",
    toLight: "Switch to light mode",
  },
  notifications: {
    title: "Notifications",
    trigger: (unread) => `Notifications, ${unread} unread`,
    markAllRead: "Mark all as read",
    empty: "Nothing is waiting for the team.",
    loading: "Loading...",
    error: "Could not load notifications. Please try again.",
    unread: "Unread",
  },
  account: {
    label: "Account",
    trigger: (name) => `Account of ${name}`,
    profile: "My account",
    accounts: "Manage accounts",
    settings: "Settings",
    publicSite: "Public site",
    newTab: "(opens in a new tab)",
    signOut: "Sign out",
    signingOut: "Signing out...",
    signOutError: "Could not sign out. Please try again.",
    localSignIn: "Local sign-in",
  },
  toast: { label: "Notification", dismiss: "Dismiss notification" },
  loading: "Loading data...",
  error: {
    title: "This page could not be shown",
    body: "Something went wrong while loading the data. Nothing you saved was lost.",
    retry: "Try again",
  },
};

export const shell = { vi, en };
