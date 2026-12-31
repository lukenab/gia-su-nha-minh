"use client";

import { ErrorNotice } from "@/features/admin/components/ui";
import { useT } from "@/features/admin/i18n/client";

export default function AccountError() {
  return <ErrorNotice>{useT().teaching.errors.load}</ErrorNotice>;
}
