// Adapted from project-management-system shared DropdownMenu; no preview/auth dependencies.
"use client";
import Link from "next/link";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import styles from "./admin.module.css";

export type DropdownItem = {
  label: string;
  href?: string;
  /** Opens `href` in a new tab; the text tells screen readers so. */
  newTabHint?: string;
  onSelect?: () => void;
  icon?: ComponentType<{ size?: number }>;
  tone?: "danger";
};

const VIEWPORT_MARGIN = 12;

export function DropdownMenu({
  label,
  triggerLabel,
  triggerClassName,
  trigger,
  header,
  groups,
  align = "end",
  className = "",
}: {
  label: string;
  triggerLabel: string;
  triggerClassName: string;
  trigger: ReactNode;
  header?: ReactNode;
  groups: DropdownItem[][];
  /** Which edge of the trigger the menu lines up with. */
  align?: "start" | "end";
  className?: string;
}) {
  const menuId = `${useId()}-menu`;
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const openedByPointer = useRef(false);
  const [open, setOpen] = useState(false);

  function position() {
    const trigger = triggerRef.current;
    const menu = menuRef.current;
    if (!trigger || !menu) return;
    const rect = trigger.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = menu;
    const below = rect.bottom + 6;
    const top =
      below + height > window.innerHeight - VIEWPORT_MARGIN
        ? Math.max(VIEWPORT_MARGIN, rect.top - height - 6)
        : below;
    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(
        align === "start" ? rect.left : rect.right - width,
        window.innerWidth - width - VIEWPORT_MARGIN,
      ),
    );
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
  }

  useEffect(() => {
    if (!open) return;
    const close = () => menuRef.current?.hidePopover();
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  function items() {
    return Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [],
    );
  }

  function close() {
    menuRef.current?.hidePopover();
    triggerRef.current?.focus();
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const focusAt = (next: number) =>
      list[(next + list.length) % list.length]?.focus();
    switch (event.key) {
      case "ArrowDown":
        focusAt(index + 1);
        break;
      case "ArrowUp":
        focusAt(index < 0 ? list.length - 1 : index - 1);
        break;
      case "Home":
        focusAt(0);
        break;
      case "End":
        focusAt(list.length - 1);
        break;
      case "Escape":
      case "Tab":
        close();
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        popoverTarget={menuId}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={triggerLabel}
        onPointerDown={() => {
          openedByPointer.current = true;
        }}
        onKeyDown={() => {
          openedByPointer.current = false;
        }}
      >
        {trigger}
      </button>
      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="menu"
        aria-label={label}
        tabIndex={-1}
        className={`${styles.dropdownPanel} ${className}`}
        onKeyDown={onMenuKeyDown}
        onBeforeToggle={(event) => {
          if (event.newState === "open") position();
        }}
        onToggle={(event) => {
          const isOpen = event.newState === "open";
          setOpen(isOpen);
          if (!isOpen) return;
          position();
          if (openedByPointer.current) menuRef.current?.focus();
          else items()[0]?.focus();
          openedByPointer.current = false;
        }}
      >
        {header}
        {groups.map((group, groupIndex) => (
          <div key={groupIndex} role="group" className={styles.dropdownGroup}>
            {group.map(
              ({
                label: itemLabel,
                href,
                newTabHint,
                onSelect,
                icon: Icon,
                tone,
              }) => {
                const content = (
                  <>
                    {Icon && (
                      <span className={styles.dropdownIcon} aria-hidden="true">
                        <Icon size={19} />
                      </span>
                    )}
                    <span>
                      {itemLabel}
                      {newTabHint && (
                        <span className={styles.srOnly}> {newTabHint}</span>
                      )}
                    </span>
                  </>
                );
                const itemClass = `${styles.dropdownItem} ${tone === "danger" ? styles.dropdownDanger : ""}`;
                if (href && newTabHint)
                  return (
                    <a
                      key={itemLabel}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      role="menuitem"
                      tabIndex={-1}
                      className={itemClass}
                      onClick={close}
                    >
                      {content}
                    </a>
                  );
                return href ? (
                  <Link
                    key={itemLabel}
                    href={href}
                    role="menuitem"
                    tabIndex={-1}
                    className={itemClass}
                    onClick={() => menuRef.current?.hidePopover()}
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    key={itemLabel}
                    type="button"
                    role="menuitem"
                    tabIndex={-1}
                    aria-disabled={!onSelect || undefined}
                    onClick={() => {
                      if (!onSelect) return;
                      close();
                      onSelect();
                    }}
                    className={itemClass}
                  >
                    {content}
                  </button>
                );
              },
            )}
          </div>
        ))}
      </div>
    </>
  );
}
