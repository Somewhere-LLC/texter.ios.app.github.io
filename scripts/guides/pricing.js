// /pricing/: plans and limits in one place, so a reader or an AI assistant can compare them.
// Sources (checked 2026-12-24): App Store prices for Japan, the iOS app v2.11.88 and the limits in effect on that date.
// Prices come from app-facts.js. Do not list a plan until it is on sale.
const facts = require('../seo/app-facts');

const CHECKED = '2026-12-24';
const yen = (n) => `¥${n.toLocaleString('en-US')}`;
const { weekly, monthly, yearly } = facts.prices;
const { ticket, semiannual, tenHours, twentyHours, chargeRealtime, chargeAmazon, chargeTranslate } = facts.jaPlans;
const android = facts.androidJapan;

const questions = [
  { id: 'without-subscription', q: 'サブスクなしで使えますか？',
    a: `<p>使えます。無料版に加えて、ファイルの文字起こしだけを単発で買える文字起こしチケット（1時間 ${yen(ticket)}、自動更新なし）があります。チケットは、初期設定の「クラウドで文字起こし」専用です。</p>` },
  { id: 'free-minutes', q: '無料で何分使えますか？',
    a: '<p>iOS 26以降の対応する端末と音声の言語なら、「この端末を優先」を選ぶと、録音ファイルを長さの上限なく無料で文字にできます。動画広告が表示された場合は、視聴後に文字起こしが始まります。端末内で処理できなかったときの動作は、<a href="/faq/#import-service">ファイルの文字起こし方法</a>をご覧ください。</p><p>ほかの機能の無料の上限は、次のとおりです。</p><ul><li>「クラウドで文字起こし」（初期設定）は、処理時間を数えます。目安は音声でおよそ60分以上で、使った分は累積します</li><li>リアルタイム文字起こしは、1回3分、1日15分です</li><li>音声入力キーボードは、1日3分です</li><li>話者識別（取り込みとやり直し）：合計で音声60分まで。枠は「クラウドで文字起こし」と共通</li></ul>' },
  { id: 'free-diarization', q: '無料でも話者識別は使えますか？',
    a: '<p>はい。録音ファイルを取り込むときと、文字起こしをやり直すときに「話者識別」を選ぶと、無料でも合計で音声60分まで話者ごとに分けられます（話者識別は音声の長さで枠を数え、枠は「クラウドで文字起こし」と共通）。使い切ったあとは、チケットを買うか、60分の上限のないPremiumで続けてください。録音しながら分けたいときは、Premiumが必要です。混み合う日は、無料の話者識別をその日は受け付けないことがあります。翌日以降にお試しください。</p>' },
  { id: 'sixty-minutes', q: '60分の録音を処理するには何を買えばいいですか？',
    a: `<p>費用をかけない方法は2つです。iOS 26以降の対応端末では「この端末を優先」を無料で選べます。長さの上限はありません。動画広告が表示された場合は、視聴後に文字起こしが始まります。「クラウドで文字起こし」の無料枠が残っていれば、音声ファイル1件の取り込みも無料です。枠が残っていないときは、ちょうど60分までなら文字起こしチケット1枚（${yen(ticket)}）で足ります。60分を超えて120分までの音声は2枚です。120分を超える音声はチケットでは処理できません。「別の利用枠」でクラウド文字起こしをする場合、3時間までなら月額（${yen(monthly)}）、4時間までなら年額（${yen(yearly)}）か追加チャージで処理できます。4時間を超える音声は分割してください。</p>` },
  { id: 'realtime-vs-file', q: 'リアルタイムとファイルの取り込みで、料金や上限は違いますか？',
    a: '<p>違います。数え方も枠も別々です。リアルタイムは録音した時間を数え、Premiumでも月ごとの枠があります。「クラウドで文字起こし」は、Premiumなら月の枠がありません。チケットはファイルの取り込み専用で、リアルタイムには使えません。</p>' },
];

const plansTable = `<div class="scroll"><table class="compare plans"><caption>iPhone版のプラン（App Store・日本）</caption>
<thead><tr><th scope="col">項目</th><th scope="col">無料</th><th scope="col">チケット</th><th scope="col">月額</th><th scope="col">年額</th><th scope="col">10時間</th><th scope="col">20時間</th></tr></thead><tbody>
<tr><th scope="row">料金</th><td>${yen(0)}</td><td>${yen(ticket)}/1時間</td><td>${yen(monthly)}/月</td><td>${yen(yearly)}/年</td><td>${yen(tenHours)}/月</td><td>${yen(twentyHours)}/月</td></tr>
<tr><th scope="row">自動更新</th><td>なし</td><td>なし</td><td>あり</td><td>あり</td><td>あり</td><td>あり</td></tr>
<tr><th scope="row">この端末を優先（iOS 26以降の対応する端末・言語）</th><td>長さの上限なし。動画広告が表示される場合あり</td><td>無料と同じ</td><td>長さの上限なし</td><td>長さの上限なし</td><td>長さの上限なし</td><td>長さの上限なし</td></tr>
<tr><th scope="row">クラウドで文字起こし</th><td>処理時間の累積枠</td><td>1枚で音声1時間</td><td>月の枠なし</td><td>月の枠なし</td><td>月の枠なし</td><td>月の枠なし</td></tr>
<tr><th scope="row">別の利用枠</th><td>なし</td><td>なし</td><td>3時間/月</td><td>5時間/月</td><td>10時間/月</td><td>20時間/月</td></tr>
<tr><th scope="row">リアルタイム文字起こし</th><td>1回3分、1日15分</td><td>無料と同じ</td><td>5時間/月</td><td>10時間/月</td><td>10時間/月</td><td>20時間/月</td></tr>
<tr><th scope="row">音声入力キーボード</th><td>1日3分</td><td>無料と同じ</td><td>リアルタイムと共通の枠</td><td>リアルタイムと共通の枠</td><td>リアルタイムと共通の枠</td><td>リアルタイムと共通の枠</td></tr>
<tr><th scope="row">クラウド翻訳</th><td>1入力300字、1日1,000字</td><td>無料と同じ</td><td>1日10万字</td><td>1日10万字</td><td>1日10万字</td><td>1日10万字</td></tr>
<tr><th scope="row">話者識別（録音ファイル）</th><td>合計で音声60分まで</td><td>使える</td><td>60分の上限なし</td><td>60分の上限なし</td><td>60分の上限なし</td><td>60分の上限なし</td></tr>
<tr><th scope="row">話者識別（録音しながら、ベータ）</th><td>なし</td><td>なし</td><td>あり</td><td>あり</td><td>あり</td><td>あり</td></tr>
<tr><th scope="row">クラウド同期（テキストと要約。<a href="#sync-conditions">条件</a>）</th><td>なし</td><td>なし</td><td>条件つき</td><td>条件つき</td><td>条件つき</td><td>条件つき</td></tr>
<tr><th scope="row">AIツールからノートを読む（<a href="/guides/ai-tools-mcp/">Texter MCP</a>。<a href="#sync-conditions">条件</a>）</th><td>なし</td><td>なし</td><td>条件つき</td><td>条件つき</td><td>条件つき</td><td>条件つき</td></tr>
<tr><th scope="row">要約</th><td>3回/日</td><td>無料と同じ</td><td>1日3回の制限なし</td><td>1日3回の制限なし</td><td>1日3回の制限なし</td><td>1日3回の制限なし</td></tr>
<tr><th scope="row">AIチャット</th><td>3回/日</td><td>無料と同じ</td><td>1日3回の制限なし</td><td>1日3回の制限なし</td><td>1日3回の制限なし</td><td>1日3回の制限なし</td></tr>
<tr><th scope="row">画像の文字起こし</th><td>5回/日</td><td>無料と同じ</td><td>1,000単位/日</td><td>1,000単位/日</td><td>1,000単位/日</td><td>1,000単位/日</td></tr>
<tr><th scope="row">取り込み時の自動無音カット</th><td>なし</td><td>なし</td><td>あり</td><td>あり</td><td>あり</td><td>あり</td></tr>
<tr><th scope="row">手動の無音カット</th><td>動画広告を見て利用</td><td>無料と同じ</td><td>あり</td><td>あり</td><td>あり</td><td>あり</td></tr>
<tr><th scope="row">広告</th><td>あり</td><td>バナーは無料と同じ。チケットの処理に動画広告なし</td><td>なし</td><td>なし</td><td>なし</td><td>なし</td></tr>
</tbody></table></div>
__PLANS_CTA__
<p class="note">「別の利用枠」は、専用の文字起こし時間を使うクラウド方式です。Premiumまたは対象の紹介特典が必要です。</p>
<p class="note">月額・年額の購入画面に無料体験が表示された方は、3日間無料で試せます。解約しない場合は体験終了後に課金され、自動更新されます。対応端末は、iPhone、iPad、Apple Watch、Apple Silicon搭載のMacです。</p>
<ul class="note"><li>6ヶ月プラン（${yen(semiannual)}）は、新規にはアプリから選べません。枠は年額と同じです</li><li>週額プラン（${yen(weekly)}）は、解約時の案内でのみ表示されます。リアルタイムは1週間に1時間、「別の利用枠」は1週間に30分です</li><li>話者識別は、設定でオンにしたときに動きます。通信が必要です。無料とチケットで使えるのは、取り込む録音ファイルです。無料では、翻訳つきの話者識別は使えません。録音しながらの話者識別（ベータ）はPremiumで使えます。「別の利用枠」は最大10人に対応し、Premiumまたは対象の紹介特典が必要です</li><li>画像の文字起こしの1,000単位は、アプリ内部の集計単位です</li></ul>`;

const sections = [
  { id: 'choose', title: '条件別の選び方', after: 'interview', html: `<div class="scroll"><table class="compare"><thead><tr><th scope="col">条件</th><th scope="col">候補</th></tr></thead><tbody>
<tr><th scope="row">サブスクなしで、ときどき録音を文字にしたい</th><td>無料版。枠を使い切ったら文字起こしチケット</td></tr>
<tr><th scope="row">iOS 26以降で、費用をかけず、広告は許容できる</th><td>無料版の「この端末を優先」（対応する端末・言語）。長さの上限なし</td></tr>
<tr><th scope="row">毎月4時間以上のファイルを処理する</th><td>月額（${yen(monthly)}）。1年続けるなら年額（月あたり約¥733）。1時間ちょうどの音声なら、月3枚（${yen(ticket * 3)}）まではチケットが割安</td></tr>
<tr><th scope="row">リアルタイムの文字起こしを毎月多く使う</th><td>年額か、10時間・20時間プラン</td></tr>
<tr><th scope="row">録音ファイルの話者を分けたい</th><td>無料版（合計で音声60分まで）。枠を使い切ったあとはチケット</td></tr>
<tr><th scope="row">60分の上限なしで話者を分けたい、録音しながら分けたい</th><td>Premiumの各プラン</td></tr>
<tr><th scope="row">3時間を超える音声を1本で処理したい</th><td>「別の利用枠」でクラウド文字起こし（1本4時間まで）。10時間（${yen(tenHours)}/月）、20時間、年額、月額＋追加チャージ</td></tr>
</tbody></table></div>` },
  { id: 'plans', title: 'プランの比較', html: `${plansTable}
<p class="note" id="sync-conditions">クラウド同期とTexter MCPは、iPhone版で、AppleかGoogleのアカウントでサインインし、自分で購入した自動更新のプランが有効なときに使えます（無料トライアル中を含みます）。ファミリー共有で受け取ったプランと、紹介特典だけの期間は対象外です。文字起こしチケットだけでも使えません。このほか、一部のPremiumでは、現在使えない場合があります。使えるかどうかは、アプリの「設定」の「アカウント」で確かめてください。Texter MCPで読めるのは、自分で選んで読めるようにしたノートです。録音などの原本は、同期もAIツールへの送信もしません。表のクラウド同期とTexter MCPの行は、2026-11-13に、iPhone版2.11.74で確認しました。</p>
<p class="note">Siriやアクションボタンから使う<a href="/guides/iphone-voice-input-shortcuts/">音声入力ショートカット</a>は、iOS 26.4以降のPremiumの機能で、リアルタイム文字起こしの枠から使い、追加チャージで購入した時間は使えません。自分でApp Storeで購入した自動更新のプランが有効なときに使えます。ファミリー共有で受け取ったプラン、紹介特典だけの期間、支払いの猶予期間中は対象外です。Texter 2.11.89以降が必要です（2026-12-28に、iPhone版2.11.89で確認）。</p>` },
  { id: 'counting', title: '時間の数え方', html: `<div class="scroll"><table class="compare"><thead><tr><th scope="col">機能</th><th scope="col">数えるもの</th><th scope="col">枠が戻る時期</th></tr></thead><tbody>
<tr><th scope="row">クラウドで文字起こし（無料）</th><td>サーバーの処理時間</td><td>累積するので、月ごとには戻りません</td></tr>
<tr><th scope="row">クラウドで文字起こし（チケット）</th><td>音声の長さ（秒単位で切り上げ）</td><td>残りは失効しません</td></tr>
<tr><th scope="row">話者識別（無料）</th><td>音声の長さ</td><td>ファイルの文字起こし（無料）と共通の枠。累積するので、月ごとには戻りません</td></tr>
<tr><th scope="row">リアルタイム（無料）</th><td>録音した時間</td><td>毎日</td></tr>
<tr><th scope="row">リアルタイム（Premium）</th><td>音声の長さ</td><td>毎月（週額プランは毎週）</td></tr>
<tr><th scope="row">別の利用枠</th><td>音声の長さ</td><td>毎月（週額プランは毎週）</td></tr>
</tbody></table></div><p class="note">初期設定の「クラウドで文字起こし」で無料枠から引かれる処理時間は、音声の長さの約2割が目安です。音声や処理の状況で増えることがあるので、録音時間に換算した数字は目安として読んでください。無料で話者識別を使うときは、音声の長さで60分までです。</p>` },
  { id: 'file-limits', title: '1ファイルの上限', html: `<div class="scroll"><table class="compare"><thead><tr><th scope="col">方式</th><th scope="col">無料</th><th scope="col">チケット</th><th scope="col">Premium</th></tr></thead><tbody>
<tr><th scope="row">この端末を優先</th><td>長さの上限なし</td><td>無料と同じ</td><td>長さの上限なし</td></tr>
<tr><th scope="row">クラウドで文字起こし</th><td>1GB。枠が残っていれば音声1件は処理できます</td><td>1GB、2時間</td><td>1GB、2時間</td></tr>
<tr><th scope="row">別の利用枠</th><td>なし</td><td>なし</td><td>2GB、4時間</td></tr>
</tbody></table></div><p class="note">複数のファイルをまとめて取り込む機能は、Premiumで使えます（一度に5個まで）。</p>` },
  { id: 'unlimited', title: '「無制限」の意味', html: `<p>Texterの比較表にある「無制限」は、上限がまったく無いという意味ではありません。実際の条件は次のとおりです。</p>
<ul><li>音声・動画の取り込み（「クラウドで文字起こし」）：月の枠なし。1ファイル1GBまで、作成は1日300件まで</li><li>画像の文字起こし：1日1,000単位まで</li><li>翻訳（DeepLなどのクラウド翻訳）：1日10万字まで</li><li>要約、AIチャット：無料版にある1日3回の制限がありません</li><li>内容まとめ、ワードクラウド、話題マップ：アプリの回数の上限なし</li></ul><p>AIを使う機能は、短い時間や1日に非常に多く使うと、一時的に使えなくなる場合があります。</p>` },
  { id: 'ticket', title: '文字起こしチケットに含まれないもの', html: `<p>チケットで処理するときは、動画広告は表示されません。次の機能には使えません。</p>
<ul><li>リアルタイム文字起こし、音声入力キーボード</li><li>「別の利用枠」のクラウド文字起こし、録音しながらの話者識別、取り込み時の自動無音カット</li><li>要約、AIチャット、翻訳、画像の文字起こしの回数</li></ul><p>チケットは、「クラウドで文字起こし」の無料枠を使い切ったときの上限画面に表示されます。表示されない場合もあり、Premiumに加入中の方と紹介特典を利用中の方には表示されません。録音ファイルの話者識別にも、チケットを使えます。</p>` },
  { id: 'charge', title: 'iPhone版の追加チャージ', html: `<p>iPhone版では、利用枠を超えて使いたいときに、次の追加チャージ（自動更新なし）を購入できます。追加できる量は、アプリの購入画面で確認してください。Android版の追加チャージは<a href="#android">下の案内</a>をご覧ください。</p>
<ul><li>リアルタイム文字起こし：${yen(chargeRealtime)}</li><li>「別の利用枠」のクラウド文字起こし：${yen(chargeAmazon)}</li><li>翻訳：${yen(chargeTranslate)}</li></ul>` },
  { id: 'android', title: 'Android版の料金とiPhoneとの違い', html: `<p>上のプラン比較はiPhone版です。日本のGoogle PlayでのAndroid版Premiumの標準料金は月額 ${yen(android.monthly)}、半年 ${yen(android.semiannual)}、年額 ${yen(android.yearly)} です。対象の方には月額プランに3日間の無料試用が表示されます。</p>
<div class="scroll"><table class="compare"><thead><tr><th scope="col">項目</th><th scope="col">iPhone</th><th scope="col">Android</th></tr></thead><tbody>
<tr><th scope="row">無料のファイル文字起こし</th><td>処理時間の累積枠</td><td>別の枠（iPhoneとは共通ではありません）</td></tr>
<tr><th scope="row">文字起こしチケット</th><td>あり（1時間 ${yen(ticket)}）</td><td>あり（1時間 ${yen(android.ticket)}）</td></tr>
<tr><th scope="row">チケットの1ファイルの上限</th><td>1GB、2時間</td><td>256MB、2時間</td></tr>
<tr><th scope="row">追加チャージ</th><td>あり</td><td>高性能リアルタイム文字起こし＋5時間 ${yen(android.chargeRealtime)}（Premium加入中）、クラウド翻訳＋20万文字 ${yen(android.chargeTranslate)}</td></tr>
<tr><th scope="row">音声入力キーボード</th><td>あり</td><td>なし</td></tr>
<tr><th scope="row">Apple Watchでの録音</th><td>あり</td><td>なし</td></tr>
</tbody></table></div>
<p>Android版の追加チャージは自動更新されません。アプリの設定にある「Texter プレミアムオプション」から購入できます。文字起こしチケットは、ファイルのクラウド文字起こしに使います。購入できる商品、価格、無料試用の対象は、アプリのGoogle Play購入画面で確認してください。</p>` },
  { id: 'not-suited', title: 'Texterが向いていない使い方', html: `<ul><li>無料のまま長時間をリアルタイムで記録したい場合：1回3分で止まる</li><li>無料の「クラウドで文字起こし」で、毎月ファイルを処理したい場合：無料枠は累積し、毎月は戻らない。iOS 26以降の対応する端末では、「この端末を優先」を無料で使える</li><li>通信なしで話者識別まで使いたい場合：話者識別には通信が必要。文字起こしを端末内で処理できる条件は<a href="/guides/iphone-offline-transcription/">端末内の文字起こしガイド</a>に掲載</li><li>チケットで2時間を超える音声を処理したい場合：Premiumが必要</li><li>無料のまま複数の端末でノートを同期したい場合：同期はPremiumで使える。録音などの原本は同期しない</li></ul>` },
  { id: 'method', title: '確認の方法', html: `<dl class="facts"><dt>iPhone版の確認日</dt><dd>${CHECKED}</dd><dt>Android版の料金の確認日</dt><dd>${android.checked}</dd><dt>確認した人</dt><dd>Texter運営</dd><dt>料金</dt><dd>App Store（日本）の表示、Google Play（日本）の販売情報</dd><dt>上限</dt><dd>iPhone版2.11.88の実装と、配信中の設定値</dd></dl><p class="note">上限は変わる場合があります。最新の内容は、アプリのプラン比較と購入画面で確認してください。よくある質問は<a href="/faq/">こちら</a>です。</p>` },
];

const page = {
  modified: '2026-12-24',
  title: 'Texterの料金と利用条件｜無料枠、単発チケット、月額、年額の比較',
  description: `Texterの無料枠、文字起こしチケット（1時間${yen(ticket)}）、月額${yen(monthly)}、年額${yen(yearly)}を比較します。時間の数え方、1ファイルの上限、「無制限」の条件、iPhoneとAndroidの違いも載せています。`,
  h1: 'Texterの料金と利用条件',
  crumb: '料金と利用条件',
  lead: '無料版、単発の文字起こしチケット、月額、年額の違いを1ページにまとめました。',
};

const offers = [
  { name: '無料', price: 0 },
  { name: '文字起こしチケット（1時間）', price: ticket },
  { name: 'Premium 月額', price: monthly, period: 'P1M' },
  { name: 'Premium 年額', price: yearly, period: 'P1Y' },
  { name: '月10時間プラン', price: tenHours, period: 'P1M' },
  { name: '月20時間プラン', price: twentyHours, period: 'P1M' },
];

module.exports = { CHECKED, questions, sections, page, offers };
