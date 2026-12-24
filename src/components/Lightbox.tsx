import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { fetchPhotoDownloadUrl } from "../api/client";
import type { PhotoItem } from "../data";
import { useBodyScrollLock, useKeyDown } from "../hooks";
import { useAppDispatch, useAppSelector, useLang, useViewport } from "../store";
import { closePhoto, openPhoto, stepPhoto } from "../store/gallerySlice";
import { C, FONT, type Style } from "../theme";
import { Hoverable } from "./ui";

/** Drag-to-scroll for the thumbnail strip. `wasDragged` swallows the click that ends a drag. */
function useDragScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, scroll: 0, moved: false });
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!dragging) return;
    const move = (e: globalThis.MouseEvent) => {
      const dx = e.clientX - drag.current.x;
      if (Math.abs(dx) > 5) drag.current.moved = true;
      if (ref.current) ref.current.scrollLeft = drag.current.scroll - dx;
    };
    const up = () => setDragging(false);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
    };
  }, [dragging]);

  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0 || !ref.current) return;
    drag.current = { x: e.clientX, scroll: ref.current.scrollLeft, moved: false };
    setDragging(true);
  };
  const wasDragged = () => {
    const { moved } = drag.current;
    drag.current.moved = false;
    return moved;
  };
  return { ref, dragging, onMouseDown, wasDragged };
}

export default function Lightbox({
  photos,
  photoItems,
  eventSlug,
  title,
  caption,
}: {
  photos: string[];
  photoItems?: PhotoItem[];
  eventSlug?: string;
  title: string;
  caption: string;
}) {
  const dispatch = useAppDispatch();
  const ar = useLang() === "ar";
  const { mobile } = useViewport();
  const index = useAppSelector((s) => s.gallery.lightbox);
  const thumbs = useDragScroll();
  const swipeStart = useRef<number | null>(null);
  const [swiping, setSwiping] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const total = photos.length;
  const open = index !== null;

  const step = useCallback((dir: 1 | -1) => dispatch(stepPhoto({ step: dir, total })), [dispatch, total]);
  const close = () => dispatch(closePhoto());

  useBodyScrollLock(open);
  useKeyDown(
    useCallback(
      (e: KeyboardEvent) => {
        if (e.key === "Escape") dispatch(closePhoto());
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      },
      [dispatch, step],
    ),
  );

  useEffect(() => {
    if (index === null) return;
    thumbs.ref.current?.children[index]?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [index, thumbs.ref]);

  if (index === null) return null;

  const endSwipe = (e?: PointerEvent) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    setSwiping(false);
    if (!e || start === null) return;
    const dx = e.clientX - start;
    if (Math.abs(dx) > 45) step(dx < 0 ? 1 : -1);
  };

  const panel: Style = {
    borderRadius: 10,
    display: "grid",
    placeItems: "center",
    cursor: "pointer",
  };
  const navButton = (side: "left" | "right"): Style => ({
    ...panel,
    position: "absolute",
    top: "50%",
    [side]: 10,
    transform: "translateY(-50%)",
    zIndex: 5,
    width: mobile ? 38 : 44,
    height: mobile ? 38 : 44,
    background: "rgba(17, 15, 13, 0.8)",
    border: "1px solid rgba(212, 166, 80, 0.38)",
    color: C.brassSoft,
    fontSize: mobile ? "1.35rem" : "1.6rem",
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={close}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 140,
        background: "rgba(12, 10, 9, 0.95)",
        backdropFilter: "blur(14px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: mobile ? "64px 12px 16px" : "68px 24px 20px",
        overflow: "hidden",
        animation: "fadeIn 0.25s ease",
      }}
    >
      <button
        type="button"
        onClick={close}
        aria-label="Close"
        style={{
          ...panel,
          position: "fixed",
          top: mobile ? 12 : 16,
          insetInlineEnd: mobile ? 12 : 20,
          zIndex: 20,
          width: mobile ? 42 : 44,
          height: mobile ? 42 : 44,
          background: "rgba(17, 15, 13, 0.88)",
          backdropFilter: "blur(8px)",
          border: "1px solid rgba(212, 166, 80, 0.55)",
          color: C.paper,
          fontSize: mobile ? "1.45rem" : "1.5rem",
        }}
      >
        ×
      </button>
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: "min(100%, 940px)", maxHeight: "100%", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}
      >
        <div
          onPointerDown={(e) => {
            if ((e.target as Element).closest("button")) return;
            swipeStart.current = e.clientX;
            setSwiping(true);
          }}
          onPointerUp={endSwipe}
          onPointerCancel={() => endSwipe()}
          onPointerLeave={() => endSwipe()}
          style={{
            position: "relative",
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            userSelect: "none",
            touchAction: "pan-y",
            cursor: swiping ? "grabbing" : "grab",
          }}
        >
          <button type="button" onClick={() => step(-1)} aria-label="Previous photo" style={navButton("left")}>
            ‹
          </button>
          <img
            src={photos[index]}
            alt={title}
            draggable={false}
            style={{
              maxHeight: mobile ? "min(50dvh, calc(100dvh - 250px))" : "min(60vh, calc(100dvh - 260px))",
              maxWidth: "100%",
              width: "auto",
              objectFit: "contain",
              borderRadius: 14,
              border: "1px solid rgba(212, 166, 80, 0.35)",
              pointerEvents: "none",
            }}
          />
          <button type="button" onClick={() => step(1)} aria-label="Next photo" style={navButton("right")}>
            ›
          </button>
        </div>

        <div style={{ marginTop: mobile ? 10 : 14, maxWidth: "100%" }}>
          <h3 style={{ fontFamily: FONT.display, fontSize: mobile ? "1.2rem" : "1.7rem", lineHeight: mobile ? 1.3 : undefined, color: C.paper }}>
            {title}
          </h3>
          <p style={{ fontSize: "0.86rem", color: C.brassSoft }}>
            {caption} · {index + 1} / {total}
          </p>
          <Hoverable
            as="button"
            type="button"
            disabled={downloading}
            onClick={async () => {
              const item = photoItems?.[index];
              let url = item?.downloadUrl || photos[index];
              let filename = item?.filename || "";
              if (eventSlug && item?.id) {
                try {
                  setDownloading(true);
                  const res = await fetchPhotoDownloadUrl(eventSlug, item.id);
                  url = res.downloadUrl;
                  filename = res.filename || filename;
                } catch {
                  // Fall back to preview URL if presign endpoint fails
                } finally {
                  setDownloading(false);
                }
              }
              const a = document.createElement("a");
              a.href = url;
              a.download = filename || "photo";
              a.target = "_blank";
              a.rel = "noopener noreferrer";
              document.body.appendChild(a);
              a.click();
              a.remove();
            }}
            style={{
              display: "inline-block",
              marginTop: 8,
              padding: "7px 16px",
              borderRadius: 7,
              border: "1px solid rgba(212, 166, 80, 0.6)",
              color: C.brassSoft,
              fontSize: "0.82rem",
              fontWeight: 600,
              opacity: downloading ? 0.65 : 1,
            }}
            hoverStyle={{ background: C.brass, color: C.ink }}
          >
            {downloading ? (ar ? "جارٍ التجهيز..." : "Preparing...") : ar ? "تنزيل الصورة" : "Download photo"}
          </Hoverable>
        </div>

        <div
          ref={thumbs.ref}
          onMouseDown={thumbs.onMouseDown}
          onWheel={(e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) e.currentTarget.scrollLeft += e.deltaY;
          }}
          style={{
            marginTop: mobile ? 10 : 14,
            width: "100%",
            display: "flex",
            justifyContent: "safe center",
            gap: mobile ? 8 : 10,
            overflowX: "auto",
            overflowY: "hidden",
            padding: mobile ? "4px 2px" : "6px 4px",
            scrollbarWidth: "none",
            cursor: thumbs.dragging ? "grabbing" : "grab",
            userSelect: "none",
          }}
        >
          {photos.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => {
                if (!thumbs.wasDragged()) dispatch(openPhoto(i));
              }}
              style={{
                flex: "0 0 auto",
                width: mobile ? 52 : 62,
                height: mobile ? 52 : 62,
                borderRadius: mobile ? 8 : 10,
                overflow: "hidden",
                opacity: i === index ? 1 : 0.48,
                border: `2px solid ${i === index ? C.brass : "transparent"}`,
                transform: i === index ? "scale(1.05)" : undefined,
                cursor: "inherit",
                transition: "opacity 0.25s, border-color 0.25s, transform 0.2s",
              }}
            >
              <img src={src} alt="" draggable={false} style={{ width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
