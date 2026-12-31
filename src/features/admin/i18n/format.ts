/*
 * Values in the admin language: option and status labels, money, the contact
 * deadline. Pages that are not translated yet use "en".
 */
import type { AdminLocale } from "./locale.ts";

import * as optionsVi from "../../../shared/lib/options.ts";
import {
  describeSla,
  formatDuration,
  statusLabels,
  statusLabelsVi,
  type ResponseSla,
} from "../../../shared/lib/workflow.ts";
import * as optionsEn from "../labels.ts";

/** Labels of the public form options, by list name. */
export function optionLabels(locale: AdminLocale) {
  const from = locale === "vi" ? optionsVi : optionsEn;
  return {
    goal: from.goalLabels,
    level: from.levelLabels,
    format: from.formatLabels,
    start: from.startLabels,
    concern: from.concernLabels,
    channel: from.channelLabels,
    slot: from.slotLabels,
    teachingArea: from.teachingAreaLabels,
    experience: from.experienceLabels,
    tutorLevel: from.tutorLevelLabels,
    education: from.educationLabels,
    certificate: from.certificateLabels,
  };
}

export function statusLabelSet(locale: AdminLocale) {
  return locale === "vi" ? statusLabelsVi : statusLabels;
}

/** "150.000đ" / "150,000 VND"; null when there is no amount. */
export function moneyText(
  value: number | null | undefined,
  locale: AdminLocale,
) {
  if (value == null) return null;
  return locale === "vi"
    ? `${value.toLocaleString("vi-VN")}đ`
    : `${value.toLocaleString("en-US")} VND`;
}

/** "35 ngày" / "35d"; under a day "3 giờ 20 phút" / "3h 20m". */
export function durationText(ms: number, locale: AdminLocale) {
  const text = formatDuration(ms);
  if (locale === "en") return text;
  return text.replace("d", " ngày").replace("h", " giờ").replace("m", " phút");
}

export function slaText(sla: ResponseSla, locale: AdminLocale) {
  if (locale === "en") return describeSla(sla);
  if (sla.kind === "none") return "Chưa ghi nhận liên hệ";
  const time = durationText(sla.ms, locale);
  return {
    waiting: `Còn ${time}`,
    overdue: `Quá hạn ${time}`,
    met: `Đúng hạn (${time})`,
    late: `Trễ hạn (${time})`,
  }[sla.kind];
}
