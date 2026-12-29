# ۲. طراحی دیتابیس و مدل داده‌ها (Database Schema)

این سند ساختار جداول دیتابیس را طوری تعریف می‌کند که تمام مدل‌های تعریف‌شده در `src/types/movie.ts`، نیازهای موتور پیشنهاددهنده، رهگیری قسمت‌های کپی‌شده سریال‌ها و لاگ‌های TeraCopy را بدون کم‌وکاست پوشش دهد.

> **نکته:** اسکیما برای **PostgreSQL** (با اکستنشن `pgvector` برای شباهت برداری) نوشته شده است؛ در فروشگاه‌های تک‌سیستمی می‌توانید با **Drizzle ORM** همین جداول را روی **SQLite** نیز پیاده‌سازی کنید.

---

## ۱. نمودار روابط اصلی (ER Summary)

- `customers` ◄─── `1:N` ─── `flash_drives`
- `customers` ◄─── `1:1` ─── `customer_profiles`
- `movies` ◄─── `1:N` ─── `series_seasons` ◄─── `1:N` ─── `series_episodes`
- `customers` ◄─── `1:N` ─── `flash_sessions` ◄─── `1:N` ─── `copy_jobs` ◄─── `1:N` ─── `copy_job_items`
- `customers` + `movies` ◄─── `N:M` ─── `feedback_events`
- `customers` + `series_episodes` ◄─── `N:M` ─── `customer_copied_episodes`

---

## ۲. جداول کاتالوگ فیلم و سریال

### الف) جدول `movies` (معادل `MovieItem`)
```sql
CREATE TABLE movies (
  id                  TEXT PRIMARY KEY,              -- مثال: dbx-001
  title_fa            TEXT NOT NULL,
  title_en            TEXT NOT NULL,
  year                SMALLINT NOT NULL,
  country             TEXT NOT NULL,
  kind                TEXT NOT NULL CHECK (kind IN ('movie', 'series')),
  age_rating          TEXT NOT NULL CHECK (age_rating IN ('G', 'PG', 'PG-13', 'R', '18+')),
  rating              NUMERIC(3,1) NOT NULL,
  rating_source       TEXT NOT NULL CHECK (rating_source IN ('TMDB', 'IMDb')),
  duration_min        INTEGER NOT NULL,
  file_size_gb        NUMERIC(6,2) NOT NULL,
  file_path           TEXT NOT NULL,                 -- مسیر واقعی روی سرور: D:\DOWNBOX\...
  genres              TEXT[] NOT NULL,               -- مثال: {'جنایی','معمایی','درام'}
  audio_label         TEXT NOT NULL CHECK (audio_label IN ('دوبله فارسی', 'زیرنویس فارسی', 'ایرانی')),
  director            TEXT NOT NULL,
  cast_json           JSONB NOT NULL DEFAULT '[]',   -- [{ name_fa, avatar_url }]
  story_fa            TEXT NOT NULL,
  poster_url          TEXT NOT NULL,
  trailer_url         TEXT NOT NULL,
  custom_poster_theme TEXT NULL,
  file_exists         BOOLEAN NOT NULL DEFAULT TRUE, -- نتیجه اسکن دیسک
  popularity_score    NUMERIC(6,3) NOT NULL DEFAULT 0,
  embedding           VECTOR(384) NULL,              -- بردار معنایی برای سیستم ساجستینگ
  search_text         TEXT NOT NULL,                 -- متن نرمال‌شده فارسی+انگلیسی برای سرچ سریع
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_movies_kind_rating ON movies (kind, age_rating, rating DESC);
CREATE INDEX idx_movies_genres_gin ON movies USING GIN (genres);
CREATE INDEX idx_movies_search_trgm ON movies USING GIN (search_text gin_trgm_ops);
```

### ب) جداول `series_seasons` و `series_episodes`
```sql
CREATE TABLE series_seasons (
  id             TEXT PRIMARY KEY,
  movie_id       TEXT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  season_number  SMALLINT NOT NULL,
  title_fa       TEXT NOT NULL,
  UNIQUE (movie_id, season_number)
);

CREATE TABLE series_episodes (
  id              TEXT PRIMARY KEY,                  -- مثال: dbx-003-S01E01
  season_id       TEXT NOT NULL REFERENCES series_seasons(id) ON DELETE CASCADE,
  movie_id        TEXT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  season_number   SMALLINT NOT NULL,
  episode_number  SMALLINT NOT NULL,
  title_fa        TEXT NOT NULL,
  duration_min    INTEGER NOT NULL,
  file_size_gb    NUMERIC(5,2) NOT NULL,
  file_path       TEXT NOT NULL,
  preview_url     TEXT NULL,
  file_exists     BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (movie_id, season_number, episode_number)
);

CREATE INDEX idx_episodes_movie_season ON series_episodes (movie_id, season_number, episode_number);
```

---

## ۳. جداول مشتری، فلش و پروفایل ماندگار

### الف) `customers` و `flash_drives`
اتصال فلش از روی `hardware_serial` می‌تواند مستقیماً مشتری را بشناسد؛ اگر فلش جدید باشد، مشتری با شماره موبایل یا کد اشتراک متصل می‌شود.

```sql
CREATE TABLE customers (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_key       TEXT UNIQUE NOT NULL,           -- مثال: 09123456789 یا کد اشتراک 1042
  full_name          TEXT NOT NULL,
  phone              TEXT UNIQUE NULL,
  subscription_code  TEXT UNIQUE NULL,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_visit_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE flash_drives (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hardware_serial  TEXT UNIQUE NOT NULL,             -- Volume/USB Serial خوانده‌شده از ویندوز
  customer_id      UUID NULL REFERENCES customers(id) ON DELETE SET NULL,
  label            TEXT NULL,
  last_drive_letter TEXT NULL,
  last_total_gb    NUMERIC(6,2) NULL,
  last_free_gb     NUMERIC(6,2) NULL,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### ب) `customer_profiles` (معادل `CustomerProfileSettings`)
تنظیماتی که یک‌بار در `FirstTimeSetupModal` گرفته می‌شود و دفعه بعد بدون سوال مجدد اعمال می‌گردد:
```sql
CREATE TABLE customer_profiles (
  customer_id            UUID PRIMARY KEY REFERENCES customers(id) ON DELETE CASCADE,
  completed              BOOLEAN NOT NULL DEFAULT FALSE,
  vision_profiles        TEXT[] NOT NULL DEFAULT '{normal}',  -- normal | farsighted | nearsighted | astigmatism
  audio_preferences      TEXT[] NOT NULL DEFAULT '{any}',     -- dubbed | subtitled | any
  genre_preferences      TEXT[] NOT NULL DEFAULT '{all}',     -- crime | drama | action_scifi | family | all
  media_kind_preferences TEXT[] NOT NULL DEFAULT '{both}',    -- movie | series | both
  safe_mode              BOOLEAN NOT NULL DEFAULT FALSE,      -- حذف رده سنی R و +18
  taste_vector_json      JSONB NOT NULL DEFAULT '{}',         -- وزن پویای ژانر/زبان/بازیگر/کارگردان
  completed_at           TIMESTAMPTZ NULL,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

---

## ۴. جداول نشست، تاریخچه دیده‌ها و صف TeraCopy

### الف) `flash_sessions`
```sql
CREATE TABLE flash_sessions (
  session_id     TEXT PRIMARY KEY,                   -- مثال: SBX-XXXX-YYYY
  customer_id    UUID NOT NULL REFERENCES customers(id),
  flash_drive_id UUID NULL REFERENCES flash_drives(id),
  drive_letter   TEXT NOT NULL,                      -- G:
  total_gb       NUMERIC(6,2) NOT NULL,
  free_gb        NUMERIC(6,2) NOT NULL,
  safe_mode      BOOLEAN NOT NULL DEFAULT FALSE,
  started_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at      TIMESTAMPTZ NULL
);
```

### ب) `feedback_events` (سوخت اصلی موتور ساجستینگ)
```sql
CREATE TABLE feedback_events (
  id           TEXT PRIMARY KEY,                     -- FBK-...
  session_id   TEXT NOT NULL REFERENCES flash_sessions(session_id),
  customer_id  UUID NOT NULL REFERENCES customers(id),
  movie_id     TEXT NOT NULL REFERENCES movies(id),
  action       TEXT NOT NULL CHECK (action IN (
                 'like', 'dislike', 'seen_like', 'seen_dislike',
                 'info_open', 'search_add', 'queue_remove'
               )),
  watch_ms     INTEGER NOT NULL DEFAULT 0,           -- مدت تماشای تریلر قبل از تصمیم
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_feedback_customer_movie ON feedback_events (customer_id, movie_id, created_at DESC);
CREATE INDEX idx_feedback_movie_action ON feedback_events (movie_id, action);
```

### ج) `customer_copied_episodes` و `customer_copied_movies`
این جدول باعث می‌شود وقتی مشتری سریالی مثل **شوگون** یا **پوست شیر** را قبلاً روی فلشش ریخته، در بازدید بعدی همان قسمت‌ها به‌صورت خودکار علامت «قبلاً ریخته شده» بگیرند و دوباره پیشنهاد نشوند:
```sql
CREATE TABLE customer_copied_episodes (
  customer_id  UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  episode_id   TEXT NOT NULL REFERENCES series_episodes(id) ON DELETE CASCADE,
  copied_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (customer_id, episode_id)
);

CREATE TABLE customer_copied_movies (
  customer_id  UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  movie_id     TEXT NOT NULL REFERENCES movies(id) ON DELETE CASCADE,
  copied_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (customer_id, movie_id)
);
```

### د) `copy_jobs` و `copy_job_items` (پشتیبانی از ریختن مرحله‌ای + نوار وضعیت زنده)
```sql
CREATE TABLE copy_jobs (
  handoff_id       TEXT PRIMARY KEY,                 -- TCP-...
  session_id       TEXT NOT NULL REFERENCES flash_sessions(session_id),
  customer_id      UUID NOT NULL REFERENCES customers(id),
  flash_drive      TEXT NOT NULL,                    -- G:
  target_directory TEXT NOT NULL,                    -- G:\DOWNBOX\
  queue_file_path  TEXT NOT NULL,                    -- C:\SandBox\Queues\...
  teracopy_command TEXT NOT NULL,
  total_size_gb    NUMERIC(7,2) NOT NULL,
  progress_ratio   NUMERIC(4,3) NOT NULL DEFAULT 0,  -- 0.000 تا 1.000
  status           TEXT NOT NULL CHECK (status IN ('queued_in_sandbox', 'copying', 'completed', 'partial_error', 'cancelled')),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at     TIMESTAMPTZ NULL
);

CREATE TABLE copy_job_items (
  id              BIGSERIAL PRIMARY KEY,
  handoff_id      TEXT NOT NULL REFERENCES copy_jobs(handoff_id) ON DELETE CASCADE,
  movie_id        TEXT NOT NULL REFERENCES movies(id),
  episode_id      TEXT NULL REFERENCES series_episodes(id),
  source_path     TEXT NOT NULL,
  file_size_gb    NUMERIC(6,2) NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('pending', 'copying', 'done', 'failed'))
);
```

---

## ۳. جمع‌بندی معماری داده

با این ساختار:
- تاریخچه هر مشتری هم به **شماره موبایل/کد اشتراک** و هم به **سریال سخت‌افزاری فلش** متصل می‌شود.
- سیستم می‌داند دقیقاً چه قسمت‌هایی از هر سریال قبلاً روی فلش مشتری کپی شده است.
- تمام سیگنال‌های ضمنی (مدت تماشای تریلر، باز کردن اطلاعات فیلم) و صریح (`like` / `dislike` / `seen_like` / `seen_dislike`) در `feedback_events` ذخیره می‌شوند تا موتور پیشنهاددهنده در فایل بعدی (`03`) روی آن‌ها کار کند.
