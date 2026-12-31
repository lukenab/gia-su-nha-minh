/*
 * Text of the admin reports: figures and charts over a period. English must
 * have exactly the shape of Vietnamese, so a key missing in either is a type
 * error.
 */
const vi = {
  description: {
    matching: (days: number) =>
      `Tình hình kết nối trong ${days} ngày gần nhất, so với ${days} ngày trước đó.`,
    classes: (days: number) =>
      `Tình hình các lớp học trong ${days} ngày gần nhất.`,
  },
  loadError:
    "Không thể tải báo cáo. Vui lòng kiểm tra kết nối mạng và tải lại trang.",
  views: { label: "Loại báo cáo", matching: "Kết nối", classes: "Lớp học" },
  range: {
    label: "Khoảng thời gian",
    days: (count: number) => `${count} ngày`,
  },
  kpi: {
    label: "Số liệu chính",
    onTime: "Liên hệ đúng hạn",
    noContacts: "Chưa có lượt liên hệ trong kỳ",
    points: (count: number) => `${count} điểm %`,
    agreed: "Kết nối đã đồng ý",
    fees: "Phí đã thu",
    versus: "so với kỳ trước",
    noChange: "Không đổi so với kỳ trước",
    noEarlier: "Chưa có dữ liệu kỳ trước",
  },
  showData: "Xem số liệu",
  received: {
    byDay: "Yêu cầu tiếp nhận theo ngày",
    byWeek: "Yêu cầu tiếp nhận theo tuần",
    description: "Phân theo thời gian nhóm liên hệ với người học.",
    onTime: (hours: number) => `Trong ${hours} giờ`,
    late: "Sau hạn",
    notContacted: "Chưa liên hệ",
    day: "Ngày",
    week: "Tuần từ",
    weekdays: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
    count: (count: number) => `${count} yêu cầu`,
    empty: "Không có yêu cầu nào trong kỳ này.",
  },
  funnel: {
    title: "Tiến trình kết nối",
    description: (days: number) =>
      `Các yêu cầu tiếp nhận trong ${days} ngày gần nhất.`,
    stage: "Bước",
    requests: "Yêu cầu",
    share: "Tỷ lệ",
    stages: {
      received: "Tiếp nhận",
      contacted: "Đã liên hệ",
      introduced: "Đã giới thiệu",
      confirmed: "Hai bên đồng ý",
      paid: "Đã thu phí",
    },
  },
  demand: {
    title: "Nhu cầu và nguồn gia sư",
    description:
      "Yêu cầu chưa giới thiệu gia sư và gia sư đang nhận người học, tính đến hiện tại.",
    goal: "Mục tiêu học",
    requests: "Yêu cầu",
    tutors: "Gia sư",
    state: "Tình trạng",
    short: (count: number) => `Thiếu ${count}`,
    enough: "Đủ",
    empty: "Chưa có yêu cầu đang mở và gia sư đang nhận.",
  },
  classes: {
    open: "Lớp đang học",
    openNote: "Tính đến hiện tại",
    held: "Buổi đã điểm danh",
    heldNote: "Không tính buổi đã hủy",
    rate: "Tỷ lệ chuyên cần",
    rateNote: "Có mặt hoặc đi trễ",
    byClass: "Chuyên cần theo lớp",
    byClassAbout: (shown: number, total: number) =>
      shown < total
        ? `${shown} lớp thấp nhất trong ${total} lớp có buổi học trong kỳ.`
        : "Lớp có tỷ lệ thấp nhất xếp trước.",
    share: (rate: number, held: number) => `${rate}% của ${held} buổi`,
    results: "Kết quả điểm danh",
    resultsAbout: (held: number, days: number) =>
      `${held} buổi trong ${days} ngày gần nhất.`,
    empty: "Chưa có buổi học nào được điểm danh trong kỳ này.",
  },
};

const en: typeof vi = {
  description: {
    matching: (days) =>
      `How matching went in the last ${days} days, against the ${days} days before.`,
    classes: (days) => `How classes went in the last ${days} days.`,
  },
  loadError:
    "Could not load the report. Check the network connection, then reload the page.",
  views: { label: "Report", matching: "Matching", classes: "Classes" },
  range: {
    label: "Period",
    days: (count) => `${count} days`,
  },
  kpi: {
    label: "Key figures",
    onTime: "Contacted on time",
    noContacts: "No contacts in this period",
    points: (count) => `${count} pts`,
    agreed: "Connections agreed",
    fees: "Fees received",
    versus: "vs previous period",
    noChange: "No change from previous period",
    noEarlier: "No earlier data",
  },
  showData: "Show data",
  received: {
    byDay: "Requests received by day",
    byWeek: "Requests received by week",
    description: "Split by how soon the team made contact.",
    onTime: (hours) => `Within ${hours} h`,
    late: "After the deadline",
    notContacted: "Not contacted",
    day: "Day",
    week: "Week of",
    weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    count: (count) => `${count} request${count === 1 ? "" : "s"}`,
    empty: "No requests in this period.",
  },
  funnel: {
    title: "Matching pipeline",
    description: (days) => `Requests received in the last ${days} days.`,
    stage: "Stage",
    requests: "Requests",
    share: "Share",
    stages: {
      received: "Received",
      contacted: "Contacted",
      introduced: "Introduced",
      confirmed: "Agreed",
      paid: "Fee paid",
    },
  },
  demand: {
    title: "Demand and tutor supply",
    description:
      "Requests not yet introduced and tutors taking learners, right now.",
    goal: "Goal",
    requests: "Requests",
    tutors: "Tutors",
    state: "State",
    short: (count) => `Short by ${count}`,
    enough: "Enough",
    empty: "No open requests and no available tutors yet.",
  },
  classes: {
    open: "Open classes",
    openNote: "Right now",
    held: "Lessons marked",
    heldNote: "Cancelled lessons not counted",
    rate: "Attendance",
    rateNote: "Present or late",
    byClass: "Attendance by class",
    byClassAbout: (shown, total) =>
      shown < total
        ? `The lowest ${shown} of ${total} classes with lessons in this period.`
        : "Lowest attendance first.",
    share: (rate, held) =>
      `${rate}% of ${held} ${held === 1 ? "lesson" : "lessons"}`,
    results: "Attendance results",
    resultsAbout: (held, days) =>
      `${held} ${held === 1 ? "lesson" : "lessons"} in the last ${days} days.`,
    empty: "No lesson was marked in this period.",
  },
};

export const reports = { vi, en };
