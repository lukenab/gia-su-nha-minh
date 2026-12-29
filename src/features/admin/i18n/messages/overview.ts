/*
 * Text of the admin overview: key figures, work queue and charts. English
 * must have exactly the shape of Vietnamese, so a key missing in either is a
 * type error.
 */
const vi = {
  description: "Việc cần xử lý hôm nay và tình hình kết nối của nhóm.",
  loadError:
    "Không thể tải số liệu tổng quan. Vui lòng kiểm tra kết nối mạng và tải lại trang.",
  range: {
    label: "Khoảng thời gian",
    days: (count: number) => `${count} ngày`,
  },
  kpi: {
    label: "Số liệu chính",
    waiting: "Chờ liên hệ",
    overdue: (count: number) => `${count} yêu cầu quá hạn`,
    noneOverdue: "Không có yêu cầu quá hạn",
    onTime: "Liên hệ đúng hạn",
    noContacts: "Chưa có lượt liên hệ trong kỳ",
    points: (count: number) => `${count} điểm %`,
    agreed: "Kết nối đã đồng ý",
    fees: "Phí đã thu",
    versus: "so với kỳ trước",
    noChange: "Không đổi so với kỳ trước",
    noEarlier: "Chưa có dữ liệu kỳ trước",
  },
  queue: {
    title: "Việc cần xử lý",
    description: "Việc chờ lâu nhất xếp trước.",
    viewAll: (count: number) => `Xem tất cả ${count}`,
    contact: "Liên hệ người học",
    contactEmpty: "Đã liên hệ với tất cả người học.",
    review: "Duyệt hồ sơ",
    reviewEmpty: "Không có hồ sơ nào chờ duyệt.",
    submitted: (time: string) => `Gửi ${time}`,
    fees: "Thu phí",
    feesEmpty: "Không có kết nối nào chờ thu phí.",
    pair: (learner: string, tutor: string) => `${learner} và ${tutor}`,
    agreed: (time: string) => `Hai bên đồng ý ${time}`,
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
      "Yêu cầu chưa giới thiệu gia sư so với gia sư đang nhận người học, tính đến hiện tại.",
    goal: "Mục tiêu",
    requests: "Yêu cầu đang mở",
    tutors: "Gia sư đang nhận",
    short: "Thiếu gia sư",
    empty: "Chưa có yêu cầu đang mở và gia sư đang nhận.",
  },
};

const en: typeof vi = {
  description: "What needs the team today, and how matching is going.",
  loadError:
    "Could not load the overview. Check the network connection, then reload the page.",
  range: {
    label: "Period",
    days: (count) => `${count} days`,
  },
  kpi: {
    label: "Key figures",
    waiting: "Awaiting contact",
    overdue: (count) => `${count} overdue`,
    noneOverdue: "None overdue",
    onTime: "Contacted on time",
    noContacts: "No contacts in this period",
    points: (count) => `${count} pts`,
    agreed: "Connections agreed",
    fees: "Fees received",
    versus: "vs previous period",
    noChange: "No change from previous period",
    noEarlier: "No earlier data",
  },
  queue: {
    title: "Needs attention",
    description: "Oldest first.",
    viewAll: (count) => `View all ${count}`,
    contact: "Contact learners",
    contactEmpty: "Every learner has been contacted.",
    review: "Review profiles",
    reviewEmpty: "No tutor profiles are waiting for review.",
    submitted: (time) => `Submitted ${time}`,
    fees: "Collect fees",
    feesEmpty: "No connection is waiting for its fee.",
    pair: (learner, tutor) => `${learner} and ${tutor}`,
    agreed: (time) => `Both sides agreed ${time}`,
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
      "Requests not yet introduced against tutors taking learners, right now.",
    goal: "Goal",
    requests: "Open requests",
    tutors: "Available tutors",
    short: "Short of tutors",
    empty: "No open requests and no available tutors yet.",
  },
};

export const overview = { vi, en };
