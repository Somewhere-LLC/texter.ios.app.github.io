// Research pages (/research/<slug>/). Rendered with the guide template; the results tables and the CSV come from the same list, so they cannot drift apart.

// Measured on 2026-12-20 and 21. `sec` keeps the measured value; pages show whole seconds.
const RECORDINGS = [
  { id: 'meeting', name: '審議会の会議', minutes: 30 },
  { id: 'briefing', name: '説明会（専門用語が多い）', minutes: 30 },
  { id: 'lecture', name: '講義', minutes: 30 },
  { id: 'joined', name: '会議・説明会・講義をつないだ録音', minutes: 90 },
];
const TRIALS = [
  { rec: 'meeting', run: 1, sec: 88.54 },
  { rec: 'meeting', run: 2, sec: 90.37 },
  { rec: 'briefing', run: 1, sec: 88.48 },
  { rec: 'briefing', run: 2, sec: 89.29 },
  { rec: 'briefing', run: 3, sec: 88.54 },
  { rec: 'lecture', run: 1, sec: 134.8 },
  { rec: 'lecture', run: 2, sec: 134.25 },
  { rec: 'lecture', run: 3, sec: 132.29 },
  { rec: 'joined', run: 1, sec: 355.91 },
  { rec: 'joined', run: 2, sec: 366.3 },
  { rec: 'joined', run: 3, sec: 355.67 },
];
// Trials planned or redone, including those where the measuring tool stopped before a result could be read.
const ATTEMPTS = 15;
const SETUP = { device: 'iPhone 12 Pro', ios: '26.6.1', app: '2.11.88', network: '機内モード・Wi-Fiオフ' };
for (const t of TRIALS) if (!(t.sec > 0)) throw new Error(`research: trial ${t.rec}-${t.run} has no result`);
for (const r of RECORDINGS) if (r.name.includes(',')) throw new Error(`research: CSV field with a comma: ${r.name}`);

const whole = (s) => Math.round(s);
const mmss = (s0) => { const s = whole(s0); return `${Math.floor(s / 60)}分${String(s % 60).padStart(2, '0')}秒`; };
const perMin = (s, m) => (s / m).toFixed(1);
// With an even count, the median is the mean of the two middle values.
const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const rows = RECORDINGS.map((r) => {
  const secs = TRIALS.filter((t) => t.rec === r.id).map((t) => t.sec);
  if (!secs.length) throw new Error(`research: no trials for ${r.id}`);
  return { ...r, n: secs.length, med: median(secs), min: Math.min(...secs), max: Math.max(...secs) };
});
const nameOf = (t) => RECORDINGS.find((x) => x.id === t.rec).name;
const minutesOf = (t) => RECORDINGS.find((x) => x.id === t.rec).minutes;
const csvPath = '/research/iphone-offline-transcription-test/results.csv';

// The BOM lets spreadsheet apps that assume a local encoding open the Japanese text correctly.
const csv = '\uFEFF' + ['録音,録音の長さ（分）,回,結果,かかった時間（秒）,音声1分あたり（秒）,端末,iOS,アプリの版,通信']
  .concat(TRIALS.map((t) => `${nameOf(t)},${minutesOf(t)},${t.run},最後まで文字になった,${whole(t.sec)},${perMin(t.sec, minutesOf(t))},${SETUP.device},${SETUP.ios},${SETUP.app},${SETUP.network}`))
  .join('\n') + '\n';

const summaryTable = `
      <div class="scroll"><table class="compare"><thead><tr><th scope="col">録音（長さ）</th><th scope="col">最後まで文字になった回数</th><th scope="col">かかった時間（中央値）</th><th scope="col">最短〜最長</th><th scope="col">音声1分あたり</th></tr></thead><tbody>
${rows.map((r) => `        <tr><th scope="row">${r.name}（${r.minutes}分）</th><td>${r.n}回中${r.n}回</td><td>${mmss(r.med)}</td><td>${mmss(r.min)}〜${mmss(r.max)}</td><td>${perMin(r.med, r.minutes)}秒</td></tr>`).join('\n')}
      </tbody></table></div>`;

const trialTable = `
      <div class="scroll"><table class="compare" id="trials"><thead><tr><th scope="col">録音</th><th scope="col">回</th><th scope="col">かかった時間（秒）</th><th scope="col">音声1分あたり（秒）</th></tr></thead><tbody>
${TRIALS.map((t) => `        <tr><th scope="row">${nameOf(t)}</th><td>${t.run}</td><td>${whole(t.sec)}</td><td>${perMin(t.sec, minutesOf(t))}</td></tr>`).join('\n')}
      </tbody></table></div>`;

const total = TRIALS.length;
const shortRows = rows.filter((r) => r.minutes === 30);
const shortMin = Math.min(...shortRows.map((r) => r.min));
const shortMax = Math.max(...shortRows.map((r) => r.max));
const longMed = rows.find((r) => r.id === 'joined').med;
const rateLow = Math.min(...rows.map((r) => r.med / r.minutes)).toFixed(1);
const rateHigh = Math.max(...rows.map((r) => r.med / r.minutes)).toFixed(1);
const runsNote = rows.map((r) => `${r.name}${r.n}回`).join('、');
const shortCount = shortRows.length;

const offlineTest = {
  slug: 'iphone-offline-transcription-test',
  base: 'research',
  published: '2026-12-21',
  modified: '2026-12-21',
  verified: '2026-12-21',
  metaLabel: '公開日',
  metaDate: '2026-12-21',
  iosOnly: true,
  title: `機内モードのiPhoneで文字起こしはできるか｜30分・90分の録音で${total}回測った結果`,
  description: `2026年12月、機内モードにしてWi-Fiも切ったiPhone 12 Pro（iOS 26.6.1）で、Texterに30分と90分の録音を取り込みました。${total}回とも通信のないまま最後まで文字になり、30分の録音は${mmss(shortMin)}〜${mmss(shortMax)}、90分の録音は約${Math.round(longMed / 60)}分で終わりました。条件と全回の値（CSV）を載せています。`,
  crumb: '機内モードでの文字起こしの実測',
  group: 'record',
  card: `機内モードで30分と90分の録音を${total}回取り込み、${total}回とも最後まで文字になった実測です。全回の値をCSVで載せています。`,
  h1: '機内モードのiPhoneで文字起こしはできるか',
  lead: `2026年12月、機内モードにしてWi-Fiも切ったiPhone 12 Pro（iOS 26.6.1）で、Texter ${SETUP.app}に30分と90分の録音を取り込みました。${total}回とも、通信のないまま最後まで文字になっています。30分の録音は${mmss(shortMin)}〜${mmss(shortMax)}、90分の録音は約${Math.round(longMed / 60)}分で終わりました。`,
  image: '/img/ogp.png',
  store: 'research-offline',
  dataset: {
    name: `機内モードのiPhone 12 ProでTexterが音声ファイルを文字起こしした時間（${total}回）`,
    description: `機内モードにしてWi-Fiも切ったiPhone 12 Pro（iOS 26.6.1）で、Texter ${SETUP.app}の「この端末を優先」を使い、30分の録音${shortCount}本と90分の録音1本を取り込んだ${total}回の結果です。回ごとの結果と、かかった時間（秒）を記録しています。`,
    csv: csvPath,
    measured: '2026-12-20/2026-12-21',
  },
  csv,
  sections: [
    { id: 'summary', title: '結論', html: `
      <p>iPhone 12 Pro（iOS 26.6.1）では、できました。Texterで「この端末を優先」を選び、言語データを入れた状態で機内モードにして測っています。30分と90分の録音を取り込むと、${total}回とも最後まで文字になりました。</p>
      <p>かかった時間は、音声1分あたり約${rateLow}〜${rateHigh}秒です。90分の録音も、約${Math.round(longMed / 60)}分で文字になりました。ほかの機種は測っていません。「この端末を優先」は、iOS 26以降の対応するiPhoneで選べます。</p>` },
    { id: 'results', title: '測定の結果', html: `${summaryTable}
      <p class="note">中央値は、録音ごとの値の真ん中です（2回の録音は2つの値の平均）。審議会の会議の残り1回は、測定の道具が止まって記録できませんでした。回数が少ないので、目安の値としてご覧ください。音声1分あたりの秒は、元の録音の長さで割った値です。</p>
      <h3>全${total}回の値</h3>${trialTable}
      <p>${total}回とも、最後まで文字になりました。同じ値を<a href="${csvPath}" download>CSVファイル</a>でも公開しています。</p>` },
    { id: 'steps', cta: 'after-steps', title: '自分のiPhoneで試す手順', html: `
      <ol class="steps">
        <li><h3>iOS 26以降か確かめる</h3><p>「この端末を優先」は、iOS 26以降の対応するiPhoneで選べます。</p></li>
        <li><h3>通信できる場所で「この端末を優先」を選ぶ</h3><p>Texterの「設定」→「ファイルをインポート」→「ファイルの文字起こし方法」で選びます。</p></li>
        <li><h3>通信できるうちに、短い音声を1つ文字にする</h3><p>初回は、取り込んだときに言語データをダウンロードします。短い音声を1つ取り込み、文字になるまで待ってください。</p></li>
        <li><h3>機内モードにして、音声ファイルを取り込む</h3><p>「設定」→「ファイルをインポート」→「音声ファイルをインポート」で、ファイルを選びます。</p></li>
      </ol>
      <p>方式の選び方は、<a href="/guides/iphone-offline-transcription/">オフライン文字起こしをする方法</a>で説明しています。</p>` },
    { id: 'conditions', title: '測った条件', html: `
      <dl class="facts">
        <dt>端末</dt><dd>iPhone 12 Pro（iOS 26.6.1）</dd>
        <dt>アプリ</dt><dd>Texter ${SETUP.app}（App Storeの配信版）</dd>
        <dt>文字起こしの方法</dt><dd>この端末を優先。言語データは、測る前から端末に入っていた</dd>
        <dt>ほかの設定</dt><dd>「無音を自動削除」はオン、「AI文字起こし整形」はオフ</dd>
        <dt>通信</dt><dd>機内モードをオンにし、Wi-Fiもオフにした。毎回、取り込む前に外部のサイトへつながらないことを確かめた</dd>
        <dt>電源</dt><dd>Macと有線でつなぎ、給電しながら測った</dd>
        <dt>録音</dt><dd>官公庁が公開している動画の、日本語の音声。審議会の会議、説明会、講義をそれぞれ30分ずつ切り出した${shortCount}本と、${shortCount}本をつないだ90分の1本。形式はm4a（モノラル）。比較的聞き取りやすい音声で、出典は下に書いた</dd>
        <dt>回数</dt><dd>${runsNote}、合わせて${total}回</dd>
        <dt>測った日</dt><dd>2026年12月20日〜21日</dd>
        <dt>測った人</dt><dd>Texter運営</dd>
      </dl>` },
    { id: 'how', title: '測り方', html: `
      <p>アプリの操作は、自動のテストで行いました。「ファイル」の画面で録音を選んだ時刻から、一覧のノートが処理済みの表示になった時刻までを、かかった時間としました。終わりの時刻には、最大で約2.5秒の誤差があります。値は秒の整数に丸めました。</p>
      <p>「最後まで文字になった」は、ノートの本文に、録音の最後の約1分に出てくる語句が入っていたことを指します。</p>
      <p>各回の間は10分あけました。記録できたのは、予定とやり直しを合わせた${ATTEMPTS}回のうち${total}回です。残りの${ATTEMPTS - total}回は、アプリの結果を読み取る前に測定の道具が止まったため、数に入れていません。</p>` },
    { id: 'limits', title: '確かめていないこと', html: `
      <ul>
        <li>iPhone 12 Pro以外の機種と、iOS 26.6.1以外の版</li>
        <li>言語データが入っていない状態からの、初回の準備</li>
        <li>雑音の多い録音や、複数の人が同時に話す録音</li>
        <li>文字起こしの正確さ</li>
        <li>無料プランでの動き</li>
        <li>90分より長い録音と、バッテリーだけで動かしたときの時間</li>
        <li>通信を戻した後の動き</li>
      </ul>
      <p>アプリの版や、サーバーから配る設定によって、結果が変わる場合があります。通信できる状態では、端末内で処理できないときに、音声を自動でクラウドへ送る場合があります。条件は<a href="/guides/iphone-offline-transcription/#fallback">オフライン文字起こしをする方法</a>をご覧ください。</p>` },
    { id: 'sources', title: '録音の出典', html: `
      <p>次の動画の音声を使いました。どれも<a href="https://www.digital.go.jp/resources/open_data/public_data_license_v1.0" target="_blank" rel="noopener noreferrer">公共データ利用規約（第1.0版）</a>に基づいて利用しています。Texter運営が、各動画の先頭の30分を切り出して音声の形式を変え、${shortCount}本をつないだ90分の録音も作りました。音声と文字起こしの結果は公開していません。</p>
      <ul>
        <li>こども家庭庁「<a href="https://www.youtube.com/watch?v=iOibzrpiMT8" target="_blank" rel="noopener noreferrer">こども家庭審議会（第１回）</a>」（審議会の会議）</li>
        <li>こども家庭庁「<a href="https://www.youtube.com/watch?v=g_4iQUWcSa0" target="_blank" rel="noopener noreferrer">こども・子育て分野における生成AI利用実証団体の公募説明会</a>」（説明会）</li>
        <li>個人情報保護委員会「<a href="https://www.youtube.com/watch?v=8i1DH_5xdWo" target="_blank" rel="noopener noreferrer">個人情報保護法の概要_行政機関等向け</a>」（講義）</li>
      </ul>` },
  ],
  ctaTitle: 'Texterで試す',
  ctaLabel: 'iPhoneで通信なしの文字起こしを試す',
  ctaBody: 'Texterは、録音や音声ファイルから文字起こし、要約、やることの抽出までを行うアプリです。この手順はiPhone版のものです。',
};

// Voice Memos vs Texter, measured on 2026-12-21. Counts are edits against the answer described on the page; `ref` is the answer's length after normalization.
const CMP_SOURCES = [
  { id: 'meeting', name: '審議会の会議', window: '5分48秒〜10分48秒' },
  { id: 'briefing', name: '説明会（専門用語が多い）', window: '16分16秒〜21分16秒' },
  { id: 'lecture', name: '講義', window: '1分48秒〜6分48秒' },
];
// main: fillers removed from both sides. reading: compared by reading (kana).
const CMP = {
  meeting: { ref: 1590, readRef: 2104, vm: { main: 138, read: 91 }, tx: { main: 8, read: 5 } },
  briefing: { ref: 1562, readRef: 2177, vm: { main: 178, read: 175 }, tx: { main: 23, read: 12 } },
  lecture: { ref: 1453, readRef: 2086, vm: { main: 312, read: 413 }, tx: { main: 17, read: 8 } },
};
// Post-hoc breakdown (classification rules fixed before counting; see the page's "how" section).
// S/D/I: substituted, missing, extra characters. runs: places (a run of unmatched characters).
// long*: missing-only stretches of 10+ characters. cats: [places, characters] in CMP_CATS order.
const CMP_CATS = ['抜けだけの箇所', '余分だけの箇所', '数字・否定の近く', '専門用語・固有名詞', '読みが同じ別の字', 'その他の置き換え'];
// Of the '数字・否定の近く' places, those whose unmatched text itself contains a digit or a negation character
// (counted from the breakdown runs); notation: of those, digit-form differences only (1/一, 2/二, ひとり/一人).
const CMP_NUM_CORE = { vm: 13, tx: 0, vmNotation: 6 };
const CMP_BD = {
  meeting: { vm: { S: 102, D: 29, I: 7, runs: 79, longN: 0, longChars: 0, longMax: 0, cats: [[8, 9], [2, 2], [13, 16], [26, 57], [16, 29], [14, 25]] },
    tx: { S: 6, D: 1, I: 1, runs: 5, longN: 0, longChars: 0, longMax: 0, cats: [[1, 1], [1, 1], [0, 0], [0, 0], [1, 2], [2, 4]] }, common: 2 },
  briefing: { vm: { S: 80, D: 90, I: 8, runs: 85, longN: 1, longChars: 17, longMax: 17, cats: [[28, 68], [2, 3], [18, 29], [13, 28], [10, 16], [14, 34]] },
    tx: { S: 13, D: 5, I: 5, runs: 15, longN: 0, longChars: 0, longMax: 0, cats: [[2, 3], [1, 2], [3, 7], [2, 2], [4, 5], [3, 4]] }, common: 14 },
  lecture: { vm: { S: 22, D: 286, I: 4, runs: 58, longN: 10, longChars: 202, longMax: 52, cats: [[36, 266], [4, 4], [3, 20], [4, 5], [7, 12], [4, 5]] },
    tx: { S: 12, D: 4, I: 1, runs: 9, longN: 0, longChars: 0, longMax: 0, cats: [[0, 0], [0, 0], [4, 8], [1, 2], [2, 3], [2, 4]] }, common: 7 },
};
for (const id of Object.keys(CMP)) for (const k of ['vm', 'tx']) {
  const b = CMP_BD[id][k];
  if (b.S + b.D + b.I !== CMP[id][k].main) throw new Error(`research: breakdown of ${id}/${k} does not add up`);
  if (b.cats.reduce((a, c) => a + c[0], 0) !== b.runs || b.cats.reduce((a, c) => a + c[1], 0) !== CMP[id][k].main) throw new Error(`research: categories of ${id}/${k} do not add up`);
}
const CMP_SETUP = { device: 'iPhone 17 Pro', ios: '27.0', vmApp: '4.0', app: '2.11.88' };
for (const r of CMP_SOURCES) if (!CMP[r.id]) throw new Error(`research: no comparison for ${r.id}`);
const cmpSum = (k) => CMP_SOURCES.reduce((a, r) => a + k(CMP[r.id]), 0);
const CMP_TOTAL = { ref: cmpSum((c) => c.ref), readRef: cmpSum((c) => c.readRef), vm: { main: cmpSum((c) => c.vm.main), read: cmpSum((c) => c.vm.read) }, tx: { main: cmpSum((c) => c.tx.main), read: cmpSum((c) => c.tx.read) } };
const bdSum = (k, f) => CMP_SOURCES.reduce((a, r) => a + f(CMP_BD[r.id][k]), 0);
const bdTotal = (k) => ({ S: bdSum(k, (b) => b.S), D: bdSum(k, (b) => b.D), I: bdSum(k, (b) => b.I), runs: bdSum(k, (b) => b.runs), longN: bdSum(k, (b) => b.longN), longChars: bdSum(k, (b) => b.longChars),
  longMax: Math.max(...CMP_SOURCES.map((r) => CMP_BD[r.id][k].longMax)), cats: CMP_CATS.map((_, i) => [bdSum(k, (b) => b.cats[i][0]), bdSum(k, (b) => b.cats[i][1])]) });
const CMP_BD_TOTAL = { vm: bdTotal('vm'), tx: bdTotal('tx'), common: CMP_SOURCES.reduce((a, r) => a + CMP_BD[r.id].common, 0) };
const pct = (e, n) => `${(e / n * 100).toFixed(1)}%`;
const num = (n) => n.toLocaleString('en-US');
const cmpCsvPath = '/research/iphone-voice-memos-vs-texter-accuracy/results.csv';
const cmpRows = [...CMP_SOURCES.map((r) => ({ name: r.name, c: CMP[r.id], bd: CMP_BD[r.id] })), { name: '3本の合計', c: CMP_TOTAL, bd: CMP_BD_TOTAL }];

const cmpCsv = '\uFEFF' + ['音声,アプリ,誤りの数,正解の文字数,誤りの率（%）,読みで比べた誤りの数,読みの正解の文字数,読みで比べた誤りの率（%）,端末,iOS,アプリの版,置き換えの字数,抜けの字数,余分の字数,誤りの箇所,まとまった抜けの箇所,まとまった抜けの字数,最長のまとまった抜けの字数']
  .concat(cmpRows.flatMap(({ name, c, bd }) => [['ボイスメモ', 'vm', CMP_SETUP.vmApp], ['Texter', 'tx', CMP_SETUP.app]].map(([app, k, ver]) =>
    `${name},${app},${c[k].main},${c.ref},${(c[k].main / c.ref * 100).toFixed(2)},${c[k].read},${c.readRef},${(c[k].read / c.readRef * 100).toFixed(2)},${CMP_SETUP.device},${CMP_SETUP.ios},${ver},${bd[k].S},${bd[k].D},${bd[k].I},${bd[k].runs},${bd[k].longN},${bd[k].longChars},${bd[k].longMax}`)))
  .join('\n') + '\n';

const cmpTable = `
      <div class="scroll"><table class="compare"><thead><tr><th scope="col">音声（5分）</th><th scope="col">ボイスメモの誤りの率（字数）</th><th scope="col">Texterの誤りの率（字数）</th></tr></thead><tbody>
${cmpRows.map(({ name, c }) => `        <tr><th scope="row">${name}</th><td>${pct(c.vm.main, c.ref)}（${num(c.vm.main)}字）</td><td>${pct(c.tx.main, c.ref)}（${num(c.tx.main)}字）</td></tr>`).join('\n')}
      </tbody></table></div>`;

// Every CSV row, so the check can compare the page with the CSV (columns listed in `checkTables`).
const cmpTrialTable = `
      <div class="scroll"><table class="compare" id="trials"><thead><tr><th scope="col">音声</th><th scope="col">アプリ</th><th scope="col">誤りの数</th><th scope="col">正解の文字数</th><th scope="col">誤りの率（%）</th><th scope="col">読みで比べた誤りの率（%）</th></tr></thead><tbody>
${cmpRows.flatMap(({ name, c }) => [['ボイスメモ', 'vm'], ['Texter', 'tx']].map(([app, k]) => `        <tr><th scope="row">${name}</th><td>${app}</td><td>${c[k].main}</td><td>${c.ref}</td><td>${(c[k].main / c.ref * 100).toFixed(2)}</td><td>${(c[k].read / c.readRef * 100).toFixed(2)}</td></tr>`)).join('\n')}
      </tbody></table></div>`;

// Breakdown rows, checked against the CSV like the all-trials table.
const cmpBreakdownTable = `
      <div class="scroll"><table class="compare" id="breakdown"><thead><tr><th scope="col">音声</th><th scope="col">アプリ</th><th scope="col">置き換え（字）</th><th scope="col">抜け（字）</th><th scope="col">余分（字）</th><th scope="col">誤りの箇所</th><th scope="col">まとまった抜け（箇所）</th><th scope="col">まとまった抜け（字）</th><th scope="col">最長のまとまった抜け（字）</th></tr></thead><tbody>
${cmpRows.flatMap(({ name, bd }) => [['ボイスメモ', 'vm'], ['Texter', 'tx']].map(([app, k]) => `        <tr><th scope="row">${name}</th><td>${app}</td><td>${bd[k].S}</td><td>${bd[k].D}</td><td>${bd[k].I}</td><td>${bd[k].runs}</td><td>${bd[k].longN}</td><td>${bd[k].longChars}</td><td>${bd[k].longMax}</td></tr>`)).join('\n')}
      </tbody></table></div>`;
const cmpCatTable = `
      <div class="scroll"><table class="compare"><thead><tr><th scope="col">誤りの種類（3本の合計）</th><th scope="col">ボイスメモ</th><th scope="col">Texter</th></tr></thead><tbody>
${CMP_CATS.map((c, i) => `        <tr><th scope="row">${c}</th><td>${CMP_BD_TOTAL.vm.cats[i][0]}か所・${CMP_BD_TOTAL.vm.cats[i][1]}字</td><td>${CMP_BD_TOTAL.tx.cats[i][0]}か所・${CMP_BD_TOTAL.tx.cats[i][1]}字</td></tr>`).join('\n')}
      </tbody></table></div>`;
// Examples: only the ones a person confirmed by listening to the original audio (heard: true) are shown.
const CMP_EXAMPLES = [
  { src: '説明会', said: '検証受託者', vm: '減少自宅者', tx: '検証受託者', vmKind: '専門用語・固有名詞', txKind: '', heard: true },
  { src: '会議', said: '幼保連携型認定こども園', vm: '養法連携型認定子動面園', tx: '幼保連携型認定こども園', vmKind: '専門用語・固有名詞', txKind: '', heard: true },
  { src: '会議', said: '児童ポルノ法', vm: '児童これの方', tx: '児童ポルノ法', vmKind: '専門用語・固有名詞', txKind: '', heard: true },
  { src: '講義', said: '匿名加工情報', vm: '匿名加工情報', tx: '匿名化行情報', vmKind: '', txKind: '専門用語・固有名詞', heard: true },
  { src: '講義', said: '精緻化', vm: '地化', tx: '正規化', vmKind: 'その他の置き換え', txKind: 'その他の置き換え', heard: true },
  { src: '説明会', said: '1700万円', vm: '1700000円', tx: '1700万円', vmKind: '数字・否定の近く（金額が10分の1になる）', txKind: '', heard: true },
  { src: '説明会', said: '1団体当たりの金額', vm: '時間帯あたりの金額', tx: '1団体あたりの金額', vmKind: '数字・否定の近く（「1団体」が消える）', txKind: '読みが同じ別の字（書き方の違い）', heard: true },
  { src: '説明会', said: '用いず', vm: 'チーズ', tx: '用いず', vmKind: '数字・否定の近く（否定が消える）', txKind: '', heard: true },
  { src: '講義', said: '独立規制機関である個人情報保護委員会', vm: '（文がまとまって抜けた）', tx: '独立規制機関である個人情報保護委員会', vmKind: '抜けだけの箇所（まとまった抜け）', txKind: '', heard: true },
  { src: '会議', said: '子ども大綱', vm: '子ども対抗', tx: '子ども大綱', vmKind: '専門用語・固有名詞（読みが同じで意味が変わる）', txKind: '', heard: true },
  { src: '会議', said: '仮称でございます', vm: '箇所でございます', tx: '科章でございます', vmKind: 'その他の置き換え', txKind: 'その他の置き換え', heard: true },
  { src: '説明会', said: '協定書等を整理', vm: '協定として', tx: '協定書等を指定整理', vmKind: 'その他の置き換え', txKind: '余分だけの箇所', heard: true },
  { src: '講義', said: '自主的な規律', vm: '主的な規律', tx: '知識的な規律', vmKind: '抜けだけの箇所', txKind: 'その他の置き換え', heard: true },
];
const cmpExamples = CMP_EXAMPLES.filter((e) => e.heard);
const cmpExampleTable = cmpExamples.length ? `
      <div class="scroll"><table class="compare"><thead><tr><th scope="col">実際の発言</th><th scope="col">ボイスメモ</th><th scope="col">Texter</th><th scope="col">誤りの種類</th></tr></thead><tbody>
${cmpExamples.map((e) => `        <tr><th scope="row">${e.said}（${e.src}）</th><td>${e.vm}</td><td>${e.tx}</td><td>${[e.vmKind && `ボイスメモ: ${e.vmKind}`, e.txKind && `Texter: ${e.txKind}`].filter(Boolean).join('。')}</td></tr>`).join('\n')}
      </tbody></table></div>` : '';
const vmAll = pct(CMP_TOTAL.vm.main, CMP_TOTAL.ref);
const txAll = pct(CMP_TOTAL.tx.main, CMP_TOTAL.ref);
const vmPer100 = Math.round(CMP_TOTAL.vm.main / CMP_TOTAL.ref * 100);

const voiceMemosCompare = {
  slug: 'iphone-voice-memos-vs-texter-accuracy',
  base: 'research',
  published: '2026-12-21',
  modified: '2026-12-24',
  verified: '2026-12-21',
  metaLabel: '公開日',
  metaDate: '2026-12-21',
  iosOnly: true,
  title: 'iPhoneのボイスメモの文字起こしはどのくらい正確？日本語の会議・説明会・講義で測った結果',
  description: `公開されている日本語の会議・説明会・講義の音声をスピーカーで流し、iPhone 17 Proのボイスメモで5分ずつ録音して、文字起こしの誤りを数えました。3本の合計で、100文字あたり約${vmPer100}文字の誤りです。抜けた箇所、誤りの例、同じ録音をTexterで文字にした結果、測った条件、全部の値（CSV）を載せています。`,
  crumb: 'ボイスメモの文字起こしの正確さの実測',
  group: 'record',
  card: '日本語の会議・説明会・講義の音声をスピーカーで流し、ボイスメモで5分ずつ録音した実測です。誤りの数、抜けた箇所、誤りの例を、Texterと比べています。',
  h1: 'iPhoneのボイスメモの文字起こしは、どのくらい正確か',
  lead: `iPhone 17 Proのボイスメモは、日本語の録音15分で、100文字あたり約${vmPer100}文字を誤りました（${vmAll}）。2026年12月に、公開されている会議・説明会・講義の音声をスピーカーで流し、5分ずつ録音して測った結果です（iOS 27.0）。同じ録音を共有からTexterへ送って文字にすると、誤りの率は${txAll}でした。正解の文は、主にTexterと同じ系統の音声認識の結果を下書きにして、一部を人が聞いて確かめたものです。そのため、Texterの誤りが少なめに出ている可能性があります。`,
  image: '/img/ogp.png',
  store: 'research-voice-memos',
  dataset: {
    name: 'iPhoneのボイスメモとTexterの文字起こしの誤りの率（5分の音声3本）',
    description: `iPhone 17 Pro（iOS 27.0）のボイスメモ ${CMP_SETUP.vmApp}で録音した5分の音声3本を、ボイスメモとTexter ${CMP_SETUP.app}（クラウドで文字起こし）で文字にし、正解と比べた誤りの数と率です。`,
    csv: cmpCsvPath,
    measured: '2026-12-21',
  },
  csv: cmpCsv,
  checkTables: [{ id: 'trials', cols: [0, 1, 2, 3, 4, 7] }, { id: 'breakdown', cols: [0, 1, 11, 12, 13, 14, 15, 16, 17] }],
  sections: [
    { id: 'summary', title: '結論', html: `
      <p>iPhone 17 Proのボイスメモは、3本の合計で、正解${num(CMP_TOTAL.ref)}字に対して${num(CMP_TOTAL.vm.main)}字（${vmAll}）を誤りました。録音によって差があり、会議は${pct(CMP.meeting.vm.main, CMP.meeting.ref)}、説明会は${pct(CMP.briefing.vm.main, CMP.briefing.ref)}、講義は${pct(CMP.lecture.vm.main, CMP.lecture.ref)}です。講義では、文がまとまって抜けた箇所が誤りの大半でした。</p>
      <p>同じ録音をTexterで文字にすると、誤りは${num(CMP_TOTAL.tx.main)}字（${txAll}）で、3本とも、ボイスメモより少なくなりました。</p>
      <p>Texterには、ボイスメモの録音を共有から送り、「クラウドで文字起こし」で文字にしました。この方法は、音声を処理のために外部へ送ります。録音は、公開されている音声をスピーカーで流して、音声ごとに1つ作りました。同じ録音を、両方のアプリで文字にしています。測ったのは1台の端末、1つの部屋、各音声1回です。人が直接話した録音では、結果が変わる可能性があります。どの録音でも同じ差になるとは限りません。正解の文の作り方から、Texterの誤りが少なめに出ている可能性もあります（<a href="#how">測り方</a>）。</p>` },
    { id: 'results', title: '測定の結果', html: `${cmpTable}
      <p class="note">この値は、独立に作った正解による精度の評価ではありません。主にTexterの「クラウドで文字起こし」と同じ系統の認識の結果を下書きにした参照文と比べた値です。参照文の作り方は「測り方」に書いています。</p>
      <p>表の値は、正解の文字数に対する誤りの数の割合です。「えー」「えーと」「あー」「うーん」のようなつなぎの言葉は、両方の本文と正解から除いて数えました。講義のボイスメモの誤りの大半は、文がまとまって本文に入らなかった箇所によるものです。</p>
      <h3>全部の値</h3>
      <p>「読みで比べた誤りの率」は、漢字とかなの書き分けの違いを数えないよう、両方を読みに直して比べた値です。</p>${cmpTrialTable}
      <p>同じ値を<a href="${cmpCsvPath}" download>CSVファイル</a>でも公開しています。</p>
      <h3>誤りの内訳（測定の後に行った分析）</h3>
      <p>どんな誤りが起きたかを、測定と採点の後に分けて数えました。分け方の基準は、数える前に決めて記録しています。抜けは正解にあって本文に無い文字、余分は本文にだけある文字、置き換えは別の字になった文字です。1つながりの誤りを1か所と数え、抜けだけが10字以上続く箇所を「まとまった抜け」としました。</p>${cmpBreakdownTable}
      <p>講義のボイスメモでは、誤り${CMP_BD.lecture.vm.S + CMP_BD.lecture.vm.D + CMP_BD.lecture.vm.I}字のうち${CMP_BD.lecture.vm.D}字が抜けでした。まとまった抜けは${CMP_BD.lecture.vm.longN}か所・${CMP_BD.lecture.vm.longChars}字で、最も長いものは${CMP_BD.lecture.vm.longMax}字です。Texterには、まとまった抜けはありませんでした。</p>
      <p>誤りの箇所を、次の順で1つの種類に分けました。抜けだけの箇所、余分だけの箇所、数字か否定の前後2字以内にある誤り、専門用語・固有名詞に重なる誤り、前後を含めて読みが同じになる誤り、その他の置き換えです。「専門用語・固有名詞」は、正解の文から形態素解析で機械的に取った語（固有名詞と、名詞が2つ以上続く4字以上の語）に重なる誤りです。一般的な複合語も入るので、実際の専門用語だけを数えた値ではありません。</p>${cmpCatTable}
      <p>「数字・否定の近く」「読みが同じ別の字」「専門用語・固有名詞」には、両方のアプリとも、「子ども」と「子供」、「丸1」と「マル1」、「当たり」と「あたり」のような書き方の違いが入っています。「数字・否定の近く」のうち、誤った部分そのものに数字か否定の字があったのは、ボイスメモが${CMP_BD_TOTAL.vm.cats[2][0]}か所のうち${CMP_NUM_CORE.vm}か所（うち${CMP_NUM_CORE.vmNotation}か所は「1」と「一」のような書き方の違い）、Texterが${CMP_BD_TOTAL.tx.cats[2][0]}か所のうち${CMP_NUM_CORE.tx}か所でした。Texterの誤り${CMP_BD_TOTAL.tx.runs}か所のうち${CMP_BD_TOTAL.common}か所は、ボイスメモも同じ箇所を誤っていました。</p>${cmpExampleTable ? `
      <h3>誤りの例</h3>
      <p>原音を聞いて、実際の発言を確かめた例だけを載せました。Texterが誤った例も入れています。抜き書きからは読点と空白を除きました。種類は上の表と同じ分け方で、意味が変わるかどうかの説明は、この例にだけ添えています。</p>${cmpExampleTable}
      <p>別の測定では、「匿名加工情報」「仮称」が、単語の登録なしでは誤り、登録ありで正しく出ました。「精緻化」は直りませんでした。結果は<a href="/research/iphone-transcription-dictionary-test/">辞書登録の効果の実測</a>に載せています。</p>` : ''}` },
    { id: 'steps', cta: 'after-steps', title: 'ボイスメモの録音をTexterで文字にする手順', html: `
      <ol class="steps">
        <li><h3>Texterで文字起こしの方法を選ぶ</h3><p>「設定」→「ファイルをインポート」→「ファイルの文字起こし方法」で「クラウドで文字起こし」を選びます。この測定はこの方法で行いました。</p></li>
        <li><h3>ボイスメモで録音を開く</h3><p>録音の「その他」（…）から「共有」を選びます。</p></li>
        <li><h3>共有の一覧から「Texter」を選ぶ</h3><p>録音がTexterに送られ、文字になったノートが一覧に入ります。</p></li>
      </ol>
      <p>ボイスメモの文字起こしを表示・コピーする方法は、<a href="/guides/iphone-voice-memos-vs-texter/">ボイスメモを文字起こしする方法</a>で説明しています。</p>` },
    { id: 'conditions', title: '測った条件', html: `
      <dl class="facts">
        <dt>端末</dt><dd>${CMP_SETUP.device}（iOS ${CMP_SETUP.ios}）</dd>
        <dt>アプリ</dt><dd>ボイスメモ ${CMP_SETUP.vmApp}（設定は変えていない。設定の値は確かめていない）、Texter ${CMP_SETUP.app}（App Storeの配信版）</dd>
        <dt>Texterの設定</dt><dd>「ファイルの文字起こし方法」は「クラウドで文字起こし」、言語は自動検出、「無音を自動削除」はオフ。通信できる状態で測った</dd>
        <dt>録音の仕方</dt><dd>MacBook Proの内蔵スピーカーで音声を再生し、近くの机に置いたiPhoneのボイスメモで録音した。スピーカーとの距離と向きは、3本で変えていない</dd>
        <dt>音声</dt><dd>官公庁が公開している動画の、日本語の音声3本から5分ずつ。前後に1.5秒の余白と3秒の無音を付けて再生した。出典と使った位置は下に書いた</dd>
        <dt>回数</dt><dd>各音声1回</dd>
        <dt>測った日</dt><dd>2026年12月21日</dd>
        <dt>測った人</dt><dd>Texter運営</dd>
      </dl>` },
    { id: 'how', title: '測り方', html: `
      <p>アプリは、自動操作の道具で動かしました。ボイスメモの本文は、録音を止めた後に「文字起こしを表示」を開き、文字が10秒変わらなくなった時点の全文です。Texterは、ノートが処理済みの表示になった後の本文の全文を使いました。</p>
      <p>正解は、2026年12月に、主にTexterの「クラウドで文字起こし」と同じ系統の認識の結果を下書きにして、機械では決められなかった箇所を中心に、人が元の音声を聞いて確かめたものです。測る前に内容を固定し、測った後は直していません。</p>
      <p>採点では、記号と空白を除き、全角と半角をそろえてから、正解の文字と本文の文字を並べ、置き換え・抜け・余分を1字ずつ数えました。音声の前後に付けた1.5秒の余白に当たる文字は、数えていません。</p>
      <p>会議の1回目は、測定の道具がTexterへの受け渡しを途中で止めてしまったため、録音からやり直しました。やり直した回の値を載せています。</p>` },
    { id: 'limits', title: '確かめていないこと', html: `
      <ul>
        <li>iPhone 17 Pro以外の機種と、iOS 27.0以外の版</li>
        <li>同じ音声を何回か録音したときのばらつき</li>
        <li>雑音の多い場所、話者の多い会話、方言</li>
        <li>スピーカーを通さずに人が直接話した録音</li>
        <li>Texterの「この端末を優先」での正確さ</li>
        <li>5分より長い録音</li>
        <li>Texterの「AI文字起こし整形」がオンかオフか（記録できていない）</li>
        <li>無料プランでの動き</li>
      </ul>
      <p>結果は、この1台・この部屋・この3本の5分の値です。アプリの版や、サーバーから配る設定によって、結果が変わる場合があります。「クラウドで文字起こし」は、音声を処理のために外部へ送ります。</p>` },
    { id: 'sources', title: '録音の出典', html: `
      <p>次の動画の音声を使いました。どれも<a href="https://www.digital.go.jp/resources/open_data/public_data_license_v1.0" target="_blank" rel="noopener noreferrer">公共データ利用規約（第1.0版）</a>に基づいて利用しています。Texter運営が、各動画の先頭30分を切り出した音声から、下の位置の5分を使いました。音声と文字起こしの全文は公開していません。</p>
      <ul>
        <li>こども家庭庁「<a href="https://www.youtube.com/watch?v=iOibzrpiMT8" target="_blank" rel="noopener noreferrer">こども家庭審議会（第１回）</a>」（審議会の会議、${CMP_SOURCES[0].window}）</li>
        <li>こども家庭庁「<a href="https://www.youtube.com/watch?v=g_4iQUWcSa0" target="_blank" rel="noopener noreferrer">こども・子育て分野における生成AI利用実証団体の公募説明会</a>」（説明会、${CMP_SOURCES[1].window}）</li>
        <li>個人情報保護委員会「<a href="https://www.youtube.com/watch?v=8i1DH_5xdWo" target="_blank" rel="noopener noreferrer">個人情報保護法の概要_行政機関等向け</a>」（講義、${CMP_SOURCES[2].window}）</li>
      </ul>` },
  ],
  ctaTitle: 'Texterで試す',
  ctaLabel: 'ボイスメモの録音をTexterで文字にする',
  ctaBody: 'Texterは、録音や音声ファイルから文字起こし、要約、やることの抽出までを行うアプリです。この手順はiPhone版のものです。',
};

// Word registration on/off, measured on 2026-12-22. DICT_WORDS and DICT_TOTAL come from the scored transcripts; counts are places where the word was spoken.
const DICT_WORDS = [
  {"kind": "台本", "term": "テキスター", "n": 4, "off": 2, "on": 4, "offSpell": 0, "onSpell": 0, "offBad": "テキスタ・TikiStar", "onBad": ""},
  {"kind": "台本", "term": "佐々木", "n": 4, "off": 4, "on": 4, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "タッチセンサー", "n": 4, "off": 3, "on": 3, "offSpell": 0, "onSpell": 0, "offBad": "えータッチセンサー", "onBad": "えータッチセンサー"},
  {"kind": "台本", "term": "静岡支社", "n": 4, "off": 3, "on": 4, "offSpell": 0, "onSpell": 0, "offBad": "静岡市", "onBad": ""},
  {"kind": "台本", "term": "加藤", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "美容院", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "水戸", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "ミナトリア", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "斎賀", "n": 1, "off": 0, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "サイガ", "onBad": ""},
  {"kind": "台本", "term": "長曽我部", "n": 1, "off": 0, "on": 1, "offSpell": 1, "onSpell": 0, "offBad": "長宗我部", "onBad": ""},
  {"kind": "台本", "term": "ソラノート", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "恵庭", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "校正", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "光学", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "嚥下", "n": 1, "off": 0, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "園芸", "onBad": ""},
  {"kind": "台本", "term": "与信", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "台本", "term": "橋梁点検", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "調査審議", "n": 14, "off": 14, "on": 14, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "所掌事務", "n": 4, "off": 4, "on": 4, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "運営規則", "n": 2, "off": 2, "on": 2, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "他子ども", "n": 3, "off": 3, "on": 3, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "科学技術部会", "n": 2, "off": 2, "on": 2, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "個人情報保護法", "n": 9, "off": 9, "on": 9, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "個人情報等", "n": 3, "off": 3, "on": 3, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "基本原則", "n": 3, "off": 3, "on": 3, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "民間規律", "n": 3, "off": 3, "on": 3, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "民間部門", "n": 3, "off": 3, "on": 3, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "採択団体", "n": 9, "off": 9, "on": 9, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "実証環境", "n": 7, "off": 7, "on": 7, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "実証事業計画書", "n": 5, "off": 5, "on": 5, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "協力事業者", "n": 3, "off": 3, "on": 3, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "会議など", "term": "検証受託事業者", "n": 3, "off": 3, "on": 3, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "前に誤った語", "term": "仮称", "n": 2, "off": 0, "on": 2, "offSpell": 0, "onSpell": 0, "offBad": "科省", "onBad": ""},
  {"kind": "前に誤った語", "term": "匿名加工情報", "n": 1, "off": 0, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "匿名化公情報", "onBad": ""},
  {"kind": "前に誤った語", "term": "精緻化", "n": 1, "off": 0, "on": 0, "offSpell": 0, "onSpell": 0, "offBad": "正規化", "onBad": "正規化"},
  {"kind": "登録していない語", "term": "佐藤", "n": 5, "off": 5, "on": 5, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "登録していない語", "term": "病院", "n": 2, "off": 2, "on": 2, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "登録していない語", "term": "佐賀", "n": 1, "off": 1, "on": 1, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": ""},
  {"kind": "登録していない語", "term": "恵那", "n": 1, "off": 0, "on": 0, "offSpell": 0, "onSpell": 0, "offBad": "恵南", "onBad": "恵南"},
  {"kind": "登録していない語", "term": "構成", "n": 1, "off": 0, "on": 0, "offSpell": 0, "onSpell": 0, "offBad": "校正", "onBad": "校正"},
  {"kind": "登録していない語", "term": "工学", "n": 1, "off": 1, "on": 0, "offSpell": 0, "onSpell": 0, "offBad": "", "onBad": "光学"},
  {"kind": "登録していない語", "term": "予診", "n": 1, "off": 0, "on": 0, "offSpell": 0, "onSpell": 0, "offBad": "与信", "onBad": "与信"},
];
const DICT_TOTAL = {"unsaid": {"script": {"off": ["校正", "与信"], "on": ["校正", "光学", "与信"]}, "natural": {"off": [], "on": []}}, "err": {"script": {"off": [57, 1151], "on": [41, 1151]}, "natural": {"off": [124, 4820], "on": [121, 4820]}}, "rec": [{"name": "台本1（静かな場所・A）", "n": 4, "off": 3, "on": 4, "offErr": 6, "onErr": 5, "chars": 203}, {"name": "台本1（雑音のある場所）", "n": 4, "off": 4, "on": 4, "offErr": 5, "onErr": 5, "chars": 203}, {"name": "台本2", "n": 3, "off": 3, "on": 3, "offErr": 11, "onErr": 11, "chars": 180}, {"name": "台本3", "n": 10, "off": 7, "on": 10, "offErr": 14, "onErr": 9, "chars": 159}, {"name": "台本1（静かな場所・B）", "n": 4, "off": 3, "on": 3, "offErr": 7, "onErr": 7, "chars": 203}, {"name": "台本1（雑音のある場所・Bluetoothのマイク）", "n": 4, "off": 2, "on": 4, "offErr": 14, "onErr": 4, "chars": 203}, {"name": "会議", "n": 26, "off": 24, "on": 26, "offErr": 32, "onErr": 32, "chars": 1629}, {"name": "講義", "n": 24, "off": 22, "on": 23, "offErr": 27, "onErr": 23, "chars": 1453}, {"name": "説明会", "n": 27, "off": 27, "on": 27, "offErr": 65, "onErr": 66, "chars": 1738}]};
const DICT_SETUP = { device: 'iPhone 17 Pro', ios: '27.0', app: '2.11.88' };
const dictKind = (k) => DICT_WORDS.filter((w) => w.kind === k);
const dictSum = (k, f) => dictKind(k).reduce((a, w) => a + w[f], 0);
const dictRate = (k, c) => `${dictSum(k, c)}/${dictSum(k, 'n')}か所（${pct(dictSum(k, c), dictSum(k, 'n'))}）`;
const dictPt = (k) => { const d = (dictSum(k, 'on') - dictSum(k, 'off')) / dictSum(k, 'n') * 100; return Math.abs(d) < 0.05 ? '差なし' : `${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}ポイント`; };
const dictUp = DICT_WORDS.filter((w) => w.kind !== '登録していない語' && w.on > w.off);
const dictDown = DICT_WORDS.filter((w) => w.kind !== '登録していない語' && w.on < w.off);
const dictRegistered = DICT_WORDS.filter((w) => w.kind !== '登録していない語');
const dictSame = dictRegistered.length - dictUp.length - dictDown.length;
const dictFull = dictRegistered.filter((w) => w.off === w.n && w.on === w.n).length;
const dictErr = (g, c) => { const [e, n] = DICT_TOTAL.err[g][c]; return `${pct(e, n)}（${num(e)}/${num(n)}字）`; };
const dictUnsaid = (c) => DICT_TOTAL.unsaid.script[c].length + DICT_TOTAL.unsaid.natural[c].length;
const dictCsvPath = '/research/iphone-transcription-dictionary-test/results.csv';
for (const w of DICT_WORDS) if (/[,<\n]/.test(Object.values(w).join(''))) throw new Error(`research: bad CSV field in ${w.term}`);
const dictResult = (w) => (w.on > w.off ? '改善' : w.on < w.off ? '悪化' : '同じ');
const dictCsv = '\uFEFF' + ['語,区分,話した箇所,登録なしで正しい,登録ありで正しい,結果,登録なしで書き方だけの違い,登録ありで書き方だけの違い,登録なしで正しくなかった文字,登録ありで正しくなかった文字,端末,iOS,アプリの版,測った日']
  .concat(DICT_WORDS.map((w) => [w.term, w.kind, w.n, w.off, w.on, dictResult(w), w.offSpell, w.onSpell, w.offBad, w.onBad, DICT_SETUP.device, DICT_SETUP.ios, DICT_SETUP.app, '2026-12-22'].join(',')))
  .join('\n') + '\n';
const dictTable = (id, head, rows) => `
      <div class="scroll"><table class="compare"${id ? ` id="${id}" style="white-space:nowrap"` : ''}><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>
${rows.map(([h, ...c]) => `        <tr><th scope="row">${h}</th>${c.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('\n')}
      </tbody></table></div>`;
const dictWord = (t) => DICT_WORDS.find((w) => w.term === t);
for (const [k, n] of [['台本', 17], ['会議など', 15], ['前に誤った語', 3]]) if (dictKind(k).length !== n) throw new Error(`research: ${k} is not ${n} words`);
const dictShot = '<figure class="shot"><a href="/assets/research/dictionary/registered-words.webp"><img src="/assets/research/dictionary/registered-words.webp" alt="Texterの単語登録の画面。「テキスター てきすたー」「静岡支社 しずおかししゃ」など、表記と読みを並べた語が一覧に出ている" width="640" height="696" loading="lazy" decoding="async"></a><figcaption>この測定で登録した語の一覧</figcaption></figure>';
const dictSummary = dictTable('', ['', '登録なし', '登録あり', '差'], [
  ['台本の17語', dictRate('台本', 'off'), dictRate('台本', 'on'), dictPt('台本')],
  ['会議などの15語', dictRate('会議など', 'off'), dictRate('会議など', 'on'), dictPt('会議など')],
  ['前に誤った3語', dictRate('前に誤った語', 'off'), dictRate('前に誤った語', 'on'), dictPt('前に誤った語')],
  ['音の近い未登録の語', dictRate('登録していない語', 'off'), dictRate('登録していない語', 'on'), dictPt('登録していない語')],
]);
const dictAll = dictTable('trials', ['語', '区分', '箇所', '登録なし', '登録あり', '結果', '誤り（登録なし）', '誤り（登録あり）'],
  DICT_WORDS.map((w) => [w.term, w.kind, w.n, w.off, w.on, dictResult(w), w.offBad, w.onBad]));
const dictRecTable = dictTable('', ['録音', '登録した語：なし', '登録した語：あり', '文字の誤り：なし', '文字の誤り：あり'],
  DICT_TOTAL.rec.map((r) => [r.name, `${r.off}/${r.n}`, `${r.on}/${r.n}`, `${r.offErr}字（${pct(r.offErr, r.chars)}）`, `${r.onErr}字（${pct(r.onErr, r.chars)}）`]));
const dictPairs = [['加藤', '佐藤', '似ている'], ['美容院', '病院', '似ている'], ['斎賀', '佐賀', '似ている'], ['恵庭', '恵那', '似ている'], ['校正', '構成', '同じ'], ['光学', '工学', '同じ'], ['与信', '予診', '同じ']];

const dictionaryTest = {
  slug: 'iphone-transcription-dictionary-test',
  base: 'research',
  published: '2026-12-22',
  modified: '2026-12-28',
  verified: '2026-12-22',
  metaLabel: '公開日',
  metaDate: '2026-12-22',
  iosOnly: true,
  title: '固有名詞・専門用語の誤変換は辞書登録で減る？Texterの文字起こしをiPhoneで実測',
  description: `固有名詞・専門用語をTexterに登録して、同じ録音の文字起こしを比べました。台本の読み上げで登録した語が正しく出たのは、${dictSum('台本', 'n')}か所中、登録なし${dictSum('台本', 'off')}か所、登録あり${dictSum('台本', 'on')}か所でした。会議などの録音の15語は差がなく、登録していない「工学部」が「光学部」と出た誤りもあります。`,
  crumb: '辞書登録の効果の実測',
  group: 'record',
  card: `社名・人名・専門用語を登録して、同じ録音の文字起こしを比べた実測です。台本の読み上げでは、登録した語が正しく出た箇所が${dictSum('台本', 'n')}か所中${dictSum('台本', 'off')}か所から${dictSum('台本', 'on')}か所になりました。似た音の別の語が誤った例も載せています。`,
  h1: '固有名詞・専門用語の誤変換は辞書登録で減る？Texterで実測',
  lead: `文字起こしアプリTexterのクラウド取り込みで、日本語の録音9本を、単語の登録なしと登録ありで1回ずつ文字にしました。台本の読み上げ6本では、登録した17語の${dictSum('台本', 'n')}か所のうち、正しく出た箇所が${dictSum('台本', 'off')}か所から${dictSum('台本', 'on')}か所に増えています。これは登録した語だけの値で、文章全体の正確さではありません。2026年12月に、iPhone 17 Proの有料プランで測りました。`,
  image: '/img/ogp.png',
  store: 'research-dictionary',
  dataset: {
    name: 'iPhoneの文字起こしで単語を登録した場合と登録しない場合の、語ごとの正答数',
    description: `iPhone 17 Pro（iOS ${DICT_SETUP.ios}）のTexter ${DICT_SETUP.app}（クラウドで文字起こし）で、日本語の録音9本を、単語の登録なしと登録ありで1回ずつ文字にし、語が正しく出た箇所を数えた値です。`,
    csv: dictCsvPath,
    measured: '2026-12-22',
  },
  csv: dictCsv,
  checkTables: [{ id: 'trials', cols: [0, 1, 2, 3, 4, 5, 8, 9] }],
  sections: [
    { id: 'summary', title: '結論', html: `
      <p>この測定では、登録しないと誤る固有名詞と専門用語の多くが、登録ありでは正しく出ました。一方、登録していない「工学部」が、登録ありでは「光学部」と出ています。登録した語のうち、登録しなくても正しく出ていた語には、差がありませんでした。</p>${dictSummary}
      <p>数えたのは、登録した表記のとおりに出た箇所です。文章全体の正確さではありません。会議などの${dictKind('会議など').length}語は、Texterが正しく書ける語に偏っています。前に誤った3語は、反対に誤りやすい語だけを選びました。各条件1回の測定なので、差のすべてが登録の効果とは限りません。</p>` },
    { id: 'results', title: '良くなった語、直らなかった語、新しく誤った語', html: `
      <h3>登録して良くなった語</h3>${dictTable('', ['実際の発言', '登録なし', '登録あり'], [
        ['嚥下の検査', '園芸の検査', '嚥下の検査'],
        ['斎賀さん', 'サイガさん', '斎賀さん'],
        ['長曽我部さん', '長宗我部さん', '長曽我部さん'],
        ['テキスターというアプリ（4回中2回）', 'テキスタ、TikiStar', 'テキスター'],
        ['静岡支社の視察（4回中1回）', '静岡市の視察', '静岡支社の視察'],
        ['仮称でございます（2回中2回）', '科省でございます', '仮称でございます'],
        ['匿名加工情報', '匿名化公情報', '匿名加工情報'],
      ])}
      <p>「サイガ」と「長宗我部」は読みが合っていて、書き方だけが違います。</p>
      <h3>登録しても直らなかった語</h3>
      <p>「精緻化」は、登録しても「正規化」のままでした。</p>
      <h3>登録ありで新しく誤った語</h3>${dictTable('', ['実際の発言', '登録した語', '登録なし', '登録あり'], [
        ['工学部の出身', '光学', '工学部の出身', '光学部の出身'],
        ['諸情報', '所掌事務', '諸情報', '所掌情報'],
      ])}
      <p>どちらも登録していない語で、登録した語と音が似ています。「諸情報」は、数えた語とは別に見つけた例です。1回ずつの比較なので、登録が原因とは言い切れません。</p>` },
    { id: 'choose', title: 'どんな単語を登録するとよいか', html: `
      <p>一度文字起こしをして、実際に間違った語から登録してください。会議・説明会・講義では、登録しなくても正しく出る語を登録しても、差がありませんでした。</p>
      <p>候補になるのは、社名、製品名、人名、部署名、業界の用語です。同じ読みで漢字が何通りもある名前も向いています。</p>
      <p>読みが同じ語や似た語を、同じ会議で両方使うときは注意してください。この測定では、「光学」を登録した回で、「工学部」が「光学部」と出ました。</p>` },
    { id: 'steps', cta: 'after-steps', title: 'Texterで単語を登録する手順', html: `
      <p>単語登録と、クラウドでのファイルの取り込みは、無料でも使えます。このページの値は有料プランで測ったもので、無料での正しさは測っていません。</p>
      <ol class="steps">
        <li><h3>単語登録の画面を開く</h3><p>「設定」→「音声入力と文字起こし」→「単語登録（専門用語など）」の順に開きます。</p></li>
        <li><h3>表記と読みを入力する</h3><p>「追加」を押し、表記と読みをスペースで区切って入力します（例：嚥下 えんげ）。バージョン2.11.89からは、日本語のキーボードの全角のスペースでも登録できます。それより前のバージョンでは、英字のキーボードに切り替えて、半角のスペースを入れてください。</p></li>
        <li><h3>「追加」を押す</h3><p>一覧に単語が出れば登録できています。表記と読みを合わせて、1件100文字までです。</p>${dictShot}</li>
        <li><h3>録音を文字にして確かめる</h3><p>「設定」→「ファイルをインポート」→「ファイルの文字起こし方法」で「クラウドで文字起こし」を選び、音声ファイルを取り込みます。登録の前に文字にした録音と同じファイルをもう一度取り込むと、違いを比べられます。このページの結果は、この方法だけの値です。音声は、処理のために外部へ送られます。</p></li>
      </ol>
      <p>登録しただけでは、前に作ったノートの文字は変わりません。</p>` },
    { id: 'questions', title: '辞書登録のよくある疑問', html: `
      <h3>登録すれば、必ずその表記になりますか</h3>
      <p>必ずではありません。この測定では「精緻化」が、登録しても「正規化」になりました。大事な名前や用語は、文字起こしの後に音声を聞いて確かめてください。</p>
      <h3>似た音の単語まで変わりませんか</h3>
      <p>変わる場合があります。読みが同じ語や似た語で、登録していない語が正しく出た箇所は、登録なしで${dictSum('登録していない語', 'n')}か所中${dictSum('登録していない語', 'off')}か所、登録ありで${dictSum('登録していない語', 'on')}か所でした。</p>
      <h3>辞書登録と、後からの置換は何が違いますか</h3>
      <p>この測定で使った「クラウドで文字起こし」の取り込みでは、登録した語が、これから文字にする録音に使われます。置換は、文字になった後の本文を書き換えます。何度も出る間違いは登録し、1つのノートだけの間違いは本文を直してください。AIに直させる方法は、<a href="/research/ai-transcription-correction-accuracy/">AIによる誤変換の修正の実測</a>で確かめています。</p>
      <h3>登録は多いほどよいですか</h3>
      <p>この測定では、語の数を変えた比較をしていません。使わない語が似た音の語に影響する可能性もあるので、間違いが出た語から登録してください。</p>` },
    { id: 'conditions', title: '測った条件', html: `
      <dl class="facts">
        <dt>端末</dt><dd>${DICT_SETUP.device}（iOS ${DICT_SETUP.ios}）</dd>
        <dt>アプリ</dt><dd>Texter ${DICT_SETUP.app}（App Storeの配信版）。有料プランの状態で測った</dd>
        <dt>設定</dt><dd>「ファイルの文字起こし方法」は「クラウドで文字起こし」、言語は自動検出、「無音を自動削除」・話者識別・翻訳はオフ。両方の条件で同じ。「AI文字起こし整形」は録音の保存のときに使う機能で、ファイルの取り込みには使われない</dd>
        <dt>録音</dt><dd>日本語の9本。台本の読み上げ6本（各29〜45秒、3種類の台本、話者は1人）と、官公庁が公開している会議・説明会・講義の音声3本（各約5分）</dd>
        <dt>登録した語</dt><dd>${dictRegistered.length}語を一度に登録した。登録なしの条件では、登録を0件にした</dd>
        <dt>回数</dt><dd>録音ごとに、登録なし1回・登録あり1回</dd>
        <dt>測った日</dt><dd>2026年12月22日</dd>
        <dt>測った人</dt><dd>Texter運営</dd>
      </dl>` },
    { id: 'how', title: '測り方', html: `
      <p>同じ音声ファイルを、登録なしと登録ありで取り込みました。アプリは自動操作の道具で動かし、どちらの条件を先に測るかは録音ごとに分けています。登録する語と採点の規則は、測る前に決めて記録しました。</p>
      <p>台本の読み上げの正解は、台本の文です。読み上げた本人が6本を聞き直し、数えた${dictSum('台本', 'n') + dictSum('登録していない語', 'n')}か所がすべて台本の語の発音どおりだと確かめました。この人はTexter運営の者で、結果の一部を先に見ています。4本は同じ台本を別の環境で読んだ録音なので、${dictSum('台本', 'n')}か所は別々の${dictSum('台本', 'n')}語ではありません。</p>
      <p>会議・説明会・講義の正解は、<a href="/research/iphone-voice-memos-vs-texter-accuracy/">ボイスメモとTexterを比べた測定</a>と同じものです。主にTexterの「クラウドで文字起こし」と同じ系統の認識の結果を下書きにして、機械では決められなかった箇所を中心に、人が元の音声を聞いて確かめたものです。「仮称」「匿名加工情報」「精緻化」「諸情報」の5か所は、今回あらためて音声を聞いて確かめています。下書きの作り方から、Texterが正しく書ける語が選ばれやすくなっています。登録した${dictKind('会議など').length}語は、この文から、多く出る複合語などを機械で選びました。</p>
      <p>採点では、語を話した箇所ごとに、その位置に出た文字を見ました。登録した表記のとおりに出たときだけを正しいと数えています。語の前後に余分な文字が付いたときも、誤りに数えます。「タッチセンサー」の1か所は、直前の「えー」が付いて「えータッチセンサー」と出たため、両方の条件で誤りにしました。新しく誤った「諸情報」は、採点の後に両方の本文を見比べて見つけました。</p>
      <p>取り込んだのは24回で、載せたのは18回の結果です。除いた6回は、始める前の試し1回、別の1語が登録されたままだった3回、道具が会議の代わりに別の録音を選んだ2回です。24回すべてに同じ規則を当て、条件がそろった最初の結果を選びました。</p>` },
    { id: 'details', title: '測定の詳しい値', html: `
      <p>登録した${dictRegistered.length}語のうち、良くなった語は${dictUp.length}、変わらなかった語は${dictSame}、悪くなった語は${dictDown.length}です。変わらなかった語のうち${dictFull}語は、登録しなくても全部正しく出ていました。台本で良くなった${dictSum('台本', 'on') - dictSum('台本', 'off')}か所は、${dictKind('台本').filter((w) => w.on > w.off).length}語から出ています。</p>
      <h3>音の近い、登録していない語</h3>
      <p>台本に、登録した語と読みが同じ語や似ている語を入れて、登録せずに読みました。「登録なし」「登録あり」は、正しく出た箇所の数です。</p>${dictTable('', ['登録した語', '話した別の語', '読み', '箇所', '登録なし', '登録あり'], dictPairs.map(([a, b, yomi]) => { const w = dictWord(b); return [a, b, yomi, w.n, w.off, w.on]; }))}
      <p>登録ありで新しく誤ったのは「工学」の1か所です。「恵那」「構成」「予診」は、どちらの条件でも誤りました。言っていないのに登録した語が出た件数は、登録なし${dictUnsaid('off')}件、登録あり${dictUnsaid('on')}件です。「構成」が登録した「校正」と出たような誤りで、この表の誤りと同じ箇所を数えています。</p>
      <h3>全部の語の値</h3>
      <p>区分は、結論の表の行と同じ分け方です。「登録なし」「登録あり」は、正しく出た箇所の数です。スマートフォンでは、表を横に動かすと右の列が見えます。</p>${dictAll}
      <p>同じ値を<a href="${dictCsvPath}" download>CSVファイル</a>でも公開しています。</p>
      <h3>録音ごとの値と、文章全体の誤り</h3>
      <p>文字の誤りの率は、台本の読み上げで登録なし${dictErr('script', 'off')}、登録あり${dictErr('script', 'on')}でした。会議・説明会・講義では登録なし${dictErr('natural', 'off')}、登録あり${dictErr('natural', 'on')}で、ほとんど変わりません。書き方の違いと「えー」などのつなぎの言葉も、誤りに数えた値です。「登録した語」の列には、前の測定で間違えた3語も入っています。スマートフォンでは、表を横に動かすと右の列が見えます。</p>${dictRecTable}` },
    { id: 'limits', title: '確かめていないこと', html: `
      <ul>
        <li>同じ条件で何度も測ったときのばらつき。登録の効果と偶然の揺れは、1か所ずつでは分けられない。準備で別の1語だけを登録して測った回では、「静岡支社」が正しく出なかった録音がほかに1本あった。誤って2回取り込んだ録音では、登録なし・ありとも、語の結果は1回目と同じだった</li>
        <li>台本の発音の、読み上げた本人以外による確認</li>
        <li>ほかの機種、ほかのiOS、ほかのアプリの版</li>
        <li>「この端末を優先」での取り込みと、録音しながらの文字起こしでの効果</li>
        <li>無料プランで測ったときの正しさ、日本語以外の言語</li>
        <li>登録する語の数を変えたときの違い</li>
        <li>ほかの話者による台本の読み上げ、方言</li>
      </ul>
      <p>アプリの版や、サーバーから配る設定によって、結果が変わる場合があります。</p>` },
    { id: 'sources', title: '録音の出典', html: `
      <p>会議・説明会・講義には、次の動画の音声を使いました。どれも<a href="https://www.digital.go.jp/resources/open_data/public_data_license_v1.0" target="_blank" rel="noopener noreferrer">公共データ利用規約（第1.0版）</a>に基づいて利用しています。Texter運営が、各動画から5分を切り出しました。音声と文字起こしの全文は公開していません。</p>
      <ul>
        <li>こども家庭庁「<a href="https://www.youtube.com/watch?v=iOibzrpiMT8" target="_blank" rel="noopener noreferrer">こども家庭審議会（第１回）</a>」（会議）</li>
        <li>こども家庭庁「<a href="https://www.youtube.com/watch?v=g_4iQUWcSa0" target="_blank" rel="noopener noreferrer">こども・子育て分野における生成AI利用実証団体の公募説明会</a>」（説明会）</li>
        <li>個人情報保護委員会「<a href="https://www.youtube.com/watch?v=8i1DH_5xdWo" target="_blank" rel="noopener noreferrer">個人情報保護法の概要_行政機関等向け</a>」（講義）</li>
      </ul>
      <p>台本の読み上げは、Texter運営が作った架空の文章です。</p>` },
  ],
  ctaTitle: 'Texterで試す',
  ctaLabel: 'Texterで単語を登録して試す',
  ctaBody: 'Texterは、録音や音声ファイルから文字起こし、要約、やることの抽出までを行うアプリです。手元の録音を1本文字にして、間違った社名や用語を登録してください。この手順はiPhone版のものです。',
};

// AI correction of transcripts. Every changed place was judged by a person who listened to the audio. FIX_VIDEOS come from 28 public videos; FIX_TALKS from four 30-minute recordings.
const FIX_TALKS = [
  {"name": "会議", "min": 30, "n": 17, "ok": 14, "bad": 3, "other": 0, "ref": null, "before": null, "after": null},
  {"name": "講義", "min": 30, "n": 47, "ok": 46, "bad": 1, "other": 0, "ref": null, "before": null, "after": null},
  {"name": "記者会見", "min": 30, "n": 51, "ok": 48, "bad": 2, "other": 1, "ref": null, "before": null, "after": null},
  {"name": "会話", "min": 30, "n": 18, "ok": 14, "bad": 1, "other": 3, "ref": null, "before": null, "after": null},
];
const FIX_VIDEOS = [
  {"name": "動画01", "min": 3.2, "n": 5, "ok": 5, "bad": 0, "other": 0, "ref": 1029, "before": 35, "after": 30},
  {"name": "動画02", "min": 4.6, "n": 9, "ok": 9, "bad": 0, "other": 0, "ref": 1392, "before": 289, "after": 278},
  {"name": "動画03", "min": 4.1, "n": 15, "ok": 14, "bad": 0, "other": 1, "ref": 1293, "before": 282, "after": 265},
  {"name": "動画04", "min": 3.1, "n": 4, "ok": 3, "bad": 0, "other": 1, "ref": 980, "before": 120, "after": 118},
  {"name": "動画05", "min": 3.3, "n": 6, "ok": 6, "bad": 0, "other": 0, "ref": 1025, "before": 219, "after": 211},
  {"name": "動画06", "min": 3.5, "n": 7, "ok": 7, "bad": 0, "other": 0, "ref": 1083, "before": 162, "after": 147},
  {"name": "動画07", "min": 3.8, "n": 18, "ok": 18, "bad": 0, "other": 0, "ref": 864, "before": 65, "after": 42},
  {"name": "動画08", "min": 3.1, "n": 0, "ok": 0, "bad": 0, "other": 0, "ref": 763, "before": 88, "after": 88},
  {"name": "動画09", "min": 4.7, "n": 4, "ok": 4, "bad": 0, "other": 0, "ref": 2084, "before": 128, "after": 131},
  {"name": "動画10", "min": 3.0, "n": 0, "ok": 0, "bad": 0, "other": 0, "ref": 595, "before": 466, "after": 466},
  {"name": "動画11", "min": 3.6, "n": 6, "ok": 6, "bad": 0, "other": 0, "ref": 966, "before": 597, "after": 599},
  {"name": "動画12", "min": 4.9, "n": 4, "ok": 4, "bad": 0, "other": 0, "ref": 1377, "before": 291, "after": 283},
  {"name": "動画13", "min": 4.6, "n": 9, "ok": 8, "bad": 0, "other": 1, "ref": 1728, "before": 226, "after": 222},
  {"name": "動画14", "min": 4.7, "n": 1, "ok": 1, "bad": 0, "other": 0, "ref": 1833, "before": 189, "after": 192},
  {"name": "動画15", "min": 3.4, "n": 10, "ok": 10, "bad": 0, "other": 0, "ref": 751, "before": 257, "after": 257},
  {"name": "動画16", "min": 4.4, "n": 10, "ok": 9, "bad": 1, "other": 0, "ref": 1390, "before": 96, "after": 81},
  {"name": "動画17", "min": 4.1, "n": 2, "ok": 2, "bad": 0, "other": 0, "ref": 1246, "before": 80, "after": 77},
  {"name": "動画18", "min": 3.5, "n": 16, "ok": 16, "bad": 0, "other": 0, "ref": 822, "before": 122, "after": 94},
  {"name": "動画19", "min": 3.3, "n": 2, "ok": 2, "bad": 0, "other": 0, "ref": 1202, "before": 99, "after": 96},
  {"name": "動画20", "min": 4.2, "n": 7, "ok": 7, "bad": 0, "other": 0, "ref": 1432, "before": 277, "after": 277},
  {"name": "動画21", "min": 3.3, "n": 5, "ok": 5, "bad": 0, "other": 0, "ref": 858, "before": 554, "after": 550},
  {"name": "動画22", "min": 3.9, "n": 10, "ok": 9, "bad": 0, "other": 1, "ref": 940, "before": 58, "after": 46},
  {"name": "動画23", "min": 4.0, "n": 0, "ok": 0, "bad": 0, "other": 0, "ref": 1454, "before": 149, "after": 149},
  {"name": "動画24", "min": 3.2, "n": 3, "ok": 3, "bad": 0, "other": 0, "ref": 636, "before": 156, "after": 153},
  {"name": "動画25", "min": 3.7, "n": 6, "ok": 6, "bad": 0, "other": 0, "ref": 1236, "before": 269, "after": 253},
  {"name": "動画26", "min": 4.2, "n": 14, "ok": 14, "bad": 0, "other": 0, "ref": 1003, "before": 507, "after": 494},
  {"name": "動画27", "min": 4.9, "n": 10, "ok": 10, "bad": 0, "other": 0, "ref": 1232, "before": 112, "after": 100},
  {"name": "動画28", "min": 4.9, "n": 4, "ok": 4, "bad": 0, "other": 0, "ref": 1719, "before": 147, "after": 151},
];
const FIX_WINDOW = {"ref": 6651, "before": 1229, "after": 1189};
const FIX_KINDS = [["別の文字への置き換わり", 2602, 2440], ["言葉の抜け", 1871, 1836], ["余分な文字", 1567, 1574]];
const FIX_SAME = [90, 66];
const FIX_BROKE = { n: 3, bad: 2 };
const FIX_SOURCES = [["LT VLOG", "【長期滞在】家族みんなでドイツに行きます！", "Sm7VqwVfN1g"], ["松代テレビ局", "#しゃべくり松代　#721　楽しき我が落語人生　#松代テレビ局", "I0JcLZHRVyE"], ["TurtleFitness", "【お腹痩せ】腹筋はあぐら足でバンザイすると下腹に３倍効く｜タートルフィットネス", "wg5SAQhKaz0"], ["瀧澤克成", "【Santa Claus Is Coming To Town:バンドアレンジ】3/5 ドラム解説編", "AFb_FbSLos0"], ["TurtleFitness", "ダイエットで50分歩くより【たった1分】で痩せるやじろべえ！", "my0hV1ILH6w"], ["Bob Kerns", "Zabob Retirement: 09—応用編", "KVrM_u2yoUs"], ["ネットビジネス・アナリスト横田秀珠", "Instagramカルーセル投稿が複数キャプション対応 使い方と裏技", "mRFxz5D3LGs"], ["ネットビジネス・アナリスト横田秀珠", "講演2026年度｢SNS活用の行政広報｣国土交通省北陸地方整備局", "66oci-vBpRo"]];
const fixTalk = (n) => FIX_TALKS.find((r) => r.name === n);
const fixSum = (rows, f) => rows.reduce((a, r) => a + r[f], 0);
const fixAll = [...FIX_TALKS, ...FIX_VIDEOS];
for (const r of fixAll) if (r.ok + r.bad + r.other !== r.n || /[,<\n]/.test(r.name)) throw new Error(`research: bad correction row ${r.name}`);
const FIX = { n: fixSum(fixAll, 'n'), ok: fixSum(fixAll, 'ok'), bad: fixSum(fixAll, 'bad'), other: fixSum(fixAll, 'other') };
const FIX_SETS = [fixAll, FIX_TALKS, FIX_VIDEOS];
const fixLess = (b, a) => `${((1 - a / b) * 100).toFixed(1)}%減`;
const vBefore = fixSum(FIX_VIDEOS, 'before'), vAfter = fixSum(FIX_VIDEOS, 'after'), vRef = fixSum(FIX_VIDEOS, 'ref');
if (FIX_KINDS.reduce((a, k) => a + k[1], 0) !== vBefore || FIX_KINDS.reduce((a, k) => a + k[2], 0) !== vAfter) throw new Error('research: correction kinds do not add up');
const fixCsvPath = '/research/ai-transcription-correction-accuracy/results.csv';
const fixCell = (v) => (v === null ? '—' : v);
const fixRow = (r) => [r.name, r.min, r.n, r.ok, r.bad, r.other, fixCell(r.ref), fixCell(r.before), fixCell(r.after)];
const fixHead = ['録音', '長さ（分）', '修正した箇所', '正しい', '意味が変わる誤り', 'そのほかの誤り', '正解の字数', '修正前の違い（字）', '修正後の違い（字）'];
const fixCsv = '\uFEFF' + [fixHead, ...fixAll.map(fixRow)].map((r) => r.join(',')).join('\n') + '\n';
const fixKey = (t) => `<span style="display:inline-block;min-width:5em">${t}</span>`;
const fixCount = (rows, f) => `${fixSum(rows, f)}か所（${pct(fixSum(rows, f), fixSum(rows, 'n'))}）`;

const aiCorrection = {
  slug: 'ai-transcription-correction-accuracy',
  base: 'research',
  published: '2026-12-28',
  modified: '2026-12-28',
  verified: '2026-12-28',
  metaLabel: '公開日',
  metaDate: '2026-12-28',
  iosOnly: true,
  title: 'AIで文字起こしの誤変換は直せる？修正した320か所を人が聞いて確かめた実測',
  description: `文字起こしの誤変換をAIに直させ、修正した${FIX.n}か所を人が元の音声で確かめました。正しい修正は${FIX.ok}か所（${pct(FIX.ok, FIX.n)}）、意味が変わる誤りは${FIX.bad}か所です。一方、文章全体の間違いは約3%しか減りませんでした。直せる間違いと直せない間違い、使うときの注意をまとめます。`,
  crumb: 'AIによる誤変換の修正の実測',
  group: 'record',
  card: `文字起こしの誤変換をAIに直させて、修正した${FIX.n}か所を人が聞いて確かめた実測です。${pct(FIX.ok, FIX.n)}は正しい修正でしたが、文章全体の間違いは約3%しか減りませんでした。意味が変わった例も載せています。`,
  h1: 'AIで文字起こしの誤変換は直せる？320か所を人が確かめた実測',
  lead: `日本語の録音32本（約3時間49分）の文字起こしをAIに直させ、修正した${FIX.n}か所すべてを人が元の音声で確かめました。正しい修正は${FIX.ok}か所（${pct(FIX.ok, FIX.n)}）です。ただし、文章全体の間違いは約3%しか減っていません。AIは見つけた誤変換をおおむね正しく直しますが、多くの間違いは残ります。`,
  image: '/img/ogp.png',
  store: 'research-ai-correction',
  dataset: {
    name: '文字起こしの誤変換をAIに修正させたときの、録音ごとの正誤の件数',
    description: `日本語の録音32本の文字起こしをAIに修正させ、修正した${FIX.n}か所を人が音声で確かめた件数です。公開動画28本は、字幕と比べた修正前後の違いの字数も載せています。`,
    csv: fixCsvPath,
    measured: '2026-12',
  },
  csv: fixCsv,
  checkTables: [{ id: 'trials', cols: [0, 1, 2, 3, 4, 5, 6, 7, 8] }],
  sections: [
    { id: 'summary', title: '結論', html: `${dictTable('', ['', '合計', '長い録音', '公開動画'], [
      [fixKey('修正した箇所'), ...FIX_SETS.map((r) => `${fixSum(r, 'n')}か所`)],
      [fixKey('正しい修正'), ...FIX_SETS.map((r) => fixCount(r, 'ok'))],
      [fixKey('意味が変わる誤り'), ...FIX_SETS.map((r) => fixCount(r, 'bad'))],
      [fixKey('そのほかの誤り'), ...FIX_SETS.map((r) => fixCount(r, 'other'))],
      [fixKey('文章全体の間違い'), '—', fixLess(FIX_WINDOW.before, FIX_WINDOW.after), fixLess(vBefore, vAfter)],
    ])}
      <p>長い録音には、会議・講義・記者会見・会話を30分ずつ使いました。公開動画は合わせて約109分です。</p>
      <p>「正しい修正」の割合は、AIが直した箇所だけの値です。直さずに残した間違いは入っていません。「文章全体の間違い」は、正解の文と違う文字の数で比べました。長い録音は${num(FIX_WINDOW.before)}字から${num(FIX_WINDOW.after)}字、公開動画は${num(vBefore)}字から${num(vAfter)}字に減っています。長い録音で数えたのは、人が正解を作った20分だけです。</p>
      <p>意味が変わる誤りは、長い録音では約17分に1か所、公開動画では約109分に1か所でした。処理が途中で止まり、修正されなかった部分も含めた値です。会議では${fixTalk('会議').n}か所の修正のうち${fixTalk('会議').bad}か所あり、録音によって差があります。</p>
      <p>効果は、元の音声認識によっても変わります。同じ32本を別の音声認識で文字にすると、文章全体の間違いの減り方は、長い録音で0%、公開動画で1.5%でした。</p>
      <p>これは、端末内の音声認識が出した文字を、AIに直させた実験の結果です。Texterの「自動整形」も同じ手順で直しますが、配信中のアプリで測った値ではありません。違いは<a href="#texter">Texterの「自動整形」</a>の節にまとめました。</p>` },
    { id: 'good', title: 'AIが直せた誤変換', html: `
      <p>公開動画では、読みが同じで漢字や表記だけが違う39か所をAIが直し、39か所とも正しい修正でした。ただし、直されずに残った誤変換もあります。残った例は、表の下に載せました。</p>
      <h3>読みが同じ言葉（同音異義語など）</h3>${dictTable('', ['認識した文字', 'AIの修正', '話していた内容'], [
        ['選択', '洗濯', '旅先で服を洗う話'],
        ['自動', '児童', '子どもの施設を訪ねる話'],
        ['仕会', '司会', '祭りの進行の話'],
        ['聞いた', '効いた', '腹筋の運動の話'],
      ])}
      <h3>音が似ている言葉</h3>${dictTable('', ['認識した文字', 'AIの修正', '話していた内容'], [
        ['学部', '楽譜', 'ドラムの演奏の解説'],
        ['メトロドーム', 'メトロノーム', 'ドラムの練習の話'],
        ['入国した', '入力した', '資金計画を計算する道具の説明'],
        ['復帰', '腹筋', '腹筋の運動の話'],
      ])}
      <h3>直されずに残った同音異義語</h3>${dictTable('', ['認識した文字', '正しい語', '話していた内容'], [
        ['試算', '資産', '資金計画を計算する道具の説明'],
        ['昨日的に', '機能的に', 'SNSの新しい機能の説明'],
        ['公演', '講演', '講演に呼ばれてきた話'],
      ])}
      <p>公開動画の字幕と比べて、読みが同じで漢字などが違う箇所を機械で数えました。修正の前は${FIX_SAME[0]}か所、後は${FIX_SAME[1]}か所です。「一人一人」と「一人ひとり」のような書き方の違いや、字幕のほうの誤りも入っているので、本当の誤変換はこれより少なくなります。この表と数は、字幕と前後の文から判断しました。音声では確かめていません。</p>` },
    { id: 'bad', title: 'AIの修正で誤った例', html: `
      <p>誤りは合わせて${FIX.bad + FIX.other}か所でした。このうち${FIX_BROKE.n}か所は、正しく文字になっていた言葉を、AIが別の言葉に変えたものです。${FIX_BROKE.n}か所のうち${FIX_BROKE.bad}か所では、意味も変わりました。残りの${FIX.bad + FIX.other - FIX_BROKE.n}か所は、もともと間違っていた文字を、別の間違いに変えています。</p>${dictTable('', ['認識した文字', 'AIの修正', '実際の音声'], [
        ['高宿', '先週', '「先週」とは言っていない'],
        ['波', '皮', '打面（ドラムの叩く面）'],
        ['ジロ', 'ヤジロール', 'やじろべえ'],
      ])}
      <p>「高宿」が「先週」になった例は、意味が変わる誤りに数えました。読んで自然な文になるので、文字だけを見ても間違いに気づきにくくなります。残りの2つは、意味がほぼ通じるため「そのほかの誤り」に入れています。</p>` },
    { id: 'why', title: '文章全体では約3%しか減らない理由', html: `
      <p>AIが直さなかった間違いが、多く残ったためです。いちばん減ったのは別の文字への置き換わりですが、それでも6.2%減でした。</p>${dictTable('', ['間違いの種類（公開動画28本）', '修正前', '修正後', '変化'], FIX_KINDS.map(([k, b, a]) => [k, `${num(b)}字`, `${num(a)}字`, a < b ? fixLess(b, a) : `${((a / b - 1) * 100).toFixed(1)}%増`]))}
      <p>抜けた言葉と余分な文字は、ほとんど変わりませんでした。AIに渡したのは文字だけで、音声は渡していません。音声認識が落とした言葉は、文字の中に手がかりがほとんど無いため、多くは戻せません。</p>
      <p>正解にした字幕は、読みやすく整えてあることがあります。「えー」などのつなぎの言葉や、漢字とかなの書き方の違いも、間違いに数えました。このため、実際の聞き間違いより多めに出ています。公開動画では、修正前の違いが正解の字数の${pct(vBefore, vRef)}でした。字幕との違いが特に大きい4本を除くと、減り方は4.5%です。録音の組み合わせを変えて1万回計算すると、減り方の95%は1.7〜5.3%の間に入りました。</p>` },
    { id: 'versus', title: '辞書登録とAIの修正の違い', html: `${dictTable('', ['', '辞書登録（単語登録）', 'AIによる修正'], [
      [fixKey('使うとき'), '文字起こしの前', '文字起こしの後'],
      [fixKey('向いている言葉'), '社名、人名、製品名、社内の用語', '一般的な言葉の誤変換のうち、前後の文から分かるもの'],
      [fixKey('準備'), '言葉と読みを自分で登録する', '登録は要らない'],
      [fixKey('気をつけること'), '登録した語と音が似た、別の語に影響する場合がある', '推測で別の言葉に変わる場合がある'],
    ])}
      <p>社内だけで使う名前は、AIが正しい表記を知りません。先に登録するほうが向いています。<a href="/research/iphone-transcription-dictionary-test/">辞書登録の効果の実測</a>では、台本の読み上げで、登録した語が正しく出た箇所が29か所中22か所から28か所に増えました。効果を確かめたのは、「クラウドで文字起こし」でファイルを取り込んだ場合だけです。この記事とは録音も数え方も違うので、数字どうしは比べられません。</p>` },
    { id: 'steps', cta: 'after-steps', title: '文字起こしをAIに直させるときの手順', html: `
      <ol class="steps">
        <li><h3>社名や人名を先に登録する</h3><p>Texterでは、「設定」→「音声入力と文字起こし」→「単語登録（専門用語など）」で登録できます。表記と読みは、スペースで区切ってください。登録した語は、「クラウドで文字起こし」の取り込みで使われます。「この端末を優先」の取り込みでは、登録しただけでは認識に使われません。</p></li>
        <li><h3>書き直しではなく、直す箇所の一覧を頼む</h3><p>この実測でも、全文を書き直させず、直す箇所だけを出させました。たとえば次のように頼みます。</p><p>「次の文字起こしから、誤変換と思われる箇所だけを、元の文字・修正案・理由の表にしてください。確信が持てない箇所は、直さずに『要確認』と書いてください。文章の書き直しと要約はしないでください。」</p><p>この文面は、実測で使った指示と同じものではありません。効果も測っていません。</p></li>
        <li><h3>大事な箇所は音声で確かめる</h3><p>数字、日付、名前、「する・しない」、決まったことは、元の音声を聞いてから直してください。文として自然でも、正しいとは限りません。</p></li>
        <li><h3>元の文字起こしを残す</h3><p>後から見比べられるように、直す前の文も保存しておきます。</p></li>
      </ol>
      <p>文字起こしをAIのサービスに渡すと、その内容が外部に送られます。社外に出せない会議は、先に会社の決まりを確認してください。</p>` },
    { id: 'texter', title: 'Texterの「自動整形」', html: `
      <p>Texterのバージョン2.11.89から、取り込んだファイルの誤変換をAIが直す「自動整形」を使えます。聞き違えた言葉を直す機能で、句読点や言い回しは対象にしていません。正しい言葉を誤って変える場合もあります。無料でも使えます。</p>
      <h3>使える条件</h3>
      <ul>
        <li>iOS 26以降の対応する機種で、日本語の録音を取り込むとき</li>
        <li>「設定」→「ファイルをインポート」→「ファイルの文字起こし方法」で「この端末を優先」を選び、端末内で文字にできたとき</li>
        <li>文字起こしの言語が日本語か自動のとき。自動でも、端末の言語に日本語が無いと使えない場合がある</li>
        <li>同じ画面の「自動整形」がオンのとき（初めからオン）</li>
      </ul>
      <p>「クラウドで文字起こし」で文字にしたファイルは、直しません。ノートの画面から文字起こしをやり直したときも同じです。</p>
      <h3>外部に送るもの</h3>
      <p>自動整形では、文字にした文章を外部のAIサービスへ送ります。そのために音声を送ることはありません。ただし、端末内で文字起こしできないときは、音声が自動でクラウドへ送られる場合があります。</p>
      <p>どこを直したかは表示されず、直す前の文字も残りません。元の文字のまま残したいときは、取り込む前に「自動整形」をオフにしてください。</p>
      <p>文字を外部のAIサービスへ送りたくないときは、「自動要約」もオフにします。場所は「設定」→「テキストと表示」→「要約 / 変換」です。自動要約も初めからオンで、取り込みの後に文章を送ります。</p>
      <h3>この実測と同じところ、違うところ</h3>
      <p>AIへの指示と、案を出してからもう一度確かめる手順は、この実測と同じです。主に次の点が違います。</p>
      <ul>
        <li>待つ時間に上限がある。時間内に終わらなかった部分は、元の文字のまま残る</li>
        <li>処理の途中でほかのアプリに切り替えたり、画面をロックしたりすると、残りの部分は直さない</li>
        <li>文字起こしの言語は、初めは自動になっている。公開動画の実測では日本語だけを指定した</li>
        <li>文字起こしの区切りをまたぐ修正は、採らない</li>
        <li>日本語がほとんど無い部分は、AIに送らない</li>
        <li>とても長い文字起こしは直さない。1日に直すノートの数にも上限がある</li>
      </ul>
      <p>このため、アプリで直る数は、この実測より少なくなる場合があります。「使用するモデル」で「追加モデル」を選んだときは、この実測の「別の認識」に近い条件です。長い録音では、文章全体の間違いは減りませんでした（<a href="#excluded">合計に入れていない測定</a>）。</p>
      <h3>録音のときの「AI文字起こし整形」とは別の機能</h3>
      <p>設定の「AI文字起こし整形」は、アプリで録音したときの機能です。録音の完了後に句読点や段落を整え、文脈から分かる誤変換も直そうとします。文章を外部のAIサービスへ送る場合もあります。この項目は、いつも表示されるとは限りません。この機能で誤変換がどれだけ減るかは、測っていません。</p>` },
    { id: 'questions', title: 'よくある疑問', html: `
      <h3>AIで文字起こしの誤字は直せますか</h3>
      <p>一部は直せます。この実測では、AIが直した${FIX.n}か所のうち${FIX.ok}か所が正しい修正でした。ただし、直されないまま残る間違いのほうが多く、文章全体の間違いは約3%の減少でした。</p>
      <h3>AIが直すと、意味が変わりませんか</h3>
      <p>変わる場合があります。${FIX.n}か所のうち${FIX.bad}か所で、意味が変わりました。</p>
      <h3>同音異義語の誤変換を減らすには、どうすればよいですか</h3>
      <p>「クラウドで文字起こし」を使うなら、社名、人名、専門用語を先に辞書へ登録してください。一般的な言葉の同音異義語は、AIに直させると一部を減らせます。ただし、この実測でも直されずに残った語がありました。大事な箇所は、読み返して音声で確かめてください。</p>
      <h3>AIに直させれば、聞き直しは要りませんか</h3>
      <p>要ります。抜けた言葉は戻らず、誤った修正も混ざります。議事録や記事に使う箇所は、音声で確かめてください。</p>` },
    { id: 'how', title: '測った条件と測り方', html: `
      <dl class="facts">
        <dt>録音</dt><dd>日本語の32本。会議・講義・記者会見・会話の4本（各30分）と、再利用が許可された公開動画から3〜5分ずつ切り出した28本。4本のうち記者会見は公開された映像、ほかの3本は許諾を得た非公開の録音なので、内容は載せていない</dd>
        <dt>修正前の文字</dt><dd>端末内で動く音声認識の結果。公開動画はパソコン、4本の録音はスマートフォンで文字にした</dd>
        <dt>AI</dt><dd>クラウドで動くAI。直す箇所の案を出させ、案をもう一度AIで確かめてから採った</dd>
        <dt>AIに渡したもの</dt><dd>文字だけ。音声は渡していない</dd>
        <dt>回数</dt><dd>公開動画は1回。長い録音は2回測り、2回目の値を載せた</dd>
        <dt>測った時期</dt><dd>2026年12月</dd>
        <dt>確かめた人</dt><dd>Texter運営の1人</dd>
      </dl>
      <p>確かめた人は、修正の前と後の文字を見ながら、その箇所の音声を聞きました。「正しい」「意味が変わる誤り」「意味は変わらない誤り」のどれかに分けています。表では、最後の1つを「そのほかの誤り」と書きました。</p>
      <p>公開動画は、結果を見る前に決めた手順で選びました。最初に選んだ30本のうち2本は、音声が日本語ではなかったので、確かめる前に除いています。記号を足しただけの修正が1か所あり、これは音声を聞かずに除きました。</p>
      <p>文章全体の間違いは、句読点を除いて、正解と違う文字を数えました。公開動画の正解は、投稿者などが付けた字幕です。4本の録音の正解は、機械の文字起こしを下書きにして、各5分、合わせて20分を人が聞いて直しました（${num(FIX_WINDOW.ref)}字）。</p>
      <h3>長い録音を2回測った理由</h3>
      <p>1回目は、会議の多くの部分で処理が途中で止まりました。そこで設定を直して、同じ録音で測り直しています。1回目は117か所を修正し、正しい修正が107か所、意味が変わる誤りが5か所、そのほかの誤りが5か所でした。文章全体の間違いは2.4%減です。2回目に同じ修正が出た箇所では、1回目に確かめた結果を引き継ぎ、新しく出た箇所だけを聞きました。</p>
      <h3>修正できずに残った部分</h3>
      <p>2回目でも、会議のおよそ半分と、動画23の全体では、処理が途中で止まりました。その部分は元の文字のままです。「文章全体の間違い」の値は、この部分も入れて計算しました。</p>
      <h3 id="excluded">合計に入れていない測定</h3>${dictTable('', ['', '別の認識・長い録音4本', '別の認識・公開動画28本', '前の段階・別の4本'], [
        [fixKey('修正した箇所'), '60か所', '84か所', '169か所'],
        [fixKey('正しい修正'), '51か所（85.0%）', '80か所（95.2%）', '164か所（97.0%）'],
        [fixKey('意味が変わる誤り'), '5か所（8.3%）', '1か所（1.2%）', '3か所（1.8%）'],
        [fixKey('そのほかの誤り'), '4か所（6.7%）', '3か所（3.6%）', '2か所（1.2%）'],
        [fixKey('文章全体の間違い'), '変化なし', '1.5%減', '4.5%減'],
      ])}
      <p>左の2列は、同じ32本を、端末内で動く別の音声認識で文字にした場合です。元の文字が違うと結果も変わるため、分けて載せました。長い録音の誤りの割合は、合計の値より高くなっています。右の列は、設定を直す前に、別の4本（各30分）で測ったものです。正しい修正には、書き方をそろえただけの1か所を含みます。</p>
      <p>修正案の採り方も、ほかに2つ試しました。案を1つずつ確かめる方法では、長い録音の文章全体の間違いは2.2%減でした。音声とも照らして絞る方法では、公開動画の83か所を修正し、82か所が正しい修正でした。この記事では、直せる数が多かった方法の値を載せています。どの値も、AIの処理が終わるまで待った場合のものです。</p>` },
    { id: 'details', title: '録音ごとの値', html: `
      <p>「違い」は、正解と違う文字の数です。4本の録音は、録音ごとの字数を載せていないので「—」にしました。公開動画では、28本のうち${FIX_VIDEOS.filter((r) => r.after < r.before).length}本で違いが減り、${FIX_VIDEOS.filter((r) => r.after === r.before).length}本で変わらず、${FIX_VIDEOS.filter((r) => r.after > r.before).length}本で増えています。違いがとても多い動画は、字幕と話した内容が大きく違うものを含みます。スマートフォンで右の列を見るには、表を横に動かしてください。</p>${dictTable('trials', fixHead, fixAll.map(fixRow))}
      <p>同じ値を<a href="${fixCsvPath}" download>CSVファイル</a>でも公開しています。</p>` },
    { id: 'limits', title: '確かめていないこと', html: `
      <ul>
        <li>ほかのAIや、ほかの指示で直したときの結果。ChatGPTなどの対話型のサービスで直した結果とも違う場合がある</li>
        <li>配信中のアプリの「自動整形」で直る数。端末や通信の状態でも変わる</li>
        <li>クラウドの音声認識で文字にしたときの修正の効果。もとの間違いが少ないと、結果は変わる</li>
        <li>Texter運営の者以外による、修正の正誤の確認</li>
        <li>まったく同じ条件で何度も直させたときの、修正の数のばらつき</li>
        <li>方言、日本語以外の言語、雑音の大きい録音</li>
      </ul>` },
    { id: 'sources', title: '例に使った動画', html: `
      <p>例は、次の動画の音声を文字にしたものです。どれも、投稿者がクリエイティブ・コモンズの表示ライセンスで公開しています。「先週」の例だけは国会の質疑の動画で、特定の政治的な主張を紹介しないよう、題名を載せていません。音声と文字起こしの全文は公開していません。</p>
      <ul>
${FIX_SOURCES.map(([ch, t, id]) => `        <li>${ch}「<a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener noreferrer">${t}</a>」</li>`).join('\n')}
      </ul>` },
  ],
  ctaTitle: 'Texterで試す',
  ctaLabel: 'Texterで文字起こしを試す',
  ctaBody: 'Texterは、録音や音声ファイルから文字起こし、要約、やることの抽出までを行うアプリです。まず手元の録音を1本文字にして、結果を確かめてください。',
};

module.exports = { research: [offlineTest, voiceMemosCompare, dictionaryTest, aiCorrection] };
