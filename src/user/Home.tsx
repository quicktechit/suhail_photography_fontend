import { Link } from "react-router-dom";
import { ArrowIcon, CalendarIcon, DownloadIcon, FaceIcon, ShieldIcon } from "../components/icons";
import { Button, Hoverable, Kicker, Reveal, titleStyle } from "../components/ui";
import { getWhatsAppUrl, type Lang } from "../data";
import { useSectionProgress } from "../hooks";
import { useAppDispatch, useAppSelector, useLang, useViewport } from "../store";
import { openBooking } from "../store/uiSlice";
import { C, EASE, FONT, cover, gutter, responsiveColumns, type Style } from "../theme";

const HOME_COPY = {
  en: {
    delivery: {
      kicker: "Suhail AI Photo Finder",
      title: "Your portraits, found in seconds.",
      body: "Skip scrolling through thousands of event pictures. Upload a quick selfie and let Suhail gather every moment you appeared in — privately on your device.",
      steps: ["Select the event", "Upload a selfie", "Download in full HD"],
      cta: "Find my photos now",
      privacy: "100% private — your selfie stays on your device and is never stored.",
    },
    albums: {
      kicker: "Featured Albums",
      title: "Recent celebrations across Doha.",
      body: "Explore curated wedding stories captured across Qatar’s finest halls. Click any album to browse its gallery.",
      photosLabel: "curated frames",
      openLabel: "Open album",
      viewAll: "View all albums",
    },
    packages: {
      kicker: "Wedding Collections",
      title: "Tailored packages for your celebration.",
      body: "Transparent QAR coverage crafted for intimate gatherings, grand ballrooms, and full royal wedding days.",
      cta: "Reserve package",
      viewAll: "Full packages page",
    },
    finale: {
      kicker: "Begin With Suhail",
      title: "Crafted for nights\nworth remembering.",
      body: "Share your celebration date and venue in Doha, and our studio coordinator will tailor a bespoke coverage plan.",
      book: "Reserve your date",
      whatsapp: "Send an inquiry",
    },
  },
  ar: {
    delivery: {
      kicker: "البحث الذكي من سهيل",
      title: "صورك في المناسبة، بين يديك في ثوانٍ.",
      body: "دون البحث بين آلاف اللقطات. ارفع صورة سيلفي سريعة ليجمع لك سهيل كل اللحظات التي ظهرت فيها بخصوصية تامة.",
      steps: ["اختر المناسبة", "ارفع سيلفي سريع", "نزّل صورك بدقة عالية"],
      cta: "ابحث عن صورك الآن",
      privacy: "خصوصية 100% — تبقى صورتك على جهازك ولا يتم حفظها أو رفعها.",
    },
    albums: {
      kicker: "ألبومات مختارة",
      title: "احتفالات وثّقناها في الدوحة.",
      body: "تصفّح قصص زفاف حقيقية من أرقى قاعات قطر. اضغط على أي ألبوم لاستعراض جميع لقطاته.",
      photosLabel: "لقطة مختارة",
      openLabel: "استعراض الألبوم",
      viewAll: "جميع الألبومات",
    },
    packages: {
      kicker: "باقات التصوير",
      title: "باقات مصممة لليلتكم.",
      body: "خيارات واضحة بالريال القطري للتغطية الفوتوغرافية والسينمائية وبوابة الذكاء الاصطناعي للضيوف.",
      cta: "احجز هذه الباقة",
      viewAll: "صفحة الباقات الكاملة",
    },
    finale: {
      kicker: "ابدأ رحلتك مع سهيل",
      title: "صُممت لليالٍ\nتستحق أن تُخلّد.",
      body: "شاركنا تاريخ مناسبتك واسم القاعة في الدوحة، وسنجهّز لك عرض تغطية مخصص يليق بتطلعاتك.",
      book: "احجز موعد مناسبتك",
      whatsapp: "تواصل معنا مباشرة",
    },
  },
} satisfies Record<Lang, unknown>;

const useHome = () => {
  const lang = useLang();
  const viewport = useViewport();
  return { lang, rtl: lang === "ar", viewport, t: HOME_COPY[lang] };
};

/** Decorative gold line that draws itself as the section scrolls into view. */
function ScrollThread({ d, style }: { d: string; style?: Style }) {
  const { small } = useViewport();
  if (small) return null;
  const line: Style = {
    fill: "none",
    vectorEffect: "non-scaling-stroke",
    strokeLinecap: "round",
    stroke: C.brass,
  };
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        zIndex: -1,
        pointerEvents: "none",
        overflow: "visible",
        clipPath: "inset(0 0 calc((1 - var(--pfn-p, 0)) * 100%) 0)",
        ...style,
      }}
    >
      <path d={d} style={{ ...line, strokeWidth: 14, opacity: 0.18 }} />
      <path d={d} style={{ ...line, strokeWidth: 3 }} />
    </svg>
  );
}

function Hero() {
  const { rtl, viewport } = useHome();
  const { mobile, small } = viewport;
  return (
    <section
      id="hero"
      aria-label="Banner"
      style={{
        position: "relative",
        width: "100%",
        minHeight: small ? "76svh" : "82svh",
        overflow: "hidden",
        isolation: "isolate",
        display: "flex",
        flexDirection: mobile ? "column" : "row",
        alignItems: "center",
        justifyContent: "center",
        background: "#f5efe4",
        color: C.paper,
      }}
    >
      <span
        data-deco
        style={{
          position: "absolute",
          inset: "0 0 auto 0",
          height: 160,
          zIndex: 1,
          background: "linear-gradient(180deg, rgba(17, 15, 13, 0.55) 0%, transparent 100%)",
          pointerEvents: "none",
        }}
      />
      <div
        style={{
          position: "relative",
          zIndex: 2,
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: small ? 20 : 24,
          padding: small ? "112px 24px 64px" : "120px 24px 72px",
          textAlign: "center",
          color: "#1f3338",
        }}
      >
        <img
          src="./logo-dark.png"
          alt="Suhail Photography — سهيل لخدمات التصوير"
          loading="eager"
          decoding="async"
          style={{
            width: small ? "clamp(135px, 38vw, 175px)" : "clamp(160px, 18vw, 220px)",
            height: "auto",
            objectFit: "contain",
          }}
        />
        <Button as={Link} to="/galleries" variant="gold">
          {rtl ? "ابحث عن صورك" : "Find My Photo"}
          <ArrowIcon size={17} stroke={2} flip={rtl} />
        </Button>
      </div>

      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          bottom: 0,
          width: small ? "clamp(140px, 42vw, 200px)" : "clamp(180px, 18vw, 320px)",
          pointerEvents: "none",
          zIndex: 1,
        }}
      >
        <svg viewBox="0 0 200 260" fill="none" style={{ display: "block", width: "100%", height: "auto" }}>
          <path d="M0 0 C22 108 82 142 200 155 C82 168 22 202 0 260 Z" fill="#d9cbb0" opacity="0.55" />
          <rect x="18" y="138" width="28" height="28" transform="rotate(45 32 152)" fill="#f5efe4" />
        </svg>
      </div>
    </section>
  );
}

const sectionHead: Style = {
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  alignItems: "flex-end",
  gap: 24,
  marginBottom: 46,
};
const sectionSub: Style = { marginTop: 12, maxWidth: 560, color: C.inkMuted, fontSize: "1.02rem" };

function FeaturedAlbums() {
  const { rtl, viewport, t } = useHome();
  const albums = useAppSelector((s) => s.gallery.events);
  const eventsStatus = useAppSelector((s) => s.gallery.eventsStatus);
  return (
    <section
      id="albums"
      aria-labelledby="su-albums-title"
      style={{
        background: `radial-gradient(50% 45% at 85% 15%, rgba(212, 166, 80, 0.12), transparent 70%), radial-gradient(45% 40% at 12% 85%, rgba(255, 255, 255, 0.04), transparent 70%), ${C.ink}`,
        color: C.paper,
        padding: `${viewport.mobile ? 76 : 112}px ${gutter(viewport)}`,
        borderBlock: "1px solid rgba(212, 166, 80, 0.28)",
      }}
    >
      <div style={sectionHead}>
        <div>
          <Kicker style={{ color: C.brassSoft }}>{t.albums.kicker}</Kicker>
          <h2 id="su-albums-title" style={{ ...titleStyle(rtl), color: C.paper }}>
            {t.albums.title}
          </h2>
          <p style={{ ...sectionSub, color: "rgba(253, 251, 247, 0.72)" }}>{t.albums.body}</p>
        </div>
        <Hoverable
          as={Link}
          to="/galleries"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 600,
            fontSize: "0.92rem",
            paddingBottom: 4,
            borderBottom: "1px solid rgba(228, 193, 122, 0.55)",
            transition: "border-color 0.25s, color 0.25s",
          }}
          hoverStyle={{ color: C.brassSoft, borderBottom: `1px solid ${C.brassSoft}` }}
        >
          {t.albums.viewAll}
          <ArrowIcon size={17} stroke={2} flip={rtl} />
        </Hoverable>
      </div>

      {albums.length === 0 ? (
        <div
          style={{
            padding: "48px 24px",
            borderRadius: 18,
            border: "1px solid rgba(212, 166, 80, 0.25)",
            background: "rgba(253, 251, 247, 0.04)",
            textAlign: "center",
            color: "rgba(253, 251, 247, 0.75)",
          }}
        >
          {eventsStatus === "loading" || eventsStatus === "idle"
            ? rtl
              ? "جارٍ تحميل الألبومات..."
              : "Loading albums..."
            : rtl
              ? "لا توجد ألبومات متاحة حالياً."
              : "No albums available yet."}
        </div>
      ) : (
        <div style={{ ...responsiveColumns(viewport), gap: 28 }}>
          {albums.slice(0, 3).map((album, i) => (
            <Reveal key={album.id} delay={i * 110}>
              <Hoverable
                as={Link}
                to={`/gallery/${album.id}`}
                style={{
                  display: "block",
                  background: "rgba(253, 251, 247, 0.06)",
                  border: "1px solid rgba(212, 166, 80, 0.28)",
                  borderRadius: 22,
                  padding: "16px 16px 24px",
                  transition: `transform 0.45s ${EASE}, border-color 0.35s, box-shadow 0.45s, background 0.35s`,
                }}
                hoverStyle={{
                  transform: "translateY(-7px)",
                  background: "rgba(253, 251, 247, 0.09)",
                  border: `1px solid ${C.brass}`,
                  boxShadow: "0 30px 60px -28px rgba(10, 22, 26, 0.65)",
                }}
              >
                {(hovered) => (
                  <>
                    <div
                      style={{
                        position: "relative",
                        aspectRatio: "4 / 5",
                        borderRadius: "170px 170px 12px 12px",
                        overflow: "hidden",
                        background: C.blueDeep,
                      }}
                    >
                      <img
                        src={album.coverUrl || album.photos[0]}
                        alt={rtl ? album.arName : album.name}
                        loading="lazy"
                        style={{
                          ...cover,
                          transform: hovered ? "scale(1.08)" : undefined,
                          transition: `transform 0.85s ${EASE}`,
                        }}
                      />
                      <span
                        dir="ltr"
                        style={{
                          position: "absolute",
                          bottom: 12,
                          insetInlineStart: 12,
                          padding: "5px 11px",
                          borderRadius: 8,
                          background: "rgba(23, 44, 51, 0.88)",
                          backdropFilter: "blur(8px)",
                          border: "1px solid rgba(212, 166, 80, 0.38)",
                          fontFamily: FONT.mono,
                          fontSize: "0.7rem",
                          color: C.brassSoft,
                        }}
                      >
                        {album.photoCount ?? album.photos.length} {t.albums.photosLabel}
                      </span>
                    </div>
                    <div style={{ padding: "18px 8px 0" }}>
                      <span style={{ display: "block", fontSize: "0.78rem", color: C.brassSoft, letterSpacing: "0.04em" }}>
                        {rtl ? `${album.arVenue} · ${album.arDate}` : `${album.venue} · ${album.date}`}
                      </span>
                      <h3 style={{ fontFamily: FONT.display, fontSize: 21, marginTop: 4, color: C.paper }}>
                        {rtl ? album.arName : album.name}
                      </h3>
                      <span
                        style={{
                          marginTop: 12,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: hovered ? 12 : 8,
                          fontSize: "0.86rem",
                          fontWeight: 600,
                          color: hovered ? C.brassSoft : "rgba(253, 251, 247, 0.82)",
                          transition: "gap 0.25s, color 0.25s",
                        }}
                      >
                        {t.albums.openLabel}
                        <ArrowIcon size={17} stroke={2} flip={rtl} />
                      </span>
                    </div>
                  </>
                )}
              </Hoverable>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}

function HomePackages() {
  const dispatch = useAppDispatch();
  const { rtl, viewport, t } = useHome();
  const packages = useAppSelector((s) => s.gallery.packages);
  const packagesStatus = useAppSelector((s) => s.gallery.packagesStatus);
  return (
    <section
      id="packages"
      aria-labelledby="su-packages-title"
      style={{
        padding: `${viewport.mobile ? 76 : 112}px ${gutter(viewport)}`,
        background: `radial-gradient(rgba(141, 103, 34, 0.14) 1px, transparent 1px), ${C.ivory}`,
        backgroundSize: "28px 28px",
        borderBottom: "1px solid rgba(212, 166, 80, 0.22)",
      }}
    >
      <div style={sectionHead}>
        <div>
          <Kicker>{t.packages.kicker}</Kicker>
          <h2 id="su-packages-title" style={titleStyle(rtl)}>
            {t.packages.title}
          </h2>
          <p style={sectionSub}>{t.packages.body}</p>
        </div>
        <Link
          to="/packages"
          style={{
            marginTop: 14,
            display: "inline-flex",
            gap: 7,
            alignItems: "center",
            borderBottom: `1.5px solid ${C.brass}`,
            paddingBottom: 3,
            fontWeight: 700,
          }}
        >
          {t.packages.viewAll}
          <ArrowIcon size={17} stroke={2} flip={rtl} />
        </Link>
      </div>

      {packages.length === 0 ? (
        <div
          style={{
            padding: "48px 24px",
            borderRadius: 18,
            border: "1px solid rgba(212, 166, 80, 0.25)",
            background: C.paper,
            textAlign: "center",
            color: C.inkMuted,
          }}
        >
          {packagesStatus === "loading" || packagesStatus === "idle"
            ? rtl
              ? "جارٍ تحميل الباقات..."
              : "Loading packages..."
            : rtl
              ? "لا توجد باقات متاحة حالياً."
              : "No packages available yet."}
        </div>
      ) : (
        <div style={{ ...responsiveColumns(viewport), gap: 26 }}>
          {packages.map((p, i) => {
            const gold = p.featured ? C.brassSoft : C.brassDeep;
            return (
              <Reveal
                key={p.id ?? p.name}
                delay={i * 110}
                style={{
                  background: p.featured ? C.ink : C.paper,
                  color: p.featured ? C.paper : undefined,
                  border: `1px solid ${p.featured ? C.brass : "rgba(212, 166, 80, 0.32)"}`,
                  borderTop: `4px solid ${p.featured ? C.brass : C.accent}`,
                  borderRadius: 22,
                  padding: "36px 30px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  boxShadow: "0 24px 50px -34px rgba(17, 15, 13, 0.28)",
                }}
                hoverStyle={{ transform: "translateY(-7px)", boxShadow: "0 32px 62px -28px rgba(17, 15, 13, 0.36)" }}
              >
                <span
                  style={{
                    alignSelf: "flex-start",
                    padding: "5px 12px",
                    borderRadius: 6,
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    background: "rgba(212, 166, 80, 0.16)",
                    color: gold,
                  }}
                >
                  {rtl && p.arTag ? p.arTag : p.tag}
                </span>
                <h3 style={{ fontFamily: FONT.display, fontSize: "2rem" }}>{rtl ? p.arName : p.name}</h3>
                <strong dir="ltr" style={{ fontFamily: FONT.serif, fontSize: "2.35rem", color: gold }}>
                  QAR {p.price.toLocaleString()}
                </strong>
                <ul style={{ listStyle: "none", display: "grid", gap: 10, margin: "6px 0 12px", flex: 1, fontSize: "0.93rem" }}>
                  {(rtl && p.arItems?.length ? p.arItems : p.items).map((item) => (
                    <li key={item} style={{ display: "flex", alignItems: "flex-start", gap: 9 }}>
                      <span data-deco aria-hidden="true" style={{ color: C.brass, fontSize: "0.65rem", marginTop: 5 }}>
                        ◆
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <Button variant={p.featured ? "gold" : "navy"} onClick={() => dispatch(openBooking(p.name))}>
                  {t.packages.cta}
                  <ArrowIcon size={17} stroke={2} flip={rtl} />
                </Button>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}

const centeredSection: Style = {
  position: "relative",
  isolation: "isolate",
  textAlign: "center",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
};

const STEP_ICONS = [CalendarIcon, FaceIcon, DownloadIcon];

function Delivery() {
  const ref = useSectionProgress<HTMLElement>();
  const { rtl, viewport, t } = useHome();
  const { mobile } = viewport;
  return (
    <section
      id="delivery"
      ref={ref}
      aria-labelledby="su-photos-title"
      style={{
        ...centeredSection,
        background: C.ivory,
        color: C.ink,
        padding: `${mobile ? 76 : 120}px ${gutter(viewport)}`,
      }}
    >
      <ScrollThread d="M6 0 C2 40 2 70 6 100" style={{ width: 24, insetInlineStart: 6, insetInlineEnd: "auto" }} />
      <Kicker style={{ justifyContent: "center" }}>{t.delivery.kicker}</Kicker>
      <h2 id="su-photos-title" style={titleStyle(rtl)}>
        {t.delivery.title}
      </h2>
      <p style={{ marginTop: 18, maxWidth: 560, fontSize: "1.05rem", lineHeight: 1.75, color: "rgba(19, 44, 51, 0.74)" }}>
        {t.delivery.body}
      </p>

      <ol
        style={{
          position: "relative",
          listStyle: "none",
          marginTop: 56,
          width: "min(100%, 840px)",
          ...responsiveColumns({ mobile: false, small: false, tablet: false }),
          gap: mobile ? 10 : 24,
        }}
      >
        {!mobile && (
          <li
            data-deco
            aria-hidden="true"
            style={{
              position: "absolute",
              top: 32,
              insetInline: "16.6%",
              height: 3,
              borderRadius: 3,
              background: `linear-gradient(90deg, ${C.brass}, ${C.terracotta})`,
              transform: "scaleX(clamp(0, calc((var(--pfn-p, 0) - 0.18) * 3.4), 1))",
              transformOrigin: rtl ? "right center" : "left center",
              zIndex: -1,
            }}
          />
        )}
        {t.delivery.steps.map((label, i) => {
          const Icon = STEP_ICONS[i];
          const enter = `clamp(0, calc((var(--pfn-p, 0) - ${0.16 + i * 0.08}) * 7), 1)`;
          return (
            <li
              key={label}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
                fontWeight: 700,
                fontSize: mobile ? "0.78rem" : "1rem",
                opacity: enter,
                transform: `translateY(calc((1 - ${enter}) * 16px))`,
              }}
            >
              <span
                style={{
                  position: "relative",
                  width: 70,
                  height: 70,
                  borderRadius: 18,
                  display: "grid",
                  placeItems: "center",
                  background: C.paper,
                  color: C.ink,
                  border: `1.5px solid ${C.brass}`,
                  boxShadow: "0 18px 36px -20px rgba(17, 15, 13, 0.42)",
                }}
              >
                <em
                  dir="ltr"
                  style={{
                    position: "absolute",
                    top: -10,
                    insetInlineEnd: -10,
                    padding: "2px 6px",
                    borderRadius: 6,
                    background: C.ink,
                    color: C.brassSoft,
                    fontStyle: "normal",
                    fontFamily: FONT.mono,
                    fontSize: "0.65rem",
                    fontWeight: 700,
                  }}
                >
                  0{i + 1}
                </em>
                <Icon size={22} stroke={1.5} />
              </span>
              <span>{label}</span>
            </li>
          );
        })}
      </ol>

      <div style={{ marginTop: 48, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
        <Button as={Link} to="/face-search" variant="navy">
          {t.delivery.cta}
          <ArrowIcon size={17} stroke={2} flip={rtl} />
        </Button>
        <p style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.86rem", color: "rgba(19, 44, 51, 0.64)" }}>
          {t.delivery.privacy}
          <ShieldIcon size={14} />
        </p>
      </div>
    </section>
  );
}

function Finale() {
  const dispatch = useAppDispatch();
  const ref = useSectionProgress<HTMLElement>();
  const { lang, rtl, viewport, t } = useHome();
  const book = () => dispatch(openBooking());
  return (
    <section
      id="contact"
      ref={ref}
      aria-labelledby="su-finale-title"
      style={{
        ...centeredSection,
        background: `radial-gradient(54% 48% at 50% 60%, rgba(201, 154, 69, 0.2), transparent 68%), radial-gradient(40% 38% at 80% 25%, rgba(184, 107, 75, 0.12), transparent 70%), ${C.ink}`,
        color: C.paper,
        padding: `${viewport.mobile ? 108 : 156}px ${gutter(viewport)} ${viewport.mobile ? 92 : 128}px`,
      }}
    >
      <ScrollThread d="M6 0 C2 50 8 82 30 84 C44 85 49 72 50 60" />
      <img
        src="./logo.png"
        alt=""
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "50%",
          top: "60%",
          width: 36,
          height: 36,
          objectFit: "contain",
          zIndex: -1,
          pointerEvents: "none",
          transform: "translate(-50%, -50%) scale(clamp(0, calc((var(--pfn-p, 0) - 0.35) * 5), 1))",
          filter: "drop-shadow(0 0 18px rgba(201, 154, 69, 0.72))",
        }}
      />
      <Kicker style={{ color: C.brassSoft, justifyContent: "center" }}>{t.finale.kicker}</Kicker>
      <h2
        id="su-finale-title"
        style={{
          ...titleStyle(rtl),
          color: C.paper,
          fontFamily: rtl ? '"Amiri", serif' : FONT.serif,
          fontSize: "clamp(2.8rem, 6vw, 5.7rem)",
          lineHeight: rtl ? 1.32 : 1.04,
        }}
      >
        {t.finale.title}
      </h2>
      <p style={{ marginTop: 18, maxWidth: 500, fontSize: "1.05rem", color: "rgba(252, 250, 245, 0.78)" }}>
        {t.finale.body}
      </p>
      <div style={{ marginTop: 38, display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 28 }}>
        <Button
          as="a"
          href={getWhatsAppUrl(lang)}
          target="_blank"
          rel="noopener noreferrer"
          variant="gold"
        >
          {t.finale.book}
          <ArrowIcon size={17} stroke={2} flip={rtl} />
        </Button>
        <Hoverable
          as="button"
          type="button"
          onClick={book}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 600,
            fontSize: "0.92rem",
            paddingBottom: 4,
            borderBottom: "1px solid rgba(228, 193, 122, 0.55)",
            transition: "border-color 0.25s, color 0.25s",
          }}
          hoverStyle={{ color: C.brassSoft, borderBottom: `1px solid ${C.brassSoft}` }}
        >
          {t.finale.whatsapp}
        </Hoverable>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturedAlbums />
      <HomePackages />
      <Delivery />
      <Finale />
    </>
  );
}
