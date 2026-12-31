/*
 * Text of the admin overview: the work waiting for the team. English must
 * have exactly the shape of Vietnamese, so a key missing in either is a type
 * error.
 */
const vi = {
  description: (count: number) =>
    count
      ? `Hôm nay có ${count} việc cần xử lý.`
      : "Hiện không còn việc nào cần xử lý.",
  loadError:
    "Không thể tải công việc cần xử lý. Vui lòng kiểm tra kết nối mạng và tải lại trang.",
  queue: {
    label: "Nhóm công việc",
    nothing: "Không còn việc nào",
    viewAll: (count: number) => `Xem tất cả ${count}`,
    contact: {
      title: "Cần liên hệ",
      about: "Yêu cầu chờ lâu nhất xếp trước.",
      overdue: (count: number, hours: number) =>
        `${count} yêu cầu quá hạn ${hours} giờ`,
      onTime: "Đều trong hạn",
      empty: "Đã liên hệ với tất cả người học.",
    },
    review: {
      title: "Hồ sơ chờ duyệt",
      about: "Hồ sơ gửi sớm nhất xếp trước.",
      oldest: (time: string) => `Sớm nhất gửi ${time}`,
      submitted: (time: string) => `Gửi ${time}`,
      empty: "Không có hồ sơ nào chờ duyệt.",
    },
    fees: {
      title: "Phí cần thu",
      about: "Hai bên đã đồng ý học, phí kết nối chưa được ghi nhận.",
      sum: (amount: string) => `Tổng ${amount}`,
      pair: (learner: string, tutor: string) => `${learner} và ${tutor}`,
      agreed: (time: string) => `Hai bên đồng ý ${time}`,
      empty: "Không có kết nối nào chờ thu phí.",
    },
    classes: {
      title: "Lớp cần chú ý",
      about: "Học viên vắng 2 buổi liên tiếp hoặc còn buổi chưa điểm danh.",
      open: (count: number) => `Trên ${count} lớp đang học`,
      viewAll: "Xem trang Lớp học",
      empty: "Các lớp đang học đều ổn định.",
    },
  },
  shortage: {
    title: "Đang thiếu gia sư",
    about: "Môn có nhiều yêu cầu hơn gia sư đang nhận người học.",
    row: (requests: number, tutors: number) =>
      `${requests} yêu cầu, ${tutors} gia sư`,
    empty: "Môn nào cũng đủ gia sư cho các yêu cầu đang mở.",
    report: "Xem báo cáo",
  },
};

const en: typeof vi = {
  description: (count) =>
    count
      ? `${count} ${count === 1 ? "task needs" : "tasks need"} attention today.`
      : "Nothing needs attention right now.",
  loadError:
    "Could not load the work to do. Check the network connection, then reload the page.",
  queue: {
    label: "Kinds of work",
    nothing: "Nothing left to do",
    viewAll: (count) => `View all ${count}`,
    contact: {
      title: "To contact",
      about: "The longest waiting requests come first.",
      overdue: (count, hours) => `${count} past the ${hours}-hour deadline`,
      onTime: "All within the deadline",
      empty: "Every learner has been contacted.",
    },
    review: {
      title: "Profiles to review",
      about: "The earliest submitted come first.",
      oldest: (time) => `Earliest submitted ${time}`,
      submitted: (time) => `Submitted ${time}`,
      empty: "No tutor profiles are waiting for review.",
    },
    fees: {
      title: "Fees to collect",
      about: "Both sides agreed to start, but the fee is not recorded yet.",
      sum: (amount) => `${amount} in total`,
      pair: (learner, tutor) => `${learner} and ${tutor}`,
      agreed: (time) => `Both sides agreed ${time}`,
      empty: "No connection is waiting for its fee.",
    },
    classes: {
      title: "Classes to check",
      about:
        "The learner missed 2 lessons in a row, or attendance is not marked.",
      open: (count) =>
        `Out of ${count} open ${count === 1 ? "class" : "classes"}`,
      viewAll: "Go to Classes",
      empty: "All open classes are on track.",
    },
  },
  shortage: {
    title: "Short of tutors",
    about: "Goals with more requests than tutors taking learners.",
    row: (requests, tutors) =>
      `${requests} ${requests === 1 ? "request" : "requests"}, ${tutors} ${tutors === 1 ? "tutor" : "tutors"}`,
    empty: "Every goal has enough tutors for its open requests.",
    report: "View reports",
  },
};

export const overview = { vi, en };
