/**
 * Lightweight i18n dictionary supporting English (en), Hindi (hi),
 * and RTL direction verification (ar).
 */

export type SupportedLocale = "en" | "hi" | "ar";

export const LOCALE_META: Record<SupportedLocale, { label: string; dir: "ltr" | "rtl"; intl: string }> = {
  en: { label: "English", dir: "ltr", intl: "en-US" },
  hi: { label: "हिन्दी", dir: "ltr", intl: "hi-IN" },
  ar: { label: "العربية (RTL test)", dir: "rtl", intl: "ar-AE" },
};

const DICTIONARIES: Record<SupportedLocale, Record<string, string>> = {
  en: {
    sponsored: "Sponsored",
    peoplesChoice: "People's Choice — Free",
    claimRankHeading: "Claim the #1 Sponsored Position",
    claimRankCta: "Claim Rank",
    urlPlaceholder: "Public URL, Website or @handle",
    voteFreeHeading: "Vote Free. Support Creators.",
    inquiryOnlyNotice: "Inquiry-only mode: no custodial wallet or escrow is operated. Payments require approved providers.",
    minBidDisclosure: "Minimum $1 entry & $1 increment · Independent balance per period · Server-verified pricing before payment.",
    alreadyFirst: "Already #1",
    websiteLabel: "Website",
    verifyRequired: "Ownership verification required before sponsorship.",
  },
  hi: {
    sponsored: "प्रायोजित",
    peoplesChoice: "लोगों की पसंद — निःशुल्क",
    claimRankHeading: "#1 प्रायोजित स्थान प्राप्त करें",
    claimRankCta: "रैंक प्राप्त करें",
    urlPlaceholder: "पब्लिक URL, वेबसाइट या @handle",
    voteFreeHeading: "निःशुल्क वोट करें। क्रिएटर्स का समर्थन करें।",
    inquiryOnlyNotice: "केवल पूछताछ मोड: कोई कस्टोडियल वॉलेट या एस्क्रो संचालित नहीं है। भुगतान के लिए स्वीकृत प्रदाता आवश्यक हैं।",
    minBidDisclosure: "न्यूनतम $1 प्रवेश और $1 वृद्धि · प्रत्येक अवधि के लिए स्वतंत्र बैलेंस · भुगतान से पहले सर्वर-सत्यापित मूल्य।",
    alreadyFirst: "पहले से #1",
    websiteLabel: "वेबसाइट",
    verifyRequired: "प्रायोजन से पहले स्वामित्व सत्यापन आवश्यक है।",
  },
  ar: {
    sponsored: "مُموَّل",
    peoplesChoice: "اختيار الجمهور — مجاني",
    claimRankHeading: "احجز المركز #1 المُموَّل",
    claimRankCta: "احجز الترتيب",
    urlPlaceholder: "رابط عام أو موقع أو @handle",
    voteFreeHeading: "صوّت مجاناً وادعم صُنّاع المحتوى.",
    inquiryOnlyNotice: "وضع الاستفسار فقط: لا توجد محفظة حفظ أو ضمان مالي.",
    minBidDisclosure: "الحد الأدنى 1 دولار للدخول و1 دولار للزيادة · رصيد مستقل لكل فترة.",
    alreadyFirst: "في المركز #1 بالفعل",
    websiteLabel: "موقع إلكتروني",
    verifyRequired: "يلزم التحقق من الملكية قبل الترويج.",
  },
};

export function t(locale: SupportedLocale, key: string): string {
  return DICTIONARIES[locale]?.[key] ?? DICTIONARIES.en[key] ?? key;
}

export function getLocaleDir(locale: SupportedLocale): "ltr" | "rtl" {
  return LOCALE_META[locale]?.dir ?? "ltr";
}

export function formatLocalizedNumber(value: number, locale: SupportedLocale): string {
  return new Intl.NumberFormat(LOCALE_META[locale]?.intl ?? "en-US").format(value);
}
