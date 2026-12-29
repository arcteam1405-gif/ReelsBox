# ۱۰. راه‌اندازی گام‌به‌گام، امنیت شبکه محلی و نقشه راه توسعه

این فایل نقشه اجرایی عملی برای راه‌اندازی بک‌اند در مغازه (محیط واقعی) و تبدیل توابع شبیه‌سازی‌شده در `src/services/sandboxBridge.ts` به سرویس زنده را توضیح می‌دهد.

---

## ۱. ساختار پوشه‌های پیشنهادی پروژه بک‌اند

می‌توانید بک‌اند را در یک پوشه مجزا (`backend/` یا مونو-ریپو کنار پروژه فعلی) با این ساختار بسازید:

```text
backend/
 ├── src/
 │    ├── config/
 │    │    └── env.ts                 # تنظیمات پورت 4820، مسیر D:\DOWNBOX، مسیر TeraCopy.exe
 │    ├── db/
 │    │    ├── schema.ts              # تعریف جداول Drizzle ORM (منطبق با فایل 02)
 │    │    └── seed.ts                # ایمپورت اولیه کاتالوگ
 │    ├── modules/
 │    │    ├── customers/             # شناسایی مشتری، پروفایل، تاریخچه قسمت‌ها
 │    │    ├── catalog/               # اسکن دیسک، TMDB، ساخت تریلر، سرچ فارسی
 │    │    ├── recommender/           # فیلترینگ، امتیازدهی، بردار آنلاین، MMR
 │    │    ├── sandbox/               # WMI درایو USB، اعتبارسنجی FAT32، اجرای TeraCopy
 │    │    └── media/                 # استریم Range 206 و سرو پوسترهای کش‌شده
 │    ├── ws/
 │    │    └── sessionSocket.ts       # ارسال درصد پیشرفت زنده کپی
 │    └── server.ts                  # راه‌اندازی Fastify + CORS شبکه محلی
 ├── package.json
 └── tsconfig.json
```

---

## ۲. تنظیمات محیطی (`.env`)

```env
PORT=4820
HOST=0.0.0.0
DATABASE_URL=postgres://downbox:secret@localhost:5432/downbox_db
REDIS_URL=redis://localhost:6379

ARCHIVE_ROOT_DIR=D:\DOWNBOX
SANDBOX_QUEUE_DIR=C:\SandBox\Queues
TERACOPY_EXE_PATH=C:\Program Files\TeraCopy\TeraCopy.exe
MEDIA_CACHE_DIR=C:\SandBox\Cache

TMDB_API_KEY=your_tmdb_key_for_indexer
LAN_ALLOWED_ORIGINS=http://localhost:3000,http://192.168.1.*
```

---

## ۳. نکات امنیتی ضروری در محیط مغازه / کیوسک

1. **محدودسازی به شبکه محلی (LAN Only):**
   - سرور روی فایروال ویندوز فقط به رنج `192.168.x.x` / `10.x.x.x` اجازه دسترسی بدهد تا از بیرون مغازه قابل دسترسی نباشد.
2. **جلوگیری از تزریق مسیر در TeraCopy (Path Whitelist):**
   - هنگام دریافت `filePaths` در `/api/sandbox/teracopy/enqueue`، بک‌اند **هرگز** نباید به آدرس خام ارسالی اعتماد کند؛ بلکه بهتر است کلاینت `movieIds` و `episodeIds` را بفرستد (یا هر `filePath` با `path.resolve` بررسی شود که حتماً زیر `ARCHIVE_ROOT_DIR` باشد و کاراکترهای خطرناک خط فرمان نداشته باشد).
3. **جلوگیری از Race Condition هم‌زمان روی یک فلش:**
   - اگر دو نفر هم‌زمان دکمه شروع کپی روی یک درایو (`G:`) را زدند، یک Mutex (قفل به ازای حرف درایو) اطمینان می‌دهد صف‌ها پشت‌سرهم و به ترتیب در TeraCopy اجرا شوند.
4. **حریم خصوصی مشتریان:**
   - در صفحه شناسایی، بعد از پایان کار مشتری یا پس از ۵ دقیقه بی‌فعالی (Idle Timeout)، نشست کیوسک خودکار ریست شود تا مشتری بعدی لیست فیلم‌ها یا شماره موبایل مشتری قبلی را نبیند.

---

## ۴. مراحل اتصال فرانت‌اند فعلی به بک‌اند (Migration Checklist)

1. در `.env` فرانت‌اند مقدار زیر را اضافه کنید:
   ```env
   VITE_API_BASE_URL=http://192.168.1.10:4820
   ```
2. در `src/services/sandboxBridge.ts` به‌جای تولید داده ساختگی، توابع را به `fetch(`${API_BASE}/api/...`)` تبدیل کنید (از همان تایپ‌های آماده `src/types/movie.ts` استفاده می‌شود، بنابراین بقیه کامپوننت‌های UI نیازی به تغییر اساسی ندارند).
3. در `src/App.tsx`:
   - `MOCK_MOVIES` با هوک دریافت از `/api/recommendations/feed` و `/api/movies/search` جایگزین شود.
   - `setInterval` شبیه‌سازی درصد کپی با اتصال WebSocket به `/ws/session/:sessionId` جایگزین شود تا درصد واقعی TeraCopy در `TopMovieSlotsBar` و `QueuedMoviesDrawer` نمایش داده شود.

---

## ۵. نقشه راه پیاده‌سازی در ۳ فاز

| فاز | مدت تخمینی | خروجی قابل تحویل |
| :--- | :---: | :--- |
| **فاز ۱: هسته عملیاتی مغازه (MVP واقعی)** | ۲ هفته | سرور Fastify + SQLite/Postgres، اسکنر پوشه `D:\DOWNBOX`، اتصال واقعی `sandboxBridge`، تشخیص USB و اجرای صف TeraCopy با پیشرفت زنده WebSocket |
| **فاز ۲: سیستم پیشنهاددهنده هوشمند و سرچ** | ۲ هفته | جستجوی نرمال‌شده فارسی/فینگیلیش، ثبت تمام `feedback_events`، بردار سلیقه آنلاین، رتبه‌بندی ترکیبی + تنوع‌بخشی (MMR) و تشخیص قسمت‌های کپی‌شده سریال‌ها |
| **فاز ۳: هوش معنایی و تحلیل فروش** | ۲ هفته | افزودن `pgvector` و Embedding محلی برای پیشنهادهای عمیق، ماتریس هم‌رخدادی مشتریان فروشگاه، داشبورد مدیریتی مغازه برای مشاهده پرفروش‌ترین آثار و کمبودهای آرشیو |
