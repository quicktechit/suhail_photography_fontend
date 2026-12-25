export type Lang = "en" | "ar";
export type Localized = Record<Lang, string>;
export type PackageName = string;

export interface PhotoItem {
  id: string;
  filename: string;
  previewUrl: string;
  thumbnailUrl: string;
  downloadUrl?: string;
}

export interface Album {
  id: string;
  uuid?: string;
  code: string;
  name: string;
  arName: string;
  date: string;
  arDate: string;
  venue: string;
  arVenue: string;
  tag: Localized;
  description: Localized;
  coverUrl?: string;
  photoCount?: number;
  accessMode?: "public" | "pin_protected" | "face_only";
  faceSearchRequired?: boolean;
  photos: string[];
  photoItems?: PhotoItem[];
}

export interface Package {
  id?: number;
  slug?: string;
  name: PackageName;
  arName: string;
  tag: string;
  arTag?: string;
  price: number;
  featured?: boolean;
  items: string[];
  arItems?: string[];
}

export const COPY = {
  en: {
    brandFull: "Suhail for Photography Services",
    nav: {
      eventPhotos: "Your event photos",
      faceSearch: "Face Search",
      packages: "Packages",
      book: "Book Event",
    },
    footer: {
      statement:
        "Luxury wedding photography, cinema, and intelligent guest photo delivery based in Doha, Qatar.",
      contact: "Book / Inquire",
      rights: "Suhail for Photography Services. All rights reserved.",
    },
    modal: {
      title: "Reserve Your Celebration Date",
      subtitle:
        "Share your event details and our Doha studio coordinator will reach out within 2 hours.",
      name: "Your Name",
      phone: "Phone / WhatsApp",
      date: "Event Date",
      pkg: "Preferred Package",
      notes: "Venue or Notes",
      submit: "Send Inquiry",
      sentTitle: "Inquiry Received",
      sentBody:
        "Thank you! Our Doha studio team has noted your preferred date and will contact you shortly.",
      close: "Close",
    },
  },
  ar: {
    brandFull: "سهيل لخدمات التصوير",
    nav: {
      eventPhotos: "صور مناسبتك",
      faceSearch: "البحث بالوجه",
      packages: "الباقات",
      book: "احجز موعدك",
    },
    footer: {
      statement:
        "تصوير فاخر للأعراس وأفلام سينمائية وتسليم ذكي لصور الضيوف في الدوحة، قطر.",
      contact: "حجز واستفسار",
      rights: "سهيل لخدمات التصوير. جميع الحقوق محفوظة.",
    },
    modal: {
      title: "احجز موعد مناسبتك",
      subtitle:
        "أرسل تفاصيل الحفل وسيتواصل معك منسّق الاستوديو في الدوحة خلال ساعتين.",
      name: "الاسم الكامل",
      phone: "رقم الجوال / واتساب",
      date: "تاريخ المناسبة",
      pkg: "الباقة المفضلة",
      notes: "اسم القاعة أو ملاحظات إضافية",
      submit: "إرسال الطلب",
      sentTitle: "تم استلام طلبك بنجاح",
      sentBody:
        "شكراً لتواصلك مع سهيل! سيتواصل معك فريقنا في الدوحة قريباً لتأكيد التفاصيل.",
      close: "إغلاق",
    },
  },
};

export const WHATSAPP_NUMBER = "97466555087";

export function getWhatsAppUrl(lang: Lang, packageName?: string) {
  const message = packageName
    ? lang === "ar"
      ? `مرحباً سهيل لخدمات التصوير، أود حجز باقة ${packageName}. هل يمكنكم مشاركتي بالتوفر والتفاصيل؟`
      : `Hello Suhail Photography, I would like to reserve the ${packageName} package. Could you please share availability and details?`
    : lang === "ar"
      ? "مرحباً سهيل لخدمات التصوير، أود حجز موعد لمناسبتي. هل يمكنكم مشاركتي بالتوفر والتفاصيل؟"
      : "Hello Suhail Photography, I would like to reserve a date for my event. Could you please share availability and details?";
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
