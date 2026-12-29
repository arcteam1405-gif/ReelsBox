# ۶. سرویس شناسایی فلش، محاسبه ظرفیت و صف انتقال TeraCopy (SandBox Agent)

رابط وب درون مرورگر (به دلیل محدودیت‌های امنیتی مرورگر) نمی‌تواند مستقیم درایوهای USB ویندوز را بخواند یا `TeraCopy.exe` را اجرا کند. تمام این کارها بر عهده **عامل محلی ویندوز (SandBox Service)** است که روی کامپیوتر میزبان مغازه (معمولاً پورت `4820`) اجرا می‌شود.

---

## ۱. وظایف عامل ویندوزی SandBox

1. **رصد لحظه‌ای پورت‌های USB (Removable Drives)**
2. **خواندن سریال سخت‌افزاری، حرف درایو، حجم کل و فضای آزاد واقعی**
3. **تشخیص فایل‌های قبلاً کپی‌شده روی فلش** (اسکن پوشه `G:\DOWNBOX` برای همگام‌سازی خودکار با تاریخچه)
4. **ایجاد فایل صف TeraCopy و اجرای غیرهمگام (Async) عملیات کپی**
5. **خواندن پیشرفت واقعی بایت‌به‌بایت و گزارش لحظه‌ای به بک‌اند/فرانت‌اند**

---

## ۲. تشخیص خودکار فلش و ظرفیت

سرویس SandBox در ویندوز با PowerShell/WMI یا ماژول بومی Node (`drivelist` + `wmic` / `.NET DriveInfo`) درایوهای `DriveType = Removable` را می‌خواند:

```powershell
Get-CimInstance Win32_LogicalDisk -Filter "DriveType=2" |
  Select-Object DeviceID, VolumeName, VolumeSerialNumber, Size, FreeSpace
```

### خروجی نرمال‌شده به بک‌اند:
```json
{
  "drive": "G:",
  "label": "ARASH_USB",
  "hardwareSerial": "94A2-F11C",
  "totalGb": 32.0,
  "freeGb": 22.8,
  "existingDownboxFiles": [
    "Shogun.S01E01.1080p.mkv",
    "Shogun.S01E02.1080p.mkv"
  ]
}
```

### تطبیق با نوار خانه‌های بالای صفحه (`TopMovieSlotsBar`):
در فرانت‌اند هر `۲.۴ گیگابایت` معادل ۱ خانه در نوار بالای صفحه در نظر گرفته شده است:
```ts
const totalSlots = Math.max(1, Math.floor(freeGb / 2.4));
```
اگر فلش ۲۲.۸ گیگابایت جای خالی داشته باشد، `۹` خانه نمایش داده می‌شود؛ و وقتی آیتم‌هایی انتخاب شده اما هنوز روی فلش ریخته نشده‌اند، آن خانه‌ها حالت علامت سؤال (`؟`) دارند تا وقتی دستور TeraCopy شروع شود.

---

## ۳. اعتبارسنجی امنیتی قبل از شروع کپی

قبل از ساخت فایل صف در `C:\SandBox\Queues\`:
1. **بررسی وجود درایو مقصد:** مطمئن می‌شویم فلش در حین انتخاب مشتری جدا نشده است (`fs.existsSync("G:\\")`).
2. **بررسی فضای کافی با حاشیه امن:**
   `requiredBytes <= freeBytes - (200 * 1024 * 1024)` (حداقل ۲۰۰ مگابایت فضای تنفس برای فایل‌سیستم FAT32/exFAT).
3. **کنترل خطای محدودیت ۴ گیگابایت FAT32:**
   اگر فایل انتخابی بالای `4.0 GB` است و فرمت فلش مشتری `FAT32` است، SandBox فوراً هشدار تخصصی برمی‌گرداند: *«فرمت فلش شما FAT32 است و فایل‌های بالای ۴ گیگ را قبول نمی‌کند؛ باید به exFAT یا NTFS تبدیل شود یا نسخه سبک‌تر انتخاب کنید.»*
4. **Whitelist مسیرهای مبدا:** تمام `filePaths` باید حتماً زیر ریشه مجاز `D:\DOWNBOX\` باشند (جلوگیری از Path Traversal).

---

## ۴. ساخت صف و اجرای `TeraCopy.exe`

مطابق الگوی تعریف‌شده در `src/services/sandboxBridge.ts`:

### الف) ساخت فایل لیست UTF-8 BOM
یک فایل متنی در مسیر `C:\SandBox\Queues\sandbox_queue_<sessionId>.txt` ساخته می‌شود و هر خط آن شامل مسیر کامل یک فیلم یا یک قسمت سریال است:

```text
D:\DOWNBOX\United States\Movies\Dune Part Two 2024\Dune.Part.Two.2024.1080p.BluRay.SubFa.mkv
D:\DOWNBOX\United States\Series\Shogun 2024\Season 01\Shogun.S01E04.1080p.mkv
D:\DOWNBOX\United States\Series\Shogun 2024\Season 01\Shogun.S01E05.1080p.mkv
```

### ب) اجرای دستور TeraCopy
```bat
"C:\Program Files\TeraCopy\TeraCopy.exe" Copy "*C:\SandBox\Queues\sandbox_queue_sbx_91a.txt" "G:\DOWNBOX\" /SkipAll /NoSound /Close
```

- `/SkipAll`: اگر فایلی از قبل با همان نام روی فلش بود، متوقف نشود و از رویش رد شود.
- `/Close`: پس از پایان موفق، پنجره TeraCopy بسته شود تا کار بعدی بدون معطلی انجام گیرد.
- **نکته حیاتی برای کپی مرحله‌ای (Batch Copy):** وقتی مشتری چند فیلم اول را می‌ریزد و بعد حین کپی شدن، فیلم‌های جدیدی انتخاب می‌کند (خانه‌های با علامت `؟`)، درخواست بعدی یک `handoffId` جدید می‌سازد و در صف داخلی SandBox قرار می‌گیرد تا پس از اتمام دسته فعلی، بلافاصله روی همان درایو اجرا شود.

---

## ۵. محاسبه دقیق درصد پیشرفت زنده

از آنجا که TeraCopy خط فرمان خروجی متنی درصد نمی‌دهد، SandBox از دو روش ترکیبی **پیشرفت واقعی** را می‌خواند:
1. **رصد اندازه فایل‌های در حال نوشته شدن در مقصد (`G:\DOWNBOX\`):**
   هر `400ms` حجم کل فایل‌های ایجادشده در لیست هدف روی فلش خوانده می‌شود:
   ```ts
   progressRatio = copiedBytesInTarget / totalExpectedBytes;
   ```
2. **اتصال به دیتابیس تاریخچه SQLite خود TeraCopy** (در `%AppData%\TeraCopy\History` یا بررسی خروج پروسس `child.on('exit')`):
   به محض بسته شدن پروسس با کد `0` و تطابق سایز تک‌تک فایل‌ها، وضعیت هر فایل `done` و وضعیت کل Job برابر `completed` اعلام شده و روی دیتابیس (`customer_copied_episodes` و `customer_copied_movies`) ثبت قطعی می‌شود.
