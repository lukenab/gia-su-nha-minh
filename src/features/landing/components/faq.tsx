import { facebookCta, faq } from "@/features/landing/content";

import { FacebookLink } from "./facebook-link";
import { ArrowRight, ChevronDown } from "./icons";
import styles from "./landing.module.css";

/** Native <details> accordion: works without JavaScript and with keyboards. */
export function Faq() {
  return (
    <section
      id="cau-hoi"
      className={styles.section}
      aria-labelledby="faq-title"
    >
      <div className={`${styles.shell} ${styles.faqLayout}`}>
        <div className={styles.faqIntro}>
          <h2 id="faq-title">{faq.title}</h2>
          <p>{faq.intro}</p>
          <FacebookLink className={styles.link}>
            {facebookCta} <ArrowRight />
          </FacebookLink>
        </div>
        <div className={`${styles.sheet} ${styles.faqSheet}`}>
          {faq.items.map((item, index) => (
            <details
              key={item.question}
              className={styles.faqItem}
              open={index === 0}
            >
              <summary>
                {item.question}
                <ChevronDown />
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
