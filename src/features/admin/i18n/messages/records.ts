/*
 * Text shared by the list and record pages (requests, tutors, connections):
 * list controls, paging, status changes, notes, activity. English must have exactly the
 * shape of Vietnamese, so a key missing in either is a type error.
 */
const vi = {
  list: {
    view: "Chế độ xem",
    display: {
      title: "Tùy chỉnh hiển thị",
      density: "Mật độ bảng",
      standard: "Tiêu chuẩn",
      compact: "Gọn",
      columns: "Cột hiển thị",
    },
    search: { label: "Tìm theo mã hoặc tên", placeholder: "Tìm mã hoặc tên" },
    sort: { newest: "Mới nhất trước", oldest: "Cũ nhất trước" },
    filter: {
      title: "Bộ lọc",
      remove: (label: string) => `Bỏ lọc: ${label}`,
      clear: "Xóa bộ lọc",
    },
    exportCsv: "Tải CSV",
    selected: (count: number) => `Đã chọn ${count}`,
    selectRow: (name: string) => `Chọn ${name}`,
    clearSelection: "Bỏ chọn",
  },
  contact: {
    title: "Thông tin liên hệ",
    email: "Email",
    phone: "Điện thoại",
    channel: "Kênh ưu tiên",
    consent: "Đồng ý sử dụng dữ liệu",
    copyEmail: "Sao chép email",
    copyPhone: "Sao chép số điện thoại",
  },
  copy: { done: "Đã sao chép", code: "Sao chép mã tham chiếu" },
  dialog: { close: "Đóng", cancel: "Hủy", saving: "Đang lưu..." },
  properties: "Thông tin xử lý",
  moreDetails: "Xem đầy đủ thông tin",
  activity: {
    title: "Lịch sử xử lý",
    empty: "Chưa có hoạt động nào.",
    moved: (from: string, to: string) => `Trạng thái: ${from} → ${to}`,
    set: (to: string) => `Trạng thái: ${to}`,
    note: "Cập nhật ghi chú nội bộ",
  },
  note: {
    title: "Ghi chú nội bộ",
    placeholder: "Thêm ghi chú cho nhóm",
    hint: "Chỉ thành viên nhóm xem được.",
    save: "Lưu",
    saving: "Đang lưu...",
    saved: "Đã lưu ghi chú.",
    updated: (at: string, by: string) => `Cập nhật ${at} bởi ${by}.`,
  },
  status: {
    more: "Thao tác khác",
    change: "Đổi trạng thái",
    moveTo: (label: string) => `Chuyển sang ${label}`,
    moved: (label: string) => `Đã chuyển sang “${label}”.`,
    reason: "Lý do (bắt buộc)",
    note: "Ghi chú (không bắt buộc)",
    hint: "Được lưu cùng thay đổi này trong lịch sử xử lý.",
    reasonMissing: "Vui lòng nhập lý do, tối thiểu 3 ký tự.",
    verbs: {
      learner: {
        CONTACTED: "Ghi nhận đã liên hệ",
        SEARCHING: "Bắt đầu tìm gia sư",
        INTRODUCED: "Ghi nhận đã giới thiệu",
        STARTED: "Ghi nhận đã bắt đầu học",
        CLOSED: "Đóng yêu cầu",
      },
      tutor: {
        REVIEWING: "Bắt đầu xem xét",
        ELIGIBLE: "Duyệt hồ sơ",
        INELIGIBLE: "Từ chối hồ sơ",
      },
      connection: {
        REVIEWING: "Mở lại",
        INTRODUCED: "Ghi nhận đã giới thiệu",
        STARTED: "Ghi nhận đã bắt đầu học",
        DECLINED: "Kết thúc kết nối",
      },
    },
  },
  assignee: {
    label: "Người phụ trách",
    none: "Chưa phân công",
    noAccess: (email: string) => `${email} (không còn quyền truy cập)`,
    assigned: (name: string) => `Đã phân công cho ${name}.`,
    restored: (name: string) => `Đã phân công lại cho ${name}.`,
    cleared: "Đã bỏ phân công.",
    undo: "Hoàn tác",
  },
  pager: {
    range: (first: number, last: number, total: number, noun: string) =>
      `${first}–${last} trong ${total} ${noun}`,
    size: "Số dòng mỗi trang",
    label: "Phân trang",
    page: (page: number, pages: number) => `Trang ${page}/${pages}`,
    previous: "Trang trước",
    next: "Trang sau",
  },
  errors: {
    offline: "Không thể kết nối máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    stale: "Dữ liệu vừa được cập nhật ở nơi khác. Vui lòng kiểm tra lại.",
    notFound: "Không tìm thấy bản ghi.",
    invalid: "Thông tin chưa hợp lệ. Vui lòng kiểm tra lại.",
    noAccount: "Thành viên này chưa có tài khoản quản trị được cấp quyền.",
    contactFirst: "Cần liên hệ và ghi nhận “Đã liên hệ” trước khi chọn gia sư.",
    notConnectable:
      "Không thể thêm kết nối khi yêu cầu đang ở trạng thái hiện tại.",
    tutorNotApproved: "Chỉ có thể đề xuất gia sư đã được duyệt hồ sơ.",
    tutorNotAccepting: "Gia sư chưa xác nhận đang nhận người học mới.",
    reviewNote:
      "Vui lòng ghi ngắn gọn nội dung đã kiểm tra, ví dụ giấy tờ hoặc nguồn đối chiếu.",
    reviewDate: "Ngày kiểm tra không hợp lệ hoặc nằm trong tương lai.",
    reviewLocked: "Chỉ ghi nhận được khi hồ sơ ở trạng thái “Đang xem xét”.",
    reviewsMissing: "Cần ghi nhận đủ ba bước xác minh trước khi duyệt hồ sơ.",
    duplicate: "Gia sư này đã được ghi nhận cho yêu cầu.",
    introduceFirst: "Cần ghi nhận “Đã giới thiệu” trước khi ghi nhận đồng ý.",
    alreadyAgreed: "Bên này đã được ghi nhận đồng ý.",
    tutorUnavailable: "Gia sư cần có hồ sơ đã duyệt và đang nhận người học.",
    agreeFirst: "Cần ghi nhận đồng ý của cả hai bên trước.",
    reverseFirst:
      "Kết nối đã thu phí. Cần đối soát và hủy ghi nhận thu phí trước khi kết thúc.",
    paymentState: "Tình trạng phí vừa thay đổi. Vui lòng kiểm tra lại.",
    paymentDate:
      "Thời điểm nhận phải sau khi hai bên đồng ý và không nằm trong tương lai.",
    paymentReference: "Vui lòng nhập mã giao dịch hoặc nội dung chuyển khoản.",
    feeChanged:
      "Phí kết nối vừa được thay đổi. Vui lòng kiểm tra số tiền rồi ghi nhận lại.",
    generic: "Không thể lưu thay đổi. Vui lòng thử lại.",
  },
};

const en: typeof vi = {
  list: {
    view: "View",
    display: {
      title: "View settings",
      density: "Table density",
      standard: "Standard",
      compact: "Compact",
      columns: "Columns",
    },
    search: {
      label: "Search by code or name",
      placeholder: "Search code or name",
    },
    sort: { newest: "Newest first", oldest: "Oldest first" },
    filter: {
      title: "Filter",
      remove: (label) => `Remove filter: ${label}`,
      clear: "Clear filters",
    },
    exportCsv: "Download CSV",
    selected: (count) => `${count} selected`,
    selectRow: (name) => `Select ${name}`,
    clearSelection: "Clear selection",
  },
  contact: {
    title: "Contact",
    email: "Email",
    phone: "Phone",
    channel: "Preferred channel",
    consent: "Data consent",
    copyEmail: "Copy email",
    copyPhone: "Copy phone",
  },
  copy: { done: "Copied", code: "Copy reference code" },
  dialog: { close: "Close", cancel: "Cancel", saving: "Saving..." },
  properties: "Properties",
  moreDetails: "Show all details",
  activity: {
    title: "Activity",
    empty: "Nothing recorded yet.",
    moved: (from, to) => `Status: ${from} → ${to}`,
    set: (to) => `Status set to ${to}`,
    note: "Internal note updated",
  },
  note: {
    title: "Internal note",
    placeholder: "Add a note for the team",
    hint: "Only the team can see this.",
    save: "Save",
    saving: "Saving...",
    saved: "Note saved.",
    updated: (at, by) => `Updated ${at} by ${by}.`,
  },
  status: {
    more: "More status changes",
    change: "Change status",
    moveTo: (label) => `Move to ${label}`,
    moved: (label) => `Moved to “${label}”.`,
    reason: "Reason (required)",
    note: "Note (optional)",
    hint: "Saved with this change in the activity history.",
    reasonMissing: "Please give a reason (at least 3 characters).",
    verbs: {
      learner: {
        CONTACTED: "Mark as contacted",
        SEARCHING: "Start matching",
        INTRODUCED: "Mark introduced",
        STARTED: "Mark as learning",
        CLOSED: "Close request",
      },
      tutor: {
        REVIEWING: "Start review",
        ELIGIBLE: "Approve",
        INELIGIBLE: "Reject",
      },
      connection: {
        REVIEWING: "Reopen",
        INTRODUCED: "Mark introduced",
        STARTED: "Mark as learning",
        DECLINED: "End connection",
      },
    },
  },
  assignee: {
    label: "Assignee",
    none: "Unassigned",
    noAccess: (email) => `${email} (no longer authorised)`,
    assigned: (name) => `Assigned to ${name}.`,
    restored: (name) => `Assigned back to ${name}.`,
    cleared: "Unassigned.",
    undo: "Undo",
  },
  pager: {
    range: (first, last, total, noun) => `${first}–${last} of ${total} ${noun}`,
    size: "Rows per page",
    label: "Pagination",
    page: (page, pages) => `Page ${page} of ${pages}`,
    previous: "Previous page",
    next: "Next page",
  },
  errors: {
    offline: "Could not reach the server. Check your connection and try again.",
    stale: "This was changed elsewhere. Please check the latest data.",
    notFound: "Record not found.",
    invalid: "Some fields are not valid. Check what you entered.",
    noAccount: "This team member has no authorised admin account.",
    contactFirst:
      "Contact the learner and record “Contacted” before connecting a tutor.",
    notConnectable: "Cannot add a connection at the request’s current status.",
    tutorNotApproved: "Only approved tutor profiles can be connected.",
    tutorNotAccepting:
      "The tutor has not confirmed they are taking new learners.",
    reviewNote:
      "Add a short note on what you reviewed (for example documents or sources checked).",
    reviewDate: "The review date is not valid or is in the future.",
    reviewLocked:
      "Reviews can only be recorded while the profile is “In review”.",
    reviewsMissing:
      "Record all three review steps before approving the profile.",
    duplicate: "This tutor is already recorded for this request.",
    introduceFirst:
      "Confirmations can only be recorded after the tutor is introduced.",
    alreadyAgreed: "This side's confirmation is already recorded.",
    tutorUnavailable: "The tutor must be approved and taking learners.",
    agreeFirst: "Both sides' agreement must be recorded first.",
    reverseFirst:
      "Reconcile and reverse the payment before closing a paid connection.",
    paymentState: "The payment status does not allow this.",
    paymentDate:
      "The payment date must be between the connection's confirmation and now.",
    paymentReference: "Enter the bank transfer reference or description.",
    feeChanged:
      "The connection fee has changed. Check the amount, then record the payment again.",
    generic: "Could not save the changes. Please try again.",
  },
};

export const records = { vi, en };
