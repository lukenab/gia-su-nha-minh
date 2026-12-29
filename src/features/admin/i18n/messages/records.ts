/*
 * Text shared by the list and record pages (requests, tutors, connections):
 * paging, status changes, notes, activity. English must have exactly the
 * shape of Vietnamese, so a key missing in either is a type error.
 */
const vi = {
  copy: { done: "Đã sao chép", code: "Sao chép mã tham chiếu" },
  dialog: { close: "Đóng", cancel: "Hủy", saving: "Đang lưu..." },
  properties: "Thông tin xử lý",
  moreDetails: "Xem đầy đủ thông tin",
  activity: { title: "Lịch sử xử lý", empty: "Chưa có hoạt động nào." },
  note: {
    title: "Ghi chú nội bộ",
    placeholder: "Thêm ghi chú cho nhóm",
    hint: "Chỉ thành viên nhóm xem được.",
    save: "Lưu",
    saving: "Đang lưu...",
    saved: "Đã lưu ghi chú.",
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
    duplicate: "Gia sư này đã được ghi nhận cho yêu cầu.",
    generic: "Không thể lưu thay đổi. Vui lòng thử lại.",
  },
};

const en: typeof vi = {
  copy: { done: "Copied", code: "Copy reference code" },
  dialog: { close: "Close", cancel: "Cancel", saving: "Saving..." },
  properties: "Properties",
  moreDetails: "Show all details",
  activity: { title: "Activity", empty: "Nothing recorded yet." },
  note: {
    title: "Internal note",
    placeholder: "Add a note for the team",
    hint: "Only the team can see this.",
    save: "Save",
    saving: "Saving...",
    saved: "Note saved.",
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
    duplicate: "This tutor is already recorded for this request.",
    generic: "Could not save the changes. Please try again.",
  },
};

export const records = { vi, en };
