import type { Locale } from "@hasib/shared";

type Step = [title: string, detail: string];
type ProcessCopy = {
  label: string;
  heading: string;
  lead: string;
  steps: [Step, Step, Step];
};

export const processCopy: Record<Locale, ProcessCopy> = {
  en: {
    label: "My Process",
    heading: "Here's how I engineer AI solutions from idea to production",
    lead: "I follow an agile, AI-accelerated approach to architect, build, and deploy intelligent software platforms.",
    steps: [
      ["Define the problem", "I talk with the people who will use the product and agree on what a good result looks like."],
      ["Build and test", "I prototype one workflow, test it with realistic examples, and refine it with feedback."],
      ["Deploy and improve", "I release in stages, monitor errors, and use what I learn to guide the next update."]
    ]
  },
  am: {
    label: "የእኛ ሂደት",
    heading: "የሰው ሰራሽ የማሰብ ችሎታ መፍትሔዎችን ከሐሳብ ወደ ተግባር የማመጣበት መንገድ",
    lead: "በሰው ሰራሽ የማሰብ ችሎታ በመታገዝ በተለዋዋጭ አሠራር ብልህ የሶፍትዌር መድረኮችን እቀርጻለሁ፣ እገነባለሁ፣ ለአገልግሎትም አቀርባለሁ።",
    steps: [
      ["ችግሩን መለየት", "ከተጠቃሚዎች ጋር እወያያለሁ። ጥሩ ውጤት ምን እንደሚመስልም እንስማማለን።"],
      ["መገንባትና መሞከር", "ለአንድ የሥራ ሂደት ናሙና አዘጋጃለሁ። በተጨባጭ ምሳሌዎች እሞክረዋለሁ፣ በአስተያየቶችም አሻሽለዋለሁ።"],
      ["ማስጀመርና ማሻሻል", "በደረጃ ለአገልግሎት አቀርባለሁ፣ ስህተቶችን እከታተላለሁ፣ ከተማርኩትም በመነሳት ቀጣዩን ማሻሻያ አቅዳለሁ።"]
    ]
  },
  ar: {
    label: "منهجنا",
    heading: "كيف أطوّر حلول الذكاء الاصطناعي من الفكرة إلى التشغيل الفعلي",
    lead: "أتّبع نهجًا مرنًا وأستعين بالذكاء الاصطناعي لتسريع تصميم المنصات البرمجية الذكية وبنائها ونشرها.",
    steps: [
      ["تحديد المشكلة", "أتحدث مع من سيستخدمون المنتج ونتفق على ما نعدّه نتيجة جيدة."],
      ["البناء والاختبار", "أبني نموذجًا أوليًا لمسار عمل واحد، وأختبره بأمثلة واقعية وأحسّنه بناءً على الملاحظات."],
      ["الإطلاق والتحسين", "أطلق المنتج على مراحل وأراقب الأخطاء وأستفيد مما أتعلّمه لتحديد التحديث التالي."]
    ]
  }
};
