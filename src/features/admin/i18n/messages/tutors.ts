/*
 * Text of the tutor profile pages: the list and one profile. English must
 * have exactly the shape of Vietnamese, so a key missing in either is a type
 * error.
 */
const vi = {
  description:
    "Hồ sơ do gia sư tự khai. Chỉ những hồ sơ đã được nhóm xem xét và duyệt mới có thể giới thiệu.",
  tabs: "Giai đoạn xét duyệt",
  availabilityNote: {
    yes: "Đang nhận",
    no: "Tạm dừng",
    unknown: "Chưa xác nhận nhận người học",
  },
  loadListError:
    "Không thể tải danh sách hồ sơ. Vui lòng kiểm tra kết nối và tải lại trang.",
  loadError: "Không thể tải hồ sơ. Vui lòng thử lại sau.",
  noun: { one: "hồ sơ", many: "hồ sơ" },
  views: {
    all: "Tất cả",
    review: "Chờ duyệt",
    ready: "Có thể giới thiệu",
    approved: "Đã duyệt",
    rejected: "Chưa đạt yêu cầu",
  },
  filter: {
    status: "Trạng thái",
    anyStatus: "Mọi trạng thái",
    accepting: "Nhận người học",
    anyAccepting: "Mọi tình trạng nhận",
    notAccepting: "Tạm dừng hoặc chưa xác nhận",
    area: "Nội dung dạy",
    anyArea: "Mọi nội dung",
    format: "Hình thức dạy",
    anyFormat: "Mọi hình thức",
  },
  columns: {
    tutor: "Gia sư",
    areas: "Nội dung dạy",
    status: "Trạng thái",
    accepting: "Nhận người học",
    fee: "Học phí mỗi buổi",
    format: "Hình thức",
    experience: "Kinh nghiệm",
    slots: "Khung giờ dạy",
    submitted: "Ngày gửi",
  },
  /** Short forms for the list; the profile shows the full label. */
  formats: {
    online: "Trực tuyến",
    in_person: "Trực tiếp",
    either: "Cả hai",
  },
  selectAll: "Chọn tất cả hồ sơ trên trang này",
  reviewed: (count: number) => `${count}/3 đã xác minh`,
  steps: (count: number) => `${count}/3 bước`,
  accepting: {
    yes: "Đang nhận",
    no: "Tạm dừng",
    unknown: "Chưa xác nhận",
  },
  negotiable: "Thỏa thuận",
  empty: {
    filteredTitle: "Không có hồ sơ phù hợp",
    filteredBody: "Thử từ khóa, nhóm hoặc bộ lọc khác.",
    title: "Chưa có hồ sơ gia sư nào",
    body: "Hồ sơ sẽ xuất hiện tại đây khi gia sư gửi biểu mẫu đăng ký.",
  },
  availability: {
    label: "Nhận người học mới",
    nowTaking: "Đã ghi nhận: đang nhận người học.",
    nowPaused: "Đã ghi nhận: tạm dừng nhận người học.",
    confirmFirst: "Cần xác nhận với gia sư trước khi ghi nhận.",
  },
  review: {
    title: "Xác minh hồ sơ",
    description:
      "Ghi nhận riêng từng bước. Hồ sơ đã gửi không có nghĩa là đã được xác minh.",
    steps: {
      identity: "Danh tính",
      certificates: "Chứng chỉ",
      experience: "Kinh nghiệm",
    },
    hints: {
      identity:
        "Đối chiếu giấy tờ tùy thân hoặc xác nhận trực tiếp với gia sư.",
      certificates:
        "Xem bản gốc hoặc nguồn chính thức của từng chứng chỉ gia sư đã khai.",
      experience:
        "Kiểm tra kinh nghiệm giảng dạy đã mô tả, ví dụ qua người giới thiệu hoặc buổi dạy thử.",
    },
    summary: (date: string, by: string) => `Đã xác minh ngày ${date} bởi ${by}`,
    done: "đã xác minh",
    notDone: "chưa xác minh",
    verified: "đã xác minh",
    progress: "Tiến độ xác minh",
    record: "Ghi nhận",
    edit: "Chỉnh sửa",
    date: "Ngày kiểm tra",
    what: "Nội dung đã kiểm tra",
    placeholder:
      "Ví dụ: đã xem giấy tờ, xác nhận qua điện thoại, xem chứng chỉ gốc",
    remove: "Xóa ghi nhận",
    lockedNew: "Bắt đầu xem xét để ghi nhận các bước này.",
    locked: "Đã khóa. Mở lại xem xét để thay đổi các ghi nhận này.",
  },
  edits: {
    section: "Đề nghị sửa hồ sơ",
    title: (field: string) => `Đề nghị sửa: ${field}`,
    about: "Gia sư đang chờ trả lời. Hồ sơ chỉ đổi khi được áp dụng.",
    open: "Xem lại",
    asked: "Gia sư đề nghị:",
    apply: "Áp dụng",
    decline: "Từ chối",
    declineTitle: "Từ chối đề nghị này?",
    declineText: "Hồ sơ giữ nguyên và đề nghị sẽ được bỏ khỏi danh sách.",
    choose: "Chọn",
    pickOne: "Chọn ít nhất một mục.",
    other: "Nội dung khác",
    degree: "Trình độ học vấn",
    school: "Trường",
    major: "Chuyên ngành (không bắt buộc)",
    original: "Chỉ thêm chứng chỉ sau khi đã xem bản gốc.",
    certificate: "Loại chứng chỉ",
    certificateName: "Tên chứng chỉ",
    score: "Điểm hoặc cấp độ",
    year: "Năm cấp",
    applied: "Đã cập nhật hồ sơ.",
    declined: "Đã từ chối đề nghị.",
    stale:
      "Đề nghị này đã được trả lời hoặc không áp dụng được. Vui lòng tải lại trang.",
    failed: "Chưa lưu được. Vui lòng thử lại.",
  },
  detail: {
    submitted: "Gửi hồ sơ",
    reopen: "Mở lại xem xét",
    help: {
      approve:
        "Đã ghi nhận đủ ba bước xác minh. Sau khi duyệt, hồ sơ có thể được giới thiệu cho người học.",
      reject: "Vui lòng nêu lý do chưa thể giới thiệu hồ sơ này.",
    },
    intro: {
      title: "Giới thiệu",
      description:
        "Do gia sư tự viết. Chỉ dùng nội bộ, chỉ gửi cho người học khi nhóm giới thiệu gia sư này.",
      photo: (name: string) => `Ảnh hồ sơ của ${name}`,
      noPhoto: "Chưa có ảnh",
      missing:
        "Chưa có nội dung. Có thể xin lời giới thiệu ngắn và ảnh trong lần liên hệ đầu tiên.",
    },
    teaching: {
      title: "Hồ sơ giảng dạy",
      description: "Do gia sư tự khai, chưa được xác minh cho đến khi xem xét.",
      education: "Học vấn",
      certificates: "Chứng chỉ",
      areas: "Nội dung dạy",
      levels: "Trình độ người học",
      format: "Hình thức dạy",
      experience: "Kinh nghiệm",
      fee: "Học phí mỗi buổi",
      other: "Nội dung khác",
      place: "Khu vực dạy trực tiếp",
      slots: "Khung giờ dạy",
    },
    privacy:
      "Không chia sẻ thông tin liên hệ của gia sư ra ngoài nhóm khi chưa được đồng ý.",
    connections: {
      title: "Yêu cầu liên quan",
      description: "Các yêu cầu mà gia sư này đã được xem xét hoặc giới thiệu.",
      learner: "Người học",
      status: "Trạng thái",
      updated: "Cập nhật",
      emptyTitle: "Chưa có yêu cầu liên quan",
      emptyBody:
        "Yêu cầu xuất hiện tại đây sau khi hồ sơ được duyệt và gia sư được chọn cho người học.",
    },
    status: "Trạng thái",
    accepting: "Nhận người học",
    verification: "Xác minh",
    activity: {
      submitted: "Gửi hồ sơ",
      availability: (from: string, to: string) =>
        `Nhận người học: ${from ? `${from} → ` : ""}${to}`,
      schedule: "Cập nhật lịch dạy",
      profile: "Cập nhật hồ sơ dạy",
      declined: "Từ chối đề nghị sửa hồ sơ",
      reviewed: (step: string) => `Đã xác minh: ${step}`,
    },
  },
};

const en: typeof vi = {
  description:
    "Tutors fill in these profiles themselves. Only profiles the team has reviewed and approved can be introduced.",
  tabs: "Profile stage",
  availabilityNote: {
    yes: "Available",
    no: "Paused",
    unknown: "Availability not confirmed",
  },
  loadListError:
    "Could not load the profiles. Check the connection and reload the page.",
  loadError: "Could not load the profile. Please try again later.",
  noun: { one: "profile", many: "profiles" },
  views: {
    all: "All",
    review: "To review",
    ready: "Ready to introduce",
    approved: "Approved",
    rejected: "Rejected",
  },
  filter: {
    status: "Status",
    anyStatus: "Any status",
    accepting: "Taking learners",
    anyAccepting: "Any availability",
    notAccepting: "Paused or not confirmed",
    area: "Teaching content",
    anyArea: "Any content",
    format: "Format",
    anyFormat: "Any format",
  },
  columns: {
    tutor: "Tutor",
    areas: "Teaches",
    status: "Status",
    accepting: "Availability",
    fee: "Fee per lesson",
    format: "Format",
    experience: "Experience",
    slots: "Schedule",
    submitted: "Submitted",
  },
  formats: { online: "Online", in_person: "In person", either: "Either" },
  selectAll: "Select every profile on this page",
  reviewed: (count) => `${count}/3 verified`,
  steps: (count) => `${count}/3 steps`,
  accepting: {
    yes: "Taking learners",
    no: "Paused",
    unknown: "Not confirmed",
  },
  negotiable: "Negotiable",
  empty: {
    filteredTitle: "No matching profiles",
    filteredBody: "Try another search term, tab or filter.",
    title: "No tutor profiles yet",
    body: "Profiles sent from the tutor sign-up page will appear here.",
  },
  availability: {
    label: "Taking new learners",
    nowTaking: "Recorded: taking learners.",
    nowPaused: "Recorded: paused.",
    confirmFirst: "Confirm with the tutor before setting this.",
  },
  review: {
    title: "Profile review",
    description:
      "Record each step separately. A submitted form does not mean it is verified.",
    steps: {
      identity: "Identity",
      certificates: "Certificates",
      experience: "Experience",
    },
    hints: {
      identity: "Check an ID document or confirm directly with the tutor.",
      certificates:
        "See the original or an official source for each certificate the tutor listed.",
      experience:
        "Check the teaching experience described (referees, a trial lesson...).",
    },
    summary: (date, by) => `Reviewed on ${date} by ${by}`,
    done: "reviewed",
    notDone: "not reviewed",
    verified: "verified",
    progress: "Review progress",
    record: "Record",
    edit: "Edit",
    date: "Review date",
    what: "What was reviewed",
    placeholder:
      "e.g. checked documents, confirmed by phone, saw the original certificate",
    remove: "Remove record",
    lockedNew: "Start the review to record these steps.",
    locked: "Locked. Reopen the review to change these records.",
  },
  edits: {
    section: "Requested profile changes",
    title: (field) => `Requested change: ${field}`,
    about: "The tutor is waiting for an answer. Nothing changes until applied.",
    open: "Review",
    asked: "The tutor asks:",
    apply: "Apply",
    decline: "Decline",
    declineTitle: "Decline this request?",
    declineText: "The profile stays as it is and the request leaves this list.",
    choose: "Choose",
    pickOne: "Choose at least one.",
    other: "Other content",
    degree: "Education",
    school: "School",
    major: "Major (optional)",
    original: "Add a certificate only after seeing the original.",
    certificate: "Certificate",
    certificateName: "Name of the certificate",
    score: "Score or level",
    year: "Year",
    applied: "Profile updated.",
    declined: "Request declined.",
    stale:
      "This request was already answered or cannot be applied. Please reload the page.",
    failed: "Could not save. Please try again.",
  },
  detail: {
    submitted: "Submitted",
    reopen: "Reopen review",
    help: {
      approve:
        "All three review steps are recorded. The profile can then be introduced to learners.",
      reject: "Give the reason the profile cannot be introduced.",
    },
    intro: {
      title: "Introduction",
      description:
        "Written by the tutor. Internal only; shared with a learner only when the team introduces this tutor.",
      photo: (name) => `Profile photo of ${name}`,
      noPhoto: "No photo yet",
      missing:
        "Not provided yet. Ask for a short introduction and a photo on the first call.",
    },
    teaching: {
      title: "Teaching profile",
      description: "Self-reported by the tutor; not verified until reviewed.",
      education: "Education",
      certificates: "Certificates",
      areas: "Teaches",
      levels: "Learner levels",
      format: "Format",
      experience: "Experience",
      fee: "Fee / lesson",
      other: "Other content",
      place: "In-person area",
      slots: "Time slots",
    },
    privacy:
      "Do not share the tutor’s contact details outside the team without proper consent.",
    connections: {
      title: "Related requests",
      description:
        "Learner requests where this tutor was reviewed or introduced.",
      learner: "Learner",
      status: "Status",
      updated: "Updated",
      emptyTitle: "No related requests",
      emptyBody:
        "A tutor appears here once the profile is approved and is chosen from a learner request.",
    },
    status: "Status",
    accepting: "Taking learners",
    verification: "Review",
    activity: {
      submitted: "Profile submitted",
      availability: (from, to) =>
        `Availability: ${from ? `${from} → ` : ""}${to}`,
      schedule: "Schedule updated",
      profile: "Teaching profile updated",
      declined: "Requested profile change declined",
      reviewed: (step) => `${step} reviewed`,
    },
  },
};

export const tutors = { vi, en };
