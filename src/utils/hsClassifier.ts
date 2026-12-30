export interface HsChapterClassification {
  category: string;
  section: string;
  titleFa: string;
}

export function classifyHsChapter(codeRaw: string): HsChapterClassification {
  const digits = String(codeRaw || '').replace(/\D/g, '');
  const ch = Number(digits.slice(0, 2));
  if (ch >= 1 && ch <= 5) return { category: 'محصولات حیوانی و دامی', section: 'I', titleFa: 'حیوانات زنده و محصولات حیوانی' };
  if (ch >= 6 && ch <= 14) return { category: 'کشاورزی و خشکبار', section: 'II', titleFa: 'محصولات نباتی و کشاورزی' };
  if (ch === 15) return { category: 'چربی و روغن خوراکی', section: 'III', titleFa: 'چربی‌ها و روغن‌های حیوانی و نباتی' };
  if (ch >= 16 && ch <= 24) return { category: 'مواد غذایی و آشامیدنی', section: 'IV', titleFa: 'محصولات غذایی، نوشیدنی و توتون' };
  if (ch >= 25 && ch <= 26) return { category: 'معدن و مصالح', section: 'V', titleFa: 'محصولات معدنی' };
  if (ch === 27) return { category: 'نفت و پتروشیمی', section: 'V', titleFa: 'سوخت‌های معدنی و فرآورده‌های نفتی' };
  if (ch >= 28 && ch <= 29) return { category: 'نفت و پتروشیمی', section: 'VI', titleFa: 'مواد شیمیایی آلی و معدنی' };
  if (ch === 30) return { category: 'دارو و تجهیزات پزشکی', section: 'VI', titleFa: 'محصولات دارویی' };
  if (ch >= 31 && ch <= 38) return { category: 'مواد شیمیایی و صنعتی', section: 'VI', titleFa: 'کود، رنگ، شوینده و مواد شیمیایی' };
  if (ch >= 39 && ch <= 40) return { category: 'پلاستیک و پلیمر', section: 'VII', titleFa: 'پلاستیک، لاستیک و مصنوعات آن‌ها' };
  if (ch >= 41 && ch <= 43) return { category: 'پوست و چرم', section: 'VIII', titleFa: 'پوست، چرم و کیف و چمدان' };
  if (ch >= 44 && ch <= 46) return { category: 'چوب و مصنوعات چوبی', section: 'IX', titleFa: 'چوب، زغال چوب و صنایع چوبی' };
  if (ch >= 47 && ch <= 49) return { category: 'کاغذ و چاپ', section: 'X', titleFa: 'خمیر چوب، کاغذ و مقوا' };
  if (ch >= 50 && ch <= 63) return { category: 'نساجی و پوشاک', section: 'XI', titleFa: 'فرش، منسوجات و پوشاک' };
  if (ch >= 64 && ch <= 67) return { category: 'کفش و پوشیدنی', section: 'XII', titleFa: 'کفش، کلاه و محصولات مشابه' };
  if (ch >= 68 && ch <= 70) return { category: 'سنگ، سرامیک و شیشه', section: 'XIII', titleFa: 'مصنوعات سنگی، سرامیکی و شیشه‌ای' };
  if (ch === 71) return { category: 'طلا، جواهر و سنگ قیمتی', section: 'XIV', titleFa: 'مروارید، فلزات گرانبها و زیورآلات' };
  if (ch >= 72 && ch <= 83) return { category: 'فلزات و فولاد', section: 'XV', titleFa: 'فلزات اساسی و مصنوعات آن‌ها' };
  if (ch >= 84 && ch <= 85) return { category: 'ماشین‌آلات و برق', section: 'XVI', titleFa: 'ماشین‌آلات صنعتی، برقی و الکترونیک' };
  if (ch >= 86 && ch <= 89) return { category: 'خودرو و حمل‌ونقل', section: 'XVII', titleFa: 'وسایل نقلیه، کشتی و هواپیما' };
  if (ch >= 90 && ch <= 92) return { category: 'تجهیزات دقیق و پزشکی', section: 'XVIII', titleFa: 'ابزار دقیق، اپتیک و پزشکی' };
  if (ch === 93) return { category: 'سایر اقلام کنترل‌شده', section: 'XIX', titleFa: 'اقلام تحت کنترل ویژه' };
  if (ch >= 94 && ch <= 96) return { category: 'مبلمان و کالای مصرفی', section: 'XX', titleFa: 'مبلمان، اسباب‌بازی و کالاهای متفرقه' };
  if (ch >= 97 && ch <= 99) return { category: 'آثار هنری و کلکسیونی', section: 'XXI', titleFa: 'آثار هنری و عتیقه‌جات' };
  return { category: 'سایر کالاها', section: '-', titleFa: 'فصل نامشخص' };
}

export function normalizeHsDigits(code: string): string {
  return String(code || '')
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/\D/g, '');
}
