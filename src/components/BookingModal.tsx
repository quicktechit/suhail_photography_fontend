import { useCallback, useState, type FormEvent, type ReactNode } from "react";
import { ApiError, submitBooking } from "../api/client";
import { COPY, type PackageName } from "../data";
import { useBodyScrollLock, useKeyDown } from "../hooks";
import { useAppDispatch, useAppSelector, useLang, useViewport } from "../store";
import { closeBooking, setBookingPackage, setBookingSent } from "../store/uiSlice";
import { C, FONT, type Style } from "../theme";
import { Button } from "./ui";

const control: Style = {
  width: "100%",
  padding: "10px 14px",
  borderRadius: 10,
  border: "1px solid rgba(19, 44, 51, 0.18)",
  background: "#fff",
  font: "inherit",
  color: C.ink,
};
const heading: Style = { fontFamily: FONT.display, fontSize: "1.9rem", paddingInlineEnd: 36 };
const sub: Style = { marginTop: 6, fontSize: "0.9rem", color: C.inkMuted };

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: "grid", gap: 5, fontSize: "0.84rem", fontWeight: 600 }}>
      {label}
      {children}
    </label>
  );
}

export default function BookingModal() {
  const dispatch = useAppDispatch();
  const lang = useLang();
  const { mobile } = useViewport();
  const { open, sent, pkg } = useAppSelector((s) => s.ui.booking);
  const packages = useAppSelector((s) => s.gallery.packages);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const t = COPY[lang].modal;
  const ar = lang === "ar";

  const close = useCallback(() => {
    setSubmitError(null);
    dispatch(closeBooking());
  }, [dispatch]);
  useBodyScrollLock(open);
  useKeyDown(
    useCallback(
      (e: KeyboardEvent) => {
        if (open && e.key === "Escape") close();
      },
      [open, close],
    ),
  );

  if (!open) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitting(true);
    const selectedPkg = packages.find((p) => p.name === pkg) ?? packages[0];
    try {
      await submitBooking({
        customer_name: name.trim(),
        phone_whatsapp: phone.trim(),
        event_date: date,
        package: selectedPkg?.id ?? null,
        notes: notes.trim(),
        preferred_language: lang,
      });
      setName("");
      setPhone("");
      setDate("");
      setNotes("");
      dispatch(setBookingSent(true));
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        setSubmitError(
          ar
            ? "تم إرسال عدة طلبات مؤخراً. يرجى المحاولة بعد قليل."
            : "Too many requests sent recently. Please try again shortly.",
        );
      } else {
        setSubmitError(
          ar
            ? "تعذّر إرسال الطلب. تحقق من البيانات وحاول مجدداً."
            : "Could not send inquiry. Please check your details and try again.",
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={close}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 130,
        background: "rgba(6, 16, 19, 0.82)",
        backdropFilter: "blur(10px)",
        display: "flex",
        alignItems: "flex-start",
        justifyContent: "center",
        padding: mobile ? 16 : 20,
        overflowY: "auto",
        overscrollBehavior: "contain",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(100%, 490px)",
          margin: "auto 0",
          maxHeight: `calc(100dvh - ${mobile ? 32 : 40}px)`,
          overflowY: "auto",
          overscrollBehavior: "contain",
          background: C.paper,
          color: C.ink,
          borderRadius: 20,
          padding: mobile ? "24px 20px" : 30,
          position: "relative",
          border: "1px solid rgba(201, 154, 69, 0.45)",
        }}
      >
        <button
          type="button"
          onClick={close}
          aria-label={t.close}
          style={{
            position: "absolute",
            top: 16,
            insetInlineEnd: 16,
            width: 34,
            height: 34,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            background: "rgba(19, 44, 51, 0.08)",
            fontSize: "1.2rem",
          }}
        >
          ×
        </button>

        {sent ? (
          <div style={{ textAlign: "center", padding: "18px 0" }}>
            <h3 style={heading}>{t.sentTitle}</h3>
            <p style={{ ...sub, marginTop: 12 }}>{t.sentBody}</p>
            <Button
              variant="navy"
              style={{ marginTop: 24 }}
              onClick={() => {
                dispatch(setBookingSent(false));
                close();
              }}
            >
              {t.close}
            </Button>
          </div>
        ) : (
          <>
            <h3 style={heading}>{t.title}</h3>
            <p style={sub}>{t.subtitle}</p>
            <form onSubmit={submit} style={{ marginTop: 20, display: "grid", gap: 13 }}>
              <Field label={t.name}>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={control}
                  placeholder={ar ? "أدخل اسمك" : "Enter your Name"}
                />
              </Field>
              <Field label={t.phone}>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  style={control}
                  placeholder={ar ? "أدخل رقم هاتفك" : "Enter your Phone number"}
                />
              </Field>
              <Field label={t.date}>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  style={control}
                />
              </Field>
              <Field label={t.pkg}>
                <select
                  value={(packages.find((p) => p.name === pkg) ?? packages[0])?.name ?? ""}
                  style={control}
                  onChange={(e) => dispatch(setBookingPackage(e.target.value as PackageName))}
                >
                  {packages.length === 0 ? (
                    <option value="">{ar ? "بدون باقة محددة" : "No package selected"}</option>
                  ) : (
                    packages.map((p) => (
                      <option key={p.id ?? p.name} value={p.name}>
                        {ar ? p.arName : p.name} — QAR {p.price.toLocaleString()}
                      </option>
                    ))
                  )}
                </select>
              </Field>
              <Field label={t.notes}>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  style={control}
                  placeholder={ar ? "اسم الفندق أو القاعة في الدوحة..." : "Venue in Doha, guest count..."}
                />
              </Field>
              {submitError && (
                <p role="alert" style={{ fontSize: "0.84rem", color: "#b42318", fontWeight: 500 }}>
                  {submitError}
                </p>
              )}
              <Button variant="navy" type="submit" disabled={submitting} style={{ marginTop: 6 }}>
                {submitting ? (ar ? "جارٍ الإرسال..." : "Sending...") : t.submit}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
