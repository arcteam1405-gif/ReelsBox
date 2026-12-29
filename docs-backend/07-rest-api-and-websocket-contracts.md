# ۷. قرارداد کامل APIهای REST و WebSocket

این سند دقیقاً همان نقاط انتهایی (Endpoints) و ساختارهای JSON را تعریف می‌کند که فرانت‌اند فعلی (`src/App.tsx` و `src/services/sandboxBridge.ts`) برای کار با بک‌اند واقعی نیاز دارد.

**آدرس پایه در شبکه محلی:** `http://192.168.1.10:4820/api`

---

## ۱. احراز هویت و شناسایی مشتری و فلش

### `GET /api/sandbox/drives`
لیست فلش‌های متصل‌شده به سیستم را برمی‌گرداند (جایگزین `DETECTED_FLASH_DRIVES` در `CustomerIdentifyModal.tsx`).

**Response `200 OK`:**
```json
{
  "drives": [
    {
      "id": "drive-94A2F11C",
      "drive": "G:",
      "label": "فلش آرش",
      "fileSystem": "exFAT",
      "totalGb": 32.0,
      "freeGb": 22.8,
      "matchedCustomer": {
        "customerKey": "09123456789",
        "customerName": "آرش",
        "customerPhone": "0912-345-6789",
        "previouslyCopiedEpisodeIds": ["dbx-003-S01E01", "dbx-003-S01E02"]
      }
    }
  ]
}
```

### `POST /api/customers/identify`
جستجوی مشتری بر اساس شماره موبایل یا کد اشتراک (یا ثبت مشتری جدید اگر فلش ناشناس بود).

**Request:**
```json
{
  "query": "09123456789",
  "drive": "H:",
  "hardwareSerial": "88B1-02AA"
}
```

**Response `200 OK`:**
```json
{
  "customerKey": "09123456789",
  "customerName": "آرش",
  "customerPhone": "0912-345-6789",
  "flashDrive": "H:",
  "totalGb": 64.0,
  "freeGb": 54.2,
  "previouslyCopiedEpisodeIds": ["dbx-003-S01E01"],
  "profile": {
    "completed": true,
    "visionProfile": "normal",
    "visionProfiles": ["normal"],
    "audioPreference": "any",
    "audioPreferences": ["dubbed", "subtitled"],
    "genrePreference": "crime",
    "genrePreferences": ["crime", "action_scifi"],
    "safeMode": false,
    "mediaKindPreference": "both",
    "mediaKindPreferences": ["movie", "series"],
    "completedAt": "2026-12-05T08:00:00.000Z"
  }
}
```

### `PUT /api/customers/:customerKey/profile`
ذخیره تنظیمات فرم یک‌بارمصرف (`FirstTimeSetupModal`) روی دیتابیس سرور (به‌جای فقط `localStorage`).

---

## ۲. مدیریت نشست فلش (`startFlashSession`)

### `POST /api/sandbox/sessions/start`
**Request:**
```json
{
  "customerKey": "09123456789",
  "customerName": "آرش",
  "customerPhone": "0912-345-6789",
  "flashDrive": "G:",
  "totalGb": 32,
  "freeGb": 22.8,
  "safeMode": false
}
```
**Response `201 Created`:** مطابق تایپ `FlashSessionConfig` در `src/types/movie.ts`.

---

## ۳. دریافت فید پیشنهادها و جستجو

### `GET /api/recommendations/feed`
پارامترهای Query:
- `sessionId` (الزامی)
- `limit` (پیش‌فرض `15`)
- `remainingGb` (حجم خالی فعلی برای امتیازدهی تناسب فضا)
- `excludeIds` (آی‌دی‌هایی که همین الان در بافر کلاینت یا صف فلش هستند)

**Response `200 OK`:**
```json
{
  "sessionId": "SBX-K92A-11B",
  "items": [
    {
      "movie": { "...MovieItem..." },
      "score": 82.4,
      "reasonFa": "چون دنبال سریال جنایی دوبله بودی"
    }
  ],
  "hasMore": true
}
```

### `GET /api/movies/search`
برای مودال `MovieSearchModal.tsx`:
- Query: `q` (متن فارسی یا انگلیسی)، `kind` (`all | movie | series`)، `audio` (`all | dubbed | subtitled`)، `safeMode` (`true | false`)، `limit` (`40`).

---

## ۴. ثبت بازخورد زنده (`sendFeedback`)

### `POST /api/downbox/feedback`
**Request:**
```json
{
  "sessionId": "SBX-K92A-11B",
  "movieId": "dbx-003",
  "titleFa": "شوگون",
  "action": "seen_like",
  "watchMs": 7400
}
```
**Response `200 OK`:**
```json
{
  "entry": {
    "id": "FBK-92KA-77M",
    "sessionId": "SBX-K92A-11B",
    "movieId": "dbx-003",
    "titleFa": "شوگون",
    "action": "seen_like",
    "timestamp": "2026-12-05T09:42:10.000Z"
  },
  "rerankedNextIds": ["dbx-008", "dbx-001", "dbx-004"]
}
```

---

## ۵. ارسال صف به TeraCopy و رصد وضعیت زنده

### `POST /api/sandbox/teracopy/enqueue`
معادل `sendPathsToSandBoxForTeraCopy`:

**Request:**
```json
{
  "sessionId": "SBX-K92A-11B",
  "customerName": "آرش",
  "flashDrive": "G:",
  "movieIds": ["dbx-001", "dbx-003"],
  "movieTitles": ["تلماسه: بخش دوم", "شوگون"],
  "filePaths": [
    "D:\\DOWNBOX\\United States\\Movies\\Dune Part Two 2024\\Dune.Part.Two.2024.1080p.BluRay.SubFa.mkv",
    "D:\\DOWNBOX\\United States\\Series\\Shogun 2024\\Season 01\\Shogun.S01E04.1080p.mkv"
  ],
  "totalSizeGb": 5.9
}
```

**Response `202 Accepted`:** مطابق `TeraCopyHandoffPayload`.

### `WebSocket: ws://192.168.1.10:4820/ws/session/:sessionId`
پیام‌هایی که سرور به‌صورت زنده برای آپدیت `TopMovieSlotsBar` و `QueuedMoviesDrawer` می‌فرستد:

```json
{
  "type": "COPY_PROGRESS",
  "handoffId": "TCP-81A-02",
  "progressRatio": 0.64,
  "percent": 64,
  "currentFile": "Shogun.S01E04.1080p.mkv",
  "completedMovieIds": ["dbx-001"],
  "speedMbps": 78.4
}
```
و پس از پایان کپی:
```json
{
  "type": "COPY_COMPLETED",
  "handoffId": "TCP-81A-02",
  "copiedMovieIds": ["dbx-001", "dbx-003"],
  "copiedEpisodeIds": ["dbx-003-S01E04"],
  "updatedFreeGb": 16.9
}
```
و اگر فلش وسط کار کشیده شد یا جای کافی نداشت:
```json
{
  "type": "DRIVE_DISCONNECTED",
  "drive": "G:"
}
```
