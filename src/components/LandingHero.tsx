"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";

import { Link } from "@/i18n/routing";
import { demoMonths } from "@/lib/demo";

const ceiling = Math.max(...demoMonths.map((point) => point.balance));
const points = demoMonths.map((entry, index) => ({
  ...entry,
  x: index * 60 + 30, y: 124 - entry.balance / ceiling * 110,
}));
const line = points.map(({ x, y }, index) => index ? `L${x} ${y}` : `M${x} ${y}`).join(" ");

export function LandingHero() {
  const [picked, pick] = useState<number>();
  const index = picked ?? demoMonths.length - 1;
  const t = useTranslations("home");
  const dashboard = useTranslations("dashboard");
  const format = useFormatter();
  const selected = points[index]!;
  const demoHref = `/demo?month=${selected.month}`;
  const money = (amount: number) => format.number(amount, {
    style: "currency", currency: "ILS", maximumFractionDigits: 0,
  });
  const date = (month: string, style: "short" | "long" = "long", year = true) => format.dateTime(new Date(month + "-01"), {
    month: style, year: year ? "numeric" : undefined, timeZone: "UTC",
  });

  const summary = [
    date(selected.month),
    `${dashboard("balance")} ${money(selected.balance)}`,
    ...(["income", "expense", "net"] as const).map((key) => `${t(key)} ${money(selected[key])}`),
  ].join(", ");

  return (
    <section className="sf-landing-hero" aria-labelledby="home-title">
      <div className="sf-landing-copy">
        <p className="sf-landing-eyebrow"><i aria-hidden="true" />{t("audience")}</p>
        <h1 id="home-title">{t("headline")} <em>{t("headlineAccent")}</em></h1>
        <p>{t("subtitle")}</p>
        <div className="sf-actions">
          <Link href={demoHref} className="sf-button sf-button--lime">{t("demo")} <span className="sf-arrow" aria-hidden="true">→</span></Link>
          <Link href="/login" className="sf-button sf-button--on-dark">{t("cta")}</Link>
        </div>
      </div>
      <figure className="sf-landing-figure">
        <figcaption>
          <span>{t("preview")}</span>
          <Link href={demoHref} aria-label={t("openMonth", { month: date(selected.month) })}>
            {date(selected.month)} <span className="sf-arrow" aria-hidden="true">↗</span>
          </Link>
        </figcaption>
        {/* Empty until a month is picked, so screen readers do not read the sample figures on page load. */}
        <p className="sf-sr-only" role="status">{picked !== undefined && summary}</p>
        <div>
          <div className="sf-landing-balance">
            <span>{dashboard("balance")}</span>
            <strong><bdi>{money(selected.balance)}</bdi></strong>
          </div>
          <dl className="sf-landing-fig-values">
            {(["income", "expense", "net"] as const).map((key) =>
              <div key={key}>
                <dt>{t(key)}</dt>
                <dd><bdi>{money(selected[key])}</bdi></dd>
              </div>
            )}
          </dl>
        </div>
        <div className="sf-preview-plot" role="group" aria-label={t("pickMonth")}>
          <svg viewBox="0 0 360 124" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="balance-fill" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#6b55de" stopOpacity=".34" />
                <stop offset="1" stopColor="#6b55de" stopOpacity=".02" />
              </linearGradient>
            </defs>
            <path d={`${line} V124 H30 Z`} fill="url(#balance-fill)" />
            <path className="sf-preview-line" d={line} pathLength="1" fill="none" stroke="#5845cf"
              strokeWidth="3.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            <path stroke="#5845cf" strokeDasharray="4 3" d={`M${selected.x} ${selected.y} V124`} />
          </svg>
          {points.map(({ month, y }, i) =>
            <button type="button" key={month} onClick={() => pick(i)}
              aria-pressed={index === i} aria-label={date(month, "short")}>
              <i style={{ top: `${y / 124 * 100}%` }} aria-hidden="true" />
              <span>{date(month, "short", false)}</span>
            </button>
          )}
        </div>
      </figure>
    </section>
  );
}
