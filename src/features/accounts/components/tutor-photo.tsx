"use client";

import Image from "next/image";

import { UserIcon } from "@/features/admin/components/icons";
import { useT } from "@/features/admin/i18n/client";

import styles from "./tutor.module.css";

/** The signed-in tutor's own photo, or an icon until there is one. */
export function Photo({
  portal,
  photoVersion,
  src,
}: {
  portal: { name: string; hasPhoto: boolean };
  /** Counts the photos saved on this page, so the newest one is loaded. */
  photoVersion: number;
  /** A photo that was chosen but not saved yet. */
  src?: string;
}) {
  const t = useT().teaching.profile;
  if (!src && !portal.hasPhoto && !photoVersion)
    return (
      <span className={styles.photo}>
        <UserIcon size={38} />
      </span>
    );
  return (
    <Image
      // Only the signed-in tutor may read it, so it is not optimised.
      unoptimized
      className={styles.photo}
      src={src ?? `/api/account/tutor/photo?v=${photoVersion}`}
      alt={t.photo(portal.name)}
      width={76}
      height={76}
    />
  );
}
