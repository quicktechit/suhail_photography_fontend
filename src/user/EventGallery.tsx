import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowIcon,
  BackArrowIcon,
  CalendarIcon,
  EyeMark,
  FaceScanIcon,
  ImageIcon,
  PinIcon,
  ShieldCheckIcon,
} from "../components/icons";
import Lightbox from "../components/Lightbox";
import { Button, CornerTicks, Hoverable, PageLoader } from "../components/ui";
import { useAppDispatch, useAppSelector, useLang, useViewport } from "../store";
import { closePhoto, loadEventDetail, openPhoto, unlockEventWithPin } from "../store/gallerySlice";
import { C, EASE, FONT, columns, cover, gutter, type Style } from "../theme";

const kicker: Style = {
  fontSize: "0.72rem",
  fontWeight: 700,
  letterSpacing: "0.18em",
  textTransform: "uppercase",
  color: "#a6823b",
};
const serifHeading: Style = { fontFamily: FONT.display, fontWeight: 600, color: C.navy };
const primary: Style = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 10,
  padding: "13px 26px",
  borderRadius: 9,
  background: C.ink,
  color: C.white,
  fontSize: "0.94rem",
  fontWeight: 600,
  transition: "background 0.2s, transform 0.2s",
};
const primaryHover: Style = { background: C.blueHover, transform: "translateY(-1px)" };

function scrollToHighlights(e: MouseEvent) {
  e.preventDefault();
  document.getElementById("event-highlights")?.scrollIntoView({ behavior: "smooth" });
}

export default function EventGallery() {
  const dispatch = useAppDispatch();
  const viewport = useViewport();
  const { mobile, tablet } = viewport;
  const lang = useLang();
  const ar = lang === "ar";
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const qrToken = searchParams.get("token")?.trim() || undefined;
  const events = useAppSelector((s) => s.gallery.events);
  const detail = useAppSelector((s) => (id ? s.gallery.eventDetails[id] : undefined));
  const detailStatus = useAppSelector((s) => (id ? s.gallery.eventDetailStatus[id] : undefined));
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifyingPin, setVerifyingPin] = useState(false);
  const attemptedKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!id || detail) return;
    const attemptKey = `${id}:${qrToken ?? ""}`;
    if (attemptedKeyRef.current === attemptKey) return;
    if (detailStatus === "loading" || detailStatus === "pin_required") return;
    attemptedKeyRef.current = attemptKey;
    void dispatch(loadEventDetail({ slug: id, qrToken }));
  }, [dispatch, id, qrToken, detail, detailStatus]);

  useEffect(() => () => void dispatch(closePhoto()), [dispatch, id]);

  const event = detail ?? (id ? events.find((a) => a.id === id || a.uuid === id) : undefined);

  if (detailStatus === "loading" && !detail) {
    return <PageLoader />;
  }

  if (!event && (detailStatus === "not_found" || detailStatus === "failed")) {
    return (
      <section style={{ minHeight: "85vh", display: "grid", placeItems: "center", padding: "110px 20px 80px", background: "#fbfaf7", color: "#0e1b2c" }}>
        <div
          style={{
            width: "min(100%, 440px)",
            background: C.white,
            border: "1px solid rgba(14, 27, 44, 0.09)",
            borderRadius: 18,
            padding: 32,
            textAlign: "center",
            display: "grid",
            gap: 14,
          }}
        >
          <h1 style={{ ...serifHeading, fontSize: "1.6rem" }}>
            {detailStatus === "not_found"
              ? ar
                ? "لم يتم العثور على المناسبة"
                : "Event Not Found"
              : ar
                ? "تعذّر تحميل المناسبة"
                : "Unable to Load Event"}
          </h1>
          <p style={{ fontSize: "0.9rem", color: "#5e6c7c" }}>
            {detailStatus === "not_found"
              ? ar
                ? "المعرض المطلوب غير موجود أو غير منشور حالياً."
                : "This event gallery does not exist or is not currently published."
              : ar
                ? "حدث خطأ أثناء تحميل صور المناسبة. يرجى المحاولة لاحقاً."
                : "Something went wrong while loading this gallery. Please try again later."}
          </p>
          <Link to="/galleries" style={{ ...primary, marginTop: 6 }}>
            {ar ? "العودة إلى المناسبات" : "Back to all events"}
          </Link>
        </div>
      </section>
    );
  }

  if (id && (detailStatus === "qr_expired" || detailStatus === "qr_invalid" || detailStatus === "qr_required")) {
    const title =
      detailStatus === "qr_expired"
        ? ar
          ? "انتهت صلاحية رمز QR"
          : "QR Link Expired"
        : detailStatus === "qr_invalid"
          ? ar
            ? "رمز QR غير صالح"
            : "Invalid QR Link"
          : ar
            ? "يتطلب رمز QR للوصول"
            : "QR Access Required";
    const message =
      detailStatus === "qr_expired"
        ? ar
          ? "انتهت مدة صلاحية هذا الرابط. يرجى التواصل مع الاستوديو أو المصور للحصول على رمز QR جديد."
          : "This QR access link has expired. Please contact the studio or photographer for a new QR code."
        : detailStatus === "qr_invalid"
          ? ar
            ? "رابط الوصول غير صالح أو تم إلغاؤه."
            : "This QR access link is invalid or has been revoked."
          : ar
            ? "هذا المعرض متاح فقط عبر مسح رمز QR الخاص بالمناسبة."
            : "This gallery can only be accessed by scanning a valid event QR code.";

    return (
      <section style={{ minHeight: "85vh", display: "grid", placeItems: "center", padding: "110px 20px 80px", background: "#fbfaf7", color: "#0e1b2c" }}>
        <div
          style={{
            width: "min(100%, 440px)",
            background: C.white,
            border: "1px solid rgba(197, 162, 91, 0.35)",
            borderRadius: 18,
            padding: 32,
            textAlign: "center",
            display: "grid",
            gap: 14,
            boxShadow: "0 24px 48px -32px rgba(14, 27, 44, 0.16)",
          }}
        >
          <span aria-hidden="true" style={{ display: "inline-flex", justifyContent: "center", color: C.brassDeep }}>
            <ShieldCheckIcon size={28} />
          </span>
          <h1 style={{ ...serifHeading, fontSize: "1.6rem" }}>{title}</h1>
          <p style={{ fontSize: "0.9rem", color: "#5e6c7c" }}>{message}</p>
          <Link to="/galleries" style={{ ...primary, marginTop: 6 }}>
            {ar ? "العودة إلى المناسبات" : "Back to all events"}
          </Link>
        </div>
      </section>
    );
  }

  if (id && detailStatus === "pin_required") {
    const submitPin = async (e: FormEvent) => {
      e.preventDefault();
      setPinError(null);
      setVerifyingPin(true);
      const res = await dispatch(unlockEventWithPin({ slug: id, pin }));
      setVerifyingPin(false);
      if (unlockEventWithPin.rejected.match(res)) {
        setPinError(ar ? "رمز الدخول غير صحيح. حاول مجدداً." : "Incorrect PIN. Please try again.");
      }
    };
    return (
      <section style={{ minHeight: "85vh", display: "grid", placeItems: "center", padding: "110px 20px 80px", background: "#fbfaf7", color: "#0e1b2c" }}>
        <form
          onSubmit={submitPin}
          style={{
            width: "min(100%, 420px)",
            background: C.white,
            border: "1px solid rgba(197, 162, 91, 0.35)",
            borderRadius: 18,
            padding: 28,
            textAlign: "center",
            display: "grid",
            gap: 14,
            boxShadow: "0 24px 48px -32px rgba(14, 27, 44, 0.16)",
          }}
        >
          <span aria-hidden="true" style={{ display: "inline-flex", justifyContent: "center", color: C.brassDeep }}>
            <ShieldCheckIcon size={28} />
          </span>
          <h1 style={{ ...serifHeading, fontSize: "1.7rem" }}>{ar ? "معرض خاص برمز دخول" : "PIN-Protected Gallery"}</h1>
          <p style={{ fontSize: "0.9rem", color: "#5e6c7c" }}>
            {ar ? "أدخل رمز المناسبة لعرض الصور وتنزيلها." : "Enter the event PIN provided to guests to unlock this gallery."}
          </p>
          <input
            type="password"
            required
            dir="ltr"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder={ar ? "رمز الدخول" : "Enter Event PIN"}
            style={{
              width: "100%",
              padding: "11px 14px",
              borderRadius: 10,
              border: "1px solid rgba(19, 44, 51, 0.2)",
              font: "inherit",
              textAlign: "center",
              letterSpacing: "0.18em",
            }}
          />
          {pinError && <p style={{ fontSize: "0.84rem", color: "#b42318" }}>{pinError}</p>}
          <Button variant="navy" type="submit" disabled={verifyingPin}>
            {verifyingPin ? (ar ? "جارٍ التحقق..." : "Verifying...") : ar ? "فتح المعرض" : "Unlock Gallery"}
          </Button>
          <Link to="/galleries" style={{ fontSize: "0.84rem", color: "#5e6c7c", marginTop: 4 }}>
            {ar ? "العودة إلى المناسبات" : "Back to all events"}
          </Link>
        </form>
      </section>
    );
  }

  if (!event) {
    return <PageLoader />;
  }

  const finder = `/face-search?event=${event.id}`;
  const title = ar ? event.arName : event.name;
  const venue = ar ? event.arVenue : event.venue;
  const date = ar ? event.arDate : event.date;
  const coverSrc = event.coverUrl || event.photos[0] || "";
  const totalCount = event.photoCount ?? event.photos.length;

  const pills = [
    { Icon: PinIcon, text: venue },
    { Icon: CalendarIcon, text: date },
    { Icon: ImageIcon, text: `${totalCount} ${ar ? "صور عالية الدقة" : "High-Res Photos"}`, dir: "ltr" },
  ];

  return (
    <section style={{ minHeight: "92vh", padding: mobile ? "92px 20px 72px" : `112px ${gutter(viewport)} 96px`, background: "#fbfaf7", color: "#0e1b2c" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginBottom: 26 }}>
          <Hoverable
            as={Link}
            to="/galleries"
            style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.88rem", fontWeight: 600, color: "#4a5768", transition: "color 0.2s" }}
            hoverStyle={{ color: "#0e1b2c" }}
          >
            <BackArrowIcon stroke={1.9} flip={ar} />
            {ar ? "العودة إلى صور المناسبات" : "Back to all events"}
          </Hoverable>
          <span
            dir="ltr"
            style={{ fontFamily: FONT.mono, fontSize: "0.76rem", color: C.brassDeep, background: "rgba(197, 162, 91, 0.14)", padding: "5px 10px", borderRadius: 6 }}
          >
            {event.code}
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: tablet ? "1fr" : "1.05fr 1fr",
            gap: tablet ? 26 : 44,
            alignItems: "center",
            background: C.white,
            border: "1px solid rgba(14, 27, 44, 0.09)",
            borderRadius: 18,
            padding: mobile ? 18 : 28,
            boxShadow: "0 28px 60px -36px rgba(14, 27, 44, 0.16)",
          }}
        >
          <div style={{ position: "relative", aspectRatio: "4 / 3", borderRadius: 12, overflow: "hidden", background: "#efece6" }}>
            <img src={coverSrc} alt={title} style={cover} />
            <CornerTicks inset={14} size={14} width={1.5} color="rgba(255, 255, 255, 0.78)" style={{ position: "absolute" }} />
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", paddingInlineEnd: 12 }}>
            <span aria-hidden="true" style={{ display: "inline-flex", color: C.brassSoft, marginBottom: 12 }}>
              <EyeMark />
            </span>
            <span style={kicker}>{ar ? "معرض مناسبة خاص · الدوحة" : "PRIVATE EVENT GALLERY · DOHA"}</span>
            <h1 style={{ ...serifHeading, marginTop: 8, fontSize: "clamp(2.1rem, 4vw, 3.2rem)", lineHeight: 1.1 }}>{title}</h1>
            <p style={{ marginTop: 12, fontSize: "0.96rem", color: "#5e6c7c", lineHeight: 1.65 }}>{event.description[lang]}</p>

            <div style={{ marginTop: 20, display: "flex", flexWrap: "wrap", gap: 10 }}>
              {pills.map(({ Icon, text, dir }, i) => (
                <span
                  key={i}
                  dir={dir}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 7,
                    padding: "7px 12px",
                    borderRadius: 8,
                    background: "#f7f5f0",
                    border: "1px solid rgba(197, 162, 91, 0.28)",
                    fontSize: "0.82rem",
                    fontWeight: 500,
                    color: "#2c3a4b",
                  }}
                >
                  <Icon size={15} style={{ color: "#a6823b" }} />
                  {text}
                </span>
              ))}
            </div>

            <div style={{ marginTop: 26, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12 }}>
              <Hoverable as={Link} to={finder} style={primary} hoverStyle={primaryHover}>
                <FaceScanIcon size={18} />
                {ar ? "ابحث عن صورك" : "Find my photos"}
                <ArrowIcon stroke={1.9} flip={ar} />
              </Hoverable>
              <Hoverable
                as="a"
                href="#event-highlights"
                onClick={scrollToHighlights}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 8,
                  padding: "12px 22px",
                  borderRadius: 9,
                  border: "1px solid rgba(14, 27, 44, 0.2)",
                  color: "#0e1b2c",
                  fontSize: "0.9rem",
                  fontWeight: 600,
                  transition: "border-color 0.2s, background 0.2s",
                }}
                hoverStyle={{ border: "1px solid #c5a25b", background: "rgba(197, 162, 91, 0.08)" }}
              >
                {ar ? "تصفح لقطات القاعة" : "Browse highlights"}
              </Hoverable>
            </div>

            <p style={{ marginTop: 16, display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.8rem", color: "#707d8d" }}>
              <ShieldCheckIcon size={15} stroke={1.7} style={{ color: "#a6823b" }} />
              {ar ? "خطوة سريعة بالسيلفي للوصول إلى صورك بخصوصية تامة." : "A quick selfie finds every photo of you privately on your device."}
            </p>
          </div>
        </div>

        <div id="event-highlights" style={{ marginTop: 64 }}>
          <div
            style={{
              display: "flex",
              flexDirection: mobile ? "column" : "row",
              alignItems: mobile ? "flex-start" : "flex-end",
              justifyContent: "space-between",
              gap: 20,
              marginBottom: 24,
            }}
          >
            <div>
              <span style={kicker}>{ar ? "لقطات مختارة" : "CURATED HIGHLIGHTS"}</span>
              <h2 style={{ ...serifHeading, marginTop: 4, fontSize: "clamp(1.7rem, 3vw, 2.3rem)" }}>
                {ar ? "تفاصيل القاعة والطاولات" : "Venue & Table Highlights"}
              </h2>
            </div>
            <Link
              to={finder}
              style={{ display: "inline-flex", alignItems: "center", gap: 7, fontSize: "0.88rem", fontWeight: 600, color: "#0e1b2c", paddingBottom: 4, borderBottom: "1.5px solid #c5a25b" }}
            >
              <FaceScanIcon size={18} />
              {ar ? "ابحث عن صورك بالوجه" : "Find my photos"}
            </Link>
          </div>

          {event.faceSearchRequired ? (
            <div
              style={{
                padding: "36px 24px",
                borderRadius: 14,
                background: C.white,
                border: "1px dashed rgba(197, 162, 91, 0.5)",
                textAlign: "center",
              }}
            >
              <p style={{ fontSize: "0.96rem", color: "#4a5768", maxWidth: 520, margin: "0 auto 18px" }}>
                {ar
                  ? "هذا المعرض مخصص للبحث بالوجه فقط لحماية خصوصية الضيوف. التقط سيلفي لعرض صورك الخاصة."
                  : "This celebration is set to face-only privacy. Take a quick selfie to view and download your personal photos."}
              </p>
              <Hoverable as={Link} to={finder} style={primary} hoverStyle={primaryHover}>
                <FaceScanIcon size={18} />
                {ar ? "ابحث عن صورك" : "Find my photos"}
              </Hoverable>
            </div>
          ) : (
            <div style={{ ...columns(mobile ? 1 : 2), gap: 22 }}>
              {event.photos.map((src, i) => (
                <Hoverable
                  key={src}
                  as="button"
                  type="button"
                  onClick={() => dispatch(openPhoto(i))}
                  aria-label={`${title} — ${i + 1}`}
                  style={{ position: "relative", aspectRatio: "4 / 3", borderRadius: 12, overflow: "hidden", background: "#efece6", border: "1px solid rgba(14, 27, 44, 0.08)" }}
                >
                  {(hovered) => (
                    <>
                      <img
                        src={event.photoItems?.[i]?.thumbnailUrl || src}
                        alt={`${title} ${i + 1}`}
                        loading="lazy"
                        style={{ ...cover, transform: hovered ? "scale(1.05)" : undefined, transition: `transform 0.65s ${EASE}` }}
                      />
                      <span
                        dir="ltr"
                        style={{ position: "absolute", bottom: 12, insetInlineStart: 12, fontFamily: FONT.mono, fontSize: "0.72rem", color: C.white, background: "rgba(14, 27, 44, 0.7)", padding: "4px 8px", borderRadius: 5 }}
                      >
                        {String(i + 1).padStart(2, "0")}
                      </span>
                    </>
                  )}
                </Hoverable>
              ))}
            </div>
          )}
        </div>

        <div
          style={{
            marginTop: 56,
            padding: mobile ? "24px 20px" : "32px 36px",
            borderRadius: 16,
            background: C.white,
            border: "1px solid rgba(197, 162, 91, 0.4)",
            display: "flex",
            flexDirection: mobile ? "column" : "row",
            alignItems: mobile ? "flex-start" : "center",
            justifyContent: "space-between",
            gap: 24,
          }}
        >
          <div>
            <span style={kicker}>{ar ? "البحث الذكي بالوجه" : "INSTANT SELFIE FINDER"}</span>
            <h3 style={{ ...serifHeading, marginTop: 6, fontSize: "clamp(1.45rem, 2.6vw, 2rem)" }}>
              {ar ? "هل تبحث عن صورك الخاصة في هذه المناسبة؟" : "Looking for your personal photos from this event?"}
            </h3>
          </div>
          <Hoverable as={Link} to={finder} style={primary} hoverStyle={primaryHover}>
            <FaceScanIcon size={18} />
            {ar ? "ابحث عن صورك" : "Find my photos"}
          </Hoverable>
        </div>
      </div>

      <Lightbox photos={event.photos} photoItems={event.photoItems} eventSlug={event.id} title={title} caption={`${venue} · ${date}`} />
    </section>
  );
}
