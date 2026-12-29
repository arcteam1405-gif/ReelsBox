import type { MovieItem, SeriesEpisode } from '../types/movie';

const PORTRAITS = {
  youngMale: '/src/assets/images/actor_portrait_young_male_1795961092533.jpg',
  youngFemale: '/src/assets/images/actor_portrait_young_female_1795961094504.jpg',
  persianMale: '/src/assets/images/actor_portrait_persian_male_1795961095058.jpg',
  persianFemale: '/src/assets/images/actor_portrait_persian_female_1795961094440.jpg',
  seniorMale: '/src/assets/images/actor_portrait_senior_male_1795961096396.jpg',
  asianMale: '/src/assets/images/actor_portrait_asian_male_1795961096637.jpg',
} as const;

const EPISODE_PREVIEW_CLIPS = [
  'https://media.w3.org/2010/05/sintel/trailer.mp4',
  'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
  'https://media.w3.org/2010/05/bunny/trailer.mp4',
  'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  'https://media.w3.org/2010/05/video/movie_300.mp4',
  'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
] as const;

function buildEpisodes(
  seriesId: string,
  seasonNumber: number,
  titles: string[],
  basePath: string,
  filePrefix: string,
  episodeSizeGb: number,
  durationMin: number
): SeriesEpisode[] {
  return titles.map((titleFa, index) => {
    const epNum = index + 1;
    const sTag = `S${String(seasonNumber).padStart(2, '0')}`;
    const eTag = `E${String(epNum).padStart(2, '0')}`;
    return {
      id: `${seriesId}-${sTag}${eTag}`,
      seasonNumber,
      episodeNumber: epNum,
      titleFa,
      durationMin,
      fileSizeGb: episodeSizeGb,
      filePath: `${basePath}\\Season ${String(seasonNumber).padStart(2, '0')}\\${filePrefix}.${sTag}${eTag}.1080p.mkv`,
      previewUrl: EPISODE_PREVIEW_CLIPS[(index + seasonNumber) % EPISODE_PREVIEW_CLIPS.length],
    };
  });
}

/**
 * کاتالوگ ۸ فیلم و سریال منتخب DOWNBOX
 * سریال‌ها دارای فصل‌ها و قسمت‌های مجزا برای انتخاب در مودال هستند
 */
export const MOCK_MOVIES: MovieItem[] = [
  {
    id: 'dbx-001',
    title_fa: 'تلماسه: بخش دوم',
    title_en: 'Dune: Part Two',
    year: 2024,
    country: 'آمریکا',
    kind: 'movie',
    age_rating: 'PG-13',
    rating: 8.5,
    rating_source: 'IMDb',
    duration_min: 166,
    file_size_gb: 4.8,
    file_path:
      'D:\\DOWNBOX\\United States\\Movies\\Dune Part Two 2024\\Dune.Part.Two.2024.1080p.BluRay.SubFa.mkv',
    genres: ['علمی‌تخیلی', 'ماجراجویی', 'درام'],
    audio_label: 'زیرنویس فارسی',
    director: 'دنی ویلنوو',
    cast: [
      { name_fa: 'تیموتی شالامه', avatar_url: PORTRAITS.youngMale },
      { name_fa: 'زندایا', avatar_url: PORTRAITS.youngFemale },
      { name_fa: 'خاویر باردم', avatar_url: PORTRAITS.seniorMale },
      { name_fa: 'اسکار آیزاک', avatar_url: PORTRAITS.persianMale },
    ],
    story_fa:
      'پل آتریدیز در میان قوم فرمن متحد می‌شود تا مسیر انتقام از توطئه‌گران نابودی خانواده‌اش را آغاز کند؛ در حالی که میان عشق زندگی خود و سرنوشت کهکشان باید انتخابی سرنوشت‌ساز بگیرد.',
    poster_url: '/src/assets/images/poster_dune_desert_1795944772604.jpg',
    trailer_url: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
  },
  {
    id: 'dbx-003',
    title_fa: 'شوگون',
    title_en: 'Shōgun',
    year: 2024,
    country: 'آمریکا / ژاپن',
    kind: 'series',
    age_rating: 'R',
    rating: 8.6,
    rating_source: 'IMDb',
    duration_min: 580,
    file_size_gb: 8.0,
    file_path:
      'D:\\DOWNBOX\\United States\\Series\\Shogun 2024\\Season 01\\Shogun.S01.1080p.Complete.SubFa',
    genres: ['تاریخی', 'درام', 'جنگی'],
    audio_label: 'زیرنویس فارسی',
    director: 'ریچل کاندو و جاستین مارکس',
    cast: [
      { name_fa: 'هیرویوکی سانادا', avatar_url: PORTRAITS.asianMale },
      { name_fa: 'کازمو جارویس', avatar_url: PORTRAITS.youngMale },
      { name_fa: 'آنا ساوای', avatar_url: PORTRAITS.youngFemale },
      { name_fa: 'تادانوبو آسانو', avatar_url: PORTRAITS.seniorMale },
    ],
    story_fa:
      'در ژاپن سال ۱۶۰۰ میلادی و در آستانه جنگ داخلی، سرنوشت لرد یوشی توراناگا با یک دریانورد انگلیسی که کشتی‌اش در ساحل به گل نشسته پیوند می‌خورد و معادلات قدرت را دگرگون می‌کند.',
    poster_url: '/src/assets/images/poster_shogun_samurai_1795944776316.jpg',
    trailer_url: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    seasons: [
      {
        seasonNumber: 1,
        titleFa: 'فصل اول',
        episodes: buildEpisodes(
          'dbx-003',
          1,
          [
            'آنجین',
            'بندگان دو ارباب',
            'فردا، فرداست',
            'حصار هشت‌گانه',
            'شکسته در برابر مشت',
            'بانوان دنیای بید',
            'مشتی از زمان',
            'پرتگاه زندگی',
            'آسمان سرخ',
            'رؤیای یک رؤیا',
          ],
          'D:\\DOWNBOX\\United States\\Series\\Shogun 2024',
          'Shogun',
          0.8,
          58
        ),
      },
    ],
  },
  {
    id: 'dbx-002',
    title_fa: 'برادران لیلا',
    title_en: "Leila's Brothers",
    year: 2022,
    country: 'ایران',
    kind: 'movie',
    age_rating: 'PG-13',
    rating: 7.8,
    rating_source: 'IMDb',
    duration_min: 165,
    file_size_gb: 2.4,
    file_path:
      'D:\\DOWNBOX\\Iran\\Movies\\Leilas Brothers 2022\\Baradaran.Leila.2022.1080p.WEB-DL.mkv',
    genres: ['درام', 'اجتماعی', 'خانوادگی'],
    audio_label: 'ایرانی',
    director: 'سعید روستایی',
    cast: [
      { name_fa: 'ترانه علیدوستی', avatar_url: PORTRAITS.persianFemale },
      { name_fa: 'نوید محمدزاده', avatar_url: PORTRAITS.persianMale },
      { name_fa: 'پیمان معادی', avatar_url: PORTRAITS.youngMale },
      { name_fa: 'سعید پورصمیمی', avatar_url: PORTRAITS.seniorMale },
    ],
    story_fa:
      'لیلا در چهل‌سالگی تمام عمر خود را صرف مراقبت از پدر و چهار برادر بیکارش کرده است. او طرحی برای راه‌اندازی کسب‌وکار خانوادگی می‌چیند، اما پنهان‌کاری پدر همه چیز را به لبه پرتگاه می‌برد.',
    poster_url: '/src/assets/images/poster_tehran_drama_1795944773261.jpg',
    trailer_url: 'https://media.w3.org/2010/05/video/movie_300.mp4',
  },
  {
    id: 'dbx-006',
    title_fa: 'پوست شیر',
    title_en: "The Lion's Skin",
    year: 2022,
    country: 'ایران',
    kind: 'series',
    age_rating: 'PG-13',
    rating: 8.2,
    rating_source: 'TMDB',
    duration_min: 720,
    file_size_gb: 7.2,
    file_path:
      'D:\\DOWNBOX\\Iran\\Series\\Pooste Shir 2022\\Complete\\Pooste.Shir.Fasl1-3.1080p',
    genres: ['جنایی', 'درام', 'معمایی'],
    audio_label: 'ایرانی',
    director: 'جمشید محمودی',
    cast: [
      { name_fa: 'هادی حجازی‌فر', avatar_url: PORTRAITS.persianMale },
      { name_fa: 'پانته‌آ بهرام', avatar_url: PORTRAITS.persianFemale },
      { name_fa: 'مهرداد صدیقیان', avatar_url: PORTRAITS.youngMale },
      { name_fa: 'شهاب حسینی', avatar_url: PORTRAITS.seniorMale },
    ],
    story_fa:
      'نعیم پس از پانزده سال زندان برای دیدار دخترش ساحل آزاد می‌شود، اما در همان روزهای نخست اتفاقی هولناک او را در تعقیب‌وگریزی نفس‌گیر برای کشف حقیقت می‌کشاند.',
    poster_url: '',
    custom_poster_theme: 'lion-skin',
    trailer_url:
      'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
    seasons: [
      {
        seasonNumber: 1,
        titleFa: 'فصل اول',
        episodes: buildEpisodes(
          'dbx-006',
          1,
          ['آزادی', 'ساحل', 'سایه تردید', 'ردپای اول'],
          'D:\\DOWNBOX\\Iran\\Series\\Pooste Shir 2022',
          'Pooste.Shir',
          0.6,
          55
        ),
      },
      {
        seasonNumber: 2,
        titleFa: 'فصل دوم',
        episodes: buildEpisodes(
          'dbx-006',
          2,
          ['بی‌قراری', 'درون تاریکی', 'نشانه گمشده', 'لبه تیغ'],
          'D:\\DOWNBOX\\Iran\\Series\\Pooste Shir 2022',
          'Pooste.Shir',
          0.6,
          58
        ),
      },
      {
        seasonNumber: 3,
        titleFa: 'فصل سوم',
        episodes: buildEpisodes(
          'dbx-006',
          3,
          ['اعتراف', 'توفان', 'حقیقت پنهان', 'پایان بازی'],
          'D:\\DOWNBOX\\Iran\\Series\\Pooste Shir 2022',
          'Pooste.Shir',
          0.6,
          62
        ),
      },
    ],
  },
  {
    id: 'dbx-004',
    title_fa: 'شخصیت',
    title_en: 'Şahsiyet',
    year: 2018,
    country: 'ترکیه',
    kind: 'series',
    age_rating: '18+',
    rating: 9.0,
    rating_source: 'IMDb',
    duration_min: 950,
    file_size_gb: 12.0,
    file_path:
      'D:\\DOWNBOX\\Turkey\\Series\\Sahsiyet 2018\\Complete\\Sahsiyet.S01-S02.1080p.SubFa',
    genres: ['جنایی', 'معمایی', 'هیجان‌انگیز'],
    audio_label: 'زیرنویس فارسی',
    director: 'اونور سایلاک',
    cast: [
      { name_fa: 'هالوک بیلگینر', avatar_url: PORTRAITS.seniorMale },
      { name_fa: 'جانسو دره', avatar_url: PORTRAITS.youngFemale },
      { name_fa: 'متین آکدولگر', avatar_url: PORTRAITS.youngMale },
      { name_fa: 'نجیب ممیلی', avatar_url: PORTRAITS.persianMale },
    ],
    story_fa:
      'آگاه بی‌اوغلو، کارمند بازنشسته دادگستری که به آلزایمر مبتلا شده، تصمیم می‌گیرد پیش از فراموش کردن گذشته‌اش، عدالت شخصی خود را درباره جنایت‌هایی که سال‌ها پنهان مانده‌اند اجرا کند.',
    poster_url: '/src/assets/images/poster_istanbul_noir_1795944775650.jpg',
    trailer_url:
      'https://test-videos.co.uk/vids/jellyfish/mp4/h264/720/Jellyfish_720_10s_1MB.mp4',
    seasons: [
      {
        seasonNumber: 1,
        titleFa: 'فصل اول',
        episodes: buildEpisodes(
          'dbx-004',
          1,
          [
            'آغاز فراموشی',
            'گربه سیاه',
            'دفترچه خاطرات',
            'پرونده کامبورا',
            'بازگشت به گذشته',
            'آتش در مه',
            'حکم نهایی',
            'چهره پنهان',
            'آخرین یادداشت',
          ],
          'D:\\DOWNBOX\\Turkey\\Series\\Sahsiyet 2018',
          'Sahsiyet',
          0.8,
          60
        ),
      },
      {
        seasonNumber: 2,
        titleFa: 'فصل دوم',
        episodes: buildEpisodes(
          'dbx-004',
          2,
          [
            'بازگشت آگاه',
            'سایه‌های استرالیا',
            'توطئه قدیمی',
            'چهره در آینه',
            'حساب تسویه‌نشده',
            'سکوت پیش از توفان',
          ],
          'D:\\DOWNBOX\\Turkey\\Series\\Sahsiyet 2018',
          'Sahsiyet',
          0.8,
          55
        ),
      },
    ],
  },
  {
    id: 'dbx-005',
    title_fa: 'ربات وحشی',
    title_en: 'The Wild Robot',
    year: 2024,
    country: 'آمریکا',
    kind: 'movie',
    age_rating: 'G',
    rating: 8.4,
    rating_source: 'TMDB',
    duration_min: 102,
    file_size_gb: 2.1,
    file_path:
      'D:\\DOWNBOX\\United States\\Animation\\The Wild Robot 2024\\The.Wild.Robot.2024.1080p.FarsiDub.mkv',
    genres: ['انیمیشن', 'ماجراجویی', 'خانوادگی'],
    audio_label: 'دوبله فارسی',
    director: 'کریس سندرز',
    cast: [
      { name_fa: 'لوپیتا نیونگو', avatar_url: PORTRAITS.youngFemale },
      { name_fa: 'پدرو پاسکال', avatar_url: PORTRAITS.persianMale },
      { name_fa: 'کیت کانر', avatar_url: PORTRAITS.youngMale },
      { name_fa: 'بیل نای', avatar_url: PORTRAITS.seniorMale },
    ],
    story_fa:
      'پس از غرق شدن یک کشتی باری، ربات هوشمندی به نام «راز» در جزیره‌ای خالی از سکنه سرگردان می‌شود. او برای بقا با حیوانات وحشی همراه شده و سرپرستی یک جوجه غاز یتیم را بر عهده می‌گیرد.',
    poster_url: '',
    custom_poster_theme: 'wild-robot',
    trailer_url:
      'https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/720/Big_Buck_Bunny_720_10s_1MB.mp4',
  },
  {
    id: 'dbx-007',
    title_fa: 'درون و بیرون ۲',
    title_en: 'Inside Out 2',
    year: 2024,
    country: 'آمریکا',
    kind: 'movie',
    age_rating: 'G',
    rating: 7.7,
    rating_source: 'TMDB',
    duration_min: 96,
    file_size_gb: 1.8,
    file_path:
      'D:\\DOWNBOX\\United States\\Animation\\Inside Out 2 2024\\Inside.Out.2.2024.1080p.FarsiDub.mkv',
    genres: ['انیمیشن', 'کمدی', 'خانوادگی'],
    audio_label: 'دوبله فارسی',
    director: 'کلسی مان',
    cast: [
      { name_fa: 'ایمی پولر', avatar_url: PORTRAITS.youngFemale },
      { name_fa: 'مایا هاوک', avatar_url: PORTRAITS.persianFemale },
      { name_fa: 'تونی هیل', avatar_url: PORTRAITS.youngMale },
      { name_fa: 'لوئیس بلک', avatar_url: PORTRAITS.seniorMale },
    ],
    story_fa:
      'با ورود رایلی به دوران نوجوانی، مرکز فرماندهی ذهن او دستخوش تغییراتی ناگهانی می‌شود و احساسات جدیدی از جمله «اضطراب» وارد صحنه می‌شوند تا کنترل همه چیز را در دست بگیرند.',
    poster_url: '',
    custom_poster_theme: 'inside-out',
    trailer_url: 'https://media.w3.org/2010/05/bunny/trailer.mp4',
  },
  {
    id: 'dbx-008',
    title_fa: 'سرقت پول: برلین',
    title_en: 'Berlin',
    year: 2023,
    country: 'اسپانیا',
    kind: 'series',
    age_rating: 'PG-13',
    rating: 7.6,
    rating_source: 'TMDB',
    duration_min: 410,
    file_size_gb: 5.2,
    file_path:
      'D:\\DOWNBOX\\Spain\\Series\\Berlin 2023\\Season 01\\Berlin.S01.1080p.FarsiDub',
    genres: ['اکشن', 'جنایی', 'هیجان‌انگیز'],
    audio_label: 'دوبله فارسی',
    director: 'آلکس پینا',
    cast: [
      { name_fa: 'پدرو آلونسو', avatar_url: PORTRAITS.seniorMale },
      { name_fa: 'میشل جنر', avatar_url: PORTRAITS.youngFemale },
      { name_fa: 'تریستان اویوآ', avatar_url: PORTRAITS.persianMale },
      { name_fa: 'خولیو پنیا', avatar_url: PORTRAITS.youngMale },
    ],
    story_fa:
      'سال‌ها پیش از وقایع خانه کاغذی، برلین گروهی زبده را در پاریس گرد هم می‌آورد تا یکی از جسورانه‌ترین سرقت‌های تاریخ را اجرا کند: ناپدید کردن ۴۴ میلیون یورو جواهر در یک شب.',
    poster_url: '',
    custom_poster_theme: 'berlin-heist',
    trailer_url: 'https://media.w3.org/2010/05/sintel/trailer.mp4',
    seasons: [
      {
        seasonNumber: 1,
        titleFa: 'فصل اول',
        episodes: buildEpisodes(
          'dbx-008',
          1,
          [
            'انرژی عشق',
            'لنگر و گرگ',
            'فول هاوس جنین',
            'آکواریوم شبانه',
            'پس از عشق',
            'شب لیموها',
            'آخرین باکره در پاریس',
            'یک فیل در معرض خطر',
          ],
          'D:\\DOWNBOX\\Spain\\Series\\Berlin 2023',
          'Berlin',
          0.65,
          50
        ),
      },
    ],
  },
];
