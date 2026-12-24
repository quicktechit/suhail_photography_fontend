import {
  useEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type ElementType,
  type ReactNode,
} from "react";
import { useLang, useViewport } from "../store";
import { C, EASE, FONT, type Style } from "../theme";

type HoverableProps<E extends ElementType> = {
  as?: E;
  style?: Style;
  hoverStyle?: Style;
  children?: ReactNode | ((hovered: boolean) => ReactNode);
} & Omit<ComponentPropsWithoutRef<E>, "as" | "style" | "children">;

/** Inline-style replacement for CSS :hover. */
export function Hoverable<E extends ElementType = "div">({
  as,
  style,
  hoverStyle,
  children,
  ...rest
}: HoverableProps<E>) {
  const [hovered, setHovered] = useState(false);
  const Tag = (as ?? "div") as ElementType;
  return (
    <Tag
      {...rest}
      style={hovered ? { ...style, ...hoverStyle } : style}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      {typeof children === "function" ? children(hovered) : children}
    </Tag>
  );
}

const lift = (y: number) => `translateY(${y}px)`;

const BUTTON_VARIANTS = {
  gold: {
    base: {
      background: `linear-gradient(135deg, ${C.brass}, ${C.brassSoft})`,
      color: C.ink,
      boxShadow: "0 14px 30px -12px rgba(201, 154, 69, 0.55)",
    },
    hover: { transform: lift(-2), boxShadow: "0 18px 36px -10px rgba(201, 154, 69, 0.72)" },
  },
  navy: {
    base: { background: C.ink, color: C.paper },
    hover: { transform: lift(-2), background: C.inkSoft, boxShadow: "0 14px 28px -12px rgba(10, 24, 28, 0.55)" },
  },
  paper: {
    base: { background: C.paper, color: C.ink },
    hover: { transform: lift(-2), background: C.brassSoft },
  },
} satisfies Record<string, { base: Style; hover: Style }>;

export function Button<E extends ElementType = "button">({
  as,
  variant,
  style,
  ...rest
}: Omit<HoverableProps<E>, "hoverStyle"> & { variant: keyof typeof BUTTON_VARIANTS }) {
  const { base, hover } = BUTTON_VARIANTS[variant];
  const props = {
    ...(as ? null : { type: "button" }),
    ...rest,
    as: as ?? "button",
    hoverStyle: hover,
    style: {
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
      padding: "14px 28px",
      borderRadius: 10,
      fontWeight: 700,
      fontSize: "0.92rem",
      transition: `transform 0.3s ${EASE}, box-shadow 0.3s, background 0.25s`,
      ...base,
      ...style,
    },
  };
  return <Hoverable {...(props as HoverableProps<ElementType>)} />;
}

export function Kicker({ children, style }: { children: ReactNode; style?: Style }) {
  const rtl = useLang() === "ar";
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        fontSize: rtl ? "0.92rem" : "0.8rem",
        fontWeight: 700,
        letterSpacing: rtl ? 0 : "0.14em",
        textTransform: rtl ? "none" : "uppercase",
        color: C.brassDeep,
        marginBottom: 16,
        ...style,
      }}
    >
      <span data-deco aria-hidden="true" style={{ fontSize: "0.62rem", color: C.brass }}>
        ◆
      </span>
      {children}
    </span>
  );
}

export const titleStyle = (rtl: boolean): Style => ({
  fontFamily: rtl ? '"Amiri", "El Messiri", serif' : FONT.serif,
  fontWeight: rtl ? 700 : 600,
  fontSize: "clamp(2.2rem, 4.4vw, 3.85rem)",
  lineHeight: rtl ? 1.26 : 1.06,
  letterSpacing: rtl ? 0 : "-0.015em",
  whiteSpace: "pre-line",
  textWrap: "balance",
});

/** Fades its content up the first time it scrolls into view. */
export function Reveal({
  children,
  delay = 0,
  style,
  hoverStyle,
}: {
  children: ReactNode;
  delay?: number;
  style?: Style;
  hoverStyle?: Style;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setVisible(true);
        observer.disconnect();
      },
      { threshold: 0.12 },
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      style={{
        ...style,
        opacity: visible ? 1 : 0,
        transform: visible ? "none" : lift(28),
        transition: `opacity 0.8s ${EASE}, transform 0.4s ${EASE}, box-shadow 0.4s`,
        transitionDelay: visible && hovered ? "0ms" : `${delay}ms`,
        ...(visible && hovered ? hoverStyle : null),
      }}
    >
      {children}
    </div>
  );
}

/** Four viewfinder ticks in the corners of the parent box. */
export function CornerTicks({
  inset,
  size,
  width,
  color,
  style,
}: {
  inset: Style["inset"];
  size: number;
  width: number;
  color: string;
  style?: Style;
}) {
  return (
    <div aria-hidden="true" style={{ inset, pointerEvents: "none", ...style }}>
      {(["top left", "top right", "bottom left", "bottom right"] as const).map((corner) => {
        const [v, h] = corner.split(" ") as ["top" | "bottom", "left" | "right"];
        const V = v === "top" ? "Top" : "Bottom";
        const H = h === "left" ? "Left" : "Right";
        return (
          <i
            key={corner}
            style={{
              position: "absolute",
              width: size,
              height: size,
              borderColor: color,
              borderStyle: "solid",
              borderWidth: 0,
              [v]: 0,
              [h]: 0,
              [`border${V}Width`]: width,
              [`border${H}Width`]: width,
            }}
          />
        );
      })}
    </div>
  );
}

export function PageLoader() {
  const { mobile } = useViewport();
  return <div style={{ textAlign: "center", minHeight: "85vh", paddingTop: mobile ? 100 : 118 }}>Loading…</div>;
}
