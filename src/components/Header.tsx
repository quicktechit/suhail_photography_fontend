import { useRef, useCallback, type MouseEvent } from "react";
import { Link, useLocation, useMatch } from "react-router-dom";
import { COPY } from "../data";
import { useScrollFrame } from "../hooks";
import { useAppDispatch, useAppSelector, useLang, useViewport } from "../store";
import { openBooking, setMenuOpen, setScrolled, toggleLang } from "../store/uiSlice";
import { C, EASE, gutter, type Style } from "../theme";
import { Hoverable } from "./ui";

/** Updates the store's `scrolled` flag and draws the progress bar without re-rendering on each frame. */
function ScrollBar() {
  const rtl = useLang() === "ar";
  const dispatch = useAppDispatch();
  const ref = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useScrollFrame(
    useCallback(() => {
      dispatch(setScrolled(window.scrollY > 48));
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / max));
      if (ref.current) ref.current.style.transform = `scaleX(${progress.toFixed(4)})`;
    }, [dispatch, pathname]),
  );

  return (
    <div
      ref={ref}
      aria-hidden="true"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        height: 2.5,
        zIndex: 80,
        background: `linear-gradient(90deg, ${C.brass}, ${C.brassSoft}, ${C.accent})`,
        transformOrigin: rtl ? "right center" : "left center",
        pointerEvents: "none",
      }}
    />
  );
}

function NavItem({ to, children, end }: { to: string; children: string; end?: boolean }) {
  const active = useMatch({ path: to, end: end ?? false }) !== null;
  return <UnderlineLink as={Link} to={to} active={active} label={children} />;
}

function UnderlineLink({
  as,
  label,
  active = false,
  ...rest
}: {
  as: typeof Link | "a";
  label: string;
  active?: boolean;
  to?: string;
  href?: string;
  onClick?: (e: MouseEvent) => void;
}) {
  const on: Style = { opacity: 1, color: C.brassSoft };
  return (
    <Hoverable
      {...(rest as object)}
      as={as as "a"}
      aria-current={active ? "page" : undefined}
      style={{
        position: "relative",
        padding: "6px 0",
        opacity: 0.85,
        transition: "opacity 0.25s, color 0.25s",
        ...(active ? on : null),
      }}
      hoverStyle={on}
    >
      {(hovered) => (
        <>
          {label}
          <span
            data-deco
            style={{
              position: "absolute",
              insetInline: 0,
              bottom: 0,
              height: 1.5,
              background: C.brass,
              transform: `scaleX(${hovered || active ? 1 : 0})`,
              transition: `transform 0.3s ${EASE}`,
            }}
          />
        </>
      )}
    </Hoverable>
  );
}

function scrollToSection(id: string) {
  return (e: MouseEvent) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };
}

export default function Header() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const viewport = useViewport();
  const { mobile, tablet } = viewport;
  const scrolled = useAppSelector((s) => s.ui.scrolled);
  const menuOpen = useAppSelector((s) => s.ui.menuOpen);
  const isHome = useLocation().pathname === "/";
  const t = COPY[lang];
  const homeLabel = lang === "ar" ? "الرئيسية" : "Home";

  const solid = !isHome || scrolled;
  const height = mobile ? (scrolled || !solid ? 64 : 66) : solid ? 66 : 74;
  const background = mobile && menuOpen ? "#1b343a" : solid ? C.ink : undefined;

  const drawerItem: Style = {
    textAlign: "start",
    padding: "12px 0",
    borderBottom: "1px solid rgba(252, 250, 245, 0.08)",
    fontSize: "1.05rem",
    color: C.paper,
  };
  const bar = (angle: number, y: number): Style => ({
    width: 18,
    height: 1.5,
    background: C.paper,
    transition: "transform 0.3s",
    transform: menuOpen ? `translateY(${y}px) rotate(${angle}deg)` : undefined,
  });

  return (
    <>
      <ScrollBar />
      <header
        style={{
          position: "fixed",
          top: 0,
          insetInline: 0,
          zIndex: 60,
          height,
          padding: mobile ? "0 16px" : `0 ${gutter(viewport)}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 24,
          color: C.paper,
          background,
          backdropFilter: solid ? "blur(14px)" : undefined,
          WebkitBackdropFilter: solid ? "blur(14px)" : undefined,
          borderBottom: `1px solid ${solid ? "rgba(212, 166, 80, 0.28)" : "rgba(201, 154, 69, 0.12)"}`,
          transition: mobile
            ? "background 0.35s ease"
            : `background 0.4s ${EASE}, border-color 0.4s, height 0.35s`,
        }}
      >
        <Hoverable
          as={Link}
          to="/"
          aria-label={t.brandFull}
          style={{ display: "inline-flex", alignItems: "center", gap: mobile ? 8 : 10, whiteSpace: "nowrap" }}
        >
          {(hovered) => (
            <img
              src="./logo-light.png"
              alt={t.brandFull}
              style={{
                height: mobile ? 42 : 65,
                width: "auto",
                objectFit: "contain",
                transform: hovered ? "scale(1.03)" : undefined,
                transition: `transform 0.35s ${EASE}, opacity 0.25s`,
              }}
            />
          )}
        </Hoverable>

        <nav
          aria-label="Primary navigation"
          style={{ display: tablet ? "none" : "flex", alignItems: "center", gap: 28, fontSize: "0.9rem", fontWeight: 500 }}
        >
          {isHome ? (
            <>
              <UnderlineLink
                as={Link}
                to="/"
                label={homeLabel}
                onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              />
              <NavItem to="/galleries">{t.nav.eventPhotos}</NavItem>
              <UnderlineLink as="a" href="#packages" label={t.nav.packages} onClick={scrollToSection("packages")} />
            </>
          ) : (
            <>
              <NavItem to="/" end>
                {homeLabel}
              </NavItem>
              <NavItem to="/galleries">{t.nav.eventPhotos}</NavItem>
              <NavItem to="/packages">{t.nav.packages}</NavItem>
            </>
          )}
          <NavItem to="/face-search">{t.nav.faceSearch}</NavItem>
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <Hoverable
            as="button"
            type="button"
            aria-label="Toggle language"
            onClick={() => dispatch(toggleLang())}
            style={{
              padding: "6px 13px",
              borderRadius: 8,
              border: "1px solid rgba(228, 193, 122, 0.35)",
              fontSize: "0.78rem",
              fontWeight: 600,
              transition: "border-color 0.25s, background 0.25s",
            }}
            hoverStyle={{ border: `1px solid ${C.brassSoft}`, background: "rgba(201, 154, 69, 0.16)" }}
          >
            {lang === "en" ? "عربي" : "EN"}
          </Hoverable>

          <Hoverable
            as="button"
            type="button"
            onClick={() => dispatch(openBooking())}
            style={{
              display: tablet ? "none" : "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "8px 18px",
              borderRadius: 8,
              background: `linear-gradient(135deg, ${C.brass}, ${C.brassSoft})`,
              color: C.ink,
              fontSize: "0.84rem",
              fontWeight: 700,
              transition: `transform 0.25s ${EASE}, box-shadow 0.25s`,
            }}
            hoverStyle={{ transform: "translateY(-2px)", boxShadow: "0 10px 24px -10px rgba(201, 154, 69, 0.7)" }}
          >
            {t.nav.book}
          </Hoverable>

          <button
            type="button"
            aria-label="Menu"
            aria-expanded={menuOpen}
            onClick={() => dispatch(setMenuOpen(!menuOpen))}
            style={{
              display: tablet ? "inline-flex" : "none",
              width: 40,
              height: 40,
              borderRadius: 8,
              border: "1px solid rgba(228, 193, 122, 0.3)",
              alignItems: "center",
              justifyContent: "center",
              flexDirection: "column",
              gap: 5,
            }}
          >
            <span style={bar(45, 3.25)} />
            <span style={bar(-45, -3.25)} />
          </button>
        </div>
      </header>

      {menuOpen && (
        <nav
          aria-label="Mobile menu"
          style={{
            position: "fixed",
            inset: "66px 0 auto",
            zIndex: 55,
            background: C.ink,
            padding: `20px ${gutter(viewport)} 28px`,
            display: "flex",
            flexDirection: "column",
            gap: 4,
            borderBottom: "1px solid rgba(201, 154, 69, 0.25)",
          }}
        >
          {[
            ["/", homeLabel],
            ["/galleries", t.nav.eventPhotos],
            ["/face-search", t.nav.faceSearch],
            ["/packages", t.nav.packages],
          ].map(([to, label]) => (
            <Link key={to} to={to} style={drawerItem} onClick={() => dispatch(setMenuOpen(false))}>
              {label}
            </Link>
          ))}
          <button
            type="button"
            style={{ ...drawerItem, color: C.brassSoft, fontWeight: 700 }}
            onClick={() => dispatch(openBooking())}
          >
            {t.nav.book} →
          </button>
        </nav>
      )}
    </>
  );
}
