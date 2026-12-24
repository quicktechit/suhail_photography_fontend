import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { COPY } from "../data";
import { useAppDispatch, useLang, useViewport } from "../store";
import { openBooking } from "../store/uiSlice";
import { C, FONT, gutter } from "../theme";
import { Hoverable } from "./ui";

const SOCIALS = [
  ["Instagram", "https://www.instagram.com/bysuhailqa/"],
  ["Snapchat", "https://www.snapchat.com/@bysuhailqa"],
  ["Whatsapp", "https://wa.me/97466555087"],
  ["TikTok", "https://www.tiktok.com/@bysuhailqa?_r=1&_t=ZS-9CIjM2KljjI"],
];
const hover = { color: C.brassDeep };
const external = { target: "_blank", rel: "noopener noreferrer" };

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h4 style={{ fontFamily: FONT.display, fontSize: "1.2rem", color: C.brassDeep, marginBottom: 12 }}>{title}</h4>
      <nav style={{ display: "flex", flexDirection: "column", gap: 9, fontSize: "0.9rem", color: C.ink }}>
        {children}
      </nav>
    </div>
  );
}

export default function Footer() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const viewport = useViewport();
  const { mobile, tablet } = viewport;
  const t = COPY[lang];
  const links = [
    ["/", lang === "ar" ? "الرئيسية" : "Home"],
    ["/galleries", t.nav.eventPhotos],
    ["/face-search", t.nav.faceSearch],
    ["/packages", t.nav.packages],
  ];

  return (
    <footer
      style={{
        background: "#f2ece0",
        color: C.ink,
        padding: `62px ${gutter(viewport)} 34px`,
        borderTop: "2px solid rgba(212, 166, 80, 0.45)",
      }}
    >
      <div
        style={{
          display: "grid",
          gridTemplateColumns: tablet ? "1fr 1fr" : "1.4fr 1fr 1fr",
          gap: tablet ? "28px 20px" : 36,
          paddingBottom: 34,
          borderBottom: "1px solid rgba(30, 25, 21, 0.12)",
        }}
      >
        <div style={{ gridColumn: tablet ? "1 / -1" : undefined }}>
          <Link
            to="/"
            aria-label={t.brandFull}
            style={{ display: "inline-flex", alignItems: "center", gap: mobile ? 8 : 10, whiteSpace: "nowrap" }}
          >
            <img
              src="./logo-dark.png"
              alt={t.brandFull}
              style={{ height: mobile ? 74 : 86, width: "auto", objectFit: "contain" }}
            />
          </Link>
          <p style={{ marginTop: 14, maxWidth: 320, fontSize: "0.92rem", color: C.inkMuted }}>{t.footer.statement}</p>
        </div>

        <Column title={lang === "ar" ? "استكشف" : "Explore"}>
          {links.map(([to, label]) => (
            <Hoverable key={to} as={Link} to={to} hoverStyle={hover}>
              {label}
            </Hoverable>
          ))}
        </Column>

        <Column title={lang === "ar" ? "تواصل معنا" : "Connect"}>
          <Hoverable
            as="button"
            type="button"
            style={{ textAlign: "start" }}
            hoverStyle={hover}
            onClick={() => dispatch(openBooking())}
          >
            {t.footer.contact}
          </Hoverable>
          {SOCIALS.map(([label, href]) => (
            <Hoverable key={label} as="a" href={href} {...external} hoverStyle={hover}>
              {label}
            </Hoverable>
          ))}
          <span style={{ opacity: 0.65 }}>Doha, Qatar · 25.2854° N</span>
        </Column>
      </div>

      <div
        style={{
          paddingTop: 22,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 12,
          fontSize: "0.82rem",
          color: C.inkMuted,
        }}
      >
        <span>
          © {new Date().getFullYear()} {t.footer.rights}
        </span>
        <span dir="ltr">
          Design and developed by{" "}
          <a href="https://quicktech-ltd.com/" {...external} style={{ textDecoration: "underline" }}>
            Quicktech IT
          </a>
        </span>
      </div>
    </footer>
  );
}
