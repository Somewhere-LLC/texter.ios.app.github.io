// Section order and answers corrected by the 2026-11-01 review against iOS origin/develop c02947cc7.
// faq-data.js and faq-howto-data.js hold the base answers. An entry here replaces the answer with the same id.
const ORDER = [
  { id: 'start', ja: 'はじめに', en: 'Getting started', items: ['what-is-texter', 'devices', 'tabs', 'first-setup', 'quick-start'] },
  { id: 'voice', ja: '録音とリアルタイム文字起こし', en: 'Recording and live transcription', items: ['realtime', 'voice-accuracy', 'voice-format', 'pip', 'keyboard', 'apple-watch', 'offline'] },
  { id: 'files', ja: 'ファイルの文字起こし', en: 'Transcribing files', items: ['import', 'import-troubleshooting', 'import-service', 'wrong-language', 'cloud-link', 'silence-cut', 'import-limit'] },
  { id: 'speakers', ja: '話者識別・言語・翻訳', en: 'Speakers, languages, and translation', items: ['speaker-diarization', 'speaker-diarization-free', 'languages', 'translate-how'] },
  { id: 'image', ja: '画像とPDF', en: 'Images and PDFs', items: ['ocr-how', 'ocr-accuracy'] },
  { id: 'ai', ja: '要約・タスク・AIチャット', en: 'Summaries, tasks, and AI chat', items: ['summary', 'action-items', 'ask-notes', 'chatgpt-minutes', 'ai-tools', 'topic-map', 'ai-title'] },
  { id: 'manage', ja: 'ノートの管理と共有', en: 'Managing and sharing notes', items: ['folders', 'export', 'share-choice', 'slack', 'reminder', 'display', 'subtitle-off'] },
  { id: 'premium', ja: '料金・Premium・支払い', en: 'Pricing, Premium, and billing', items: ['price', 'free-limits', 'premium-what', 'platform-diff', 'charge', 'restore', 'billing', 'cancel', 'business'] },
  { id: 'privacy', ja: 'プライバシー・データの扱い', en: 'Privacy and your data', items: ['storage', 'data-sent', 'ai-training'] },
  { id: 'support', ja: '困ったとき', en: 'Troubleshooting and contact', items: ['not-suited', 'voice-permission', 'contact'] },
];

// Questions that exist only in Japanese, because the guide they link to has no English version.
const JA_ONLY = new Set(['chatgpt-minutes']);

const OVERRIDES = {
  ja: {
    'action-items': { q: '会議のタスク（アクションアイテム）を抜き出せますか？',
      a: '<p>できます。要約を作ると、ノートの「やること」欄に、作業と担当と期限が並びます。通知を登録するボタンは、項目の右のアイコンです。期限が日時として読めないときは、通知の日時を自分で入れてください。</p><p>通知が届くのは、操作したiPhoneだけです。担当者の名前があっても、その人には届きません。Apple純正の「リマインダー」アプリにも登録されません。iPhone版で確かめた内容です。公開された会議で試した結果と手順は、<a href="/guides/iphone-meeting-action-items-reminder/">会議のやることから通知を設定する方法</a>をご覧ください。</p>' },
    'share-choice': { q: '同期、公開リンク、書き出しはどう使い分けますか？',
      a: '<p>やりたいことに合わせて選んでください。</p><ul><li>自分の別の端末でノートを使いたいときは、Premiumのクラウド同期を使います。サインインして同期を始めると、同じアカウントの端末でノートを使えます。録音などの原本は同期しません</li><li>相手にURLを渡して読んでもらいたいときは、公開リンクを使います。ノートの右上のメニューの「エクスポート」にある「公開リンクを作成」で作ります。相手はブラウザで読めるので、アプリは要りません</li><li>文書として保存したり提出したりしたいときは、PDFやテキストに書き出します。同じ「エクスポート」から選びます</li></ul><p>iPhone版で公開リンクを試したところ、相手のページには題、要約（ノートの上部の「内容のまとめ」の文）、文字起こしが表示されました。音声とやることの欄はありませんでした。リンクを知っている人なら誰でも読めますが、検索エンジンには表示されません。同じメニューの「公開リンクを管理」にある「公開を取り消す」を押すと、同じリンクは「このノートは共有されていません」と表示されます。すでに見た人がコピーした内容は消せません。画面は<a href="/guides/iphone-meeting-action-items-reminder/#share">会議のやることのガイド</a>に載せています。</p>' },
    'platform-diff': { q: 'iPhoneとAndroidで使える機能は違いますか？',
      a: '<p>音声入力キーボードとApple Watchでの録音はiPhone版の機能です。文字起こしチケットと追加チャージは両方で使えます。追加できる商品とファイルの文字起こしの無料枠は機種によって異なります。詳しくは<a href="/pricing/#android">料金と利用条件</a>をご覧ください。</p>' },
    'not-suited': { q: 'Texterが向いていないのはどんな使い方ですか？',
      a: '<p>通信なしで話者識別まで使いたい場合や、無料のまま長時間をリアルタイムで記録したい場合には向いていません。無料のまま複数の端末でノートを同期したい場合も同様で、同期はPremiumで使えます。一覧は<a href="/pricing/#not-suited">料金と利用条件</a>をご覧ください。</p>' },
    realtime: { q: '会議をその場で文字起こしするにはどうしますか？',
      a: '<p>「ボイス」タブでマイクをタップして話し、終わったら停止してください。言語と設定に応じて、会話向けのクラウド音声認識エンジンか、Appleの音声認識を使います。自動で保存したいときは、「設定」→「音声入力と文字起こし」→「リアルタイム結果の自動保存」をオンにしてください。無料版の上限は1回3分、1日15分です。</p><p>文字にした会話を画面で相手に見せたいときは、<a href="/hearing-support/">聴覚サポートで会話を文字にする使い方</a>をご覧ください。</p>' },
    'voice-format': { q: '句読点や段落を自動で整えられますか？',
      a: '<p>「設定」の「AI文字起こし整形」をオンにすると、録音の完了後に句読点や段落を整えます。この項目が表示されない場合があります。</p>' },
    'apple-watch': { q: 'Apple Watchで録音できますか？',
      a: '<p>できます。iPhoneが近くになくても、Apple Watchだけで録音できます（watchOS 11以降）。録音はあとでiPhoneに届き、Texterが文字にします。</p><p>iOS 26以降で、Apple Intelligenceに対応しているiPhoneなら、準備をすると、何時間でも録音して文字にできます（バッテリーと空き容量が続くかぎり）。それ以外のiPhoneでは、録音は、無料版は15分まで、Premiumは2時間までを目安にしてください。</p><p>準備の内容と細かい条件は、<a href="/guides/apple-watch-recording-transcription/">Apple Watchで長時間録音して文字起こしする方法</a>をご覧ください。</p>' },
    import: { q: '録音済みの音声や動画のファイルも文字起こしできますか？',
      a: '<p>できます。iPhoneの「ファイル」アプリにある音声は、ファイルを長押しし、「共有」→「Texter」をタップして取り込めます。</p><p>Texterから選ぶには、「設定」→「ファイルをインポート」で「音声ファイルをインポート」か「動画をインポート」を選んでください。動画では「動画として保存」か「音声のみ抽出」を選びます。</p><p>対応するファイル形式は次のとおりです。</p><ul><li>音声：m4a、mp3、wav、aac、aiff、cafなど</li><li>動画：mp4、mov、m4v</li></ul><p>標準アプリだけで録音の内容を読みたい場合は、<a href="/guides/iphone-voice-memos-vs-texter/#summary">iPhoneのボイスメモで文字起こしを表示・コピーする手順</a>をご覧ください。</p>' },
    'import-troubleshooting': { q: 'iPhoneで音声の取り込みや文字起こしがうまくいかないときは？',
      a: '<p>共有先にTexterが見当たらないときは、アプリのアイコンが並ぶ列を左にスワイプして「その他」を開きます。そこにもなければ、<a href="#import">Texterの設定から音声ファイルを選ぶ方法</a>を試してください。音声が別のアプリにある場合は、先に「ファイル」に保存してください。</p><p>共有から取り込んだ音声は、Texterの「リスト」に「インポートした音声」という名前で表示されることがあります。処理が終わっても本文が空で、ノートの音声を再生できる場合は、「やり直す」から文字起こしを試せます。</p><p>ノートの再生時間が0秒なら、元のファイルを「ファイル」アプリで再生できるか確認してください。元の音声が再生できる場合は、Texterの設定から取り込み直してみてください。再生できない場合は、ダウンロードし直すか、送り主に元のファイルを送ってもらってください。</p><p>上限の案内が出た場合は、<a href="#import-limit">取り込みの上限</a>を確認してください。</p>' },
    'import-limit': { q: '取り込みでエラーが出ます。上限に達したときはどうしますか？',
      a: '<p>ファイルの上限を超えている可能性があります。Premiumの1ファイルの上限は「クラウドで文字起こし」が1GB・2時間、「別の利用枠」が2GB・4時間です。「別の利用枠」は月ごとに更新され、上限はプランによって異なります。無料版の「クラウドで文字起こし」の上限は処理時間の累積で決まる仕組みです。ファイルを分割するか、軽い形式に変換してお試しください。無料版の枠を超えると、取り込みの上限画面にPremiumや文字起こしチケットの案内が出ます。チケットは初期設定のクラウド方式専用で、2時間までの音声に使えます。</p>' },
    'speaker-diarization': { q: '話者識別（誰が話したかの区別）はできますか？',
      a: '<p>できます。録音ファイルの取り込みでは、無料でも音声60分まで使えます。Premiumでは60分の上限なしで使え、最大10人に対応する別の方式と、録音しながらの「話者識別（ベータ）」も選べます。話者数は、自動か人数で指定できます。無料では、翻訳つきの話者識別は使えません。</p>' },
    'speaker-diarization-free': { q: '無料でも話者識別は使えますか？',
      a: '<p>使えます。録音ファイルの取り込みと、文字起こしのやり直しで「話者識別」を選ぶと、無料でも音声60分まで話者ごとに分けられます（無料のファイルの文字起こしと同じ枠です）。枠を使い切ったあとは、文字起こしチケットを買うか、Premiumで60分の上限なしで使えます。録音しながら分けたいときは、Premiumが必要です。混み合う日は、無料の話者識別をその日は受け付けないことがあります。翌日以降にお試しください。</p>' },
    languages: { q: '何語に対応していますか？',
      a: '<p>取り込み時の「クラウドで文字起こし」は99言語と言語の自動判定に対応しています。リアルタイム文字起こしの対応言語は、使う処理方法によって異なります。</p>' },
    'translate-how': { q: '話した内容を翻訳できますか？',
      a: '<p>できます。方法は2つあります。</p><ul><li>翻訳画面：「ボイス」タブの右上にある翻訳アイコンをタップします。翻訳サービスはDeepL、Googleオンライン、Googleオフラインから選べ、「設定」→「音声入力と文字起こし」→「翻訳」で変更できます</li><li>リアルタイム翻訳：録音中にマイクの右に出る翻訳のボタンをオンにすると、文字起こしと同時に訳文が出ます。翻訳先は録音画面で選びます。Appleの翻訳機能を使うので、iOS 18以降が必要です</li></ul>' },
    summary: { q: '議事録や要約を自動で作れますか？',
      a: '<p>作れます。議事録、インタビュー、講義、構造化要約など20種類のテンプレートを用意しています。録音のあとに自動で要約するには、「設定」→「テキストと表示」→「要約 / 変換」の「自動要約」で設定してください。</p>' },
    'ask-notes': { q: '保存した記録にあとから質問できますか？',
      a: '<p>できます。ノートの右下にあるチャットのアイコンをタップすると、そのノートについて「決まった納期は？」のように質問できます。ノート一覧の「記録から思い出す」では、複数のノートをまたいで質問できます。無料版は1日3回まで、Premiumでは回数の制限なく使えます。</p>' },
    'ai-title': { q: 'タイトルを自動で付けられますか？',
      a: '<p>iOS 26以降の対応端末で、端末内のAIモデルが使える場合に、録音のあとでタイトルが自動で入ります。</p>' },
    export: { q: 'ノートを共有したり書き出したりするにはどうしますか？',
      a: '<p>ノートの右上のメニューにある「エクスポート」から選んでください。</p><ul><li>ノート：テキスト、PDF、SRT字幕ファイル、字幕付き動画</li><li>内容まとめ：Markdown、テキスト、HTML、PDF</li></ul><p>SRTは、字幕のデータがあるノートだけで選べます。「公開リンクを作成」を選ぶと、ノートをURLで共有できます。</p>' },
    charge: { q: '追加で利用時間を購入できますか？',
      a: '<p>Android版では、アプリの「Texter プレミアムオプション」から高性能リアルタイム文字起こし（Premium加入中の方に5時間）やクラウド翻訳（20万文字）を追加購入できます。iPhone版では「追加チャージ」から購入できます。料金は<a href="/pricing/#android">料金と利用条件</a>をご覧ください。</p><p>無料版を使う人には、取り込みの上限画面で初期設定のクラウド方式に使える文字起こしチケット（音声1時間ぶん）を案内する場合があります。チケットは自動更新されず、残りは失効しません。リアルタイム録音、要約、AIチャット、翻訳には使えません。</p>' },
    storage: { q: '録音やノートはどこに保存されますか？',
      a: '<p>録音とノートは、お使いの端末内に保存されます。Premiumでは、サインインしてアプリで同期を始めると、選んだノートのテキスト・要約・分析結果をクラウドに保存し、同じアカウントの端末で使えます。録音・動画・画像・PDFの原本は同期しません。一部のPremiumでは、現在同期を使えない場合があります。同期していないノートと原本はアプリを削除すると消えるので、機種変更やアプリの削除の前に、必要なノートを書き出してください。</p>' },
    'data-sent': { q: '音声やテキストが外部に送信されることはありますか？',
      a: '<p>クラウドで処理する機能を使うと、処理に必要なデータを各サービスの提供事業者に送信します。iPhoneで取り込んだファイルの扱いは、文字起こし方法によって変わります。</p><ul><li><strong>クラウドで文字起こし</strong>。クラウドの音声認識を提供する外部事業者に、音声や動画を送ります</li><li><strong>この端末を優先</strong>。端末内の処理が完了した場合、文字起こし用のファイルは端末の外へ出ません。クラウドに切り替わった場合の送信先は「クラウドで文字起こし」と同じです</li><li><strong>端末の標準機能で文字起こし</strong>。オンラインで処理される場合は、端末のメーカーに音声を送ります</li><li><strong>別の利用枠</strong>。別のクラウド音声認識サービスの提供事業者に、音声や動画を送ります</li></ul><p>音声や元の動画を送る条件は、<a href="#import-service">ファイルの文字起こし方法</a>をご覧ください。</p><p>リアルタイム音声認識や音声入力キーボード、翻訳、要約、内容まとめ、タスク抽出、AIチャット、話題マップ、AI文字起こし整形、Slack投稿、公開リンクでも、必要に応じてデータを外部へ送ります。詳しくは<a href="/privacy-policy/">プライバシーポリシー</a>をご確認ください。</p>' },
    'ai-training': { q: '要約やAIチャットに使ったノートは、AIの学習に使われますか？',
      a: '<p>要約、内容まとめ、タスク抽出、AIチャットでは、ノートのテキストをOpenAIのAPIに送信して結果を生成します。OpenAI APIのデータ利用ポリシーにもとづき、送信したデータはOpenAIのモデル学習には使われません。</p>' },
  },
  en: {
    'action-items': { q: 'Can Texter pull action items out of a meeting?',
      a: '<p>Yes. When you create a summary, the To-Dos section of the note lists each task with its owner and due date. Tap the icon to the right of an item to schedule a notification on that iPhone. If the due date cannot be read as a date and time, set the time yourself.</p><p>The notification goes only to the iPhone you used. Listing an owner does not notify that person, and nothing is added to the Apple Reminders app. The step-by-step guide is in Japanese: <a href="/guides/iphone-meeting-action-items-reminder/">setting notifications from meeting to-dos</a>.</p>' },
    'share-choice': { q: 'Should I use sync, a public link, or export?',
      a: '<p>Choose by what you want to do.</p><ul><li>Use your notes on your other devices: Premium cloud sync. Sign in and start sync to use your notes on devices with the same account. Original recordings are not synced</li><li>Let someone read a note from a URL: a public link. Open the menu at the top right of the note and choose Create Public Link under Export. The reader does not need the app</li><li>Keep or submit a document: export to PDF or text from the same Export menu</li></ul><p>In our test, the public page showed the title, the summary, and the transcript, with no audio and no to-do list. Anyone with the link can read it, but search engines do not list it. After Revoke Public Link, the same link shows that the note is no longer shared. Copies that someone already made cannot be removed.</p>' },
    'platform-diff': { q: 'Do iPhone and Android have the same features?',
      a: '<p>The voice keyboard and Apple Watch recording are available on iPhone. Both platforms offer transcription tickets and usage add-ons. Add-ons and the free allowance for file transcription differ by platform. See <a href="/pricing/#android">pricing and usage limits</a> for details (in Japanese).</p>' },
    'not-suited': { q: 'What is Texter not suited for?',
      a: '<p>It does not suit speaker labels without a network connection, or long live transcription on the free plan. Syncing notes across devices requires Premium.</p>' },
    realtime: { q: 'How do I transcribe a meeting live?',
      a: '<p>On the Voice tab, tap the microphone, speak, then stop. Depending on the language and your settings, Texter uses a cloud speech engine built for conversation or Apple speech recognition. To save automatically, turn on Save Real-Time Transcription Results under Settings → Voice Input &amp; Transcription. The free plan allows 3 minutes per session and 15 minutes a day.</p>' },
    'voice-accuracy': { q: 'How can I improve accuracy?',
      a: '<p>Speak close to the microphone and reduce background noise. Add names and terms in Word Registration (Technical Terms, etc.), with the word and its reading separated by a space. Audio Recording Settings also has a noise reduction option.</p>' },
    'voice-format': { q: 'Can Texter clean up punctuation and paragraphs?',
      a: '<p>Turn on AI Text Formatting in Settings. Texter then adds punctuation and paragraphs after recording. This option may not appear.</p>' },
    'apple-watch': { q: 'Can I record on Apple Watch?',
      a: '<p>Yes. Apple Watch can record by itself, even when your iPhone is not nearby (watchOS 11 or later). The recording reaches your iPhone later, and Texter turns it into text.</p><p>If your iPhone runs iOS 26 or later and supports Apple Intelligence, you can set it up once and record for as long as you like, while the battery and storage last. On other iPhones, plan on 15 minutes or less on the free plan and 2 hours or less with Premium.</p><p>The setup steps and details are in the <a href="/guides/apple-watch-recording-transcription/">guide to long recordings on Apple Watch</a> (in Japanese).</p>' },
    import: { q: 'Can I transcribe audio or video files I already have?',
      a: '<p>Yes. On iPhone, touch and hold an audio file in the Files app, then tap Share → Texter.</p><p>To select a file from Texter, open Settings → Import Files, then choose Import Audio or Import Video. For a video, choose whether to keep the video or extract only the audio.</p><p>Texter supports these file formats.</p><ul><li>Audio: m4a, mp3, wav, aac, aiff, caf, and more</li><li>Video: mp4, mov, m4v</li></ul>' },
    'import-troubleshooting': { q: 'What can I do if an audio file will not import or transcribe on iPhone?',
      a: '<p>If you cannot see Texter in the share sheet, swipe left on the row of apps and tap More. If Texter is missing there too, <a href="#import">select the audio file from Texter’s settings</a>. If the audio is in another app, save it to Files first.</p><p>Audio shared to Texter may appear in the List tab under the title Imported Audio. If processing has ended and the transcript is empty, play the audio in the note. If it plays, use Redo to try transcribing it again.</p><p>If the audio in the note shows a duration of zero seconds, check whether the original plays in the Files app. If the original plays, try importing it again from Texter’s settings. If it does not play, download it again or ask the sender for the original file.</p><p>If you see a message about a limit, check the <a href="#import-limit">import limits</a>.</p>' },
    'import-limit': { q: 'I get an error when I import a file. What can I do at the limit?',
      a: '<p>The file may be over the limit. With Premium, the per-file limits are 1 GB and 2 hours for Transcribe in the Cloud, or 2 GB and 4 hours for Separate Allowance. Its time allowance renews monthly and depends on your plan. On the free plan, Transcribe in the Cloud has a cumulative allowance based on processing time. Try splitting the file or converting it to a lighter format. When the free allowance runs out, the import limit screen offers Premium or an import ticket. Tickets work only with the default cloud method, for audio files up to 2 hours long.</p>' },
    'speaker-diarization': { q: 'Can Texter tell speakers apart?',
      a: '<p>Yes. When you import an audio file, you can use speaker labels for free for up to 60 minutes of audio. Premium removes the 60-minute limit, and also offers a second method for up to 10 speakers and speaker labels while recording (beta). Texter can detect the number of speakers or use a number you set. On the free plan, speaker labels cannot be combined with translation.</p>' },
    'speaker-diarization-free': { q: 'Can I use speaker labels for free?',
      a: '<p>Yes. When you import an audio file or redo a transcription and choose speaker labels, you can separate speakers for free for up to 60 minutes of audio. This uses the same allowance as free file transcription. After the allowance runs out, you can buy a transcription ticket or use Premium, which removes the 60-minute limit. Speaker labels while recording need Premium. On busy days, free speaker labels may not be accepted for that day. Please try again the next day or later.</p>' },
    languages: { q: 'Which languages are supported?',
      a: '<p>Transcribe in the Cloud supports 99 languages plus automatic language detection. Languages for live transcription depend on the method used.</p>' },
    'translate-how': { q: 'Can I translate what I say?',
      a: '<p>Yes, in two ways.</p><ul><li>Translation screen: tap the translate icon at the top right of the Voice tab. Choose DeepL, Google online, or Google offline, and change the service under Settings → Voice Input &amp; Transcription → Translation Settings</li><li>Live Translation: turn on the translate button to the right of the microphone during recording, and translations appear with the transcript. Choose the target language on the recording screen. This uses Apple’s translation feature, so it requires iOS 18 or later</li></ul>' },
    summary: { q: 'Can Texter write meeting minutes and summaries?',
      a: '<p>Yes. There are 20 templates, such as meeting minutes, interview, lecture, and structured summary. To summarize automatically after recording, set Auto Summary under Settings → Text &amp; Display → Summary &amp; Text Conversion Settings.</p>' },
    'ask-notes': { q: 'Can I ask questions about my past recordings?',
      a: '<p>Yes. Tap the chat icon at the bottom right of a note and ask things like “What deadline did we agree on?” The note list also lets you ask across several notes. The free plan allows 3 questions a day, and Premium has no daily limit.</p>' },
    'ai-title': { q: 'Can Texter name notes automatically?',
      a: '<p>Yes. On iOS 26 or later, on devices where the on-device AI model is available, a title is added after recording.</p>' },
    export: { q: 'How do I share or export a note?',
      a: '<p>Open the menu at the top right of a note, then use Export.</p><ul><li>Notes: text, PDF, SRT subtitle file, video with captions</li><li>Structured summaries: Markdown, text, HTML, PDF</li></ul><p>SRT is available only for notes with subtitle data. Create Public Link shares the note with a URL.</p>' },
    charge: { q: 'Can I buy extra usage?',
      a: '<p>On Android, open Texter Premium Options in the app to buy five extra hours of high-accuracy live transcription (for Premium subscribers) or 200,000 extra characters of cloud translation. On iPhone, use Add More Usage. See <a href="/pricing/#android">pricing and usage limits</a> for Japanese store pricing (in Japanese).</p><p>Free users may see a ticket for one hour of transcription with the default cloud method on the import limit screen. Tickets do not renew automatically, and unused time does not expire. They do not cover live recording, summaries, AI chat, or translation.</p>' },
    storage: { q: 'Where are my recordings and notes stored?',
      a: '<p>Recordings and notes are stored on your device. With Premium, you can sign in and turn on sync in the app. The text, summaries, and analysis results of the notes you choose are then stored in the cloud so you can use them on devices signed in to the same account. Original audio, video, image, and PDF files are not synced. Sync may not be available yet for some Premium purchases. Notes you have not synced and original files are removed when you delete the app, so export anything you need before you switch phones or delete the app.</p>' },
    'data-sent': { q: 'Is my audio or text ever sent outside the device?',
      a: '<p>When a feature runs in the cloud, Texter sends the data needed for processing to its service provider. For files imported on iPhone, what happens to the file depends on the transcription method.</p><ul><li><strong>Transcribe in the Cloud</strong> sends audio or video to an external cloud speech recognition provider.</li><li><strong>Try This Device First</strong> keeps the file on the device for transcription if local processing succeeds. If processing switches to the cloud, the audio or video goes to the same service as for Transcribe in the Cloud.</li><li><strong>Use Built-in Speech Recognition</strong> sends audio to the device manufacturer if recognition runs online.</li><li><strong>Separate Allowance</strong> sends audio or video to a different cloud speech recognition provider.</li></ul><p>See <a href="#import-service">File Transcription Method</a> for when Texter sends audio or the original video.</p><p>Live transcription, the voice keyboard, translation, summaries, structured summaries, task extraction, AI chat, Topic Overview, AI Text Formatting, Slack posts, and public links also send data when needed. See the <a href="/en/privacy-policy/">Privacy Policy</a> for details.</p>' },
    'ai-training': { q: 'Are notes I use with summaries or AI chat used to train AI models?',
      a: '<p>Summaries, structured summaries, task extraction, and AI chat send the note text to the OpenAI API to generate results. Under the OpenAI API data usage policy, that data is not used to train OpenAI’s models.</p>' },
  },
};

function arrange(lang, sections) {
  const items = {};
  for (const s of sections) for (const q of s.items) items[q.id] = q;
  const overrides = OVERRIDES[lang];
  return ORDER.map((s) => ({
    id: s.id,
    title: s[lang],
    items: s.items.filter((id) => lang === 'ja' || !JA_ONLY.has(id)).map((id) => {
      const base = items[id];
      const over = overrides[id];
      if (!base && !over) throw new Error(`faq ${lang}: unknown question ${id}`);
      return { id, ...base, ...over };
    }),
  }));
}

module.exports = { arrange };
