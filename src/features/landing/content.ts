import { formatLabels, goalLabels, levelLabels } from "@/shared/lib/options";

import {
  LEARNER_REQUEST_HREF,
  PUBLIC_CONNECTION_FEE,
  TUTOR_APPLICATION_HREF,
} from "../../shared/config/site";

export { LEARNER_REQUEST_HREF };

/**
 * Public copy for the home route.
 *
 * Claims must stay consistent with what the team has confirmed publicly:
 * learners send a request without an account and get a reference code; the
 * team replies within 24 hours; tutor identity, certificates and experience
 * are checked before an introduction; the learner pays the connection fee
 * once, after both sides confirm; the official contact channel is Facebook.
 */

const goalHref = (goal: keyof typeof goalLabels) =>
  `${LEARNER_REQUEST_HREF}?goal=${goal}`;

export const requestCta = "Gửi yêu cầu tìm gia sư";
export const facebookCta = "Nhắn tin qua Facebook";

export const navLinks = [
  { href: "/#quy-trinh", label: "Cách hoạt động" },
  { href: "/#cam-ket", label: "Cam kết" },
  { href: "/#danh-cho-ai", label: "Dành cho ai" },
  { href: "/#cau-hoi", label: "Câu hỏi thường gặp" },
] as const;

export const hero = {
  kicker: "Gia sư tiếng Anh 1 kèm 1 tại Cần Thơ",
  title: "Học tiếng Anh",
  titleMarked: "theo nhịp của bạn.",
  lead: "Chia sẻ mục tiêu, lịch học và ngân sách. Gia Sư Nhà Mình xem xét nhu cầu và giới thiệu gia sư phù hợp để bạn chủ động lựa chọn.",
  secondaryCta: "Xem cách hoạt động",
  note: "Không cần tạo tài khoản.",
  goalsLabel: "Bạn muốn học gì?",
  /** Each shortcut opens the request form with the goal preselected. */
  goals: (
    ["communication", "ielts", "toeic", "work", "foundation"] as const
  ).map((key) => ({ label: goalLabels[key], href: goalHref(key) })),
  sheetTitle: "Yêu cầu của bạn",
  /** Sample values with the real labels of the request form. */
  sheetRows: [
    { label: "Mục tiêu", value: goalLabels.communication },
    { label: "Trình độ", value: levelLabels.basic },
    { label: "Thời gian", value: "Tối trong tuần" },
    { label: "Hình thức", value: formatLabels.either },
  ],
};

export const journey = {
  title: "Từ yêu cầu đến buổi học đầu tiên",
  steps: [
    {
      title: "Chia sẻ nhu cầu học tập",
      text: "Điền mục tiêu, trình độ, hình thức, ngân sách và lịch rảnh. Bạn nhận mã yêu cầu ngay sau khi gửi.",
    },
    {
      title: "Nhận giới thiệu gia sư phù hợp",
      text: "Trong vòng 24 giờ, đội ngũ liên hệ để xác nhận nhu cầu, sau đó tìm gia sư phù hợp với bạn.",
    },
    {
      title: "Trao đổi và quyết định",
      text: "Xem thông tin gia sư, trao đổi về cách học và học phí, rồi quyết định có bắt đầu hay không.",
    },
  ],
};

export const commitments = {
  title: "Rõ ràng trước khi bắt đầu",
  items: [
    {
      id: "reply",
      title: "Phản hồi trong 24 giờ",
      text: "Mỗi yêu cầu đều được đội ngũ liên hệ lại để xác nhận.",
    },
    {
      id: "checked",
      title: "Hồ sơ gia sư được kiểm tra",
      text: "Danh tính, chứng chỉ và kinh nghiệm được kiểm tra trước khi giới thiệu.",
    },
    {
      id: "choice",
      title: "Bạn là người quyết định",
      text: "Bạn trao đổi trực tiếp với gia sư trước khi đồng ý học.",
    },
  ],
} as const;

export const audience = {
  title: "Dành cho người học và gia sư",
  groups: [
    {
      title: "Giao tiếp và công việc",
      text: "Dành cho người muốn nói tự tin hơn, chuẩn bị phỏng vấn hoặc dùng tiếng Anh khi đi làm.",
      cta: "Tìm gia sư giao tiếp",
      href: goalHref("communication"),
    },
    {
      title: "Luyện thi IELTS và TOEIC",
      text: "Dành cho người có mục tiêu điểm số và cần lộ trình theo đúng trình độ, thời gian còn lại.",
      cta: "Tìm gia sư luyện thi",
      href: goalHref("ielts"),
    },
    {
      title: "Trở thành gia sư",
      text: "Dành cho người dạy tiếng Anh muốn nhận người học phù hợp với chuyên môn và lịch dạy. Gia sư không phải trả phí kết nối.",
      cta: "Đăng ký làm gia sư",
      href: TUTOR_APPLICATION_HREF,
    },
  ],
};

export const faq = {
  title: "Câu hỏi thường gặp",
  intro: "Bạn cần hỏi thêm? Nhắn tin cho Gia Sư Nhà Mình qua Facebook.",
  items: [
    {
      question: "Chi phí sử dụng dịch vụ là bao nhiêu?",
      answer: `Người học trả phí kết nối ${PUBLIC_CONNECTION_FEE} một lần, sau khi cả hai bên xác nhận sẽ học. Học phí do bạn và gia sư thống nhất trực tiếp.`,
    },
    {
      question: "Tôi có thể học trực tuyến hoặc trực tiếp không?",
      answer:
        "Có. Bạn có thể chọn học trực tuyến, học trực tiếp tại Cần Thơ hoặc cả hai hình thức.",
    },
    {
      question: "Hồ sơ gia sư được kiểm tra như thế nào?",
      answer:
        "Trước khi giới thiệu, chúng tôi kiểm tra danh tính, chứng chỉ liên quan và kinh nghiệm do gia sư cung cấp. Bạn vẫn nên trao đổi trực tiếp để đánh giá mức độ phù hợp.",
    },
    {
      question: "Gửi yêu cầu có chắc chắn tìm được gia sư không?",
      answer:
        "Chúng tôi không bảo đảm luôn có gia sư đáp ứng mọi tiêu chí. Yêu cầu càng rõ ràng thì việc tìm gia sư phù hợp càng thuận lợi.",
    },
    {
      question: "Thông tin của tôi được sử dụng như thế nào?",
      answer:
        "Thông tin chỉ được dùng để liên hệ, xác nhận nhu cầu và hỗ trợ kết nối gia sư cho yêu cầu của bạn.",
    },
    {
      question: "Tôi muốn trở thành gia sư thì cần làm gì?",
      answer:
        "Bạn điền hồ sơ gồm chuyên môn, kinh nghiệm, chứng chỉ và lịch dạy. Đội ngũ liên hệ trong vòng 24 giờ để kiểm tra hồ sơ.",
    },
  ],
};

export const finalCta = {
  title: "Bắt đầu với",
  titleMarked: "một yêu cầu ngắn",
  text: "Cho chúng tôi biết bạn muốn học gì. Đội ngũ sẽ liên hệ trong vòng 24 giờ.",
};

export const footer = {
  about: "Kết nối người học với gia sư tiếng Anh 1 kèm 1 tại Cần Thơ.",
};
