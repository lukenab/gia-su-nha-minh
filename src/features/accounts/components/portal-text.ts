import type { optionLabels } from "@/features/admin/i18n/format";

import { labelOf } from "@/shared/lib/options";

type Labels = ReturnType<typeof optionLabels>;

export const slotsText = (slots: string[], labels: Labels) =>
  slots.map((slot) => labelOf(labels.slot, slot)).join(", ");

/** "Other content" is replaced by what the tutor typed for it. */
export const areasText = (
  teaching: { areas: string[]; otherArea: string },
  labels: Labels,
) =>
  teaching.areas
    .map((area) =>
      area === "other" && teaching.otherArea
        ? teaching.otherArea
        : labelOf(labels.teachingArea, area),
    )
    .join(", ");
