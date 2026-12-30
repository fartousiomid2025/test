/* Extracted 1-to-1 from original epl-full-app-2026-12-29 (5).html */
import { ORIG_CATALOG } from './origCatalogs';

export interface OrigScenario {
  id: number;
  code: string;
  title: string;
  category: string;
  difficulty: 'مقدماتی' | 'متوسط' | 'پیشرفته';
  prompt: string;
  hint: string;
  expectedHeader: Record<string, string>;
  expectedItem: Record<string, string>;
}

const GOODS = [{"category":"کشاورزی و زعفران","code":"09102010","goods":"زعفران خردنشده در بسته‌بندی کمتر از ۱۰ گرم","commercial":"زعفران سرگل صادراتی بسته‌بندی ۴.۶ گرمی","blDesc":"Saffron filaments retail packs under 10g","model":"SF-4.6G-PREM","brand":"زرین‌خراسان","brandType":"ملي","pkgType":"کارتن","unit":"کيلوگرم","province":"خراسان رضوی","koder":"نو","unitPriceMin":1850,"unitPriceMax":2350,"pkgWeight":10,"tarePerPkg":1.8,"qtyPerPkg":10,"permitPrefix":"STD-KH","marksPrefix":"ZRN-SF"},{"category":"کشاورزی و زعفران","code":"09102030","goods":"زعفران خردنشده در بسته‌بندی ۱۰ تا ۳۰ گرم","commercial":"زعفران نگین اتویی در قوطی فلزی ۱۵ گرمی","blDesc":"Super Negin saffron in 15g tin boxes","model":"NG-15G-TIN","brand":"طلای سرخ قائن","brandType":"ملي","pkgType":"قوطي","unit":"کيلوگرم","province":"خراسان جنوبی","koder":"نو","unitPriceMin":1950,"unitPriceMax":2480,"pkgWeight":6,"tarePerPkg":1.4,"qtyPerPkg":6,"permitPrefix":"STD-KJ","marksPrefix":"TSQ-NG"},{"category":"خشکبار و پسته","code":"08025100","goods":"پسته با پوست چوبی (تازه یا خشک)","commercial":"پسته اکبری خندان شور صادراتی انس ۲۲-۲۴","blDesc":"Roasted salted Akbari pistachio in shell","model":"AKB-22/24","brand":"رفسنجان طلایی","brandType":"ملي","pkgType":"کيسه","unit":"کيلوگرم","province":"کرمان","koder":"نو","unitPriceMin":9.5,"unitPriceMax":12.8,"pkgWeight":50,"tarePerPkg":1.2,"qtyPerPkg":50,"permitPrefix":"STD-KM","marksPrefix":"RFS-AKB"},{"category":"خشکبار و پسته","code":"08025290","goods":"مغز پسته (بدون پوست سخت)","commercial":"مغز پسته سبز دوپوست شده گرید A","blDesc":"Green peeled pistachio kernels Grade A","model":"GRN-KRN-A","brand":"سیرجان ناتس","brandType":"کشورسازنده","pkgType":"کارتن","unit":"کيلوگرم","province":"کرمان","koder":"نو","unitPriceMin":18,"unitPriceMax":24,"pkgWeight":10,"tarePerPkg":0.9,"qtyPerPkg":10,"permitPrefix":"STD-KM","marksPrefix":"SRJ-GP"},{"category":"خرما و میوه خشک","code":"08041010","goods":"خرمای استعمران","commercial":"خرمای سایر بی‌هسته در کارتن ۱۰ کیلویی","blDesc":"Pitted Sayer dates in 10kg cartons","model":"SYR-PLT-10","brand":"نخل اروند","brandType":"ملي","pkgType":"کارتن","unit":"کيلوگرم","province":"خوزستان","koder":"نو","unitPriceMin":2.1,"unitPriceMax":3.1,"pkgWeight":10,"tarePerPkg":0.8,"qtyPerPkg":10,"permitPrefix":"STD-KZ","marksPrefix":"NKH-SYR"},{"category":"خرما و میوه خشک","code":"08041040","goods":"خرمای مضافتی","commercial":"خرمای مضافتی بم در کارتن مادر ۷ کیلویی","blDesc":"Fresh Mazafati dates from Bam","model":"MZF-BM-7","brand":"بم‌پالم","brandType":"کشورسازنده","pkgType":"کارتن","unit":"کيلوگرم","province":"کرمان","koder":"نو","unitPriceMin":2.4,"unitPriceMax":3.6,"pkgWeight":7,"tarePerPkg":1,"qtyPerPkg":7,"permitPrefix":"STD-BM","marksPrefix":"BMP-MZF"},{"category":"خرما و میوه خشک","code":"08062010","goods":"انگور خشک کرده (کشمش و مویز) تیزابی","commercial":"کشمش طلایی تیزابی ملایر بدون هسته","blDesc":"Iranian golden sultana raisins seedless","model":"SLT-MLY-10","brand":"تاکستان سبز","brandType":"بدون برند","pkgType":"کارتن","unit":"کيلوگرم","province":"همدان","koder":"نو","unitPriceMin":2.2,"unitPriceMax":3.4,"pkgWeight":10,"tarePerPkg":0.7,"qtyPerPkg":10,"permitPrefix":"STD-HM","marksPrefix":"TKS-RSN"},{"category":"صنایع غذایی","code":"20029010","goods":"رب گوجه‌فرنگی با غلظت ۲۷ تا ۳۴ درصد","commercial":"رب گوجه‌فرنگی بریکس ۲۸-۳۰ در قوطی ۸۰۰ گرمی","blDesc":"Tomato paste Brix 28-30 in 800g tins","model":"TP-28-800G","brand":"خوش‌طعم شیراز","brandType":"ملي","pkgType":"کارتن","unit":"کيلوگرم","province":"فارس","koder":"نو","unitPriceMin":1.25,"unitPriceMax":1.85,"pkgWeight":19.2,"tarePerPkg":2.6,"qtyPerPkg":19.2,"permitPrefix":"STD-FR","marksPrefix":"KTS-TP"},{"category":"میوه تازه","code":"08081000","goods":"سیب تازه","commercial":"سیب قرمز لبنانی اشنویه در سبد تک‌رج","blDesc":"Fresh Iranian red apples in trays","model":"APL-RED-85","brand":"بدون برند","brandType":"بدون برند","pkgType":"جعبه","unit":"کيلوگرم","province":"آذربایجان غربی","koder":"نو","unitPriceMin":0.85,"unitPriceMax":1.35,"pkgWeight":12,"tarePerPkg":1.5,"qtyPerPkg":12,"permitPrefix":"STD-AG","marksPrefix":"OSH-APL"},{"category":"میوه تازه","code":"08105000","goods":"کیوی تازه","commercial":"کیوی هایوارد تالش بسته‌بندی سبدی ۱۰ کیلویی","blDesc":"Fresh Hayward kiwifruit in 10kg crates","model":"KWI-HYW-10","brand":"کاسپین‌فروت","brandType":"کشورسازنده","pkgType":"پالت","unit":"کيلوگرم","province":"گیلان","koder":"نو","unitPriceMin":1.1,"unitPriceMax":1.75,"pkgWeight":400,"tarePerPkg":35,"qtyPerPkg":400,"permitPrefix":"STD-GL","marksPrefix":"CSP-KWI"},{"category":"فرش و نساجی","code":"57011000","goods":"فرش و کفپوش‌های گره‌باف دستباف از پشم","commercial":"فرش دستباف تبریز ۶ متری طرح ماهی رج ۵۰","blDesc":"Hand-knotted Persian wool carpet Tabriz 50 raj","model":"TBZ-50RAJ-6M","brand":"نگین تبریز","brandType":"ملي","pkgType":"رول","unit":"مترمربع","province":"آذربایجان شرقی","koder":"نو","unitPriceMin":260,"unitPriceMax":420,"pkgWeight":22,"tarePerPkg":2,"qtyPerPkg":6,"permitPrefix":"STD-AS","marksPrefix":"NGN-CPT"},{"category":"فرش و نساجی","code":"57024200","goods":"فرش ماشینی پرزدار از مواد نسجی مصنوعی","commercial":"فرش ماشینی کاشان ۱۲۰۰ شانه اکریلیک ۹ متری","blDesc":"Machine-made acrylic carpet Kashan 1200 reed","model":"KSH-1200-9M","brand":"قیطران کاشان","brandType":"ملي","pkgType":"رول","unit":"مترمربع","province":"اصفهان","koder":"نو","unitPriceMin":18,"unitPriceMax":28,"pkgWeight":28,"tarePerPkg":1.5,"qtyPerPkg":9,"permitPrefix":"STD-ES","marksPrefix":"QTR-KSH"},{"category":"مصالح ساختمانی","code":"25232900","goods":"سایر سیمان‌های پرتلند (تیپ ۲ و ۵)","commercial":"سیمان پرتلند تیپ ۲ کیسه‌ای ۵۰ کیلویی","blDesc":"Ordinary Portland cement type II 50kg bags","model":"OPC-T2-50","brand":"سیمان فارس","brandType":"ملي","pkgType":"گوني","unit":"تن","province":"فارس","koder":"نو","unitPriceMin":38,"unitPriceMax":56,"pkgWeight":1000,"tarePerPkg":12,"qtyPerPkg":1,"permitPrefix":"STD-CM","marksPrefix":"FRS-CMT"},{"category":"مصالح ساختمانی","code":"69072100","goods":"کاشی و سرامیک پرسلانی لعابدار کف و دیوار","commercial":"سرامیک پرسلان پولیش ۶۰×۱۲۰ صادراتی","blDesc":"Glazed porcelain tiles 60x120cm export grade","model":"PRC-60120","brand":"یزدسرام","brandType":"ملي","pkgType":"پالت","unit":"مترمربع","province":"یزد","koder":"نو","unitPriceMin":5.8,"unitPriceMax":9.2,"pkgWeight":1120,"tarePerPkg":42,"qtyPerPkg":56,"permitPrefix":"STD-YZ","marksPrefix":"YZD-TIL"},{"category":"سنگ ساختمانی","code":"25151200","goods":"سنگ مرمر و تراورتن بریده شده به شکل اسلب یا بلوک","commercial":"اسلب تراورتن کرم حاجی‌آباد صیقلی ۲ سانتی","blDesc":"Polished cream travertine slabs 2cm thick","model":"TRV-HJ-20","brand":"بدون برند","brandType":"بدون برند","pkgType":"بسته(بندل)","unit":"مترمربع","province":"مرکزی","koder":"نو","unitPriceMin":24,"unitPriceMax":39,"pkgWeight":1850,"tarePerPkg":95,"qtyPerPkg":35,"permitPrefix":"STD-MK","marksPrefix":"MHL-TRV"},{"category":"پتروشیمی و نفتی","code":"27132000","goods":"قیر نفتی (بیتومن)","commercial":"قیر نفوذی ۶۰/۷۰ در بشکه‌های ۱۸۰ کیلویی جدید","blDesc":"Petroleum bitumen penetration grade 60/70","model":"BIT-60/70","brand":"پاسارگاد بیتومن","brandType":"جهاني","pkgType":"بشکه","unit":"تن","province":"اصفهان","koder":"نو","unitPriceMin":310,"unitPriceMax":420,"pkgWeight":180,"tarePerPkg":18,"qtyPerPkg":0.18,"permitPrefix":"STD-BT","marksPrefix":"PSG-BIT"},{"category":"پتروشیمی و نفتی","code":"29051100","goods":"متانول (الکل متیلیک)","commercial":"متانول صنعتی فله خلوص ۹۹.۸۵ درصد","blDesc":"Industrial methanol purity 99.85% bulk","model":"MTH-9985","brand":"پتروشیمی زاگرس","brandType":"ملي","pkgType":"فله","unit":"تن","province":"بوشهر","koder":"نو","unitPriceMin":265,"unitPriceMax":355,"pkgWeight":1000,"tarePerPkg":0,"qtyPerPkg":1,"permitPrefix":"STD-BS","marksPrefix":"ZGR-MTH"},{"category":"پتروشیمی و نفتی","code":"31021000","goods":"اوره (کود شیمیایی)","commercial":"اوره پریل ۴۶ درصد ازت صادراتی","blDesc":"Prilled urea fertilizer 46% N export","model":"UREA-PRL-46","brand":"پتروشیمی پردیس","brandType":"ملي","pkgType":"کيسه","unit":"تن","province":"بوشهر","koder":"نو","unitPriceMin":320,"unitPriceMax":430,"pkgWeight":1000,"tarePerPkg":10,"qtyPerPkg":1,"permitPrefix":"STD-PR","marksPrefix":"PRD-UR"},{"category":"پتروشیمی و پلیمر","code":"39011000","goods":"پلی‌اتیلن با وزن مخصوص کمتر از ۰.۹۴ (LDPE)","commercial":"گرانول پلی‌اتیلن سبک فیلم گرید 0075","blDesc":"LDPE film grade 0075 granules in 25kg bags","model":"LDPE-0075","brand":"امیرکبیر پلیمر","brandType":"ملي","pkgType":"پالت","unit":"تن","province":"خوزستان","koder":"نو","unitPriceMin":1040,"unitPriceMax":1290,"pkgWeight":1375,"tarePerPkg":35,"qtyPerPkg":1.375,"permitPrefix":"STD-PL","marksPrefix":"AMK-LD"},{"category":"فولاد و فلزات","code":"72142000","goods":"میلگرد آجدار گرم‌نوردیده از آهن یا فولاد غیرممزوج","commercial":"میلگرد آجدار A3 سایز ۱۶ شاخه ۱۲ متری","blDesc":"Deformed steel rebar grade A3 16mm x 12m","model":"REB-A3-16","brand":"ذوب‌آهن سپاهان","brandType":"ملي","pkgType":"بسته(بندل)","unit":"تن","province":"اصفهان","koder":"نو","unitPriceMin":520,"unitPriceMax":635,"pkgWeight":2000,"tarePerPkg":18,"qtyPerPkg":2,"permitPrefix":"STD-ST","marksPrefix":"ZBS-RB"},{"category":"فولاد و فلزات","code":"74031100","goods":"کاتد مس و قطعات کاتد مس تصفیه‌شده","commercial":"کاتد مس خلوص ۹۹.۹۹ درصد گرید A","blDesc":"Copper cathodes Grade A 99.99% purity","model":"CU-CATH-A","brand":"مس سرچشمه","brandType":"جهاني","pkgType":"بسته(بندل)","unit":"تن","province":"کرمان","koder":"نو","unitPriceMin":8600,"unitPriceMax":9450,"pkgWeight":2500,"tarePerPkg":24,"qtyPerPkg":2.5,"permitPrefix":"STD-CU","marksPrefix":"SRC-CU"},{"category":"لوازم خانگی","code":"84182100","goods":"یخچال فریزر خانگی (تراکمی)","commercial":"یخچال فریزر دوقلو کم‌مصرف گرید A+","blDesc":"Household twin refrigerator-freezer A+","model":"RF-TWIN-420","brand":"الکتروتهران","brandType":"ملي","pkgType":"کارتن","unit":"دستگاه","province":"تهران","koder":"نو","unitPriceMin":420,"unitPriceMax":580,"pkgWeight":82,"tarePerPkg":9.5,"qtyPerPkg":1,"permitPrefix":"STD-TH","marksPrefix":"ELT-RF"},{"category":"پلاستیک و بسته‌بندی","code":"39012000","goods":"پلی‌اتیلن با وزن مخصوص ۰.۹۴ یا بیشتر (HDPE)","commercial":"گرانول پلی‌اتیلن سنگین بادی گرید BL3","blDesc":"HDPE blow molding grade BL3 pellets","model":"HDPE-BL3","brand":"جم‌پلیمر","brandType":"ملي","pkgType":"کيسه","unit":"تن","province":"بوشهر","koder":"نو","unitPriceMin":980,"unitPriceMax":1210,"pkgWeight":1000,"tarePerPkg":12,"qtyPerPkg":1,"permitPrefix":"STD-JM","marksPrefix":"JAM-HD"},{"category":"شیرآلات و تاسیسات","code":"72139100","goods":"کلاف میلگرد گرم‌نوردیده با قطر کمتر از ۱۴ میلی‌متر","commercial":"مفتول کلاف فولادی ساده سایز ۶.۵ میلی‌متر","blDesc":"Hot-rolled steel wire rod 6.5mm in coils","model":"WRD-6.5MM","brand":"فولاد خوزستان","brandType":"ملي","pkgType":"حلقه","unit":"تن","province":"خوزستان","koder":"نو","unitPriceMin":540,"unitPriceMax":650,"pkgWeight":1500,"tarePerPkg":15,"qtyPerPkg":1.5,"permitPrefix":"STD-KZ","marksPrefix":"KSC-WR"},{"category":"چای و دمنوش","code":"09102090","goods":"زعفران فله (بیش از ۳۰ گرم)","commercial":"زعفران دخترپیچ فله در جعبه ۲۵۰ گرمی صادراتی","blDesc":"Bulk Dasteh saffron in 250g export boxes","model":"DST-250G","brand":"کویر زعفران","brandType":"ملي","pkgType":"جعبه","unit":"کيلوگرم","province":"خراسان رضوی","koder":"نو","unitPriceMin":1620,"unitPriceMax":2100,"pkgWeight":5,"tarePerPkg":0.9,"qtyPerPkg":5,"permitPrefix":"STD-SF","marksPrefix":"KVR-DS"}];
const ROUTES = [{"dest":"AE( امارات متحده عربي)","trading":"AE( امارات متحده عربي)","unloading":"بندر جبل‌علی دبی","customs":"منطقه ويژه اقتصادي شهيد رجايي(50100)","mode":"دريايي","vehicleNat":"خارجي","vehiclePrefix":"MSCU-","zone":"ZONE_A","currency":"AED","incoterm":"FOB"},{"dest":"IQ( عراق)","trading":"IQ( عراق)","unloading":"پایانه مرزی مهران - زرباطیه","customs":"بازارچه مهران(70201)","mode":"زميني","vehicleNat":"ايراني","vehiclePrefix":"IR-TR-","zone":"ZONE_B","currency":"USD","incoterm":"DAP"},{"dest":"TR( ترکيه)","trading":"TR( ترکيه)","unloading":"گمرک گوربولاغ - استانبول","customs":"بازرگان(30100)","mode":"زميني","vehicleNat":"خارجي","vehiclePrefix":"34-TR-","zone":"ZONE_C","currency":"EUR","incoterm":"CPT"},{"dest":"CN( چين)","trading":"CN( چين)","unloading":"بندر شانگهای","customs":"منطقه ويژه اقتصادي شهيد رجايي(50100)","mode":"دريايي","vehicleNat":"خارجي","vehiclePrefix":"COSCO-","zone":"ZONE_D","currency":"CNY","incoterm":"CFR"},{"dest":"RU( فدراسیون روسيه)","trading":"RU( فدراسیون روسيه)","unloading":"بندر آستاراخان","customs":"منطقه آزاد تجاري انزلي(20100)","mode":"دريايي","vehicleNat":"ايراني","vehiclePrefix":"IR-CASP-","zone":"ZONE_E","currency":"RUB","incoterm":"CIF"},{"dest":"DE( آلمان)","trading":"DE( آلمان)","unloading":"فرودگاه بین‌المللی فرانکفورت","customs":"فرودگاه امام خميني (ره)(10103)","mode":"هوايي","vehicleNat":"ايراني","vehiclePrefix":"IR-712-","zone":"TOTAL","currency":"EUR","incoterm":"CIP"},{"dest":"OM( عمان)","trading":"OM( عمان)","unloading":"بندر صحار عمان","customs":"بندر لنگه(50300)","mode":"دريايي","vehicleNat":"ايراني","vehiclePrefix":"IR-LNG-","zone":"ZONE_F","currency":"OMR","incoterm":"FOB"},{"dest":"IN( هند)","trading":"IN( هند)","unloading":"بندر نهاواشوا بمبئی","customs":"چابهار(55300)","mode":"دريايي","vehicleNat":"خارجي","vehiclePrefix":"IN-VES-","zone":"ZONE_G","currency":"USD","incoterm":"CFR"},{"dest":"AF( افغانستان)","trading":"AF( افغانستان)","unloading":"گمرک اسلام‌قلعه هرات","customs":"منطقه آزاد دوغارون(60500)","mode":"زميني","vehicleNat":"ايراني","vehiclePrefix":"IR-KHD-","zone":"ZONE_H","currency":"USD","incoterm":"EXW"},{"dest":"QA( قطر)","trading":"QA( قطر)","unloading":"بندر حمد دوحه","customs":"منطقه آزاد تجاری-صنعتی بوشهر ۱(45100)","mode":"دريايي","vehicleNat":"ايراني","vehiclePrefix":"IR-BSH-","zone":"ZONE_I","currency":"QAR","incoterm":"CIF"},{"dest":"IQ( عراق)","trading":"IQ( عراق)","unloading":"منطقه آزاد بصره - شلمچه","customs":"شلمچه(40201)","mode":"زميني","vehicleNat":"ايراني","vehiclePrefix":"IR-SHL-","zone":"ZONE_J","currency":"IQD","incoterm":"FCA"},{"dest":"AZ( جمهوري آذربايجان)","trading":"AZ( جمهوري آذربايجان)","unloading":"گمرک باکو","customs":"آستارا(20200)","mode":"زميني","vehicleNat":"ايراني","vehiclePrefix":"IR-AST-","zone":"ZONE_K","currency":"USD","incoterm":"DAP"},{"dest":"AM( ارمنستان)","trading":"AM( ارمنستان)","unloading":"گمرک مغری ایروان","customs":"نوردوز(25302)","mode":"زميني","vehicleNat":"خارجي","vehiclePrefix":"AM-TRK-","zone":"ZONE_L","currency":"EUR","incoterm":"CPT"},{"dest":"IT( ایتالیا)","trading":"IT( ایتالیا)","unloading":"فرودگاه مالپنسای میلان","customs":"فرودگاه امام خميني (ره)(10103)","mode":"هوايي","vehicleNat":"خارجي","vehiclePrefix":"LH-CARGO-","zone":"ZONE_M","currency":"EUR","incoterm":"CIP"},{"dest":"KZ( قزاقستان)","trading":"KZ( قزاقستان)","unloading":"ایستگاه سرخس - آلماتی","customs":"لطف آباد(60400)","mode":"زميني","vehicleNat":"ايراني","vehiclePrefix":"IR-LTF-","zone":"ZONE_N","currency":"USD","incoterm":"DDP"},{"dest":"PK( پاکستان)","trading":"PK( پاکستان)","unloading":"بندر کراچی","customs":"منطقه آزاد چابهار-منفصله ریمدان(55109)","mode":"دريايي","vehicleNat":"ايراني","vehiclePrefix":"IR-CHB-","zone":"ZONE_O","currency":"USD","incoterm":"CFR"},{"dest":"IQ( عراق)","trading":"IQ( عراق)","unloading":"سلیمانیه اقلیم کردستان","customs":"منطقه آزاد بانه مریوان - باشماق(35306)","mode":"زميني","vehicleNat":"ايراني","vehiclePrefix":"IR-BSHM-","zone":"ZONE_P","currency":"USD","incoterm":"FCA"},{"dest":"KW( کویت)","trading":"KW( کویت)","unloading":"بندر شویخ کویت","customs":"خرمشهر(40200)","mode":"دريايي","vehicleNat":"خارجي","vehiclePrefix":"KW-SHW-","zone":"ZONE_Q","currency":"KWD","incoterm":"FOB"},{"dest":"GE( گرجستان)","trading":"GE( گرجستان)","unloading":"بندر پوتی گرجستان","customs":"جلفا(25300)","mode":"زميني","vehicleNat":"خارجي","vehiclePrefix":"GE-POT-","zone":"ZONE_R","currency":"EUR","incoterm":"CIF"},{"dest":"MY( مالزي)","trading":"MY( مالزي)","unloading":"بندر پورت کلانگ","customs":"منطقه ويژه اقتصادي پتروشيمي بندر امام خميني (ره)(40401)","mode":"دريايي","vehicleNat":"خارجي","vehiclePrefix":"MY-PKG-","zone":"TOTAL","currency":"USD","incoterm":"FOB"}];
const EXPORTERS = [{"name":"شرکت بازرگانی سپهر تجارت پارس","code":"10102845610","address":"تهران، خیابان ولیعصر، پلاک ۱۲۴","province":"تهران"},{"name":"صنایع غذایی زرین‌خوشه شرق","code":"10380412985","address":"مشهد، شهرک صنعتی توس، فاز ۲","province":"خراسان رضوی"},{"name":"تعاونی پسته و خشکبار رفسنجان","code":"10630119422","address":"رفسنجان، بلوار امام خمینی، پلاک ۳۸","province":"کرمان"},{"name":"مجتمع تولیدی فولاد و سنگ سپاهان","code":"10260334781","address":"اصفهان، شهرک صنعتی جی، خیابان پنجم","province":"اصفهان"},{"name":"شرکت صادراتی نخل و خرمای اروند","code":"10860552190","address":"خرمشهر، خیابان ساحلی، مجتمع تجاری ۴","province":"خوزستان"},{"name":"صنایع سرامیک و کاشی کویر یزد","code":"10840219834","address":"یزد، جاده تهران، شهرک صنعتی یزد","province":"یزد"},{"name":"گروه فرش دستباف آذربایجان","code":"10200178652","address":"تبریز، بازار مظفریه، سرای میرزا جلیل","province":"آذربایجان شرقی"},{"name":"شرکت پتروشیمی و پلیمر خلیج","code":"10320741266","address":"بوشهر، منطقه ویژه انرژی پارس، فاز ۱","province":"بوشهر"},{"name":"بازرگانی کشت و صنعت سبز شیراز","code":"10530289147","address":"شیراز، بلوار چمران، برج تجارت، طبقه ۵","province":"فارس"},{"name":"شرکت حمل و صادرات کاسپین گیلان","code":"10720194530","address":"بندر انزلی، بلوار طالقانی، پلاک ۹۱","province":"گیلان"}];
const REPS = [{"name":"مهدی کریمی","code":"0079145231","address":"بندرعباس، بلوار پاسداران، مجتمع بندری"},{"name":"سارا محمدی","code":"0943218765","address":"تهران، خیابان بهشتی، پلاک ۸۷"},{"name":"رضا حسینی","code":"2754198320","address":"ماکو، پایانه مرزی بازرگان، غرفه ۱۴"},{"name":"امیرحسین مرادی","code":"1753849201","address":"اهواز، کیانپارس، خیابان ششم غربی"},{"name":"نگار رضایی","code":"1285930142","address":"اصفهان، خیابان نظر شرقی، پلاک ۴۲"},{"name":"حسین احمدی","code":"3051948276","address":"کرمان، بلوار جمهوری، ساختمان تجاری آریا"},{"name":"فاطمه جعفری","code":"4432198743","address":"یزد، بلوار آزادگان، پلاک ۱۸"},{"name":"کاوه نادری","code":"1374829105","address":"تبریز، خیابان ولیعصر، کوچه تجارت"}];
const TRANSPORTS = ["حمل يکسره","ارزیابی در محل","انباري"];
const EXPORT_TYPES = ["صادرات عام و قطعی","صادرات کالای تولیدی مناطق آزاد و ویژه اقتصادی","صادرات از محل مواد اولیه واردات قطعی","صادرات از محل مواد اولیه ورود موقت","صادرات قطعی محصولات پردازش شده در مناطق ویژه","صادرات نمونه تجاری"];
const PAYMENTS = ["ارزی","بدون انتقال ارز","مناطق آزاد","مبادلات مرزی","از محل اظهارنامه دیگر","پاياپاي مرزی"];
const NOTES = ["محموله صادراتی آماده بارگیری و ارزیابی گمرکی است","بسته‌بندی مطابق استاندارد صادراتی کشور مقصد انجام شده","ارائه گواهی بهداشت و استاندارد هنگام خروج الزامی است","حمل با کانتینر پلمب شده زیر نظر نماینده انجام می‌شود","مطابق قرارداد فروش بین‌المللی و پکینگ لیست پیوست","کالای تولید داخل با گواهی مبدأ معتبر","درخواست تسریع در صدور پروانه صادراتی جهت کشتی رزرو شده","فاقد هرگونه کالای ممنوعه یا مشمول عوارض خاص"];

function stripCustomsCode(val: string): string {
  return String(val ?? '').replace(/\s*\([0-9A-Za-z]+\)\s*$/, '').trim();
}

function seeded(e: number, t: number): number {
  const n = Math.sin((e + 1) * 9301 + t * 49297 + 233280) * 1e4;
  return n - Math.floor(n);
}

export const ORIG_DIFFICULTIES = ['همه', 'مقدماتی', 'متوسط', 'پیشرفته'] as const;

export const ORIG_SCENARIOS: OrigScenario[] = Array.from({ length: 200 }, (_, e) => {
  const t = e + 1;
  const n = GOODS[e % GOODS.length];
  const r = Math.floor(e / GOODS.length);
  const i = ROUTES[(e * 3 + r * 2 + Math.floor(e / 100)) % ROUTES.length];
  const a = EXPORTERS[(e * 7 + r) % EXPORTERS.length];
  const o = REPS[(e * 5 + r * 3) % REPS.length];
  const difficulty: OrigScenario['difficulty'] = t <= 70 ? 'مقدماتی' : t <= 140 ? 'متوسط' : 'پیشرفته';
  const c = TRANSPORTS[(e + r) % TRANSPORTS.length];
  const l = difficulty === 'مقدماتی' ? EXPORT_TYPES[e % 2 === 0 ? 0 : 1] : EXPORT_TYPES[(e + Math.floor(e / 5)) % EXPORT_TYPES.length];
  const u = difficulty === 'مقدماتی' ? PAYMENTS[e % 3] : PAYMENTS[(e * 2 + r) % PAYMENTS.length];
  const d = Math.max(2, Math.floor(3 + seeded(e, 1) * 48));
  const f = d * n.pkgWeight;
  const p = f + d * n.tarePerPkg;
  const m = String(Math.round(f * 10) / 10);
  const h = String(Math.round(p * 10) / 10);
  const g = String(Math.round(d * n.qtyPerPkg * 100) / 100);
  const unitPrice = n.unitPriceMin + seeded(e, 2) * (n.unitPriceMax - n.unitPriceMin);
  const v = String(Math.round(Number(g) * unitPrice));
  const y = `${i.vehiclePrefix}${100 + (t * 23 + r * 11) % 899}`;
  const b = NOTES[(e + r) % NOTES.length];
  const x =
    e % 7 === 0 && i.dest !== 'AE( امارات متحده عربي)'
      ? 'AE( امارات متحده عربي)'
      : e % 11 === 0 && i.dest !== 'TR( ترکيه)'
        ? 'TR( ترکيه)'
        : i.trading;
  const S = stripCustomsCode(i.customs);
  const expectedHeader: Record<string, string> = {
    transportType: c,
    productionProvince: n.province,
    exportType: l,
    topNotes: b,
    customsHeader: S,
    itemCount: '1',
    totalPackages: String(d),
    exporterCode: a.code,
    tradingCountry: x,
    representativeCode: o.code,
    exportingCountry: 'IR( ايران)',
    destinationCountry: i.dest,
    entryVehicleNationality: i.vehicleNat,
    entryVehicleIdentity: y,
    deliveryTerms: i.incoterm,
    currency: i.currency,
    borderTransportMode: i.mode,
    unloadingPlace: i.unloading,
    paymentMethod: u,
    exitCustoms: i.customs,
    assessmentLocation: i.zone,
  };
  const expectedItem: Record<string, string> = {
    packageCount: String(d),
    packageType: n.pkgType,
    brandName: n.brand,
    brandType: n.brandType,
    goodsDescription: n.goods,
    goodsModel: n.model,
    commodityCode: n.code,
    originCountry: 'IR( ايران)',
    koderCondition: n.koder,
    commercialDescription: n.commercial,
    billOfLadingDescription: n.blDesc,
    grossWeight: h,
    netWeight: m,
    unitQuantity: g,
    unit: n.unit,
    itemValue: v,
  };
  const promptLines = [
    `سناریو ${t} (${n.category}): اظهارنامه صادراتی با گمرک اظهارنامه/الف (باکس ۲) «${S}»، تعداد اقلام (باکس ۵) برابر 1 قلم و کل بسته‌ها (باکس ۶) برابر ${d} بسته.`,
    `صادرکننده (باکس ۱ — فقط شناسه ملی): ${a.code} | نماینده اظهارکننده (باکس ۱۴ — فقط کد ملی): ${o.code} | استان مبدأ تولید: «${n.province}».`,
    `نوع صادرات: «${l}» | نوع حمل: «${c}» | نوع پرداخت: «${u}» | توضیحات: «${b}».`,
    `مسیر و شرایط حمل: کشور صادرکننده «IR( ايران)»، کشور مقصد «${i.dest}»، کشور طرف معامله «${x}»، گمرک خروجی «${i.customs}»، محل ارزیابی «${i.zone}»، نحوه حمل در مرز «${i.mode}»، ملیت وسیله حمل «${i.vehicleNat}»، هویت وسیله حمل «${y}»، محل تخلیه «${i.unloading}»، شرایط تحویل «${i.incoterm}» و ارز «${i.currency}».`,
    `مشخصات قلم کالا: «${n.goods}» با کد تعرفه (HS) برابر ${n.code}، کشور سازنده «IR( ايران)»، وضعیت کدر «${n.koder}»، مدل «${n.model}»، نام برند «${n.brand}» (نوع ثبت برند: «${n.brandType}»)، شرح تجاری «${n.commercial}»، شرح بارنامه «${n.blDesc}».`,
    `اعداد و بسته‌بندی: ${d} «${n.pkgType}»، وزن ناخالص ${h} کیلوگرم، وزن خالص ${m} کیلوگرم، تعداد واحد ${g} «${n.unit}» و ارزش قلم کالا ${v}.`,
  ];
  return {
    id: t,
    code: `EX-${String(t).padStart(3, '0')}`,
    title: `${n.goods.split('(')[0].trim()} به ${i.dest.replace(/^[A-Z]{2}\(\s*|\)$/g, '').trim()}`,
    category: n.category,
    difficulty,
    prompt: promptLines.join('\n'),
    hint: `راهنما: تمام ${Object.keys(expectedHeader).length + Object.keys(expectedItem).length} فیلد فعال فرم (۲۱ فیلد سرآیند و ۱۶ فیلد قلم کالا) در این سناریو ارزیابی می‌شود. در باکس ۲ (اظهارنامه / الف) فقط نام گمرک بدون کد عددی انتخاب می‌شود؛ فیلدهای غیرفعال در آزمون بررسی نمی‌شوند.`,
    expectedHeader,
    expectedItem,
  };
});

// Keep ORIG_CATALOG reference clean if unused
void ORIG_CATALOG;
