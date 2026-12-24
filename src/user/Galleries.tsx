import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowIcon, EyeMark, FaceScanIcon, SearchIcon, ShieldCheckIcon } from "../components/icons";
import { CornerTicks, Hoverable } from "../components/ui";
import type { Album } from "../data";
import { useAppDispatch, useAppSelector, useLang, useViewport } from "../store";
import { setQuery } from "../store/gallerySlice";
import { C, EASE, FONT, cover, gutter, responsiveColumns, type Style } from "../theme";

function EventCard({ event }: { event: Album }) {
  const lang = useLang();
  const ar = lang === "ar";
  const badge: Style = { position: "absolute", borderRadius: 6, fontSize: "0.72rem" };

  return (
    <Hoverable
      as={Link}
      to={`/gallery/${event.id}`}
      style={{
        display: "flex",
        flexDirection: "column",
        background: C.white,
        border: "1px solid rgba(14, 27, 44, 0.09)",
        borderRadius: 14,
        overflow: "hidden",
        transition: `transform 0.35s ${EASE}, border-color 0.25s, box-shadow 0.35s ${EASE}`,
      }}
      hoverStyle={{
        transform: "translateY(-6px)",
        border: "1px solid rgba(197, 162, 91, 0.65)",
        boxShadow: "0 24px 48px -24px rgba(14, 27, 44, 0.18)",
      }}
    >
      {(hovered) => (
        <>
          <div style={{ position: "relative", aspectRatio: "4 / 3", overflow: "hidden", background: "#efece6" }}>
            <img
              src={event.coverUrl || event.photos[0]}
              alt={ar ? event.arName : event.name}
              loading="lazy"
              style={{ ...cover, transform: hovered ? "scale(1.06)" : undefined, transition: `transform 0.75s ${EASE}` }}
            />
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                background: "linear-gradient(180deg, rgba(14, 27, 44, 0.04) 40%, rgba(14, 27, 44, 0.56) 100%)",
                pointerEvents: "none",
              }}
            />
            <span
              style={{
                ...badge,
                top: 12,
                insetInlineStart: 12,
                padding: "5px 10px",
                background: "rgba(255, 255, 255, 0.92)",
                color: "#0e1b2c",
                fontWeight: 600,
                letterSpacing: "0.04em",
              }}
            >
              {event.tag[lang]}
            </span>
            <span
              dir="ltr"
              style={{
                ...badge,
                bottom: 12,
                insetInlineEnd: 12,
                padding: "4px 10px",
                background: "rgba(14, 27, 44, 0.78)",
                color: C.white,
                fontSize: "0.75rem",
                fontWeight: 500,
              }}
            >
              {event.photoCount ?? event.photos.length} {ar ? "صور" : "photos"}
            </span>
          </div>

          <div style={{ padding: "20px 22px 22px", display: "flex", flexDirection: "column", flex: 1 }}>
            <span
              style={{ fontSize: "0.74rem", fontWeight: 600, letterSpacing: "0.08em", textTransform: "uppercase", color: "#a6823b" }}
            >
              {ar ? `${event.arDate} · ${event.arVenue}` : `${event.date} · ${event.venue}`}
            </span>
            <h2 style={{ marginTop: 6, fontFamily: FONT.display, fontSize: "1.65rem", fontWeight: 600, lineHeight: 1.2, color: C.navy }}>
              {ar ? event.arName : event.name}
            </h2>
            <p style={{ marginTop: 8, fontSize: "0.88rem", color: "#5e6c7c", lineHeight: 1.55, flex: 1 }}>
              {event.description[lang]}
            </p>
            <div
              style={{
                marginTop: 18,
                paddingTop: 14,
                borderTop: "1px solid rgba(14, 27, 44, 0.08)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.86rem", fontWeight: 600, color: "#0e1b2c" }}>
                {ar ? "دخول المعرض" : "Open event gallery"}
                <ArrowIcon
                  stroke={1.9}
                  flip={ar}
                  style={ar ? undefined : { transform: hovered ? "translateX(4px)" : "none", transition: `transform 0.25s ${EASE}` }}
                />
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 5,
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  color: C.brassDeep,
                  background: "rgba(197, 162, 91, 0.14)",
                  padding: "4px 9px",
                  borderRadius: 6,
                }}
              >
                <FaceScanIcon size={14} />
                {ar ? "بحث بالوجه" : "AI Finder"}
              </span>
            </div>
          </div>
        </>
      )}
    </Hoverable>
  );
}

export default function Galleries() {
  const dispatch = useAppDispatch();
  const viewport = useViewport();
  const { mobile } = viewport;
  const ar = useLang() === "ar";
  const query = useAppSelector((s) => s.gallery.query);
  const albums = useAppSelector((s) => s.gallery.events);
  const eventsStatus = useAppSelector((s) => s.gallery.eventsStatus);
  const [searchFocused, setSearchFocused] = useState(false);

  // The search box starts empty on every visit.
  useEffect(() => () => void dispatch(setQuery("")), [dispatch]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return albums;
    return albums.filter((a) =>
      [a.name, a.arName, a.venue, a.arVenue, a.date, a.arDate, a.code].some((v) => v.toLowerCase().includes(q)),
    );
  }, [query, albums]);

  return (
    <section
      style={{
        position: "relative",
        minHeight: "92vh",
        padding: mobile ? "98px 20px 72px" : `124px ${gutter(viewport)} 96px`,
        background: `radial-gradient(48% 42% at 84% 12%, rgba(212, 166, 80, 0.12), transparent 68%), radial-gradient(42% 38% at 14% 88%, rgba(255, 255, 255, 0.04), transparent 70%), ${C.ink}`,
        color: C.paper,
      }}
    >
      <CornerTicks
        inset="84px 18px 18px"
        size={14}
        width={1.5}
        color="rgba(235, 208, 150, 0.28)"
        style={{ position: "fixed", zIndex: 2, display: mobile ? "none" : undefined }}
      />

      <div style={{ position: "relative", zIndex: 3, maxWidth: 1200, margin: "0 auto" }}>
        <header
          style={{ textAlign: "center", maxWidth: 680, margin: "0 auto 52px", display: "flex", flexDirection: "column", alignItems: "center" }}
        >
          <span aria-hidden="true" style={{ display: "inline-flex", justifyContent: "center", color: C.brassSoft, marginBottom: 12 }}>
            <EyeMark />
          </span>
          <span style={{ fontSize: "0.72rem", fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: C.brassSoft }}>
            {ar ? "معارض المناسبات الخاصة · سهيل" : "PRIVATE EVENT GALLERIES · SUHAIL"}
          </span>
          <h1
            style={{ marginTop: 10, fontFamily: FONT.display, fontSize: "clamp(2.4rem, 4.8vw, 3.6rem)", fontWeight: 600, lineHeight: 1.1, color: C.paper }}
          >
            {ar ? "صور مناسبتك" : "Your Event Photos"}
          </h1>
          <p style={{ marginTop: 14, fontSize: "1rem", color: "rgba(253, 251, 247, 0.78)", maxWidth: 540 }}>
            {ar
              ? "اختر المناسبة التي حضرتها للعثور على جميع صورك بدقة عالية عبر البحث الذكي بالوجه."
              : "Select the celebration you attended to browse the gallery and instantly find your photos with a quick selfie."}
          </p>

          <div
            style={{
              marginTop: 30,
              width: "100%",
              maxWidth: 560,
              display: "flex",
              flexDirection: mobile ? "column" : "row",
              alignItems: mobile ? "stretch" : "center",
              gap: 12,
            }}
          >
            <label
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              style={{
                flex: mobile ? "none" : 1,
                display: "flex",
                alignItems: "center",
                gap: 10,
                background: "rgba(253, 251, 247, 0.96)",
                border: `1px solid ${searchFocused ? C.brass : "rgba(235, 208, 150, 0.36)"}`,
                boxShadow: searchFocused ? "0 0 0 3px rgba(212, 166, 80, 0.25)" : undefined,
                borderRadius: 10,
                padding: "0 14px",
                height: 46,
                color: "#4f646c",
                transition: "border-color 0.2s, box-shadow 0.2s",
              }}
            >
              <SearchIcon size={17} />
              <input
                type="search"
                value={query}
                onChange={(e) => dispatch(setQuery(e.target.value))}
                placeholder={ar ? "ابحث باسم المناسبة أو القاعة أو التاريخ..." : "Search by event name, venue, or date..."}
                aria-label={ar ? "البحث في المناسبات" : "Search events"}
                style={{ flex: 1, border: "none", outline: "none", background: "transparent", font: "inherit", fontSize: "0.92rem", color: C.ink }}
              />
              {query && (
                <Hoverable
                  as="button"
                  type="button"
                  onClick={() => dispatch(setQuery(""))}
                  aria-label={ar ? "مسح البحث" : "Clear search"}
                  style={{ width: 24, height: 24, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: "1.1rem", color: "#4f646c" }}
                  hoverStyle={{ background: "rgba(32, 60, 69, 0.1)", color: C.ink }}
                >
                  ×
                </Hoverable>
              )}
            </label>

            <span
              dir="ltr"
              style={{
                whiteSpace: "nowrap",
                padding: "0 14px",
                height: 46,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: mobile ? "center" : undefined,
                borderRadius: 10,
                background: "rgba(253, 251, 247, 0.08)",
                border: "1px solid rgba(235, 208, 150, 0.36)",
                fontSize: "0.82rem",
                fontWeight: 600,
                color: C.brassSoft,
              }}
            >
              {filtered.length} {ar ? "مناسبات" : filtered.length === 1 ? "Event" : "Events"}
            </span>
          </div>
        </header>

        {albums.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "56px 20px",
              background: C.white,
              border: "1px solid rgba(14, 27, 44, 0.08)",
              borderRadius: 14,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
              color: "#5e6c7c",
            }}
          >
            <p>
              {eventsStatus === "loading" || eventsStatus === "idle"
                ? ar
                  ? "جارٍ تحميل المناسبات..."
                  : "Loading events..."
                : eventsStatus === "failed"
                  ? ar
                    ? "تعذّر تحميل المناسبات. يرجى المحاولة لاحقاً."
                    : "Unable to load events right now. Please try again later."
                  : ar
                    ? "لا توجد مناسبات متاحة حالياً."
                    : "No events available yet."}
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div
            style={{
              textAlign: "center",
              padding: "56px 20px",
              background: C.white,
              border: "1px solid rgba(14, 27, 44, 0.08)",
              borderRadius: 14,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 16,
              color: "#5e6c7c",
            }}
          >
            <p>{ar ? "لم يتم العثور على مناسبة مطابقة لبحثك." : "No matching events found."}</p>
            <Hoverable
              as="button"
              type="button"
              onClick={() => dispatch(setQuery(""))}
              style={{ padding: "12px 22px", borderRadius: 9, border: "1px solid rgba(14, 27, 44, 0.2)", color: "#0e1b2c", fontSize: "0.9rem", fontWeight: 600 }}
              hoverStyle={{ border: "1px solid #c5a25b", background: "rgba(197, 162, 91, 0.08)" }}
            >
              {ar ? "عرض جميع المناسبات" : "Show all events"}
            </Hoverable>
          </div>
        ) : (
          <div style={{ ...responsiveColumns(viewport), gap: 28 }}>
            {filtered.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}

        <div
          style={{ marginTop: 48, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, fontSize: "0.84rem", color: "rgba(253, 251, 247, 0.76)", textAlign: "center" }}
        >
          <ShieldCheckIcon size={15} stroke={1.7} style={{ color: C.brassSoft }} />
          <span>
            {ar
              ? "خصوصية تامة — جميع صور السيلفي تتم معالجتها محلياً على جهازك فقط."
              : "Private by design — your selfie is processed locally on your device and never stored."}
          </span>
        </div>
      </div>
    </section>
  );
}
