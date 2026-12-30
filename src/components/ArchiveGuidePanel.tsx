import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  RefreshCw,
  Smartphone,
  Terminal,
  Volume2,
} from 'lucide-react';
import { type ReactNode, useState } from 'react';

interface ArchiveGuidePanelProps {
  onToast: (text: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

function CommandBlock({
  label,
  cmd,
  onCopy,
}: {
  label?: string;
  cmd: string;
  onCopy: (text: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopy(cmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="rounded-md overflow-hidden border border-slate-700/80 bg-slate-950">
      {label && (
        <div className="flex items-center justify-between px-3 py-1 bg-slate-900 border-b border-slate-800 text-[10px] text-slate-400">
          <span className="inline-flex items-center gap-1 font-medium">
            <Terminal className="w-3 h-3 text-sky-400" />
            {label}
          </span>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-slate-300 hover:text-white transition-colors"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'کپی شد' : 'کپی'}</span>
          </button>
        </div>
      )}
      <div className="flex items-center justify-between gap-2 px-3 py-2 text-slate-100 font-mono text-[11px] overflow-x-auto" dir="ltr">
        <code className="whitespace-pre select-all">{cmd}</code>
        {!label && (
          <button
            type="button"
            onClick={handleCopy}
            title="کپی دستور"
            className="p-1 rounded bg-white/10 hover:bg-white/20 text-slate-200 shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}

function StepCard({
  num,
  title,
  note,
  children,
}: {
  num: string;
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 space-y-2.5 shadow-xs">
      <div className="flex items-start gap-2.5">
        <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-[#0F3A60] text-white shrink-0 mt-0.5 tabular-nums">
          {num}
        </span>
        <div className="min-w-0 flex-1">
          <h4 className="text-xs sm:text-[13px] font-bold text-[#0F3A60] dark:text-blue-300 leading-snug">
            {title}
          </h4>
          {note && (
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {note}
            </p>
          )}
        </div>
      </div>
      <div className="space-y-2 text-xs leading-relaxed text-slate-700 dark:text-slate-200 pr-0 sm:pr-9">
        {children}
      </div>
    </div>
  );
}

function CheckTip({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-2 rounded bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/70 px-2.5 py-2 text-[11px] text-emerald-900 dark:text-emerald-200">
      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  );
}

export function ArchiveGuidePanel({ onToast }: ArchiveGuidePanelProps) {
  const [guideTab, setGuideTab] = useState<'apk' | 'pwa'>('apk');
  const [apkMethod, setApkMethod] = useState<'capacitor' | 'pwabuilder' | 'bubblewrap'>('capacitor');

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      onToast('دستور در حافظه کپی شد.', 'success');
    } catch {
      onToast('امکان کپی خودکار نبود؛ متن دستور را دستی انتخاب کنید.', 'warning');
    }
  };

  return (
    <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/50 dark:bg-slate-950 p-3.5 sm:p-4 space-y-4">
      {/* Header & Main Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-amber-200 dark:border-slate-800 pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-[#0F3A60] dark:text-blue-300">
          <BookOpen className="w-4 h-4 shrink-0" />
          <span>راهنمای کاملاً گام‌به‌گام تبدیل به APK و PWA</span>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setGuideTab('apk')}
            className={`inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded text-xs font-semibold transition-colors ${
              guideTab === 'apk'
                ? 'bg-[#0F3A60] text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-[#1D70B8]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>تبدیل به APK</span>
          </button>
          <button
            type="button"
            onClick={() => setGuideTab('pwa')}
            className={`inline-flex items-center justify-center gap-1.5 h-8 px-3.5 rounded text-xs font-semibold transition-colors ${
              guideTab === 'pwa'
                ? 'bg-[#0F3A60] text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:border-[#1D70B8]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>تبدیل به PWA</span>
          </button>
        </div>
      </div>

      {/* ========================= APK GUIDE ========================= */}
      {guideTab === 'apk' && (
        <div className="space-y-4">
          {/* Method Selector */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 ml-1">انتخاب روش ساخت:</span>
            {[
              { id: 'capacitor', label: 'روش ۱: Capacitor + Android Studio (پیشنهادی آفلاین)' },
              { id: 'pwabuilder', label: 'روش ۲: PWABuilder (سریع بدون Android Studio)' },
              { id: 'bubblewrap', label: 'روش ۳: Bubblewrap CLI / TWA' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setApkMethod(m.id as typeof apkMethod)}
                className={`h-7 px-2.5 rounded text-[11px] font-medium border transition-colors ${
                  apkMethod === m.id
                    ? 'bg-[#1D70B8] text-white border-[#1D70B8]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-[#1D70B8]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {apkMethod === 'capacitor' && (
            <div className="space-y-3">
              <StepCard num="۰۱" title="نصب پیش‌نیازها روی کامپیوتر" note="فقط یک‌بار روی ویندوز انجام می‌شود">
                <ul className="list-disc pr-5 space-y-1 text-slate-600 dark:text-slate-300">
                  <li><strong>Node.js نسخه 20 LTS یا بالاتر</strong> را از سایت <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">nodejs.org</code> نصب کنید.</li>
                  <li><strong>Android Studio</strong> را نصب کنید و هنگام نصب گزینه‌های <strong>Android SDK</strong>، <strong>Android SDK Platform-Tools</strong> و <strong>Android Build-Tools</strong> را تیک بزنید.</li>
                  <li>در محیط Android Studio از مسیر <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">Settings → Languages & Frameworks → Android SDK</code> حداقل یک نسخه Android 14 (API 34) یا بالاتر را نصب کنید.</li>
                </ul>
              </StepCard>

              <StepCard num="۰۲" title="دانلود ZIP پروژه و اکسترکت در مسیر استاندارد">
                <ol className="list-decimal pr-5 space-y-1 text-slate-600 dark:text-slate-300">
                  <li>روی دکمه <strong>Share</strong> در بالای محیط برنامه کلیک کنید و گزینه <strong>Download ZIP / Export</strong> را بزنید.</li>
                  <li>فایل ZIP را در یک مسیر کوتاه انگلیسی و بدون فاصله اکسترکت کنید؛ مثلاً:</li>
                </ol>
                <CommandBlock label="مسیر پیشنهادی" cmd="C:\gomrok-epl" onCopy={copyCommand} />
                <p className="text-[11px] text-amber-800 dark:text-amber-300">
                  مهم: مسیر پوشه نباید شامل حروف فارسی یا فاصله باشد تا Gradle اندروید خطا ندهد.
                </p>
              </StepCard>

              <StepCard num="۰۳" title="باز کردن PowerShell یا CMD داخل پوشه پروژه">
                <p>وارد پوشه اکسترکت‌شده شوید (جایی که فایل‌های <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">package.json</code> و <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">index.html</code> هستند)، روی نوار آدرس بالای پوشه کلیک کرده، عبارت <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">cmd</code> یا <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">powershell</code> را تایپ کنید و Enter بزنید.</p>
                <CommandBlock label="بررسی نصب Node.js و npm" cmd="node -v && npm -v" onCopy={copyCommand} />
                <CheckTip>باید نسخه Node بالای <code className="font-mono">v20.x.x</code> و نسخه npm بالای <code className="font-mono">10.x.x</code> نمایش داده شود.</CheckTip>
              </StepCard>

              <StepCard num="۰۴" title="نصب وابستگی‌ها و گرفتن بیلد نهایی وب (پوشه dist)">
                <p>دستورات زیر را به ترتیب اجرا کنید تا تمام کتابخانه‌ها نصب و نسخه نهایی وب ساخته شود:</p>
                <CommandBlock label="۱) نصب پکیج‌ها" cmd="npm install" onCopy={copyCommand} />
                <CommandBlock label="۲) ساخت خروجی dist" cmd="npm run build" onCopy={copyCommand} />
                <CheckTip>بعد از اتمام، پوشه <code className="font-mono">dist</code> ایجاد می‌شود و باید فایل <code className="font-mono">dist/index.html</code> داخل آن موجود باشد.</CheckTip>
              </StepCard>

              <StepCard num="۰۵" title="نصب Capacitor و ساخت پروژه اندروید">
                <p>پکیج‌های رسمی Capacitor را نصب و پلتفرم اندروید را به پروژه اضافه کنید:</p>
                <CommandBlock label="۱) نصب Capacitor" cmd="npm install @capacitor/core @capacitor/cli @capacitor/android" onCopy={copyCommand} />
                <CommandBlock label="۲) مقداردهی اولیه (فقط بار اول)" cmd='npx cap init "Gomrok EPL" "ir.gomrok.epl" --web-dir=dist' onCopy={copyCommand} />
                <CommandBlock label="۳) ایجاد پوشه android" cmd="npx cap add android" onCopy={copyCommand} />
                <CommandBlock label="۴) همگام‌سازی فایل‌های dist به داخل اندروید" cmd="npx cap sync android" onCopy={copyCommand} />
              </StepCard>

              <StepCard num="۰۶" title="افزودن مجوزهای اینترنت و میکروفون در AndroidManifest.xml">
                <p>فایل <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">android/app/src/main/AndroidManifest.xml</code> را باز کنید و خطوط زیر را قبل از تگ <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">&lt;application</code> اضافه یا بررسی کنید:</p>
                <CommandBlock
                  label="AndroidManifest.xml — Permissions"
                  cmd={'<uses-permission android:name="android.permission.INTERNET" />\n<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n<uses-permission android:name="android.permission.RECORD_AUDIO" />\n<uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />'}
                  onCopy={copyCommand}
                />
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  اگر قرار است اپلیکیشن به سرور محلی (HTTP بدون SSL) وصل شود، صفت <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">android:usesCleartextTraffic="true"</code> را داخل تگ <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">&lt;application ...&gt;</code> اضافه کنید.
                </p>
              </StepCard>

              <StepCard num="۰۷" title="باز کردن پروژه در Android Studio و گرفتن خروجی APK">
                <CommandBlock label="باز کردن Android Studio" cmd="npx cap open android" onCopy={copyCommand} />
                <ol className="list-decimal pr-5 space-y-1 text-slate-600 dark:text-slate-300">
                  <li>صبر کنید تا نوار پایین (Gradle Sync) کامل تمام شود.</li>
                  <li><strong>ساخت APK تستی (Debug):</strong> از منوی بالا بروید به <strong>Build → Build Bundle(s) / APK(s) → Build APK(s)</strong>.</li>
                  <li><strong>مسیر فایل خروجی Debug:</strong></li>
                </ol>
                <CommandBlock label="مسیر APK ساخته‌شده" cmd="android\app\build\outputs\apk\debug\app-debug.apk" onCopy={copyCommand} />
                <ol className="list-decimal pr-5 space-y-1 text-slate-600 dark:text-slate-300" start={4}>
                  <li><strong>ساخت APK نهایی امضاشده (Release):</strong> از مسیر <strong>Build → Generate Signed Bundle / APK → APK</strong> یک فایل Keystore بسازید، رمز آن را یادداشت کنید و گزینه <strong>release</strong> را انتخاب کنید.</li>
                  <li>فایل <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">.apk</code> را به گوشی کپی کنید، روی آن بزنید و گزینه <strong>Install unknown apps</strong> را تایید نمایید.</li>
                </ol>
              </StepCard>

              <StepCard num="۰۸" title="روش سریع ساخت APK با خط فرمان (بدون کلیک در منوی Android Studio)" note="اختیاری — داخل پوشه android">
                <CommandBlock label="اجرا در CMD / PowerShell" cmd="cd android && gradlew.bat assembleDebug" onCopy={copyCommand} />
                <CommandBlock label="خروجی نهایی Release (پس از تنظیم امضا)" cmd="gradlew.bat assembleRelease" onCopy={copyCommand} />
              </StepCard>

              <StepCard num="۰۹" title="به‌روزرسانی APK پس از هر تغییر جدید در کد">
                <p>هر بار که کد برنامه را ویرایش کردید، دیگر نیاز به <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">cap init</code> یا <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">cap add</code> نیست؛ فقط این دو دستور را بزنید و دوباره APK بگیرید:</p>
                <CommandBlock label="همگام‌سازی سریع تغییرات" cmd="npm run build && npx cap sync android" onCopy={copyCommand} />
              </StepCard>
            </div>
          )}

          {apkMethod === 'pwabuilder' && (
            <div className="space-y-3">
              <StepCard num="۰۱" title="انتشار نسخه وب روی یک آدرس HTTPS">
                <p>ابتدا طبق بخش «تبدیل به PWA» پروژه را روی یک هاست دارای HTTPS (مثل Cloudflare Pages، Netlify، Vercel یا سرور شخصی Node.js با SSL) آپلود کنید.</p>
                <CheckTip>آدرس سایت باید حتماً با <code className="font-mono">https://</code> شروع شود و فایل <code className="font-mono">manifest.webmanifest</code> در دسترس باشد.</CheckTip>
              </StepCard>
              <StepCard num="۰۲" title="ساخت بسته APK/AAB در سایت PWABuilder">
                <ol className="list-decimal pr-5 space-y-1 text-slate-600 dark:text-slate-300">
                  <li>وارد سایت <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">https://www.pwabuilder.com</code> شوید.</li>
                  <li>آدرس HTTPS برنامه خود را وارد کنید و روی <strong>Start</strong> بزنید.</li>
                  <li>پس از بررسی Manifest و Service Worker، روی <strong>Package For Stores → Android → Generate</strong> کلیک کنید.</li>
                  <li>نام بسته (مثل <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">ir.gomrok.epl</code>) و نام اپلیکیشن را تایید کنید تا فایل ZIP حاوی <strong>APK</strong> و <strong>AAB</strong> دانلود شود.</li>
                </ol>
              </StepCard>
              <StepCard num="۰۳" title="نصب روی گوشی اندروید">
                <p>فایل ZIP دانلودشده را Extract کنید، فایل <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">.apk</code> را به گوشی منتقل و نصب نمایید.</p>
              </StepCard>
            </div>
          )}

          {apkMethod === 'bubblewrap' && (
            <div className="space-y-3">
              <StepCard num="۰۱" title="نصب ابزار رسمی گوگل (Bubblewrap CLI)">
                <CommandBlock label="نصب سراسری روی کامپیوتر" cmd="npm install -g @bubblewrap/cli" onCopy={copyCommand} />
              </StepCard>
              <StepCard num="۰۲" title="ساخت پروژه TWA از آدرس مانیفست HTTPS">
                <CommandBlock
                  label="جایگزین کنید با دامنه خودتان"
                  cmd="bubblewrap init --manifest=https://your-domain.com/manifest.webmanifest"
                  onCopy={copyCommand}
                />
                <p className="text-slate-600 dark:text-slate-300">در سوالات نمایش‌داده‌شده، مسیر JDK و Android SDK را تایید کنید (در صورت نداشتن، خود Bubblewrap پیشنهاد دانلود خودکار می‌دهد).</p>
              </StepCard>
              <StepCard num="۰۳" title="بیلد و دریافت فایل APK امضاشده">
                <CommandBlock label="ساخت فایل app-release-signed.apk" cmd="bubblewrap build" onCopy={copyCommand} />
                <CheckTip>فایل خروجی نهایی در همان پوشه با نام <code className="font-mono">app-release-signed.apk</code> تولید می‌شود.</CheckTip>
              </StepCard>
            </div>
          )}

          {/* Shared Audio & Troubleshooting for APK */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="rounded-lg border border-sky-200 dark:border-sky-900 bg-sky-50/60 dark:bg-sky-950/25 p-3 space-y-1.5 text-[11px]">
              <div className="font-bold text-[#0F3A60] dark:text-sky-300 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5" />
                <span>مدیریت صداهای آنلاین و آفلاین داخل APK</span>
              </div>
              <ol className="list-decimal pr-4 space-y-1 text-slate-600 dark:text-slate-300">
                <li>وقتی به سرور آنلاین دسترسی دارید، در تب <strong>گمرک → ذخیره‌سازی</strong> روی «دانلود همه صداها» بزنید تا در حافظه ذخیره شوند.</li>
                <li>برای انتقال تمام صداها (موتور Vosk + کلیپ‌های گمرک) به APK آفلاین، از دکمه <strong>خروجی JSON صدا</strong> در همین تب بایگانی فایل را بگیرید و داخل APK با <strong>ورود JSON</strong> بازیابی کنید.</li>
                <li>در صورت نبود اینترنت و فایل دانلودنشده، برنامه به‌طور خودکار از خوانشگر صوتی فارسی گوشی (Web Speech / TTS) استفاده می‌کند.</li>
              </ol>
            </div>

            <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20 p-3 space-y-1.5 text-[11px]">
              <div className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>رفع خطاهای رایج ساخت APK</span>
              </div>
              <ul className="list-disc pr-4 space-y-1 text-slate-600 dark:text-slate-300">
                <li><strong>خطای Gradle / JDK:</strong> در Android Studio مسیر <em>Settings → Build Tools → Gradle</em> نسخه Gradle JDK را روی <strong>17</strong> یا <strong>21</strong> بگذارید.</li>
                <li><strong>خطای SDK location not found:</strong> داخل پوشه <code className="px-1 bg-white/70 dark:bg-slate-800 rounded">android/local.properties</code> مسیر SDK را اضافه کنید.</li>
                <li><strong>صفحه سفید در APK:</strong> مطمئن شوید قبل از <code className="px-1 bg-white/70 dark:bg-slate-800 rounded">npx cap sync android</code> دستور <code className="px-1 bg-white/70 dark:bg-slate-800 rounded">npm run build</code> بدون خطا اجرا شده باشد.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* ========================= PWA GUIDE ========================= */}
      {guideTab === 'pwa' && (
        <div className="space-y-3">
          <CheckTip>
            <strong>آمادگی فنی پروژه:</strong> فایل‌های استاندارد PWA (<code className="font-mono">public/manifest.webmanifest</code>، <code className="font-mono">public/sw.js</code>، آیکون‌های PNG سایز 192، 512، maskable و apple-touch-icon، متاتگ‌های iOS Safari و دکمه نصب داخل هدر) از قبل آماده و فعال هستند.
          </CheckTip>

          <StepCard num="۰۱" title="دانلود فایل ZIP از محیط برنامه (Share → Download ZIP)">
            <ol className="list-decimal pr-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>در نوار بالایی محیط کار، روی دکمه <strong>Share</strong> کلیک کنید.</li>
              <li>گزینه <strong>Download ZIP</strong> (یا <strong>Export</strong>) را بزنید تا کل سورس پروژه روی کامپیوتر دانلود شود.</li>
            </ol>
          </StepCard>

          <StepCard num="۰۲" title="اکسترکت (Extract) فایل فشرده در یک پوشه مرتب">
            <ol className="list-decimal pr-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>روی فایل ZIP دانلودشده راست‌کلیک کنید و <strong>Extract All...</strong> را بزنید.</li>
              <li>مقصد اکسترکت را ترجیحاً یک مسیر کوتاه انگلیسی انتخاب کنید؛ مثلاً:</li>
            </ol>
            <CommandBlock label="مسیر پیشنهادی" cmd="C:\gomrok-epl" onCopy={copyCommand} />
            <p className="text-slate-600 dark:text-slate-300">
              وارد پوشه‌ای شوید که فایل‌های <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">package.json</code>، <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">index.html</code>، <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">vite.config.ts</code> و <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">server.ts</code> مستقیم داخل آن قرار دارند.
            </p>
          </StepCard>

          <StepCard num="۰۳" title="باز کردن PowerShell یا CMD دقیقاً داخل همان پوشه">
            <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
              <p><strong>روش اول (سریع):</strong> روی نوار آدرس بالای پنجره پوشه کلیک کنید، عبارت <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">powershell</code> یا <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">cmd</code> را تایپ کنید و کلید <strong>Enter</strong> را بزنید.</p>
              <p><strong>روش دوم:</strong> کلید <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px]">Shift</kbd> را نگه دارید، داخل فضای خالی پوشه راست‌کلیک کنید و <strong>Open PowerShell window here</strong> (یا Open in Terminal) را انتخاب کنید.</p>
            </div>
            <CommandBlock label="اطمینان از قرار داشتن در پوشه درست" cmd="dir package.json" onCopy={copyCommand} />
          </StepCard>

          <StepCard num="۰۴" title="بررسی Node.js و رفع خطای احتمالی PowerShell">
            <CommandBlock label="۱) بررسی نسخه Node.js و npm" cmd="node -v && npm -v" onCopy={copyCommand} />
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              اگر Node نصب نبود، نسخه <strong>LTS (20 یا بالاتر)</strong> را از <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">nodejs.org</code> نصب کنید و ترمینال را بسته و دوباره باز نمایید.
            </p>
            <CommandBlock label="۲) فقط اگر در PowerShell خطای ExecutionPolicy گرفتید:" cmd="Set-ExecutionPolicy -Scope CurrentUser RemoteSigned" onCopy={copyCommand} />
          </StepCard>

          <StepCard num="۰۵" title="نصب کتابخانه‌ها و اجرای بیلد نهایی (Production Build)">
            <p>دستورات زیر را دقیقاً به ترتیب وارد کنید و منتظر بمانید تا هرکدام کامل تمام شود:</p>
            <CommandBlock label="۱) نصب تمام پکیج‌های پروژه" cmd="npm install" onCopy={copyCommand} />
            <CommandBlock label="۲) ساخت نسخه نهایی (کلاینت + سرور)" cmd="npm run build" onCopy={copyCommand} />
            <CheckTip>پس از بیلد موفق، پوشه <code className="font-mono">dist</code> ساخته می‌شود که شامل <code className="font-mono">index.html</code>، <code className="font-mono">manifest.webmanifest</code>، <code className="font-mono">sw.js</code>، آیکون‌ها و <code className="font-mono">server.js</code> است.</CheckTip>
          </StepCard>

          <StepCard num="۰۶" title="اجرا و نصب PWA روی کامپیوتر (Localhost)">
            <p><strong>الف) اجرای کامل با سرور (پیشنهادی — شامل دانلود آنلاین صداها و خروجی HTML مستقل):</strong></p>
            <CommandBlock label="اجرای سرور تولیدی" cmd="npm start" onCopy={copyCommand} />
            <CommandBlock label="آدرس در مرورگر Chrome یا Edge" cmd="http://localhost:3000" onCopy={copyCommand} />
            <p className="pt-1"><strong>ب) اجرای سریع فقط نسخه استاتیک (بدون سرور صدا):</strong></p>
            <CommandBlock label="پیش‌نمایش استاتیک Vite" cmd="npx vite preview --port 4173" onCopy={copyCommand} />
            <CheckTip>روی <code className="font-mono">localhost</code> مرورگر Chrome و Edge آیکون نصب را در نوار آدرس نشان می‌دهند و دکمه سبز <strong>«نصب اپلیکیشن»</strong> در هدر برنامه هم فعال می‌شود.</CheckTip>
          </StepCard>

          <StepCard num="۰۷" title="انتشار آنلاین با HTTPS (برای نصب روی موبایل و استفاده عمومی)">
            <p className="text-slate-600 dark:text-slate-300">
              Service Worker و قابلیت نصب روی موبایل فقط روی <strong>HTTPS</strong> کار می‌کنند. یکی از دو روش زیر را انتخاب کنید:
            </p>
            <div className="space-y-2">
              <div className="font-semibold text-[#0F3A60] dark:text-blue-300">مسیر A — سرور Node.js کامل (پیشنهادی برای دانلود آنلاین صداها روی گوشی و دسکتاپ):</div>
              <CommandBlock label="اجرای پروژه روی سرور لینوکسی / Render / Railway" cmd="npm install && npm run build && npm start" onCopy={copyCommand} />
              <CommandBlock label="فعال‌سازی SSL رایگان (در VPS با Nginx)" cmd="sudo certbot --nginx -d your-domain.com" onCopy={copyCommand} />
            </div>
            <div className="space-y-2 pt-1">
              <div className="font-semibold text-[#0F3A60] dark:text-blue-300">مسیر B — میزبانی استاتیک رایگان (فقط پوشه dist):</div>
              <p className="text-slate-600 dark:text-slate-300">پوشه <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">dist</code> را روی <strong>Cloudflare Pages</strong>، <strong>Netlify</strong> یا <strong>Vercel</strong> آپلود کنید تا آدرس HTTPS رایگان دریافت نمایید.</p>
              <CommandBlock label="تنظیم Build Command و Output در هاست استاتیک" cmd="Build: npm run build   |   Output dir: dist" onCopy={copyCommand} />
            </div>
          </StepCard>

          <StepCard num="۰۸" title="مراحل نصب PWA روی گوشی و کامپیوتر">
            <ul className="list-disc pr-5 space-y-1.5 text-slate-600 dark:text-slate-300">
              <li><strong>اندروید (Chrome):</strong> لینک HTTPS را باز کنید → روی دکمه سبز <strong>«نصب اپلیکیشن»</strong> در هدر بزنید (یا منوی سه‌نقطه → <strong>Install app / Add to Home screen</strong>).</li>
              <li><strong>آیفون / آیپد (Safari):</strong> لینک را در Safari باز کنید → آیکون <strong>Share</strong> در پایین صفحه → گزینه <strong>Add to Home Screen</strong> → <strong>Add</strong>.</li>
              <li><strong>ویندوز / مک (Chrome یا Edge):</strong> آیکون نصب (مانیتور با فلش) در سمت راست نوار آدرس یا دکمه <strong>«نصب اپلیکیشن»</strong> در هدر برنامه را بزنید.</li>
            </ul>
          </StepCard>

          <StepCard num="۰۹" title="تست و راستی‌آزمایی کارکرد آفلاین و سلامت PWA">
            <ol className="list-decimal pr-5 space-y-1 text-slate-600 dark:text-slate-300">
              <li>در Chrome کلید <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono text-[10px]">F12</kbd> را بزنید و وارد تب <strong>Application</strong> شوید.</li>
              <li>در بخش <strong>Manifest</strong> مطمئن شوید نام برنامه و آیکون‌های ۱۹۲ و ۵۱۲ بدون خطا نمایش داده می‌شوند.</li>
              <li>در بخش <strong>Service Workers</strong> وضعیت باید <code className="px-1 bg-slate-100 dark:bg-slate-800 rounded">activated and is running</code> باشد.</li>
              <li>تیک <strong>Offline</strong> را در بخش Service Workers بزنید و صفحه را Refresh کنید — برنامه باید بدون اینترنت کامل باز شود.</li>
            </ol>
          </StepCard>

          <div className="rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50/50 dark:bg-rose-950/20 p-3 space-y-1.5 text-[11px]">
            <div className="font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5" />
              <span>رفع خطاهای رایج اجرا و نصب PWA</span>
            </div>
            <ul className="list-disc pr-4 space-y-1 text-slate-600 dark:text-slate-300">
              <li><strong>پورت 3000 اشغال است (EADDRINUSE):</strong> یک پورت دیگر بدهید: <code className="px-1 bg-white/70 dark:bg-slate-800 rounded" dir="ltr">set PORT=3005 && npm start</code> (در PowerShell: <code className="px-1 bg-white/70 dark:bg-slate-800 rounded" dir="ltr">$env:PORT=3005; npm start</code>).</li>
              <li><strong>تغییرات جدید نمایش داده نمی‌شود:</strong> در DevTools → Application → Service Workers گزینه <strong>Unregister</strong> را بزنید و صفحه را با <kbd className="px-1 bg-white/70 dark:bg-slate-800 rounded font-mono">Ctrl+Shift+R</kbd> رفرش کنید.</li>
              <li><strong>دکمه نصب ظاهر نمی‌شود:</strong> آدرس باید HTTPS یا localhost باشد و در پنجره Incognito باز نشده باشد.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
