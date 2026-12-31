/*
 * Text of the settings page. English must have exactly the shape of
 * Vietnamese, so a key missing in either is a type error.
 */
const vi = {
  groups: {
    label: "Nhóm cài đặt",
    appearance: "Giao diện",
    workflow: "Quy trình",
    holidays: "Ngày nghỉ",
    notifications: "Thông báo",
    account: "Tài khoản của tôi",
  },
  about: {
    appearance: "Các lựa chọn được lưu trên trình duyệt này.",
    workflow: "Áp dụng chung cho cả nhóm sau khi lưu.",
    holidays: "Lịch lớp mới tự bỏ qua những ngày này.",
    notifications:
      "Các lựa chọn sẽ có hiệu lực khi tính năng thông báo hoàn thiện.",
    account: "Tên hiển thị, thông tin đăng nhập và mật khẩu.",
  },
  pending: "Chưa áp dụng",
  appearance: {
    display: "Hiển thị",
    lists: "Danh sách và thống kê",
    language: {
      title: "Ngôn ngữ",
      hint: "Một số trang quản trị hiện chỉ có tiếng Anh.",
    },
    theme: {
      title: "Chủ đề",
      hint: "Tự động: theo thiết lập của thiết bị.",
      light: "Sáng",
      dark: "Tối",
      system: "Tự động",
    },
    density: {
      title: "Mật độ bảng",
      hint: "Chế độ gọn hiển thị nhiều dòng hơn.",
      standard: "Tiêu chuẩn",
      compact: "Gọn",
    },
    period: {
      title: "Kỳ thống kê mặc định",
      hint: "Dùng khi mở trang Tổng quan.",
      days: (count: number) => `${count} ngày`,
    },
  },
  workflow: {
    rules: "Quy trình kết nối",
    matching: "Giới thiệu gia sư",
    deadline: {
      title: "Hạn liên hệ người học",
      hint: (hours: number) =>
        `Tính từ lúc tiếp nhận yêu cầu. Trang công khai đang cam kết ${hours} giờ.`,
      hours: (count: number) => `${count} giờ`,
      warning:
        "Khác với cam kết trên trang công khai. Trang công khai không thay đổi theo giá trị này.",
    },
    fee: {
      title: "Phí kết nối",
      hint: "Áp dụng cho các kết nối chưa thu phí.",
      warning: (amount: string) =>
        `Khác với mức phí nhóm đã chốt là ${amount}đ. Trang công khai không thay đổi theo giá trị này.`,
      empty: "Nhập phí kết nối.",
      invalid: (max: string) => `Nhập số nguyên từ 0 đến ${max}.`,
    },
    tutors: {
      title: "Số gia sư tham khảo",
      hint: "Số hồ sơ tối đa hiển thị cho mỗi yêu cầu.",
    },
    changedBy: (name: string, time: string) =>
      `Thay đổi gần nhất: ${name}, ${time}`,
    neverChanged: "Chưa có thay đổi nào được lưu.",
    save: "Lưu thay đổi",
    saving: "Đang lưu...",
    discard: "Hoàn tác",
    saved: "Đã lưu cài đặt quy trình.",
    loadError: "Không thể tải cài đặt quy trình. Vui lòng thử lại sau.",
    stale:
      "Cài đặt vừa được thay đổi ở nơi khác nên chưa thể lưu. Tải giá trị mới nhất sẽ thay thế nội dung đang nhập.",
    loadLatest: "Tải giá trị mới nhất",
    loadingLatest: "Đang tải...",
    latestLoaded: "Đã tải giá trị mới nhất.",
  },
  notifications: {
    list: "Thông báo cho quản trị viên",
    requests: {
      title: "Yêu cầu mới của người học",
      hint: "Khi người học gửi yêu cầu.",
    },
    deadline: {
      title: "Sắp quá hạn liên hệ",
      hint: "Trước hạn liên hệ 4 giờ.",
    },
    tutors: {
      title: "Hồ sơ gia sư mới",
      hint: "Khi gia sư gửi hồ sơ đăng ký.",
    },
    feedback: {
      title: "Phản hồi mới",
      hint: "Khi có đánh giá hoặc sự cố.",
    },
  },
  account: {
    profile: "Thông tin tài khoản",
    security: "Đăng nhập và bảo mật",
    loadError: "Không thể tải thông tin tài khoản. Vui lòng thử lại sau.",
    name: {
      title: "Tên hiển thị",
      hint: "Dùng trong lịch sử xử lý từ lần lưu này; các mục cũ giữ nguyên.",
      save: "Lưu tên",
      saved: "Đã lưu tên hiển thị.",
    },
    email: {
      title: "Email",
      hint: "Trưởng nhóm cấp quyền truy cập theo email. Liên hệ trưởng nhóm để thay đổi.",
    },
    method: {
      title: "Phương thức đăng nhập",
      password: "Email và mật khẩu",
      google: "Tài khoản Google",
      local: "Đăng nhập cục bộ",
      last: (time: string) => `Đăng nhập gần nhất: ${time}.`,
    },
    created: "Ngày tạo tài khoản",
    none: "Chưa có dữ liệu",
    password: {
      title: "Mật khẩu",
      changedAt: (time: string) => `Đổi lần gần nhất: ${time}.`,
      sessions:
        "Đổi mật khẩu không đăng xuất các thiết bị khác; các phiên đó kết thúc trong vòng 8 giờ.",
      open: "Đổi mật khẩu",
      current: "Mật khẩu hiện tại",
      next: "Mật khẩu mới",
      nextHint:
        "Ít nhất 10 ký tự. Nên dùng một cụm từ dễ nhớ với bạn nhưng người khác khó đoán.",
      confirm: "Xác nhận mật khẩu mới",
      submit: "Lưu mật khẩu mới",
      cancel: "Hủy",
      saved:
        "Đã đổi mật khẩu. Dùng mật khẩu mới trong lần đăng nhập tiếp theo.",
      currentMissing: "Nhập mật khẩu hiện tại.",
      mismatch: "Hai mật khẩu mới không khớp.",
    },
  },
  errors: {
    network:
      "Không thể kết nối đến máy chủ. Kiểm tra kết nối mạng rồi thử lại.",
    session: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
    unavailable: "Chưa thể lưu thay đổi. Vui lòng thử lại sau.",
    invalid: "Thông tin chưa hợp lệ. Kiểm tra lại nội dung đã nhập.",
    noAccount: "Phiên đăng nhập này không có tài khoản mật khẩu.",
    name: "Nhập tên hiển thị từ 2 đến 60 ký tự.",
    wrongPassword: "Mật khẩu hiện tại không đúng.",
    locked: (minutes: number) =>
      `Nhập sai mật khẩu quá nhiều lần. Thử lại sau ${minutes} phút.`,
    tooShort: "Mật khẩu mới cần ít nhất 10 ký tự.",
    tooLong: "Mật khẩu mới có tối đa 128 ký tự.",
    containsEmail: "Mật khẩu mới không được chứa tên email của bạn.",
    tooEasy: "Mật khẩu mới quá dễ đoán.",
    samePassword: "Mật khẩu mới phải khác mật khẩu hiện tại.",
  },
};

const en: typeof vi = {
  groups: {
    label: "Settings groups",
    appearance: "Appearance",
    workflow: "Workflow",
    holidays: "Holidays",
    notifications: "Notifications",
    account: "My account",
  },
  about: {
    appearance: "These choices are saved in this browser.",
    workflow: "Shared by the whole team once saved.",
    holidays: "New timetables skip these days.",
    notifications: "These choices take effect once notifications are finished.",
    account: "Display name, sign-in details and password.",
  },
  pending: "Not available yet",
  appearance: {
    display: "Display",
    lists: "Lists and statistics",
    language: {
      title: "Language",
      hint: "Some admin pages are currently in English only.",
    },
    theme: {
      title: "Theme",
      hint: "Automatic follows your device setting.",
      light: "Light",
      dark: "Dark",
      system: "Automatic",
    },
    density: {
      title: "Table density",
      hint: "Compact shows more rows at once.",
      standard: "Standard",
      compact: "Compact",
    },
    period: {
      title: "Default period",
      hint: "Used when Overview opens.",
      days: (count) => `${count} days`,
    },
  },
  workflow: {
    rules: "Connection workflow",
    matching: "Introducing tutors",
    deadline: {
      title: "Learner contact deadline",
      hint: (hours) =>
        `Counted from when a request is received. The public site promises ${hours} hours.`,
      hours: (count) => `${count} hours`,
      warning:
        "This differs from the promise on the public site. The public pages do not change with it.",
    },
    fee: {
      title: "Connection fee",
      hint: "Applies to connections that have not been paid.",
      warning: (amount) =>
        `This differs from the ${amount} VND fee the team agreed on. The public pages do not change with it.`,
      empty: "Enter the connection fee.",
      invalid: (max) => `Enter a whole number from 0 to ${max}.`,
    },
    tutors: {
      title: "Tutors to consider",
      hint: "Maximum profiles shown for each request.",
    },
    changedBy: (name, time) => `Last changed by ${name}, ${time}`,
    neverChanged: "No changes have been saved yet.",
    save: "Save changes",
    saving: "Saving...",
    discard: "Discard",
    saved: "Workflow settings saved.",
    loadError: "Could not load the workflow settings. Please try again later.",
    stale:
      "The settings were just changed elsewhere, so nothing was saved. Loading the latest values replaces what you entered.",
    loadLatest: "Load latest values",
    loadingLatest: "Loading...",
    latestLoaded: "Latest values loaded.",
  },
  notifications: {
    list: "Notifications for administrators",
    requests: {
      title: "New learner requests",
      hint: "When a learner submits a request.",
    },
    deadline: {
      title: "Deadline approaching",
      hint: "Four hours before the contact deadline.",
    },
    tutors: {
      title: "New tutor profiles",
      hint: "When a tutor submits an application.",
    },
    feedback: {
      title: "New feedback",
      hint: "When a review or issue is received.",
    },
  },
  account: {
    profile: "Account details",
    security: "Sign-in and security",
    loadError: "Could not load your account. Please try again later.",
    name: {
      title: "Display name",
      hint: "Used in the handling history from this save on; earlier entries keep theirs.",
      save: "Save name",
      saved: "Display name saved.",
    },
    email: {
      title: "Email",
      hint: "The team lead grants access by email. Contact them to change it.",
    },
    method: {
      title: "Sign-in method",
      password: "Email and password",
      google: "Google account",
      local: "Local sign-in",
      last: (time) => `Last sign-in: ${time}.`,
    },
    created: "Account created",
    none: "No data yet",
    password: {
      title: "Password",
      changedAt: (time) => `Last changed ${time}.`,
      sessions:
        "Changing the password does not sign out other devices; their sessions end within 8 hours.",
      open: "Change password",
      current: "Current password",
      next: "New password",
      nextHint:
        "At least 10 characters. A phrase that is easy for you to remember but hard for others to guess works well.",
      confirm: "Confirm new password",
      submit: "Save new password",
      cancel: "Cancel",
      saved: "Password changed. Use it the next time you sign in.",
      currentMissing: "Enter your current password.",
      mismatch: "The new passwords do not match.",
    },
  },
  errors: {
    network: "Could not reach the server. Check your connection and try again.",
    session: "Your session has expired. Please sign in again.",
    unavailable: "Could not save the changes. Please try again later.",
    invalid: "Some fields are not valid. Check what you entered.",
    noAccount: "No password account exists for this sign-in.",
    name: "Enter a display name of 2 to 60 characters.",
    wrongPassword: "The current password is incorrect.",
    locked: (minutes) =>
      `Too many wrong passwords. Try again in ${minutes} minutes.`,
    tooShort: "The new password needs at least 10 characters.",
    tooLong: "The new password can have at most 128 characters.",
    containsEmail: "The new password should not contain your email name.",
    tooEasy: "The new password is too easy to guess.",
    samePassword: "Choose a password different from the current one.",
  },
};

export const settings = { vi, en };
