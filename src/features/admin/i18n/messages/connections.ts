/*
 * Text of the connection pages: the list and one connection. English must
 * have exactly the shape of Vietnamese, so a key missing in either is a type
 * error.
 */
const vi = {
  description:
    "Các gia sư đã được đề xuất hoặc giới thiệu cho từng yêu cầu. Để thêm kết nối, mở một yêu cầu đã liên hệ và chọn gia sư.",
  loadListError:
    "Không thể tải danh sách kết nối. Vui lòng kiểm tra kết nối mạng và tải lại trang.",
  loadError: "Không thể tải kết nối. Vui lòng thử lại sau.",
  noun: { one: "kết nối", many: "kết nối" },
  views: {
    all: "Tất cả",
    introduce: "Cần giới thiệu",
    waiting: "Chờ hai bên xác nhận",
    due: "Chờ thu phí",
    paid: "Đã thu phí",
    ended: "Không tiếp tục",
  },
  filter: {
    status: "Trạng thái",
    anyStatus: "Mọi trạng thái",
    payment: "Phí kết nối",
    anyPayment: "Mọi tình trạng phí",
    confirmed: "Xác nhận hai bên",
    anyConfirmed: "Mọi tình trạng xác nhận",
    bothConfirmed: "Cả hai bên đã đồng ý",
  },
  columns: {
    learner: "Người học",
    tutor: "Gia sư",
    goal: "Mục tiêu học",
    status: "Trạng thái",
    agreement: "Xác nhận hai bên",
    payment: "Phí kết nối",
    updated: "Cập nhật",
    updatedBy: "Người cập nhật",
    recorded: "Ngày ghi nhận",
  },
  selectAll: "Chọn tất cả kết nối trên trang này",
  pair: (learner: string, tutor: string) => `${learner} và ${tutor}`,
  empty: {
    filteredTitle: "Không có kết nối phù hợp",
    filteredBody: "Thử từ khóa, nhóm hoặc bộ lọc khác.",
    title: "Chưa có kết nối nào",
    body: "Mở một yêu cầu đã liên hệ và chọn “Chọn gia sư” để ghi nhận gia sư được đề xuất.",
  },
  agreed: (count: number) => `${count}/2 đã đồng ý`,
  payment: { NOT_DUE: "Chưa phát sinh", UNPAID: "Chờ thu", PAID: "Đã thu" },
  method: { transfer: "Chuyển khoản", cash: "Tiền mặt" },
  saved: "Đã lưu thay đổi.",
  agreement: {
    learner: "Người học",
    tutor: "Gia sư",
    on: (date: string) => `Đồng ý ngày ${date}`,
    none: "Chưa xác nhận",
    record: "Ghi nhận đồng ý",
    introduceFirst: "Chỉ ghi nhận được sau khi đã giới thiệu gia sư.",
    help: "Ghi nhận riêng từng bên, chỉ sau khi bên đó đã đồng ý bắt đầu học.",
    side: "Bên đã đồng ý",
    note: "Nội dung xác nhận và kênh liên hệ",
  },
  fee: {
    title: "Phí kết nối",
    received: (time: string) => `Đã nhận lúc ${time}`,
    due: "Cần thu: hai bên đã đồng ý.",
    notDue: "Chỉ phát sinh sau khi hai bên đồng ý bắt đầu học.",
    receive: "Ghi nhận đã thu",
    reverse: "Hủy ghi nhận thu phí",
    receiveHelp: (amount: string) => `Ghi nhận ${amount} đã nhận từ người học.`,
    reverseHelp:
      "Chỉ dùng khi ghi nhận nhầm. Thao tác này không hoàn tiền cho ai.",
    method: "Phương thức",
    time: "Thời điểm nhận",
    reference: "Mã giao dịch hoặc nội dung chuyển khoản",
    note: "Ghi chú đối soát",
    reason: "Lý do hủy ghi nhận",
  },
  detail: {
    progress: "Tiến độ kết nối",
    tabsLabel: "Nội dung kết nối",
    tabs: { info: "Thông tin", activity: "Hoạt động" },
    compare: {
      title: "Đối chiếu nhu cầu",
      criterion: "Tiêu chí",
      result: "Kết quả",
    },
    codes: "Mã tham chiếu",
    declined: "Không tiếp tục. Mở lại nếu muốn dùng kết nối này.",
    help: {
      introduced:
        "Ghi nhận sau khi nhóm đã giới thiệu gia sư cho người học. Hệ thống không gửi tin nhắn hay email cho ai.",
      started: "Ghi nhận người học và gia sư đã bắt đầu học.",
      declined:
        "Vui lòng nêu lý do không tiếp tục. Các xác nhận đồng ý đã ghi nhận sẽ bị xóa.",
    },
    people: {
      title: "Người học và gia sư",
      learner: "Người học",
      tutor: "Gia sư",
      openRequest: "Mở yêu cầu",
      noRequest: "Không tìm thấy yêu cầu gốc.",
      noTutor: "Không tìm thấy hồ sơ gia sư.",
    },
    moveRequest: (status: string) => `Có thể chuyển yêu cầu sang “${status}”.`,
    tutorChanged: (status: string) =>
      `Hồ sơ gia sư đang ở trạng thái “${status}” nên không thể giới thiệu.`,
  },
  activity: {
    recorded: "Ghi nhận kết nối",
    learnerAgreed: "Người học đã đồng ý",
    tutorAgreed: "Gia sư đã đồng ý",
    bothAgreed: "Đã ghi nhận đồng ý của cả hai bên.",
    received: (amount: string) => `Đã thu phí ${amount}`,
    reversed: (amount: string) => `Đã hủy ghi nhận thu phí ${amount}`,
  },
};

const en: typeof vi = {
  description:
    "Tutors reviewed or introduced for each request. To add one, open a contacted learner request and choose a tutor.",
  loadListError:
    "Could not load the connections. Check the connection and reload the page.",
  loadError: "Could not load the connection. Please try again later.",
  noun: { one: "connection", many: "connections" },
  views: {
    all: "All",
    introduce: "To introduce",
    waiting: "Awaiting agreement",
    due: "Fee due",
    paid: "Fee paid",
    ended: "Ended",
  },
  filter: {
    status: "Status",
    anyStatus: "Any status",
    payment: "Connection fee",
    anyPayment: "Any fee status",
    confirmed: "Agreement",
    anyConfirmed: "Any agreement",
    bothConfirmed: "Both sides agreed",
  },
  columns: {
    learner: "Learner",
    tutor: "Tutor",
    goal: "Goal",
    status: "Status",
    agreement: "Agreement",
    payment: "Connection fee",
    updated: "Updated",
    updatedBy: "Updated by",
    recorded: "Recorded",
  },
  selectAll: "Select every connection on this page",
  pair: (learner, tutor) => `${learner} and ${tutor}`,
  empty: {
    filteredTitle: "No matching connections",
    filteredBody: "Try another search term, tab or filter.",
    title: "No connections yet",
    body: "Open a contacted request and select “Choose a tutor” to record the tutors you propose.",
  },
  agreed: (count) => `${count}/2 agreed`,
  payment: { NOT_DUE: "Not due", UNPAID: "Due", PAID: "Paid" },
  method: { transfer: "Bank transfer", cash: "Cash" },
  saved: "Changes saved.",
  agreement: {
    learner: "Learner",
    tutor: "Tutor",
    on: (date) => `Agreed ${date}`,
    none: "Not confirmed",
    record: "Record agreement",
    introduceFirst: "Agreements can be recorded once the tutor is introduced.",
    help: "Record each side separately, only after they have agreed to start lessons.",
    side: "Side that agreed",
    note: "What was confirmed, and through which channel",
  },
  fee: {
    title: "Connection fee",
    received: (time) => `Received ${time}`,
    due: "Due now: both sides have agreed.",
    notDue: "Due only after both sides agree to start.",
    receive: "Record payment",
    reverse: "Reverse payment",
    receiveHelp: (amount) => `Record the ${amount} received from the learner.`,
    reverseHelp:
      "Use this only when the payment was recorded by mistake. It does not refund anyone.",
    method: "Method",
    time: "Time received",
    reference: "Transaction reference or description",
    note: "Reconciliation note",
    reason: "Reason for reversing",
  },
  detail: {
    progress: "Progress of the connection",
    tabsLabel: "Parts of the connection",
    tabs: { info: "Details", activity: "Activity" },
    compare: {
      title: "Needs compared",
      criterion: "Criterion",
      result: "Result",
    },
    codes: "Reference codes",
    declined: "Ended. Reopen it to use this connection again.",
    help: {
      introduced:
        "Record this after the team has introduced the tutor to the learner. The system does not send messages or emails to anyone.",
      started:
        "Record that lessons have started between the learner and tutor.",
      declined:
        "Give the reason the connection is not continuing. Recorded agreements are cleared.",
    },
    people: {
      title: "Learner and tutor",
      learner: "Learner",
      tutor: "Tutor",
      openRequest: "Open request",
      noRequest: "The original request was not found.",
      noTutor: "The tutor profile was not found.",
    },
    moveRequest: (status) => `You can move the request to “${status}”.`,
    tutorChanged: (status) =>
      `The tutor profile is now “${status}” and can no longer be introduced.`,
  },
  activity: {
    recorded: "Connection recorded",
    learnerAgreed: "Learner agreed",
    tutorAgreed: "Tutor agreed",
    bothAgreed: "Both sides' agreement recorded.",
    received: (amount) => `Received ${amount}`,
    reversed: (amount) => `Payment reversed (${amount})`,
  },
};

export const connections = { vi, en };
