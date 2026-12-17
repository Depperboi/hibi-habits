import type { ConjugationItem, KotobashiCard, RubySegment } from './types'

export const POS_LABELS: Record<string, string> = {
  isim: 'İsim',
  'fiil-u': 'Fiil (u)',
  'fiil-ru': 'Fiil (ru)',
  'fiil-suru': 'Fiil (suru)',
  'fiil-kuru': 'Fiil (düz.)',
  'sifat-i': 'i-Sıfat',
  'sifat-na': 'na-Sıfat',
  zarf: 'Zarf',
  edat: 'Edat / Ek',
  ifade: 'İfade',
  zamir: 'Zamir',
  sayi: 'Sayı / Sayaç',
  baglac: 'Bağlaç',
  ikileme: 'İkileme',
}

const DIGRAPHS_HEP: Record<string, string> = {
  きゃ: 'kya', きゅ: 'kyu', きょ: 'kyo', しゃ: 'sha', しゅ: 'shu', しょ: 'sho',
  ちゃ: 'cha', ちゅ: 'chu', ちょ: 'cho', にゃ: 'nya', にゅ: 'nyu', にょ: 'nyo',
  ひゃ: 'hya', ひゅ: 'hyu', ひょ: 'hyo', みゃ: 'mya', みゅ: 'myu', みょ: 'myo',
  りゃ: 'rya', りゅ: 'ryu', りょ: 'ryo', ぎゃ: 'gya', ぎゅ: 'gyu', ぎょ: 'gyo',
  じゃ: 'ja', じゅ: 'ju', じょ: 'jo', ぢゃ: 'ja', ぢゅ: 'ju', ぢょ: 'jo',
  びゃ: 'bya', びゅ: 'byu', びょ: 'byo', ぴゃ: 'pya', ぴゅ: 'pyu', ぴょ: 'pyo',
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', てぃ: 'ti', でぃ: 'di',
  とぅ: 'tu', どぅ: 'du', しぇ: 'she', ちぇ: 'che', じぇ: 'je',
  うぃ: 'wi', うぇ: 'we', うぉ: 'wo', ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo',
  つぁ: 'tsa', つぃ: 'tsi', つぇ: 'tse', つぉ: 'tso',
}

const MONO_HEP: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ゔ: 'vu',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゃ: 'ya', ゅ: 'yu', ょ: 'yo', '・': ' ',
}

const DIGRAPHS_TR: Record<string, string> = {
  ...DIGRAPHS_HEP,
  しゃ: 'şa', しゅ: 'şu', しょ: 'şo', しぇ: 'şe',
  ちゃ: 'ça', ちゅ: 'çu', ちょ: 'ço', ちぇ: 'çe',
  じゃ: 'ca', じゅ: 'cu', じょ: 'co', じぇ: 'ce',
  ぢゃ: 'ca', ぢゅ: 'cu', ぢょ: 'co',
}

const MONO_TR: Record<string, string> = {
  ...MONO_HEP,
  し: 'şi',
  ち: 'çi',
  じ: 'ci',
  ぢ: 'ci',
}

const MACRON: Record<string, string> = {
  a: 'ā',
  i: 'ī',
  u: 'ū',
  e: 'ē',
  o: 'ō',
}

const SPECIAL_READ: Record<string, [romaji: string, trRead: string]> = {
  こんにちは: ['konnichiwa', 'konniçiwa'],
  こんばんは: ['konbanwa', 'kombanwa'],
  または: ['matawa', 'matawa'],
  じつは: ['jitsuwa', 'citsuwa'],
  あるいは: ['aruiwa', 'aruiwa'],
  それでは: ['soredewa', 'soredewa'],
  はなしにならない: ['hanashi ni naranai', 'hanaşi ni naranai'],
  くうきをよむ: ['kūki o yomu', 'kūki o yomu'],
  きをつけて: ['ki o tsukete', 'ki o tsukete'],
  ねこのてもかりたい: ['neko no te mo karitai', 'neko no te mo karitai'],
  さるもきからおちる: ['saru mo ki kara ochiru', 'saru mo ki kara oçiru'],
  ひゃくぶんはいっけんにしかず: ['hyakubun wa ikken ni shikazu', 'hyakubun wa ikken ni şikazu'],
  けいぞくはちからなり: ['keizoku wa chikara nari', 'keizoku wa çikara nari'],
  るいはともをよぶ: ['rui wa tomo o yobu', 'rui wa tomo o yobu'],
  わらうかどにはふくきたる: ['warau kado ni wa fuku kitaru', 'warau kado ni wa fuku kitaru'],
  ときはかねなり: ['toki wa kane nari', 'toki wa kane nari'],
  のうあるたかはつめをかくす: ['nō aru taka wa tsume o kakusu', 'nō aru taka wa tsume o kakusu'],
  ごうにいってはごうにしたがえ: ['gō ni itte wa gō ni shitagae', 'gō ni itte wa gō ni şitagae'],
  にとをおうものはいっとをもえず: ['nito o ou mono wa itto o mo ezu', 'nito o ou mono wa itto o mo ezu'],
  せにはらはかえられない: ['se ni hara wa kaerarenai', 'se ni hara wa kaerarenai'],
  いしのうえにもさんねん: ['ishi no ue ni mo sannen', 'işi no ue ni mo sannen'],
  ちりもつもればやまとなる: ['chiri mo tsumoreba yama to naru', 'çiri mo tsumoreba yama to naru'],
  せんりのみちもいっぽから: ['senri no michi mo ippo kara', 'senri no miçi mo ippo kara'],
  くびをながくしてまつ: ['kubi o nagaku shite matsu', 'kubi o nagaku şite matsu'],
  のどからてがでる: ['nodo kara te ga deru', 'nodo kara te ga deru'],
  てもあしもでない: ['te mo ashi mo denai', 'te mo aşi mo denai'],
  とはいえ: ['towaie', 'towaie'],
  もしくは: ['moshikuwa', 'moşikuwa'],
  つきましては: ['tsukimashite wa', 'tsukimaşite wa'],
  をはじめ: ['o hajime', 'o hacime'],
}

function kataToHira(str: string): string {
  let out = ''
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i)
    out += c >= 0x30a1 && c <= 0x30f6 ? String.fromCharCode(c - 0x60) : str[i]
  }
  return out
}

export function kanaToReading(kana: string, turkish = false, pos = ''): string {
  const special = SPECIAL_READ[kana]
  if (special) return special[turkish ? 1 : 0]

  const hira = kataToHira(kana)
  const di = turkish ? DIGRAPHS_TR : DIGRAPHS_HEP
  const mo = turkish ? MONO_TR : MONO_HEP
  const tokens: string[] = []

  for (let i = 0; i < hira.length; ) {
    const ch = hira[i]
    if (ch === 'っ') {
      tokens.push('SOK')
      i++
      continue
    }
    if (ch === 'ー') {
      tokens.push('LNG')
      i++
      continue
    }
    const pair = hira.slice(i, i + 2)
    if (pair.length === 2 && di[pair]) {
      tokens.push(di[pair])
      i += 2
      continue
    }
    tokens.push(mo[ch] || ch)
    i++
  }

  const out: string[] = []
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t === 'SOK') {
      const nxt = tokens[i + 1]
      if (nxt && nxt !== 'SOK' && nxt !== 'LNG') {
        out.push(!turkish && nxt.startsWith('ch') ? 't' : nxt[0])
      }
      continue
    }
    if (t === 'LNG') {
      if (out.length) {
        const last = out[out.length - 1]
        const lc = last[last.length - 1]
        if (MACRON[lc]) {
          out[out.length - 1] = last.slice(0, -1) + MACRON[lc]
        }
      }
      continue
    }
    if (t === 'n' && i + 1 < tokens.length) {
      const nxt = tokens[i + 1][0]
      if ('bpm'.includes(nxt)) out.push(turkish ? 'm' : 'n')
      else if ('aiueoy'.includes(nxt)) out.push("n'")
      else out.push('n')
      continue
    }
    const isVerbFinalU = pos === 'fiil-u' && i === tokens.length - 1
    if (!isVerbFinalU && t === 'u' && out.length && out[out.length - 1].endsWith('o')) {
      out[out.length - 1] = out[out.length - 1].slice(0, -1) + 'ō'
      continue
    }
    if (!isVerbFinalU && t === 'u' && out.length && out[out.length - 1].endsWith('u')) {
      out[out.length - 1] = out[out.length - 1].slice(0, -1) + 'ū'
      continue
    }
    if (t === 'o' && out.length && out[out.length - 1].endsWith('o')) {
      out[out.length - 1] = out[out.length - 1].slice(0, -1) + 'ō'
      continue
    }
    out.push(t)
  }

  return out.join('')
}

const KANJI_TEST_RE = /[\u4e00-\u9faf\u3005\u3400-\u4dbf\u30f6]/
const KANJI_CHAR_RE = /[\u4e00-\u9faf]/
const EX_BLOCK_RE = /([\u4e00-\u9faf\u3005\u3400-\u4dbf\u30f6]+)\[([^\]]+)\]/g

export function parseExampleRuby(exJp: string): RubySegment[] {
  const segments: RubySegment[] = []
  let lastIndex = 0
  EX_BLOCK_RE.lastIndex = 0
  let match = EX_BLOCK_RE.exec(exJp)
  while (match !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: exJp.slice(lastIndex, match.index) })
    }
    segments.push({ text: match[1], rt: match[2] })
    lastIndex = match.index + match[0].length
    match = EX_BLOCK_RE.exec(exJp)
  }
  if (lastIndex < exJp.length) {
    segments.push({ text: exJp.slice(lastIndex) })
  }
  return segments
}

export function exToPlain(exJp: string): string {
  return exJp.replace(EX_BLOCK_RE, '$1')
}

export function exToHtmlString(exJp: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
  return esc(exJp).replace(EX_BLOCK_RE, '<ruby>$1<rt>$2</rt></ruby>')
}

export function parseWordRuby(jp: string, kana: string): RubySegment[] {
  if (!KANJI_TEST_RE.test(jp)) {
    if (jp !== kana && (jp === 'は' || jp === 'へ' || jp === 'を')) {
      return [{ text: jp, rt: kana }]
    }
    return [{ text: jp }]
  }

  let pre = 0
  while (
    pre < jp.length &&
    pre < kana.length &&
    jp[pre] === kana[pre] &&
    !KANJI_CHAR_RE.test(jp[pre])
  ) {
    pre++
  }

  let suf = 0
  while (
    suf < jp.length - pre &&
    suf < kana.length - pre &&
    jp[jp.length - 1 - suf] === kana[kana.length - 1 - suf] &&
    !KANJI_CHAR_RE.test(jp[jp.length - 1 - suf])
  ) {
    suf++
  }

  const lead = jp.slice(0, pre)
  const midJp = jp.slice(pre, jp.length - suf)
  const midKana = kana.slice(pre, kana.length - suf)
  const tail = suf ? jp.slice(jp.length - suf) : ''

  if (!midJp || !midKana) {
    return [{ text: jp, rt: kana }]
  }

  const segments: RubySegment[] = []
  if (lead) segments.push({ text: lead })
  segments.push({ text: midJp, rt: midKana })
  if (tail) segments.push({ text: tail })
  return segments
}

export function conjugateCard(c: Pick<KotobashiCard, 'jp' | 'kana' | 'pos'>): ConjugationItem[] | null {
  const { jp, kana, pos } = c

  if (pos === 'fiil-suru') {
    const stem = jp.slice(0, -2)
    return [
      { label: 'Nazik (ます)', form: `${stem}します` },
      { label: 'Bağlaç (て)', form: `${stem}して` },
      { label: 'Olumsuz (ない)', form: `${stem}しない` },
      { label: 'Geçmiş (た)', form: `${stem}した` },
    ]
  }

  if (pos === 'fiil-kuru') {
    return [
      { label: 'Nazik (ます)', form: '来ます (きます)' },
      { label: 'Bağlaç (て)', form: '来て (きて)' },
      { label: 'Olumsuz (ない)', form: '来ない (こない)' },
      { label: 'Geçmiş (た)', form: '来た (きた)' },
    ]
  }

  if (pos === 'fiil-ru') {
    const stem = jp.slice(0, -1)
    return [
      { label: 'Nazik (ます)', form: `${stem}ます` },
      { label: 'Bağlaç (て)', form: `${stem}て` },
      { label: 'Olumsuz (ない)', form: `${stem}ない` },
      { label: 'Geçmiş (た)', form: `${stem}た` },
    ]
  }

  if (pos === 'fiil-u') {
    const stem = jp.slice(0, -1)
    const last = jp.slice(-1)
    const map: Record<string, [string, string, string, string]> = {
      う: ['います', 'って', 'わない', 'った'],
      つ: ['ちます', 'って', 'たない', 'った'],
      る: ['ります', 'って', 'らない', 'った'],
      む: ['みます', 'んで', 'まない', 'んだ'],
      ぶ: ['びます', 'んで', 'ばない', 'んだ'],
      ぬ: ['にます', 'んで', 'なない', 'んだ'],
      く: ['きます', 'いて', 'かない', 'いた'],
      ぐ: ['ぎます', 'いで', 'がない', 'いだ'],
      す: ['します', 'して', 'さない', 'した'],
    }
    const baseForms = map[last]
    if (!baseForms) return null
    const forms: [string, string, string, string] = [...baseForms]
    if (jp === '行く' || kana === 'いく') {
      forms[1] = 'って'
      forms[3] = 'った'
    }
    if (jp === 'ある') {
      return [
        { label: 'Nazik (ます)', form: 'あります' },
        { label: 'Bağlaç (て)', form: 'あって' },
        { label: 'Olumsuz (düz.)', form: 'ない' },
        { label: 'Geçmiş (た)', form: 'あった' },
      ]
    }
    return [
      { label: 'Nazik (ます)', form: stem + forms[0] },
      { label: 'Bağlaç (て)', form: stem + forms[1] },
      { label: 'Olumsuz (ない)', form: stem + forms[2] },
      { label: 'Geçmiş (た)', form: stem + forms[3] },
    ]
  }

  if (pos === 'sifat-i') {
    if (jp === '良い' || jp === 'いい') {
      return [
        { label: 'Olumsuz', form: 'よくない' },
        { label: 'Geçmiş', form: 'よかった' },
        { label: 'Olumsuz Geçmiş', form: 'よくなかった' },
        { label: 'Zarf Hali', form: 'よく' },
      ]
    }
    if (jp === 'かっこいい') {
      return [
        { label: 'Olumsuz', form: 'かっこよくない' },
        { label: 'Geçmiş', form: 'かっこよかった' },
        { label: 'Olumsuz Geçmiş', form: 'かっこよくなかった' },
        { label: 'Zarf Hali', form: 'かっこよく' },
      ]
    }
    if (jp === '心地よい') {
      return [
        { label: 'Olumsuz', form: '心地よくない' },
        { label: 'Geçmiş', form: '心地よかった' },
        { label: 'Olumsuz Geçmiş', form: '心地よくなかった' },
        { label: 'Zarf Hali', form: '心地よく' },
      ]
    }
    const stem = jp.slice(0, -1)
    return [
      { label: 'Olumsuz', form: `${stem}くない` },
      { label: 'Geçmiş', form: `${stem}かった` },
      { label: 'Olumsuz Geçmiş', form: `${stem}くなかった` },
      { label: 'Zarf Hali', form: `${stem}く` },
    ]
  }

  if (pos === 'sifat-na') {
    return [
      { label: 'İsim Önü', form: `${jp}な + isim` },
      { label: 'Nazik', form: `${jp}です` },
      { label: 'Olumsuz', form: `${jp}じゃない` },
      { label: 'Geçmiş', form: `${jp}だった` },
    ]
  }

  return null
}

export function normalizeSearch(s: string): string {
  return String(s)
    .toLowerCase()
    .replace(/ç/g, 'c')
    .replace(/ğ/g, 'g')
    .replace(/ı/g, 'i')
    .replace(/i̇/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ş/g, 's')
    .replace(/ü/g, 'u')
    .replace(/[āīūēō]/g, (m) => ({ ā: 'a', ī: 'i', ū: 'u', ē: 'e', ō: 'o' })[m] ?? m)
}

export interface SovExample {
  title: string
  note: string
  pairs: [jp: string, trRead: string, tr: string][]
}

export const SOV_EXAMPLES: SovExample[] = [
  {
    title: 'Günlük Rutin',
    note: 'Her iki dilde de sıra: Özne → Zaman → Yer(-de) → Nesne(-i) → Fiil. İngilizcedeki gibi cümleyi ters çevirmene hiç gerek yok!',
    pairs: [
      ['私は', 'wataşi wa', 'Ben'],
      ['毎日', 'mainiçi', 'her gün'],
      ['図書館で', 'toşokan de', 'kütüphanede'],
      ['日本語を', 'nihongo o', 'Japonca(yı)'],
      ['勉強します', 'benkyō şimasu', 'çalışıyorum'],
    ],
  },
  {
    title: 'İstasyonda Buluşma',
    note: "に eki kişiyle buluşmada Türkçedeki '-le/-la'ya, で ise eylemin yapıldığı yerde '-de/-da'ya birebir oturur!",
    pairs: [
      ['昨日', 'kinō', 'Dün'],
      ['駅で', 'eki de', 'istasyonda'],
      ['友達に', 'tomodaçi ni', 'arkadaşımla'],
      ['会いました', 'aimaşita', 'buluştum'],
    ],
  },
  {
    title: 'Yolculuk (から…まで)',
    note: "から (-den) ve まで (-e kadar) kalıbı Türkçedeki 'İstanbul'dan Tokyo'ya kadar' yapısıyla harfi harfine paralel!",
    pairs: [
      ['イスタンブールから', 'isutanbūru kara', "İstanbul'dan"],
      ['東京まで', 'tōkyō made', "Tokyo'ya kadar"],
      ['飛行機で', 'hikōki de', 'uçakla'],
      ['行きます', 'ikimasu', 'gidiyorum'],
    ],
  },
  {
    title: 'İyelik Tamlaması (の)',
    note: "Tamlama yönü Türkçeyle aynı: 'Sahip + の + Nesne' = 'Arkadaşımın + yeni + arabası'!",
    pairs: [
      ['これは', 'kore wa', 'Bu'],
      ['友達の', 'tomodaçi no', 'arkadaşımın'],
      ['新しい', 'ataraşii', 'yeni'],
      ['車', 'kuruma', 'arabası'],
      ['です', 'desu', '(dır)'],
    ],
  },
  {
    title: 'Şart Cümlesi (もし…たら)',
    note: "Başa もし ('eğer') gelir, fiilin sonuna şart eki (-tara) takılır — tıpkı 'Eğer vaktin olur-sa'!",
    pairs: [
      ['もし', 'moşi', 'Eğer'],
      ['時間が', 'cikan ga', 'vaktin'],
      ['あったら', 'attara', 'olursa'],
      ['一緒に', 'işşo ni', 'birlikte'],
      ['お茶を', 'oça o', 'çay'],
      ['飲みましょう', 'nomimaşō', 'içelim'],
    ],
  },
  {
    title: 'Sebep Bildirme (から)',
    note: "Japoncada da sebep cümlesi önce, sonuç sonra gelir: 'Hava sıcak olduğundan / pencereyi açtım!'",
    pairs: [
      ['今日は', 'kyō wa', 'Bugün'],
      ['暑いから', 'atsui kara', 'sıcak olduğu için'],
      ['窓を', 'mado o', 'pencereyi'],
      ['開けました', 'akemaşita', 'açtım'],
    ],
  },
]

export const IDIOM_PACKS: Record<'yoji' | 'proverb' | 'body', string[]> = {
  yoji: ['一石二鳥', '臨機応変', '試行錯誤', '危機一髪', '日進月歩', '順風満帆', '単刀直入', '有言実行'],
  proverb: [
    '塵も積もれば山となる',
    '石の上にも三年',
    '急がば回れ',
    '時は金なり',
    '目から鱗',
    '手も足も出ない',
    '首を長くして待つ',
    '千里の道も一歩から',
  ],
  body: [
    '口が堅い',
    '胸がいっぱい',
    '足を引っ張る',
    '以心伝心',
    '十人十色',
    '七転び八起き',
    '百聞は一見に如かず',
    '継続は力なり',
  ],
}

export interface PhoneticItem {
  kana: string
  trSound: string
  romaji: string
  example: string
  speakText: string
}

export const PHONETIC_ITEMS: PhoneticItem[] = [
  { kana: 'し / シ', trSound: 'şi', romaji: 'shi', example: 'しごと (şigoto = iş)', speakText: 'しごと' },
  { kana: 'ち / チ', trSound: 'çi', romaji: 'chi', example: 'ちいさい (çiisai = küçük)', speakText: 'ちいさい' },
  { kana: 'じ / ジ', trSound: 'ci', romaji: 'ji', example: 'じかん (cikan = zaman)', speakText: 'じかん' },
  { kana: 'つ / ツ', trSound: 'tsu', romaji: 'tsu', example: 'つき (tsuki = ay)', speakText: 'つき' },
  { kana: 'しゃ', trSound: 'şa', romaji: 'sha', example: 'しゃしん (şaşin = fotoğraf)', speakText: 'しゃしん' },
  { kana: 'ちゃ', trSound: 'ça', romaji: 'cha', example: 'おちゃ (oça = çay)', speakText: 'おちゃ' },
  { kana: 'じゃ', trSound: 'ca', romaji: 'ja', example: 'じゃがいも (cagaimo)', speakText: 'じゃがいも' },
  { kana: 'ん + b/p/m', trSound: 'm', romaji: 'n/m', example: 'しんぶん (şimbun = gazete)', speakText: 'しんぶん' },
  { kana: 'っ (küçük)', trSound: 'çift ünsüz', romaji: 'kk / tt', example: 'がっこう (gakkō = okul)', speakText: 'がっこう' },
  { kana: 'おう / ー', trSound: 'uzun ō', romaji: 'ō', example: 'ありがとう (arigatō)', speakText: 'ありがとう' },
  { kana: 'は (ek)', trSound: 'wa', romaji: 'wa', example: 'わたしは (wataşi wa)', speakText: 'わたしは' },
  { kana: 'へ (ek)', trSound: 'e', romaji: 'e', example: 'にほんへ (nihon e)', speakText: 'にほんへ' },
]
