export const locales = ["en", "am", "ar"] as const;
export type Locale = typeof locales[number];

const en = {
  "appName": "HASIB",
  "greeting": "Make room for the next good step.",
  "noJudgment": "Your effort is visible here. Your worth is never measured.",
  "language": "Language",
  "today": "Today",
  "intention": "Intention",
  "intentionText": "Choose one small step today.",
  "progress": "Progress",
  "openTasks": "Tasks completed",
  "streakSafe": "Rest is welcome",
  "focus": "Focus",
  "minutes": "minutes",
  "addGoal": "Add goal",
  "habits": "Habits",
  "rewards": "Rewards",
  "points": "Points",
  "sadaqah": "Sadaqah",
  "tadhkirah": "Personal reflection",
  "tagline": "Trust Allah. Strive. Reflect. Improve.",
  "prompt": "What would a hopeful next step look like today?",
  "goals": "Your goals",
  "routine": "Small daily steps",
  "service": "Voluntary service records",
  "focusHint": "Take time for one task.",
  "begin": "Begin a focus block",
  "preview": "Sample data",
  "sync": "Loading…",
  "days": "days"
};

const am: typeof en = {
  "appName": "ሐሲብ",
  "greeting": "ለቀጣዩ መልካም እርምጃ ቦታ ይስጡ።",
  "noJudgment": "ጥረትዎ እዚህ ይታያል። ዋጋዎ አይለካም።",
  "language": "ቋንቋ",
  "today": "ዛሬ",
  "intention": "ዓላማ",
  "intentionText": "ዛሬ አንድ ትንሽ እርምጃ ይምረጡ።",
  "progress": "እድገት",
  "openTasks": "የተጠናቀቁ ተግባራት",
  "streakSafe": "እረፍት ይውሰዱ",
  "focus": "ትኩረት",
  "minutes": "ደቂቃ",
  "addGoal": "ግብ ያክሉ",
  "habits": "ልማዶች",
  "rewards": "ሽልማቶች",
  "points": "ነጥቦች",
  "sadaqah": "ሰደቃ",
  "tadhkirah": "የግል ማሰላሰል",
  "tagline": "በአላህ ይመኑ። ይትጉ። ያሰላስሉ። ይሻሻሉ።",
  "prompt": "ዛሬ ተስፋ የሚሰጥ ቀጣይ እርምጃ ምን ይመስላል?",
  "goals": "ግቦችዎ",
  "routine": "ትናንሽ ዕለታዊ እርምጃዎች",
  "service": "የበጎ ፈቃድ አገልግሎት መዝገብ",
  "focusHint": "ለአንድ ተግባር ጊዜ ይስጡ።",
  "begin": "ትኩረት ይጀምሩ",
  "preview": "የምሳሌ መረጃ",
  "sync": "በመጫን ላይ…",
  "days": "ቀናት"
};

const ar: typeof en = {
  "appName": "حاسب",
  "greeting": "أفسح مجالًا للخطوة الطيبة التالية.",
  "noJudgment": "هنا ترى جهدك ولا تُقاس قيمتك.",
  "language": "اللغة",
  "today": "اليوم",
  "intention": "النية",
  "intentionText": "اختر خطوة صغيرة اليوم.",
  "progress": "التقدم",
  "openTasks": "مهام مكتملة",
  "streakSafe": "الراحة متاحة",
  "focus": "التركيز",
  "minutes": "دقائق",
  "addGoal": "أضف هدفًا",
  "habits": "العادات",
  "rewards": "المكافآت",
  "points": "نقاط",
  "sadaqah": "صدقة",
  "tadhkirah": "تأمل شخصي",
  "tagline": "توكل على الله. اجتهد. تأمل. تحسّن.",
  "prompt": "ما الخطوة التالية التي تمنحك الأمل اليوم؟",
  "goals": "أهدافك",
  "routine": "خطوات يومية صغيرة",
  "service": "سجل العطاء التطوعي",
  "focusHint": "خصص وقتًا لمهمة واحدة.",
  "begin": "ابدأ فترة تركيز",
  "preview": "بيانات تجريبية",
  "sync": "جار التحميل…",
  "days": "أيام"
};

export const messages = { en, am, ar };
export const getDirection = (locale: Locale) => locale === "ar" ? "rtl" : "ltr";

export function translate(locale: Locale, key: string): string {
  if (!Object.hasOwn(en, key)) return key;
  const name = key as keyof typeof en;
  return messages[locale]?.[name] ?? en[name] ?? key;
}
