import { Button, Kicker, Reveal, titleStyle } from "../components/ui";
import { useAppDispatch, useAppSelector, useLang, useViewport } from "../store";
import { openBooking } from "../store/uiSlice";
import { C, FONT, gutter } from "../theme";

export default function Packages() {
  const dispatch = useAppDispatch();
  const viewport = useViewport();
  const ar = useLang() === "ar";
  const packages = useAppSelector((s) => s.gallery.packages);
  const packagesStatus = useAppSelector((s) => s.gallery.packagesStatus);

  return (
    <section
      style={{
        minHeight: "85vh",
        padding: `118px ${gutter(viewport)} 92px`,
        color: C.ink,
        backgroundColor: C.ivory,
        backgroundImage:
          'linear-gradient(rgba(247, 243, 235, 0.6), rgba(247, 243, 235, 0.6)), url("./watermark-star.png")',
        backgroundRepeat: "no-repeat",
        backgroundPosition: "left center",
        backgroundSize: `100% 100%, auto ${viewport.small ? "min(28%, 200px)" : "min(52%, 440px)"}`,
      }}
    >
      <div style={{ marginBottom: 40, maxWidth: 680 }}>
        <Kicker>{ar ? "باقات التصوير" : "Investment & Coverage"}</Kicker>
        <h2 style={titleStyle(ar)}>{ar ? "باقات مصممة لليلتكم" : "Signature Wedding Packages"}</h2>
        <p style={{ marginTop: 12, opacity: 0.78, fontSize: "1.02rem" }}>
          {ar
            ? "خيارات مرنة للتصوير الفوتوغرافي والسينمائي وبوابة البحث بالوجه للضيوف في الدوحة."
            : "Tailored photography, 4K wedding cinema, and private AI guest galleries crafted for celebrations in Qatar."}
        </p>
      </div>
      {packages.length === 0 ? (
        <div
          style={{
            padding: "48px 24px",
            borderRadius: 20,
            background: C.paper,
            border: "1px solid rgba(201, 154, 69, 0.25)",
            textAlign: "center",
            opacity: 0.8,
          }}
        >
          {packagesStatus === "loading" || packagesStatus === "idle"
            ? ar
              ? "جارٍ تحميل الباقات..."
              : "Loading packages..."
            : packagesStatus === "failed"
              ? ar
                ? "تعذّر تحميل الباقات. يرجى المحاولة لاحقاً."
                : "Unable to load packages right now. Please try again later."
              : ar
                ? "لا توجد باقات متاحة حالياً."
                : "No packages available yet."}
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 26 }}>
          {packages.map((p, i) => {
            const gold = p.featured ? C.brassSoft : C.brassDeep;
            return (
              <Reveal
                key={p.id ?? p.name}
                delay={i * 120}
                style={{
                  background: p.featured ? C.ink : C.paper,
                  color: p.featured ? C.paper : undefined,
                  padding: "34px 28px",
                  borderRadius: 20,
                  border: "1px solid rgba(201, 154, 69, 0.25)",
                  borderTop: `4px solid ${p.featured ? C.brass : C.ink}`,
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                }}
              >
                <span
                  style={{
                    alignSelf: "flex-start",
                    padding: "4px 12px",
                    borderRadius: 6,
                    fontSize: "0.72rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    background: "rgba(201, 154, 69, 0.18)",
                    color: gold,
                  }}
                >
                  {ar && p.arTag ? p.arTag : p.tag}
                </span>
                <h3 style={{ fontFamily: FONT.display, fontSize: "1.9rem" }}>{ar ? p.arName : p.name}</h3>
                <strong dir="ltr" style={{ fontFamily: FONT.serif, fontSize: "2.2rem", color: gold }}>
                  QAR {p.price.toLocaleString()}
                </strong>
                <ul style={{ listStyle: "none", display: "grid", gap: 9, flex: 1 }}>
                  {(ar && p.arItems?.length ? p.arItems : p.items).map((item) => (
                    <li key={item}>
                      <span data-deco aria-hidden="true" style={{ color: C.brass, fontSize: "0.68rem" }}>
                        {"◆ "}
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
                <Button
                  variant={p.featured ? "paper" : "navy"}
                  style={{ marginTop: 12 }}
                  onClick={() => dispatch(openBooking(p.name))}
                >
                  {ar ? "احجز هذه الباقة" : "Reserve This Package"}
                </Button>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
