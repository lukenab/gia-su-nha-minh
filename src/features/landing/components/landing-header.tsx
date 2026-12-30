"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { LEARNER_REQUEST_HREF, navLinks } from "@/features/landing/content";
import { useFreshPrefetch } from "@/features/landing/use-fresh-prefetch";
import { LOGIN_HREF } from "@/shared/config/site";

import { BrandLogo } from "./brand-logo";
import { Close, Menu } from "./icons";
import styles from "./landing.module.css";

/**
 * The sign-in and request pages are built on the server for each visit, so
 * they load ahead (`prefetch`) and open as soon as the link is clicked.
 */
export function LandingHeader() {
  const [open, setOpen] = useState(false);
  const prefetch = useFreshPrefetch();
  const menuId = useId();
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={styles.header}>
      <div className={`${styles.shell} ${styles.headerInner}`}>
        <BrandLogo />
        <nav className={styles.navLinks} aria-label="Điều hướng trang chủ">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
        <div className={styles.navActions}>
          <Link className={styles.login} href={LOGIN_HREF} prefetch={prefetch}>
            Đăng nhập
          </Link>
          <Link
            className={`${styles.button} ${styles.buttonSmall}`}
            href={LEARNER_REQUEST_HREF}
            prefetch={prefetch}
          >
            Tìm gia sư
          </Link>
          <button
            ref={toggle}
            type="button"
            className={styles.menuToggle}
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? "Đóng menu" : "Mở menu"}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <Close /> : <Menu />}
          </button>
        </div>
      </div>
      <nav
        id={menuId}
        className={styles.mobileNav}
        hidden={!open}
        aria-label="Điều hướng trên điện thoại"
      >
        {[...navLinks, { href: LOGIN_HREF, label: "Đăng nhập" }].map((link) => (
          <Link
            key={link.href}
            href={link.href}
            prefetch={link.href === LOGIN_HREF ? prefetch : null}
            onClick={() => setOpen(false)}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
