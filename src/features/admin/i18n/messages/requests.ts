/*
 * Text of the learner request pages: the list, one request, and choosing a
 * tutor. English must have exactly the shape of Vietnamese, so a key missing
 * in either is a type error.
 */
const vi = {
  loadListError:
    "Không thể tải danh sách yêu cầu. Vui lòng kiểm tra kết nối và tải lại trang.",
  loadError: "Không thể tải dữ liệu. Vui lòng thử lại sau.",
  noun: { one: "yêu cầu", many: "yêu cầu" },
  views: {
    label: "Chế độ xem",
    all: "Tất cả",
    new: "Cần liên hệ",
    overdue: "Quá hạn liên hệ",
    active: "Đang xử lý",
    learning: "Đang học",
    closed: "Đã đóng",
  },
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
    status: "Trạng thái",
    anyStatus: "Mọi trạng thái",
    assignee: "Người phụ trách",
    anyAssignee: "Tất cả",
    goal: "Mục tiêu học",
    anyGoal: "Mọi mục tiêu",
    format: "Hình thức học",
    anyFormat: "Mọi hình thức",
    remove: (label: string) => `Bỏ lọc: ${label}`,
    clear: "Xóa bộ lọc",
  },
  exportCsv: "Tải CSV",
  columns: {
    learner: "Người học",
    goal: "Mục tiêu học",
    level: "Trình độ",
    status: "Trạng thái",
    deadline: "Thời hạn liên hệ",
    slots: "Khung giờ học",
    budget: "Ngân sách mỗi buổi",
    assignee: "Người phụ trách",
    received: "Tiếp nhận",
  },
  select: {
    all: "Chọn tất cả yêu cầu trên trang này",
    row: (name: string) => `Chọn ${name}`,
    count: (count: number) => `Đã chọn ${count}`,
    assign: "Phân công cho",
    unassign: "Bỏ phân công",
    clear: "Bỏ chọn",
    assigned: (count: number, name: string) =>
      `Đã phân công ${count} yêu cầu cho ${name}.`,
    unassigned: (count: number) => `Đã bỏ phân công ${count} yêu cầu.`,
    skipped: (count: number) =>
      `${count} yêu cầu vừa được thay đổi ở nơi khác nên chưa cập nhật.`,
    unchanged: "Các yêu cầu đã chọn không cần thay đổi.",
  },
  empty: {
    filteredTitle: "Không có yêu cầu phù hợp",
    filteredBody: "Thử từ khóa, chế độ xem hoặc bộ lọc khác.",
    title: "Chưa có yêu cầu nào",
    body: "Yêu cầu sẽ xuất hiện tại đây khi người học gửi biểu mẫu.",
  },
  detail: {
    received: "Tiếp nhận",
    chooseTutor: "Chọn gia sư",
    help: {
      contacted: (hours: number) =>
        `Chỉ ghi nhận sau khi đã thực sự liên hệ với người học. Hạn ${hours} giờ được tính tại thời điểm này.`,
      closed:
        "Đóng yêu cầu sẽ kết thúc quá trình xử lý. Vui lòng nêu lý do, ví dụ người học đã tìm được gia sư ở nơi khác.",
    },
    needs: {
      title: "Nhu cầu học",
      goal: "Mục tiêu học",
      level: "Trình độ",
      format: "Hình thức học",
      budget: "Ngân sách mỗi buổi",
      schedule: "Khung giờ học",
      start: "Thời gian bắt đầu",
      concerns: "Điều quan tâm",
      scheduleNote: "Ghi chú lịch học",
      area: "Khu vực",
      notes: "Ghi chú của người học",
    },
    contact: {
      title: "Thông tin liên hệ",
      email: "Email",
      phone: "Điện thoại",
      channel: "Kênh ưu tiên",
      consent: "Đồng ý sử dụng dữ liệu",
      copyEmail: "Sao chép email",
      copyPhone: "Sao chép số điện thoại",
      privacy:
        "Chỉ dùng để xử lý yêu cầu này. Không chia sẻ ra ngoài nhóm hoặc gửi cho gia sư khi chưa được người học đồng ý.",
    },
    connections: {
      title: "Gia sư đã xem xét",
      open: "Các gia sư đã được xem xét hoặc giới thiệu cho yêu cầu này.",
      contactFirst:
        "Cần liên hệ và ghi nhận “Đã liên hệ” trước khi chọn gia sư.",
      closed: "Yêu cầu ở trạng thái này không nhận thêm kết nối.",
      tutor: "Gia sư",
      status: "Trạng thái",
      updated: "Cập nhật",
      emptyTitle: "Chưa ghi nhận gia sư nào",
      emptyBody:
        "Nhóm liên hệ và giới thiệu hai bên ngoài hệ thống. Tại đây chỉ lưu lại kết quả.",
    },
    status: "Trạng thái",
    deadline: (hours: number) => `Hạn liên hệ ${hours} giờ`,
    contacted: "Đã liên hệ lúc",
    notRecorded: "Chưa ghi nhận",
    noteUpdated: (at: string, by: string) => `Cập nhật ${at} bởi ${by}.`,
    activity: {
      received: "Tiếp nhận yêu cầu",
      moved: (from: string, to: string) => `Trạng thái: ${from} → ${to}`,
      set: (to: string) => `Trạng thái: ${to}`,
      assigned: (name: string) => `Phân công cho ${name}`,
      unassigned: "Bỏ phân công",
      note: "Cập nhật ghi chú nội bộ",
    },
    suggestion: {
      INTRODUCED: "Đã có gia sư được giới thiệu cho yêu cầu này.",
      STARTED: "Đã có kết nối bắt đầu học.",
      SEARCHING:
        "Các gia sư đã giới thiệu đều không tiếp tục. Có thể quay lại bước tìm gia sư.",
    },
  },
  match: {
    title: "Chọn gia sư",
    needs: "Nhu cầu của người học",
    budget: (amount: string) => `Tối đa ${amount} mỗi buổi`,
    noBudget: "Chưa nêu ngân sách",
    blocked: (status: string) =>
      `Yêu cầu đang ở trạng thái “${status}” nên chưa thể đề xuất gia sư.`,
    back: "Quay lại yêu cầu",
    count: (shown: number, total: number) =>
      `${shown} trong ${total} gia sư đã duyệt và đang nhận người học`,
    rules:
      "Luôn áp dụng: hồ sơ đã duyệt, đang nhận người học, đúng nội dung và hình thức. Bộ lọc chỉ thu hẹp danh sách, nhóm là người quyết định.",
    criteria: "Tiêu chí",
    optional: "Tiêu chí bổ sung",
    filters: {
      level: "Dạy trình độ này",
      slots: "Trùng khung giờ",
      fee: "Trong ngân sách",
      all: "Gồm cả hồ sơ khác nội dung hoặc hình thức",
    },
    newTab: "(mở trong thẻ mới)",
    openConnection: (status: string) => `${status} · Mở`,
    emptyFilteredTitle: "Không có gia sư khớp bộ lọc",
    emptyFilteredBody:
      "Tắt bớt tiêu chí bổ sung hoặc xem cả hồ sơ khác nội dung.",
    emptyTitle: "Chưa có gia sư nào đã duyệt và đang nhận người học",
    emptyBody: "Cần xem xét và duyệt hồ sơ gia sư trước khi đề xuất.",
    noun: { one: "gia sư", many: "gia sư" },
    propose: "Đề xuất",
    proposeTitle: (name: string) => `Đề xuất ${name}`,
    proposeText:
      "Ghi nhận nhóm đang xem xét gia sư này cho yêu cầu. Hệ thống không liên hệ với ai và trạng thái yêu cầu không thay đổi.",
    firstNote: "Ghi chú đầu tiên (không bắt buộc)",
    proposeSubmit: "Đề xuất gia sư",
    states: {
      match: "Phù hợp",
      mismatch: "Khác nhau",
      unknown: "Chưa rõ",
    },
    checks: {
      content: "Nội dung dạy",
      format: "Hình thức học",
      level: "Trình độ",
      slots: "Lịch học",
      fee: "Học phí",
      contentKnown: "So sánh nội dung gia sư dạy với mục tiêu của người học.",
      contentUnknown:
        "Người học chưa có mục tiêu cụ thể. Cần trao đổi thêm với người học.",
      formatKnown: "So sánh hình thức gia sư dạy với lựa chọn của người học.",
      formatUnknown:
        "Người học chưa quyết định hoặc chấp nhận cả hai hình thức.",
      levelKnown: "So sánh trình độ gia sư dạy với trình độ của người học.",
      levelUnknown: "Người học chưa xác định được trình độ.",
      slotsShared: (slots: string) => `Khung giờ trùng: ${slots}`,
      slotsNone: "Chưa có khung giờ trùng nhau.",
      slotsUnknown:
        "Yêu cầu này chỉ mô tả lịch học bằng lời. Cần đối chiếu trực tiếp.",
      feeNoBudget: "Người học chưa nêu ngân sách.",
      feeNegotiable: "Học phí của gia sư có thể thỏa thuận.",
      feeCompared: (fee: string, budget: string) =>
        `Học phí ${fee} mỗi buổi, ngân sách ${budget}.`,
    },
  },
};

const en: typeof vi = {
  loadListError:
    "Could not load the requests. Check the connection and reload the page.",
  loadError: "Could not load the data. Please try again later.",
  noun: { one: "request", many: "requests" },
  views: {
    label: "View",
    all: "All",
    new: "Needs contact",
    overdue: "Contact overdue",
    active: "In progress",
    learning: "Learning",
    closed: "Closed",
  },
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
    status: "Status",
    anyStatus: "Any status",
    assignee: "Assignee",
    anyAssignee: "Everyone",
    goal: "Goal",
    anyGoal: "Any goal",
    format: "Format",
    anyFormat: "Any format",
    remove: (label) => `Remove filter: ${label}`,
    clear: "Clear filters",
  },
  exportCsv: "Download CSV",
  columns: {
    learner: "Learner",
    goal: "Goal",
    level: "Level",
    status: "Status",
    deadline: "Contact deadline",
    slots: "Schedule",
    budget: "Budget per lesson",
    assignee: "Assignee",
    received: "Received",
  },
  select: {
    all: "Select every request on this page",
    row: (name) => `Select ${name}`,
    count: (count) => `${count} selected`,
    assign: "Assign to",
    unassign: "Unassign",
    clear: "Clear selection",
    assigned: (count, name) =>
      `${count} ${count === 1 ? "request" : "requests"} assigned to ${name}.`,
    unassigned: (count) =>
      `${count} ${count === 1 ? "request" : "requests"} unassigned.`,
    skipped: (count) =>
      `${count} changed elsewhere in the meantime and ${count === 1 ? "was" : "were"} not updated.`,
    unchanged: "The selected requests need no change.",
  },
  empty: {
    filteredTitle: "No matching requests",
    filteredBody: "Try another search term, view or filter.",
    title: "No requests yet",
    body: "Requests appear here when learners send the form.",
  },
  detail: {
    received: "Received",
    chooseTutor: "Choose a tutor",
    help: {
      contacted: (hours) =>
        `Record this only after you have actually contacted the learner. The ${hours}-hour mark is measured at this moment.`,
      closed:
        "Closing ends the request. Give the reason, for example the learner found a tutor elsewhere.",
    },
    needs: {
      title: "Learning needs",
      goal: "Goal",
      level: "Level",
      format: "Format",
      budget: "Budget / lesson",
      schedule: "Schedule",
      start: "Wants to start",
      concerns: "Concerns",
      scheduleNote: "Schedule note",
      area: "Area",
      notes: "Learner's notes",
    },
    contact: {
      title: "Contact",
      email: "Email",
      phone: "Phone",
      channel: "Preferred channel",
      consent: "Data consent",
      copyEmail: "Copy email",
      copyPhone: "Copy phone",
      privacy:
        "Use this only to handle the request. Do not share it outside the team or send it to a tutor without proper consent.",
    },
    connections: {
      title: "Tutor connections",
      open: "Tutors reviewed or introduced for this request.",
      contactFirst:
        "Contact the learner and record “Contacted” before choosing a tutor.",
      closed: "Requests with this status do not take new connections.",
      tutor: "Tutor",
      status: "Status",
      updated: "Updated",
      emptyTitle: "No tutors recorded yet",
      emptyBody:
        "The team contacts and introduces people outside this system; it only keeps a record.",
    },
    status: "Status",
    deadline: (hours) => `${hours}-hour mark`,
    contacted: "Contacted",
    notRecorded: "Not recorded",
    noteUpdated: (at, by) => `Updated ${at} by ${by}.`,
    activity: {
      received: "Request received",
      moved: (from, to) => `Status: ${from} → ${to}`,
      set: (to) => `Status set to ${to}`,
      assigned: (name) => `Assigned to ${name}`,
      unassigned: "Unassigned",
      note: "Internal note updated",
    },
    suggestion: {
      INTRODUCED: "A tutor has been introduced for this request.",
      STARTED: "A connection has started lessons.",
      SEARCHING:
        "No introduced tutor is continuing. You can go back to finding a tutor.",
    },
  },
  match: {
    title: "Choose a tutor",
    needs: "Learner needs",
    budget: (amount) => `Up to ${amount} / lesson`,
    noBudget: "No budget given",
    blocked: (status) =>
      `The request is “${status}”, so no tutor can be proposed yet.`,
    back: "Back to the request",
    count: (shown, total) =>
      `${shown} of ${total} approved tutors taking learners`,
    rules:
      "Always applied: approved, taking learners, right content and format. The filters only narrow the list; the team decides who to propose.",
    criteria: "Criteria",
    optional: "Optional criteria",
    filters: {
      level: "Teaches this level",
      slots: "Overlapping time slots",
      fee: "Within budget",
      all: "Include content or format mismatches",
    },
    newTab: "(opens in a new tab)",
    openConnection: (status) => `${status} · Open`,
    emptyFilteredTitle: "No tutors match these filters",
    emptyFilteredBody:
      "Turn off some optional criteria, or include mismatches.",
    emptyTitle: "No approved tutors taking learners yet",
    emptyBody: "Review tutor profiles and approve them before proposing one.",
    noun: { one: "tutor", many: "tutors" },
    propose: "Propose",
    proposeTitle: (name) => `Propose ${name}`,
    proposeText:
      "Records that the team is considering this tutor for the request. Nobody is contacted and the request status does not change.",
    firstNote: "First note (optional)",
    proposeSubmit: "Propose tutor",
    states: { match: "Matches", mismatch: "Differs", unknown: "Unclear" },
    checks: {
      content: "Teaching content",
      format: "Lesson format",
      level: "Supported level",
      slots: "Schedule",
      fee: "Fee",
      contentKnown: "What the tutor teaches compared with the learner's goal.",
      contentUnknown:
        "The learner has no specific goal yet. Discuss it with them.",
      formatKnown:
        "The tutor's format compared with the format the learner chose.",
      formatUnknown: "The learner has not decided, or accepts either format.",
      levelKnown: "The levels the tutor teaches compared with the learner's.",
      levelUnknown: "The learner is not sure of their level.",
      slotsShared: (slots) => `Overlap: ${slots}`,
      slotsNone: "No overlapping time slots yet.",
      slotsUnknown:
        "This request only describes the schedule as text. Compare it manually.",
      feeNoBudget: "The learner has not given a budget.",
      feeNegotiable: "The tutor's fee is negotiable.",
      feeCompared: (fee, budget) => `Tutor ${fee} / lesson, budget ${budget}.`,
    },
  },
};

export const requests = { vi, en };
