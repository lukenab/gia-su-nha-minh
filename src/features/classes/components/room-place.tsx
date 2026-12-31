"use client";

import { useT } from "@/features/admin/i18n/client";

import type { Room } from "../room";

import { isWebLink } from "../validation";
import styles from "./room.module.css";

/** "Online", or where they meet. */
export function usePlace(room: Room) {
  const t = useT().teaching.room;
  if (room.format === "online") return t.online;
  return room.place ? t.at(room.place) : t.inPerson;
}

/** Opens the online room, when there is a link to it. */
export function EnterRoom({
  room,
  small = false,
}: {
  room: Room;
  /** Beside the heading of a panel. */
  small?: boolean;
}) {
  const { home, account } = useT().teaching;
  if (!room.open || room.format !== "online" || !isWebLink(room.place))
    return null;
  return (
    <a
      className={`${styles.button} ${small ? styles.small : styles.primary}`}
      href={room.place}
      target="_blank"
      rel="noopener noreferrer"
    >
      {home.room}
      <span className={styles.hidden}> {account.newTab}</span>
    </a>
  );
}
