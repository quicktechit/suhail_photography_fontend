import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError, searchFaces } from "../api/client";
import { CameraIcon, CloseIcon, EyeMark, RetryIcon, ShieldCheckIcon } from "../components/icons";
import { CornerTicks, Hoverable } from "../components/ui";
import type { Lang } from "../data";
import { useKeyDown } from "../hooks";
import { useAppDispatch, useAppSelector, useLang, useViewport } from "../store";
import {
  cameraStarting,
  resetFaceSearch,
  scanFinished,
  scanStarted,
  setPhase,
} from "../store/faceSearchSlice";
import { C, FONT, type Style } from "../theme";

const COPY = {
  en: {
    topLabel: "A moment for your selfie",
    startingTitle: "Starting your camera",
    startingSub: "Please allow camera access when prompted.",
    liveTitle: "Center your face",
    liveSub: "Look directly into the camera in clear lighting, then capture.",
    errTitle: "Your camera couldn't start",
    errSub: "Close other apps using your camera, then try again.",
    errInsecure: "Live camera requires HTTPS (or localhost). Use \"Or upload a selfie photo\" below instead.",
    errPermission: "Camera permission was denied. Allow camera access in your browser settings, or upload a selfie below.",
    scanTitle: "Finding your photos",
    scanSub: "Comparing your selfie privately on your device…",
    doneFound: (n: number) => `${n} ${n === 1 ? "photo" : "photos"} found`,
    doneNone: "No matching photos found",
    doneNoneSub: "Try a brighter, front-facing selfie or upload another photo.",
    doneFoundSub: "Tap any photo below to download it in full resolution.",
    oneFaceErr: "Please use a clear selfie with exactly one visible face.",
    searchErr: "Matching could not finish. Check your connection and try again.",
    tryAgain: "Try again",
    takeSelfie: "Take selfie",
    scanAgain: "Scan again",
    uploadAlt: "Or upload a selfie photo",
    privacy: "A quick step to keep your photos private.",
    studioTest: "Studio test: add local event photos",
    addedCount: (n: number) => `${n} added`,
    download: "Download",
    backEvent: "Back to event",
    allEvents: "All events",
    consentTitle: "Face Search Consent",
    consentBody:
      "To find your photos in this event, Suhail needs your permission to scan your face using your camera or an uploaded selfie.",
    consentPoints: [
      "Your selfie is used only to match your face against photos in this event.",
      "Your selfie and facial data are not stored or shared after the search.",
      "You can close this page or cancel at any time.",
    ],
    consentAgree: "I Agree & Scan Face",
    consentDecline: "Cancel",
  },
  ar: {
    topLabel: "لحظة لالتقاط سيلفي",
    startingTitle: "جارٍ تشغيل الكاميرا",
    startingSub: "يرجى السماح بالوصول إلى الكاميرا عند ظهور الطلب.",
    liveTitle: "وسّط وجهك داخل الإطار",
    liveSub: "انظر مباشرة إلى الكاميرا بإضاءة واضحة ثم التقط الصورة.",
    errTitle: "تعذّر تشغيل الكاميرا",
    errSub: "أغلق التطبيقات الأخرى التي تستخدم الكاميرا، ثم حاول مجدداً.",
    errInsecure: "يتطلب تشغيل الكاميرا اتصال HTTPS (أو localhost). يمكنك رفع صورة سيلفي من جهازك أدناه.",
    errPermission: "تم رفض إذن الكاميرا. اسمح بالوصول من إعدادات المتصفح أو ارفع صورة سيلفي أدناه.",
    scanTitle: "جارٍ البحث عن صورك",
    scanSub: "تتم مطابقة صورتك بخصوصية كاملة على جهازك…",
    doneFound: (n: number) => `تم العثور على ${n} صور`,
    doneNone: "لم يتم العثور على صور مطابقة",
    doneNoneSub: "جرّب صورة سيلفي أوضح ومباشرة للوجه أو ارفع صورة أخرى.",
    doneFoundSub: "اضغط على أي صورة أدناه لتنزيلها بالدقة الكاملة.",
    oneFaceErr: "يرجى استخدام صورة سيلفي واضحة تحتوي على وجه واحد فقط.",
    searchErr: "تعذّرت المطابقة. تحقق من الاتصال وحاول مجدداً.",
    tryAgain: "حاول مجدداً",
    takeSelfie: "التقاط سيلفي",
    scanAgain: "بحث جديد",
    uploadAlt: "أو ارفع صورة سيلفي من جهازك",
    privacy: "خطوة سريعة للحفاظ على خصوصية صورك.",
    studioTest: "اختبار الاستوديو: إضافة صور مناسبة",
    addedCount: (n: number) => `تمت إضافة ${n}`,
    download: "تنزيل",
    backEvent: "العودة للمناسبة",
    allEvents: "جميع المناسبات",
    consentTitle: "الموافقة على البحث بالوجه",
    consentBody:
      "للعثور على صورك في هذه المناسبة، يحتاج سهيل إلى موافقتك لمسح وجهك عبر الكاميرا أو عبر صورة سيلفي ترفعها.",
    consentPoints: [
      "تُستخدم صورة السيلفي فقط لمطابقة وجهك مع صور هذه المناسبة.",
      "لا يتم حفظ صورتك أو بيانات وجهك أو مشاركتها بعد انتهاء البحث.",
      "يمكنك إغلاق الصفحة أو الإلغاء في أي وقت.",
    ],
    consentAgree: "أوافق وابدأ مسح الوجه",
    consentDecline: "إلغاء",
  },
} satisfies Record<Lang, unknown>;

const fill: Style = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };
const column: Style = { display: "flex", flexDirection: "column", alignItems: "center" };

type CameraErrorReason = "insecure" | "permission" | "other" | null;

/** Owns the camera stream. A stream that resolves after stop() or unmount is closed immediately. */
function useCamera(enabled: boolean) {
  const dispatch = useAppDispatch();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const request = useRef(0);
  const [cameraError, setCameraError] = useState<CameraErrorReason>(null);

  const stop = useCallback(() => {
    request.current++;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const start = useCallback(async () => {
    stop();
    const id = request.current;
    setCameraError(null);
    dispatch(cameraStarting());

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError("insecure");
      dispatch(setPhase("error"));
      return;
    }

    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch (constraintErr) {
        const name = constraintErr instanceof DOMException ? constraintErr.name : "";
        if (name === "OverconstrainedError" || name === "NotFoundError") {
          stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        } else {
          throw constraintErr;
        }
      }
      if (id !== request.current) return stream.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      if (id === request.current) dispatch(setPhase("live"));
    } catch (err) {
      if (id === request.current) {
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          setCameraError("permission");
        } else if (!window.isSecureContext) {
          setCameraError("insecure");
        } else {
          setCameraError("other");
        }
        dispatch(setPhase("error"));
      }
    }
  }, [dispatch, stop]);

  useEffect(() => {
    if (!enabled) {
      stop();
      return;
    }
    void start();
    return stop;
  }, [enabled, start, stop]);

  return { videoRef, start, stop, cameraError };
}

export default function FaceSearch() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const lang = useLang();
  const { mobile } = useViewport();
  const eventId = useSearchParams()[0].get("event");
  const albums = useAppSelector((s) => s.gallery.events);
  const activeEvent = albums.find((a) => a.id === eventId);
  const t = COPY[lang];
  const [consentGiven, setConsentGiven] = useState(false);
  const { phase, previewUrl, found, error } = useAppSelector((s) => s.faceSearch);
  const { videoRef, start, stop, cameraError } = useCamera(consentGiven);
  const fileInput = useRef<HTMLInputElement>(null);
  const objectUrls = useRef(new Set<string>());
  const scan = useRef(0);
  const scanning = phase === "scanning";

  const createUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    objectUrls.current.add(url);
    return url;
  };

  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      scan.current++; // ignore a match still in flight
      urls.forEach((url) => URL.revokeObjectURL(url));
      dispatch(resetFaceSearch());
    };
  }, [dispatch]);

  const close = useCallback(() => {
    stop();
    navigate(activeEvent ? `/gallery/${activeEvent.id}` : "/galleries");
  }, [navigate, activeEvent, stop]);

  useKeyDown(
    useCallback(
      (e: KeyboardEvent) => {
        if (e.key === "Escape") close();
      },
      [close],
    ),
  );

  const runMatch = async (selfie: Blob) => {
    if (!consentGiven) return;
    const id = ++scan.current;
    const url = createUrl(selfie);
    stop();
    dispatch(scanStarted(url));
    try {
      const hits = await searchFaces(selfie, activeEvent?.id ?? eventId);
      if (id === scan.current) dispatch(scanFinished({ found: hits }));
    } catch (err) {
      if (id !== scan.current) return;
      if (err instanceof ApiError && err.status === 422 && err.code === "one_face_required") {
        dispatch(scanFinished({ error: "oneFace" }));
      } else {
        dispatch(scanFinished({ error: "search" }));
      }
    }
  };

  const capture = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const size = Math.min(video.videoWidth, video.videoHeight);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    canvas
      .getContext("2d")!
      .drawImage(video, (video.videoWidth - size) / 2, (video.videoHeight - size) / 2, size, size, 0, 0, size, size);
    canvas.toBlob((blob) => blob && void runMatch(blob), "image/jpeg", 0.92);
  };

  const onSelfieFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void runMatch(file);
  };

  const errSub =
    cameraError === "insecure"
      ? t.errInsecure
      : cameraError === "permission"
        ? t.errPermission
        : t.errSub;

  const [heading, subtitle] = {
    starting: [t.startingTitle, t.startingSub],
    live: [t.liveTitle, t.liveSub],
    error: [t.errTitle, errSub],
    scanning: [t.scanTitle, t.scanSub],
    done: [
      found.length ? t.doneFound(found.length) : t.doneNone,
      error === "oneFace" ? t.oneFaceErr : error === "search" ? t.searchErr : found.length ? t.doneFoundSub : t.doneNoneSub,
    ],
  }[phase];

  const primary = {
    live: { onClick: capture, Icon: CameraIcon, label: t.takeSelfie },
    scanning: { onClick: undefined, Icon: null, label: t.scanTitle },
    starting: { onClick: start, Icon: RetryIcon, label: t.tryAgain },
    error: { onClick: start, Icon: RetryIcon, label: t.tryAgain },
    done: { onClick: start, Icon: RetryIcon, label: t.scanAgain },
  }[phase];

  const dots = [phase === "starting" || phase === "live", scanning, phase === "done"];

  return (
    <section aria-live="polite" style={{ position: "relative", minHeight: "100svh", background: C.white, color: C.navy, display: "flex", flexDirection: "column" }}>
      <CornerTicks inset={10} size={11} width={1} color="rgba(13, 27, 42, 0.22)" style={{ position: "fixed", zIndex: 4 }} />

      <header
        style={{
          position: "relative",
          zIndex: 5,
          height: 54,
          padding: mobile ? "0 18px" : "0 28px",
          borderBottom: "1px solid #f0eee9",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.84rem", fontWeight: 500, color: "#2f3c4c" }}>
          <span>{t.topLabel}</span>
          {activeEvent && (
            <>
              <em aria-hidden="true" style={{ fontStyle: "normal", opacity: 0.45 }}>
                ·
              </em>
              <Hoverable
                as={Link}
                to={`/gallery/${activeEvent.id}`}
                style={{ color: C.brassDeep, fontWeight: 600 }}
                hoverStyle={{ textDecoration: "underline" }}
              >
                {lang === "ar" ? activeEvent.arName : activeEvent.name}
              </Hoverable>
            </>
          )}
        </div>
        <Hoverable
          as="button"
          type="button"
          onClick={close}
          aria-label={activeEvent ? t.backEvent : t.allEvents}
          style={{ width: 34, height: 34, borderRadius: 8, display: "grid", placeItems: "center", color: "#1f2d3d", transition: "background 0.2s" }}
          hoverStyle={{ background: "#f3f1ec" }}
        >
          <CloseIcon size={18} />
        </Hoverable>
      </header>

      <div style={{ ...column, flex: 1, justifyContent: "space-between", padding: mobile ? "22px 16px 26px" : "28px 24px 30px", gap: mobile ? 22 : 28 }}>
        {!consentGiven ? (
          <div style={{ ...column, flex: 1, justifyContent: "center", width: "100%", maxWidth: 460, margin: "0 auto", textAlign: "center", gap: 20 }}>
            <span aria-hidden="true" style={{ color: "#c5a25b", display: "inline-flex" }}>
              <EyeMark width={34} />
            </span>
            <div>
              <h1 style={{ fontFamily: FONT.sans, fontSize: "clamp(1.38rem, 2.4vw, 1.72rem)", fontWeight: 700, letterSpacing: "-0.015em", color: C.navy }}>
                {t.consentTitle}
              </h1>
              <p style={{ marginTop: 10, fontSize: "0.92rem", color: "#4f5e70", lineHeight: 1.6 }}>
                {t.consentBody}
              </p>
            </div>

            <div
              style={{
                width: "100%",
                textAlign: lang === "ar" ? "right" : "left",
                background: "#faf8f4",
                border: "1px solid rgba(197, 162, 91, 0.36)",
                borderRadius: 12,
                padding: "16px 18px",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              {t.consentPoints.map((point) => (
                <div key={point} style={{ display: "flex", alignItems: "flex-start", gap: 10, fontSize: "0.84rem", color: "#2f3c4c", lineHeight: 1.5 }}>
                  <span style={{ color: "#b89855", marginTop: 2, flexShrink: 0 }}>
                    <ShieldCheckIcon size={16} stroke={1.8} />
                  </span>
                  <span>{point}</span>
                </div>
              ))}
            </div>

            <div style={{ ...column, gap: 10, width: "100%" }}>
              <Hoverable
                as="button"
                type="button"
                onClick={() => setConsentGiven(true)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 9,
                  width: "100%",
                  padding: "13px 26px",
                  borderRadius: 8,
                  background: C.ink,
                  color: C.white,
                  fontSize: "0.92rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "background 0.2s, transform 0.15s",
                }}
                hoverStyle={{ background: C.blueHover, transform: "translateY(-1px)" }}
              >
                <CameraIcon size={18} stroke={1.9} />
                {t.consentAgree}
              </Hoverable>

              <Hoverable
                as="button"
                type="button"
                onClick={close}
                style={{ fontSize: "0.84rem", fontWeight: 500, color: "#6b7888", padding: "6px 12px" }}
                hoverStyle={{ color: C.navy }}
              >
                {t.consentDecline}
              </Hoverable>
            </div>
          </div>
        ) : (
          <>
            <div style={{ ...column, textAlign: "center" }}>
          <span aria-hidden="true" style={{ color: "#c5a25b", display: "inline-flex", marginBottom: 10 }}>
            <EyeMark width={30} />
          </span>
          <h1 style={{ fontFamily: FONT.sans, fontSize: "clamp(1.38rem, 2.4vw, 1.72rem)", fontWeight: 700, letterSpacing: "-0.015em", color: C.navy }}>
            {heading}
          </h1>
          <p style={{ marginTop: 7, fontSize: "0.86rem", color: "#6b7888", maxWidth: 420 }}>{subtitle}</p>
        </div>

        <div style={{ ...column, gap: 10 }}>
          <div
            style={{
              position: "relative",
              width: "min(300px, 76vw)",
              height: "min(300px, 76vw)",
              border: "1px solid rgba(197, 162, 91, 0.36)",
              background: C.white,
              display: "grid",
              placeItems: "center",
            }}
          >
            <CornerTicks inset={-1} size={11} width={2} color={C.navy} style={{ position: "absolute" }} />
            <div aria-hidden="true" style={{ position: "absolute", inset: 10, borderRadius: "50%", border: "1.5px dotted rgba(197, 162, 91, 0.72)", pointerEvents: "none" }} />
            <div
              style={{
                position: "relative",
                width: "calc(100% - 36px)",
                height: "calc(100% - 36px)",
                borderRadius: "50%",
                border: "1px solid rgba(176, 152, 102, 0.85)",
                background: "#f5f3ee",
                overflow: "hidden",
                display: "grid",
                placeItems: "center",
              }}
            >
              <video
                ref={videoRef}
                playsInline
                autoPlay
                muted
                style={{ ...fill, transform: "scaleX(-1)", opacity: phase === "live" ? 1 : 0, transition: "opacity 0.35s ease" }}
              />
              {previewUrl && <img src={previewUrl} alt="Selfie preview" style={fill} />}
              {phase !== "live" && !previewUrl && (
                <span aria-hidden="true" style={{ color: "#b89855", display: "inline-flex" }}>
                  <CameraIcon size={26} stroke={1.4} />
                </span>
              )}
              {scanning && (
                <span
                  aria-hidden="true"
                  style={{
                    position: "absolute",
                    left: 0,
                    right: 0,
                    height: 3,
                    background: "linear-gradient(90deg, transparent, #c5a25b, transparent)",
                    boxShadow: "0 0 14px rgba(197, 162, 91, 0.8)",
                    animation: "suScanSweep 1.3s ease-in-out infinite alternate",
                  }}
                />
              )}
            </div>
          </div>

          <div aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            {dots.map((on, i) => (
              <span key={i} style={{ width: 5, height: 5, borderRadius: "50%", border: "1px solid #c5a25b", background: on ? "#c5a25b" : "transparent" }} />
            ))}
          </div>
        </div>

        <div style={{ ...column, gap: 12 }}>
          <Hoverable
            as="button"
            type="button"
            onClick={primary.onClick}
            disabled={scanning}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 9,
              minWidth: 152,
              padding: "12px 26px",
              borderRadius: 8,
              background: C.ink,
              color: C.white,
              fontSize: "0.9rem",
              fontWeight: 600,
              opacity: scanning ? 0.72 : 1,
              cursor: scanning ? "wait" : "pointer",
              transition: "background 0.2s, transform 0.15s",
            }}
            hoverStyle={scanning ? undefined : { background: C.blueHover, transform: "translateY(-1px)" }}
          >
            {primary.Icon ? (
              <primary.Icon stroke={1.9} />
            ) : (
              <span
                aria-hidden="true"
                style={{ width: 14, height: 14, borderRadius: "50%", border: "2px solid rgba(255, 255, 255, 0.3)", borderTop: `2px solid ${C.white}`, animation: "suSpin 0.8s linear infinite" }}
              />
            )}
            {primary.label}
          </Hoverable>

          <input ref={fileInput} type="file" accept="image/*" onChange={onSelfieFile} hidden />
          <Hoverable
            as="button"
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={scanning}
            style={{ fontSize: "0.82rem", fontWeight: 500, color: "#4f5e70", textDecoration: "underline", textUnderlineOffset: 3 }}
            hoverStyle={scanning ? undefined : { color: C.navy }}
          >
            {t.uploadAlt}
          </Hoverable>

          <p style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.76rem", color: "#8492a2", marginTop: 2 }}>
            <ShieldCheckIcon size={14} stroke={1.6} />
            {t.privacy}
          </p>
        </div>

            {found.length > 0 && (
              <div style={{ width: "100%", maxWidth: 960, marginTop: 8 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 16 }}>
                  {found.map((match, i) => (
                    <div key={match.id} style={{ position: "relative", borderRadius: 10, overflow: "hidden", border: "1px solid rgba(14, 27, 44, 0.1)", background: "#f5f3ee" }}>
                      <img src={match.thumbnailUrl || match.previewUrl} alt={`Matched event photo ${i + 1}`} style={{ width: "100%", aspectRatio: "4 / 3", objectFit: "cover" }} />
                      <Hoverable
                        as="a"
                        href={match.downloadUrl}
                        download={match.filename || true}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display: "block", textAlign: "center", padding: "9px 12px", fontSize: "0.82rem", fontWeight: 600, color: "#0e1b2c", background: C.white }}
                        hoverStyle={{ background: "#0e1b2c", color: C.white }}
                      >
                        {t.download}
                      </Hoverable>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
