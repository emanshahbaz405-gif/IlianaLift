import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { translations, type TranslationKey } from "./translations";

export type Language = keyof typeof translations;
type Vars = Record<string, string | number>;
type LanguageContextValue = {
  lang: Language;
  direction: "rtl" | "ltr";
  setLang: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: TranslationKey, vars?: Vars) => string;
  tr: (text: string) => string;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatDate: (value: string | Date) => string;
};
const STORAGE_KEY = "iliana-lift-language";
const LanguageContext = createContext<LanguageContextValue | null>(null);

const activeScreenEnglish: Record<string, string> = {
  "ورود به سیستم": "Log In",
  "فراموشی رمز عبور؟": "Forgot password?",
  "در حال ورود": "Logging in...",
  "در حال ایجاد حساب": "Creating Account...",
  "فضاها، ایموجی‌ها و نویسه‌های ویژه مجاز هستند": "Spaces, emojis, and special characters are all allowed",
  "حداقل ۸ نویسه با حروف بزرگ، کوچک و عدد": "At least 8 characters with uppercase, lowercase, and number",
  "کد جدید ارسال کنید": "Send a new code",
  "ایمیل حساب خود را وارد کنید تا کدی برای انتخاب رمز عبور جدید ارسال کنیم.": "Enter your account email and we will send you a code to choose a new password.",
  "رمز عبور با موفقیت تغییر کرد. اکنون با رمز جدید وارد شوید.": "Password updated. Log in with your new password.",
  "ثبت‌نام انجام نشد. دوباره تلاش کنید.": "Registration failed. Please try again.",
  "ورود انجام نشد. دوباره تلاش کنید.": "Login failed. Please try again.",
  "ارسال کد بازنشانی انجام نشد": "Could not send a reset code",
  "دو رمز عبور یکسان نیستند.": "The two passwords do not match.",
  "بازنشانی رمز عبور انجام نشد": "Could not reset the password",
  "ایمیل قبلاً ثبت شده است. لطفاً وارد شوید.": "This email is already registered. Please try logging in instead.",
  "لطفاً نام نمایشی معتبر وارد کنید.": "Please provide a valid display name that isn't empty.",
  "نام نمایشی را بررسی کنید: ": "Please check your display name: ",
  "ساخت حساب": "Create Account",
  "ورود به حساب کاربری": "Sign in to your account",
  "ایجاد حساب مشتری": "Create a customer account",
  "برای پیگیری درخواست‌ها و مدیریت پروژه‌های خود وارد شوید.": "Sign in to track requests and manage your projects.",
  "ثبت‌نام مشتری": "Customer registration",
  "بازگشت به وب‌سایت": "Back to website",
  "مدیریت کاربران": "User Management",
  "مدیریت حساب‌ها و سطح دسترسی مشتریان، همکاران و مدیران": "Manage customer, partner and administrator accounts and access levels",
  "نقش کاربر به‌روزرسانی شد": "User role updated",
  "خطا در تغییر نقش": "Could not change role",
  "آمار حساب‌ها": "Account statistics",
  "کل حساب‌ها": "Total accounts",
  "مشتریان": "Customers",
  "همکاران": "Partners",
  "مدیران": "Administrators",
  "فهرست حساب‌ها": "Account List",
  "تغییر نقش‌ها در پایگاه داده ثبت و در درخواست بعدی اعمال می‌شود.": "Role changes are saved in the database and applied on the next request.",
  "جست‌وجو بر اساس نام یا ایمیل…": "Search by name or email…",
  "جست‌وجوی کاربران": "Search users",
  "در حال دریافت اطلاعات کاربران…": "Loading user information…",
  "دریافت فهرست کاربران انجام نشد.": "Could not load the user list.",
  "کاربری با این مشخصات پیدا نشد.": "No user matched these details.",
  "نام و ایمیل": "Name and email",
  "نقش فعلی": "Current Role",
  "تاریخ عضویت": "Joined",
  "تغییر نقش": "Change Role",
  "نکته امنیتی": "Security Note",
  "ثبت‌نام عمومی فقط حساب مشتری ایجاد می‌کند. فقط مدیران می‌توانند نقش همکار یا مدیر را اختصاص دهند. حذف آخرین مدیر و کاهش نقش حساب مدیرِ واردشده مسدود است.": "Public registration creates customer accounts only. Only administrators can assign partner or admin roles. Removing the last administrator or demoting the signed-in administrator is blocked.",
  "در حال ورود…": "Logging in…",
  "ورود": "Log In",
  "در حال ارسال": "Sending...",
  "ارسال کد": "Send code",
  "بازگشت به ورود": "Back to log in",
  "کد را از ایمیل وارد کنید": "Enter the code from the email",
  "حداقل ۸ نویسه وارد کنید": "Use at least 8 characters",
  "رمز عبور جدید را تکرار کنید": "Repeat the new password",
  "نام نمایشی": "Display Name",
  "نام شما": "Your Name",
  "فاصله، ایموجی و نویسه‌های ویژه مجاز هستند": "Spaces, emojis and special characters are allowed",
  "حداقل ۸ نویسه شامل حروف بزرگ، کوچک و عدد": "At least 8 characters with uppercase, lowercase and a number",
  "در حال ایجاد حساب…": "Creating Account…",
  "ارسال کد…": "Sending…",
  "کد": "Code",
  "رمز عبور جدید": "New password",
  "تکرار رمز عبور جدید": "Repeat new password",
  "ثبت رمز عبور جدید": "Set new password",
  "← بازگشت به سایت": "← Back to website",
  "دریافت پروژه‌ها انجام نشد.": "Could not load projects.",
  "تعداد قطعات افزوده‌شده: ": "Additional parts: ",
  "پروژه «": "Project “",
  "» حذف شود؟ این عملیات پس از تأیید قابل بازگشت نیست.": "” be deleted? This action cannot be undone.",
  "تعریف پروژه": "Define Project",
  "انتخاب سیستم و مشخصات اصلی": "Choose system and core specifications",
  "مدل‌سازی پارامتریک": "Parametric Modeling",
  "هندسه، Sketch، Feature و اسمبلی": "Geometry, sketches, features and assemblies",
  "تحلیل و مستندسازی": "Analysis and Documentation",
  "محاسبات، بازبینی و تبادل فایل": "Calculations, review and file exchange",
  "در حال حذف…": "Deleting…",
  "در حال ورود فایل با OCCT…": "Importing file with OCCT…",
  "آسانسور مسافربر": "Passenger Elevator",
  "آسانسور باربر": "Freight Elevator",
  "آسانسور بیمارستانی": "Hospital Elevator",
  "آسانسور خانگی": "Home Elevator",
  "آسانسور خودروبر": "Car Lift",
  "آسانسور صنعتی": "Industrial Elevator",
  "طراحی اولیه سیستم‌های جابه‌جایی مسافر": "Preliminary design for passenger transport systems",
  "تعریف ظرفیت بار و ابعاد کابین بار": "Set load capacity and freight car dimensions",
  "فضای کابین و الزامات حمل تخت": "Car space and stretcher transport requirements",
  "پروژه‌های مسکونی و کم‌توقف": "Residential and low-rise projects",
  "سکوی خودرو و فضای چاه": "Vehicle platform and shaft space",
  "ظرفیت‌ها و ابعاد کاربرد صنعتی": "Industrial capacities and dimensions",
  "طراحی و مهندسی آسانسور و پله‌برقی در یک محیط یکپارچه": "Integrated elevator and escalator design and engineering",
  "از تعریف مشخصات اولیه تا مدل‌سازی پارامتریک، اسمبلی، تحلیل مهندسی و تهیه خروجی‌های CAD؛ پروژه را در یک مدل مرکزی دنبال کنید.": "From initial specifications to parametric modeling, assemblies, engineering analysis and CAD exports — manage the project in one central model.",
  "شروع طراحی آسانسور": "Start Elevator Design",
  "شروع طراحی پله‌برقی": "Start Escalator Design",
  "شروع پروژه آسانسور": "Start Elevator Project",
  "شروع پروژه پله‌برقی": "Start Escalator Project",
  "نوع آسانسور را انتخاب کنید": "Choose an Elevator Type",
  "انتخاب نوع، فرم مشخصات متناسب با همان سیستم را در محیط CAD باز می‌کند.": "Selecting a type opens its matching specifications in the CAD workspace.",
  "شروع طراحی ←": "Start Design →",
  "پروژه‌های من": "My Projects",
  "آسانسور": "Elevator",
  "پله‌برقی · مدل قدیمی/نیازمند تبدیل": "Escalator · legacy model / conversion required",
  "آسانسور · مدل قدیمی/نیازمند تبدیل": "Elevator · legacy model / conversion required",
  "این رکورد مدل نسخه ۲ نیست و فعلاً برای جلوگیری از تبدیل نادرست فقط قابل نگهداری است.": "This record is not model version 2; it is retained without conversion to avoid corrupting its data.",
  "آخرین ذخیره: ": "Last saved: ",
  "در حال دریافت پروژه‌ها…": "Loading projects…",
  "پله‌برقی": "Escalator",
  "طراحی پارامتریک، هندسه مسیر، پله و خرپا": "Parametric design, path geometry, steps and truss",
  "کاربری": "Application",
  "مسافربر": "Passenger",
  "باربر": "Freight",
  "بیمارستانی": "Hospital",
  "پانوراما": "Panoramic",
  "خانگی": "Home",
  "خودروبر": "Car Lift",
  "صنعتی": "Industrial",
  "محرکه": "Drive",
  "کششی": "Traction",
  "هیدرولیک": "Hydraulic",
  "واحد: mm": "Units: mm",
  "اجزای مدل: ": "Model Parts: ",
  "ابعاد چاه: ": "Shaft Dimensions: ",
  "ارتفاع کل: ": "Overall Height: ",
  "افزودن قطعه از کتابخانه": "Add Part from Library",
  "ورود STEP / BREP": "Import STEP / BREP",
  "خروجی CAD · DXF": "Export CAD · DXF",
  "خروجی STEP AP242": "Export STEP AP242",
  "کنترل کیفیت B-rep": "Inspect B-rep",
  "خروجی SVG": "Export SVG",
  "ذخیره مدل مرکزی پارامتریک JSON": "Save Parametric Central Model JSON",
  "بازنشانی پارامترها": "Reset Parameters",
  "بازکردن": "Open",
  "کپی": "Duplicate",
  "حذف": "Delete",
  "پروژه حذف شد.": "Project deleted.",
  "نسخه مستقل پروژه ساخته شد.": "An independent project copy was created.",
  "کپی پروژه انجام نشد.": "Could not duplicate the project.",
  "حذف پروژه انجام نشد.": "Could not delete the project.",
  "IlianaLift · محیط توسعه و طراحی مهندسی": "IlianaLift · Engineering Design Environment",
  "پروژه‌های مهندسی من": "My Engineering Projects",
  "مدیریت پروژه‌های آسانسور و پله‌برقی ذخیره‌شده در مدل مرکزی Floot": "Manage elevator and escalator projects saved in the Floot central model",
  "به‌روزرسانی": "Refresh",
  "پروژه آسانسور جدید": "New Elevator Project",
  "پروژه پله‌برقی جدید": "New Escalator Project",
  "هنوز پروژه‌ای ذخیره نشده است": "No projects saved yet",
  "با ساخت اولین پروژه، آن را در این فهرست مدیریت خواهی کرد.": "Create your first project to manage it here.",
  "حذف پروژه": "Delete Project",
  "انصراف": "Cancel",
  "تأیید حذف": "Confirm Delete",
  "موتور طراحی پارامتریک پله‌برقی": "Parametric Escalator Design Engine",
  "بازگشت به طراحی آسانسور": "Back to Elevator Design",
  "پارامترهای اصلی پله‌برقی": "Main Escalator Parameters",
  "ارتفاع جابه‌جایی عمودی": "Vertical Rise",
  "زاویه شیب": "Inclination Angle",
  "عرض مفید پله": "Usable Step Width",
  "سرعت نامی": "Rated Speed",
  "گام پله (فرض مدل)": "Step Pitch (Model Assumption)",
  "تعداد پله تخت بالا": "Top Landing Steps",
  "تعداد پله تخت پایین": "Bottom Landing Steps",
  "عمق فضای انتهایی": "End Pit Depth",
  "گام پله، نواحی تخت و عمق انتهایی ورودی‌های مفهومی هستند و باید با نقشه و کاتالوگ سازنده تطبیق داده شوند.": "Step pitch, landing zones and end depth are conceptual inputs and must be checked against manufacturer drawings and catalogs.",
  "پلان افقی": "Plan View",
  "مقطع جانبی و مسیر حرکت": "Side Elevation and Travel Path",
  "مدل سه‌بعدی تعاملی": "Interactive 3D Model",
  "پلان 2D": "2D Plan",
  "مقطع": "Section",
  "مدل 3D": "3D Model",
  "خروجی نقشه SVG": "Export SVG Drawing",
  "خروجی مدل مرکزی JSON": "Export Central Model JSON",
  "گزارش محاسبات و کنترل مقدماتی · REV": "Calculation and Preliminary Review · REV",
  "ورودی‌ها از نظر اولیه معتبرند": "Inputs Pass Preliminary Review",
  "نیازمند اصلاح ورودی": "Inputs Need Review",
  "طول شیب‌دار خرپا": "Inclined Truss Length",
  "پیشروی افقی": "Horizontal Projection",
  "طول پاکت کلی": "Overall Envelope Length",
  "تعداد پله در مسیر شیب": "Steps Along Incline",
  "فرکانس عبور پله": "Step Passage Frequency",
  "اجزای مدل مرکزی": "Central Model Components",
  "کتابخانه قطعات پله‌برقی": "Escalator Component Library",
  "پاکت کلی": "Overall Envelope",
  "خطا": "Error",
  "هشدار": "Warning",
  "مرکز طراحی و مهندسی آسانسور": "Elevator Design and Engineering Center",
  "مرکز طراحی": "Design Center",
  "طراحی پله‌برقی": "Escalator Design",
  "محیط مدل‌سازی و نقشه‌کشی آسانسور": "Elevator Modeling and Drafting Workspace",
  "مدل داده مرکزی نسخه ۲؛ محاسبات و نماها از یک منبع پارامتریک مشتق می‌شوند.": "Central data model v2; calculations and views are derived from one parametric source.",
  "نام پروژه": "Project Name",
  "در حال ذخیره…": "Saving…",
  "ذخیره در حساب": "Save to Account",
  "بارگذاری پروژه ذخیره‌شده": "Load Saved Project",
  "پارامترهای مدل": "Model Parameters",
  "سیستم و حرکت": "System and Motion",
  "تعداد توقف": "Number of Stops",
  "ارتفاع مسیر": "Travel Height",
  "ظرفیت هدف": "Target Capacity",
  "ابعاد اصلی · mm": "Main Dimensions · mm",
  "عرض چاه": "Shaft Width",
  "عمق چاه": "Shaft Depth",
  "عرض کابین": "Car Width",
  "عمق کابین": "Car Depth",
  "عرض درب": "Door Width",
  "چاهک": "Pit",
  "اورهد": "Overhead",
  "جرم و محرکه": "Mass and Drive",
  "جرم کابین خالی": "Empty Car Mass",
  "ضریب تعادل": "Balance Ratio",
  "بازده فرضی": "Assumed Efficiency",
  "مقطع قائم": "Elevation",
  "نمای ایزومتریک": "Isometric View",
  "گزارش محاسبات زنده مدل مرکزی": "Live Central Model Calculations",
  "بار نامی تخمینی": "Estimated Rated Load",
  "مساحت کابین": "Car Area",
  "زمان حرکت ایده‌آل": "Ideal Travel Time",
  "جرم وزنه تعادل": "Counterweight Mass",
  "توان ماندگار تخمینی": "Estimated Steady-State Power",
  "درخت قطعات و کتابخانه اولیه": "Part Tree and Starter Library",
  "تعارض هندسی اولیه شناسایی نشد.": "No preliminary geometric conflicts detected.",
  "قابل ویرایش": "Editable",
  "مرجع قفل‌شده": "Locked Reference",
  "پروژه در فهرست حساب پیدا نشد.": "Project was not found in your account.",
  "پروژه از مدل مرکزی بارگذاری شد.": "Project loaded from the central model.",
  "پروژه پله‌برقی از مدل مرکزی بارگذاری شد.": "Escalator project loaded from the central model.",
  "بارگذاری پروژه ناموفق بود.": "Could not load the project.",
  "دسته انتخاب‌شده برای محیط آسانسور معتبر نیست.": "The selected category is not valid for the elevator workspace.",
  "پروژه مهندسی در حساب شما ذخیره شد.": "Engineering project saved to your account.",
  "پروژه پله‌برقی در حساب شما ذخیره شد.": "Escalator project saved to your account.",
  "ذخیره پروژه انجام نشد.": "Could not save the project.",
  "بازسازی Featureها انجام نشد و تغییرات اعمال نشدند.": "Feature recompute failed; changes were not applied.",
  "بازسازی زنجیره Featureها انجام نشد.": "Feature chain recompute failed.",
  "وضعیت Feature و تمام خروجی‌های وابسته بازسازی شد.": "Feature state and all dependent outputs were recomputed.",
  "تغییر وضعیت Feature اعمال نشد؛ وابستگی‌ها حفظ شدند: ": "Feature state change was not applied; dependencies were preserved: ",
  "بازسازی وابستگی‌ها انجام نشد.": "Dependency recompute failed.",
  "هندسه و Featureهای وابسته پس از تغییر Sketch بازسازی شدند.": "Geometry and dependent features were recomputed after the Sketch change.",
  "تغییر Sketch اعمال نشد؛ برای جلوگیری از ناسازگاری، مدل قبلی حفظ شد: ": "Sketch change was not applied; the previous model was preserved to prevent inconsistency: ",
  "دریافت موتور تبادل OCCT ناموفق بود.": "Could not load the OCCT exchange engine.",
  "در حال آماده‌سازی STEP AP242…": "Preparing STEP AP242…",
  "در حال آماده‌سازی فایل BREP…": "Preparing BREP file…",
  "در حال کنترل توپولوژی و اعتبار B-rep…": "Checking B-rep topology and validity…",
  "هندسه معتبر": "Valid geometry",
  "هندسه نامعتبر": "Invalid geometry",
  "پروژه بارگذاری شد.": "Project loaded.",
};

function getInitialLanguage(): Language {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === "en" || saved === "fa" ? saved : "fa";
  } catch {
    return "fa";
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>(getInitialLanguage);
  const direction = lang === "fa" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = direction;
    try { window.localStorage.setItem(STORAGE_KEY, lang); } catch { /* storage may be unavailable */ }
  }, [lang, direction]);

  const toggleLanguage = useCallback(() => setLang(current => current === "fa" ? "en" : "fa"), []);
  const value = useMemo<LanguageContextValue>(() => {
    const dictionary = translations[lang];
    const reverse = new Map<string, string>();
    const englishToPersian = new Map<string, string>();
    for (const key of Object.keys(translations.en) as TranslationKey[]) {
      reverse.set(translations.fa[key], translations.en[key]);
      englishToPersian.set(translations.en[key], translations.fa[key]);
    }
    const activeEnglishToPersian = new Map<string, string>(Object.entries(activeScreenEnglish).map(([persian, english]) => [english, persian] as [string, string]));
    const t = (key: TranslationKey, vars?: Vars) => {
      let result: string = dictionary[key];
      if (vars) for (const [name, replacement] of Object.entries(vars)) result = result.split(`{${name}}`).join(String(replacement));
      return result;
    };
    return {
      lang, direction, setLang, toggleLanguage, t,
      tr: (text: string) => lang === "fa" ? (activeEnglishToPersian.get(text) || englishToPersian.get(text) || text) : (activeScreenEnglish[text] || reverse.get(text) || text),
      formatNumber: (number, options) => new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", options).format(number),
      formatDate: input => new Intl.DateTimeFormat(lang === "fa" ? "fa-IR" : "en-US", { year: "numeric", month: "short", day: "numeric" }).format(new Date(input))
    };
  }, [lang, direction, toggleLanguage]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}

export function LanguageToggle({ className = "" }: { className?: string }) {
  const { lang, toggleLanguage } = useLanguage();
  return <button type="button" className={className} onClick={toggleLanguage} aria-label={lang === "fa" ? "Switch language to English" : "تغییر زبان به فارسی"}>{lang === "fa" ? "English" : "فارسی"}</button>;
}
