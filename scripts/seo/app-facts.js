// Facts about Texter that the structured data states. Each value must match what the pages show.
// Sources: prices = LP pricing section (same values as the in-app plan comparison),
// operator = /legal-notice/, store ids and minimum OS = App Store / Google Play listings.
// No aggregateRating: the LP shows neither the App Store score nor the rating count, and hard-coded
// values would go stale. Without it the page is not eligible for Google's
// Software App rich result (accepted); the entity data still applies.
module.exports = {
  site: 'https://texter.work',
  org: {
    name: 'Somewhere LLC',
    email: 'support@texter.work',
    address: { addressLocality: 'Kyoto', addressCountry: 'JP' },
  },
  appStoreId: '1482592304',
  // App Store のキャンペーン計測（pt=プロバイダトークン、ct=キャンペーン名）
  appStorePt: '489812',
  playId: 'com.matz.Texter',
  appStore: { ja: 'https://apps.apple.com/jp/app/id1482592304', en: 'https://apps.apple.com/app/id1482592304' },
  googlePlay: 'https://play.google.com/store/apps/details?id=com.matz.Texter',
  operatingSystem: 'iOS 16.0 or later, iPadOS, watchOS, macOS (Apple Silicon), Android',
  // JPY, as listed on the LP pricing section.
  prices: { weekly: 600, monthly: 1800, yearly: 8800 },
  // JPY, from the App Store listing (checked 2026-12-24). Shown on /pricing/ and the pages of scripts/guides/apps.js.
  jaPlans: { ticket: 500, semiannual: 5400, tenHours: 3000, twentyHours: 6000, chargeRealtime: 2000, chargeAmazon: 2000, chargeTranslate: 1300 },
  // App Store reviews on the home page and /facts/. Each is an excerpt, word for word (compared with the App Store on 2026-12-24).
  // （後略） marks where an excerpt stops. Reviewer names stay off the site.
  reviews: [
    { about: 'ライターの方', posted: '2021年12月', text: 'ライターです。ここまで、性能が良いとは期待以上でした！これまで全て手打ちしていたときに比べて随分助かります。早速一年で契約しました。（後略）', en: 'I\'m a writer. It performs far better than I expected. Compared with typing everything by hand, it\'s a huge help. I signed up for a year right away.' },
    { about: 'ご家族との会話・聴覚サポート', posted: '2021年3月', text: '補聴器をつけても、聞き取る事が難しい母に画面を見せて理解してもらえるので、とても助かっております。', en: 'My mother struggles to hear even with hearing aids. I show her the screen and she follows along. It helps us so much.' },
    { about: '画像の文字起こし', posted: '2020年12月', text: '主に教材用にPDFから英文を文字起こしするのに利用していますが、OCRが他のスキャナーアプリなどと比較しても速くて正確です。よほど元のPDFの文字がかすれているなどない限りは、ほぼ100%の精度で読み取ってくれます。（後略）', en: 'I mainly use it to pull English text out of PDFs for teaching materials, and the OCR is fast and accurate, even compared with other scanner apps. Unless the text in the original PDF is badly faded, it reads almost 100% correctly.' },
  ],
  // JPY, from the Google Play catalog for Japan. Shown on /pricing/ only.
  androidJapan: { checked: '2026-11-26', monthly: 1800, semiannual: 5400, yearly: 8800, ticket: 500, chargeRealtime: 1800, chargeTranslate: 1200 },
  ja: {
    alternateName: ['Texter 議事録・音声文字起こし', 'テキスター'],
    description: '録音やボイスメモ、動画を文字にして、要約と「やること」までまとめる文字起こしアプリです。iOS 26以降の対応iPhoneなら、録音ファイルは長さの上限なく無料です（「この端末を優先」を選んだ場合）。録音しながらなら、無料で1回3分・1日15分まで。iPhone、iPad、Android対応。',
    category: 'AI文字起こし・議事録アプリ',
    offers: { free: '無料', weekly: 'Premium 週額', monthly: 'Premium 月額', yearly: 'Premium 年額' },
    // Mirrors the feature headings on the LP.
    features: [
      '録音してそのまま文字起こし', '音声・動画ファイルを取り込む', 'Apple Watch・ウィジェット',
      '高精度な文字起こしと話者識別', '要約と内容まとめ', '99言語の文字起こしと翻訳',
      'すべてのノートに聞く', '根拠つきの回答', '元の発言から再生',
      'タスクを自動抽出', 'ワンタップでリマインダー', '共有・書き出し',
      '画像の文字起こし（OCR）', '動画の字幕生成・PiP', '無音カット', '話題マップ', 'ワードクラウド', '音声入力キーボード',
    ],
  },
  en: {
    alternateName: ['Texter: Audio & Video to Text'],
    description: 'Record a meeting or interview and Texter transcribes it, labels speakers, summarizes, and pulls out the tasks automatically. Later, ask questions across your past notes and jump back to the original words.',
    category: 'AI transcription & meeting notes app',
    offers: { free: 'Free' },
    features: [
      'Record and transcribe live', 'Import audio and video files', 'Apple Watch and widgets',
      'Accurate transcription with speaker labels', 'Summaries and structured notes', '99 languages and translation',
      'Ask all your notes', 'Answers with evidence', 'Play the original words',
      'Tasks, extracted automatically', 'One-tap reminders', 'Share and export',
      'Text from images (OCR)', 'Video captions and PiP', 'Silence removal', 'Topic map', 'Word cloud', 'Voice keyboard',
    ],
  },
};
