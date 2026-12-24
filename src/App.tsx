import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import BookingModal from "./components/BookingModal";
import Footer from "./components/Footer";
import Header from "./components/Header";
import { PageLoader } from "./components/ui";
import EventGallery from "./user/EventGallery";
import Galleries from "./user/Galleries";
import Home from "./user/Home";
import Packages from "./user/Packages";
import { useAppDispatch, useAppSelector, useLang } from "./store";
import { loadEvents, loadPackages } from "./store/gallerySlice";
import { readViewport, setMenuOpen, setViewport } from "./store/uiSlice";
import { FONT } from "./theme";

// face-api is large, so it only loads when the finder is opened.
const FaceSearch = lazy(() => import("./user/FaceSearch"));

export default function App() {
  const { pathname } = useLocation();
  const dispatch = useAppDispatch();
  const lang = useLang();
  const eventsStatus = useAppSelector((s) => s.gallery.eventsStatus);
  const packagesStatus = useAppSelector((s) => s.gallery.packagesStatus);
  const isFaceSearch = pathname === "/face-search";

  useEffect(() => {
    if (eventsStatus === "idle") void dispatch(loadEvents());
    if (packagesStatus === "idle") void dispatch(loadPackages());
  }, [dispatch, eventsStatus, packagesStatus]);

  useEffect(() => {
    const onResize = () => dispatch(setViewport(readViewport()));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [dispatch]);

  useEffect(() => {
    window.scrollTo(0, 0);
    dispatch(setMenuOpen(false));
  }, [pathname, dispatch]);

  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} style={{ fontFamily: lang === "ar" ? FONT.rtl : undefined }}>
      {!isFaceSearch && <Header />}
      <main key={pathname} style={{ animation: "fadeIn 0.5s ease" }}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/galleries" element={<Galleries />} />
            <Route path="/albums" element={<Galleries />} />
            <Route path="/gallery/:id" element={<EventGallery />} />
            <Route path="/face-search" element={<FaceSearch />} />
            <Route path="/packages" element={<Packages />} />
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </main>
      {!isFaceSearch && <Footer />}
      <BookingModal />
    </div>
  );
}
