export type PassageLang = 'en' | 'tr' | 'jp'
export type PassagePack = 'original' | 'conversation' | 'stories' | 'drills' | 'all'
export type ConcretePassagePack = Exclude<PassagePack, 'all'>

export interface PracticePassage {
  id: string
  pack: ConcretePassagePack
  title: string
  focus: string
  body: string
  reading?: string
}

export const PASSAGE_PACKS: readonly { id: PassagePack; label: string }[] = [
  { id: 'original', label: 'Original' },
  { id: 'conversation', label: 'Conversation' },
  { id: 'stories', label: 'Stories' },
  { id: 'drills', label: 'Drills' },
  { id: 'all', label: 'All' },
]

export const PASSAGES: Record<PassageLang, readonly PracticePassage[]> = {
  en: [
    // === Original Benchmark Stack (untouched for consistent session-to-session comparison) ===
    {
      id: 'en-orig-rainbow',
      pack: 'original',
      title: 'The Rainbow Passage (Opening)',
      focus: 'Keep vocal weight light and glide smoothly across vowel transitions.',
      body: 'When the sunlight strikes raindrops in the air, they act as a prism and form a rainbow. The rainbow is a division of white light into many beautiful colors. These take the shape of a long round arch, with its path high above, and its two ends apparently beyond the horizon.',
    },
    {
      id: 'en-orig-cafe',
      pack: 'original',
      title: 'Everyday Café Order',
      focus: 'Practice natural pitch melody and gentle upward inflection on greetings.',
      body: 'Hi there! Could I please get a medium iced oat latte with a little vanilla? Oh, and if you still have those warm almond croissants, I would love one of those too. Thank you so much, have a lovely afternoon!',
    },
    {
      id: 'en-orig-resonance',
      pack: 'original',
      title: 'Soft Resonance Flow',
      focus: 'Feel a bright buzz near the front of your mouth and lips on M, N, and Z sounds.',
      body: 'Many moons ago, mellow winds moved smoothly over misty meadows. Lazy bees buzzed softly near sunny zinnias while silver streams shimmered beneath breezy skies.',
    },
    {
      id: 'en-orig-story',
      pack: 'original',
      title: 'Short Storytelling',
      focus: 'Maintain steady breath support without dropping pitch at the end of sentences.',
      body: 'By the time the evening train arrived, the sky had shifted from pale blue to a soft rose gold. She stepped onto the quiet platform, took an unhurried breath, and smiled as the streetlights flickered awake one by one.',
    },

    // === Conversation Pack (natural casual speech, reactions, and everyday autopilot practice) ===
    {
      id: 'en-conv-friend',
      pack: 'conversation',
      title: 'Catching Up With a Friend',
      focus: 'Let your pitch move playfully on reactions without slipping into a heavy chest baseline.',
      body: 'Wait, no way—did you actually finish the entire book in one weekend? I told you it gets impossible to put down after the third chapter! You have to tell me what you thought of the ending when we grab coffee tomorrow. Seriously, I have been waiting all week to talk about it with someone.',
    },
    {
      id: 'en-conv-phone',
      pack: 'conversation',
      title: 'Quick Phone Call',
      focus: 'Keep a bright, relaxed phone voice with clear articulation and light endings.',
      body: 'Hi, good afternoon! I am calling to double-check whether my package arrived at the pickup desk today. It should be under my first name, and I got a message about twenty minutes ago saying it was ready. Wonderful, I can swing by right around five thirty. Thanks so much for checking!',
    },
    {
      id: 'en-conv-movie',
      pack: 'conversation',
      title: 'Recommending a Show',
      focus: 'Practice unhurried conversational rhythm—pause naturally to breathe instead of rushing.',
      body: 'Okay, hear me out: the first episode feels super quiet and slow, so you might wonder where it is going. Give it twenty minutes though, because once the soundtrack kicks in and the characters start bouncing off each other, it gets really charming. Honestly, it is the coziest thing I have watched all month.',
    },
    {
      id: 'en-conv-directions',
      pack: 'conversation',
      title: 'Helpful Directions',
      focus: 'Stay light and friendly across short clauses, lifting gently at commas.',
      body: 'Oh, sure thing! It is actually super close from here. Just head straight down this street until you see the little corner bakery with the blue awning, then turn left past the park. Walk for about two more minutes and the library entrance will be right on your right-hand side. You cannot miss it!',
    },

    // === Stories Pack (longer uninterrupted reads for 5-10 min stamina & blind practice) ===
    {
      id: 'en-story-rainbow-full',
      pack: 'stories',
      title: 'The Rainbow Passage (Continuation)',
      focus: 'Classic extended benchmark text—keep airflow steady through longer sentences.',
      body: 'There is, according to legend, a boiling pot of gold at one end. People look, but no one ever finds it. When a man looks for something beyond his reach, his friends say he is looking for the pot of gold at the end of the rainbow. Throughout the centuries people have explained the rainbow in various ways. Some have accepted it as a miracle without physical explanation. To the Hebrews it was a token that there would be no more universal floods. The Greeks used to imagine that it was a sign from the gods to foretell war or heavy rain.',
    },
    {
      id: 'en-story-bookstore',
      pack: 'stories',
      title: 'Rainy Bookstore Afternoon',
      focus: 'Unhurried descriptive pacing—keep your voice buoyant instead of sinking into comfort pitch.',
      body: 'Outside the tall glass windows, rain tapped a gentle rhythm against the awning and turned the cobblestones glossy silver. Inside, the little secondhand bookshop smelled faintly of cedar shelves, old paper, and fresh peppermint tea. Every narrow aisle held tiny surprises: hand-drawn postcards tucked between novels, creased travel guides from coastal towns, and notebooks waiting for someone to begin page one. She picked up a slim collection of essays, found the sunlit window seat near the back, and settled in while the storm drifted lazily over the rooftops.',
    },
    {
      id: 'en-story-market',
      pack: 'stories',
      title: 'Morning Market Walk',
      focus: 'Bright, lively tone with crisp vowel clarity and gentle upward lifts on lists.',
      body: 'Early Saturday mornings were her favorite hour of the whole week. Before the sidewalks grew crowded, the street market opened in waves of color: pyramids of sweet mandarins, bunches of fresh mint and basil, warm sesame bread stacked in wicker baskets, and jars of golden wildflower honey catching the low sun. Vendors called out cheerful greetings across the lane while steam curled upward from tiny tulip-shaped tea glasses. Carrying a canvas tote over one shoulder, she wandered slowly from stall to stall, enjoying how effortless the morning felt.',
    },
    {
      id: 'en-story-train',
      pack: 'stories',
      title: 'Late-Evening Train Home',
      focus: 'Soft, relaxed stamina—watch for fatigue drops near the end of long phrases.',
      body: 'The last local train glided smoothly along the hillside, its warm cabin lights reflected in the dark windowpane. A handful of passengers read quietly or leaned back with headphones while distant harbor lights twinkled like scattered stars across the water. Every few minutes the chime announced another small station, doors whispered open to let in a ribbon of cool night air, and then the gentle hum resumed. By the time her stop appeared around the bend, her mind felt clear, rested, and surprisingly ready for tomorrow.',
    },

    // === Drills Pack (targeted pitch melody, anti-fry airflow, consonant resets & numbers) ===
    {
      id: 'en-drill-questions',
      pack: 'drills',
      title: 'Questions & Expressive Melody',
      focus: 'Exaggerate smooth upward lifts on questions and warm curves on replies.',
      body: 'Did you hear that? Are we still meeting at six, or would seven feel easier? Oh, seven works great! Wait—should I bring my sketchbook too? Definitely! Honestly, have you ever seen skies this clear in December? It feels like a tiny gift right in the middle of the week.',
    },
    {
      id: 'en-drill-antifry',
      pack: 'drills',
      title: 'Anti-Fry Smooth Airflow',
      focus: 'Keep gentle breath moving all the way through the last syllable—taper softly instead of creaking.',
      body: 'Slowly, softly, the silvery sea breathes beneath an open sky. Easy sighs float away like feathers on a warm breeze. Stay airy, stay light, and let every final word glide smoothly into silence rather than sinking down. Gently now, ease through the end of each line with plenty of light air.',
    },
    {
      id: 'en-drill-consonants',
      pack: 'drills',
      title: 'Consonant Resets (P, T, K, S)',
      focus: 'After every voiceless pause (P, T, K, S), re-enter vowels right back in your bright target band.',
      body: 'Keep taking tiny steps past tricky spots. Crisp tea cups clinked softly across the kitchen table while sweet spices scented the crisp air. Six bright sparrows perched tightly beside the quiet park path, chirping cheerfully as people stepped past.',
    },
    {
      id: 'en-drill-numbers',
      pack: 'drills',
      title: 'Numbers, Times & Everyday Info',
      focus: 'Numbers often trigger autopilot voice—stay mindful and light on each digit.',
      body: 'Let me read the details back so we have them right: Tuesday, March fourteenth, starting at nine fifteen and wrapping up around eleven forty-five. The studio is at two hundred eighteen Maple Street, apartment four B, and the entry code is six, three, nine, zero. See you then!',
    },
  ],

  tr: [
    // === Original Benchmark Stack (untouched for consistent session-to-session comparison) ===
    {
      id: 'tr-orig-rainbow',
      pack: 'original',
      title: 'Gökkuşağı Pasajı',
      focus: 'Ünlü geçişlerinde yumuşak tonlama ve ön rezonans koru.',
      body: 'Güneş ışığı havadaki yağmur damlalarına vurduğunda, damlalar bir prizma gibi davranarak gökkuşağını oluşturur. Gökkuşağı, beyaz ışığın pek çok güzel renge ayrılmasıdır. Gökyüzünde yüksek bir kemer çizer ve iki ucu ufkun ötesinde kaybolur.',
    },
    {
      id: 'tr-orig-cafe',
      pack: 'original',
      title: 'Günlük Kafe Sohbeti',
      focus: 'Doğal vurgu ve rahat konuşma temposuyla oku.',
      body: 'Merhaba, kolay gelsin! Orta boy buzlu bir filtre kahve alabilir miyim, biraz da süt ekleyebilirseniz harika olur. Yanına taze poğaça kaldıysa bir tane de ondan rica edeyim. Çok teşekkür ederim, iyi çalışmalar!',
    },
    {
      id: 'tr-orig-warmup',
      pack: 'original',
      title: 'Yumuşak Ses Isınması',
      focus: 'M, N, L ve Y seslerinde boğazı kasmadan öne odaklan.',
      body: 'Mavi martılar limanın üzerinde süzülürken ılık meltem yaprakları hafifçe sallıyordu. Minik yağmur damlaları pencere camında ince çizgiler bırakarak yavaşça aşağı kaydı.',
    },
    {
      id: 'tr-orig-story',
      pack: 'original',
      title: 'Akıcı Anlatım',
      focus: 'Cümle sonlarında ses ağırlığını artırmadan nefesini dengeli kullan.',
      body: 'Akşamüstü yürüyüşe çıktığında sokaklar yeni yeni sakinleşiyordu. Fırından gelen sıcak ekmek kokusu rüzgârla karışıyor, günün tüm yorgunluğu birkaç derin nefesle geride kalıyordu.',
    },

    // === Conversation Pack (doğal günlük Türkçe konuşmalar) ===
    {
      id: 'tr-conv-friend',
      pack: 'conversation',
      title: 'Arkadaşla Sohbet',
      focus: 'Şaşkınlık ve soru ifadelerinde sesini canlı tut, rahatça dalgalandır.',
      body: 'Aa gerçekten mi? Hafta sonu o kitabı tek oturuşta mı bitirdin? Sana demiştim, üçüncü bölümden sonra elinden bırakması imkânsız oluyor! Yarın kahve içerken sonu hakkında ne düşündüğünü mutlaka anlat, bütün hafta biriyle konuşmak için bekledim.',
    },
    {
      id: 'tr-conv-phone',
      pack: 'conversation',
      title: 'Kısa Telefon Görüşmesi',
      focus: 'Telefonda net, parlak ve yormayan bir tonla konuşmaya odaklan.',
      body: 'Merhaba, iyi günler! Yarın öğleden sonra için aldığım randevunun saatini teyit etmek için aramıştım. Saat üç buçuk olarak not almışım ama bir değişiklik var mı acaba? Harika, tam vaktinde orada olurum. Çok teşekkür ederim, iyi günler dilerim!',
    },
    {
      id: 'tr-conv-recommend',
      pack: 'conversation',
      title: 'Dizi ve Film Önerisi',
      focus: 'Günlük sohbet akışında acele etmeden nefes araları vererek tonunu koru.',
      body: 'Bak gerçekten dene, ilk bölüm biraz sakin ve yavaş ilerliyor diye hemen bırakma. Yirmi dakika şans verince hem müzikleri hem karakterlerin diyalogları insanı hemen içine çekiyor. Uzun zamandır bu kadar içimi ısıtan bir şey izlememiştim, bence senin de çok hoşuna gider.',
    },
    {
      id: 'tr-conv-directions',
      pack: 'conversation',
      title: 'Yol Tarifi ve Günlük İletişim',
      focus: 'Kısa cümle aralarında sesi düşürmeden samimi ve hafif bir ton kullan.',
      body: 'Tabii, çok yakın zaten! Bu caddeden dümdüz aşağı inin, köşede mavi tenteli küçük bir pastane göreceksiniz. Onun hemen yanındaki sokaktan sola dönünce iki dakika içinde parka çıkıyorsunuz. Kütüphanenin girişi tam karşınızda kalıyor, hiç zorlanmadan bulursunuz.',
    },

    // === Stories Pack (uzun ve akıcı okuma metinleri) ===
    {
      id: 'tr-story-bookstore',
      pack: 'stories',
      title: 'Yağmurlu Kitapçı Öğleden Sonrası',
      focus: 'Uzun cümlelerde acele etmeden, nefes desteğiyle hafif ve aydınlık bir rezonans koru.',
      body: 'Yüksek camların dışında ince bir yağmur tenteye ritmik damlalar bırakıyor, taş sokaklar gümüş renginde parlıyordu. İçerideki küçük sahaf ise sedir rafların, eski kâğıtların ve taze nane çayının dingin kokusuyla doluydu. Dar koridorların her köşesinde beklenmedik ayrıntılar saklıydı: romanların arasından çıkan eski kartpostallar, kıyı kasabalarını anlatan sararmış rehberler ve ilk sayfası hâlâ boş duran zarif defterler. İnce bir deneme kitabı seçip arka pencerenin kenarındaki koltuğa yerleşti ve dışarıdaki yağmuru dinleyerek okumaya başladı.',
    },
    {
      id: 'tr-story-morning',
      pack: 'stories',
      title: 'Sahilde Sabah Yürüyüşü',
      focus: 'İnce ünlülerde (i, e, ü, ö) parlaklığı koru ve akıcı bir tempo yakala.',
      body: 'Cumartesi sabahlarının erken saatleri haftanın en sevdiği zamanıydı. Kaldırımlar henüz kalabalıklaşmadan deniz kenarı yumuşak bir ışıkla uyanır, vapurların arkasında bembeyaz köpükler uzayıp giderdi. Fırınlardan yeni çıkan sıcak simitlerin kokusu hafif serin havaya karışır, çay bahçelerinde ince belli bardaklardan incecik buharlar yükselirdi. Kulaklığını bile takmadan yalnızca dalgaların ve martıların sesini dinleyerek uzun uzun yürüdü; o sakinlik bütün gününe güzel bir başlangıç oldu.',
    },
    {
      id: 'tr-story-train',
      pack: 'stories',
      title: 'Akşam Treninde Yolculuk',
      focus: 'Uzun okumalarda yorgunlukla sesin aşağı kaymasına izin verme, cümle sonlarını hafif bitir.',
      body: 'Akşamın son banliyö treni tepelerin eteklerinden süzülürken vagonun sıcak ışıkları karanlık camlara yansıyordu. Birkaç yolcu sessizce kitabına dalmış, kimisi de başını cama yaslayıp uzaktaki kıyı ışıklarını izliyordu. Her durakta yumuşak bir melodi yeni istasyonu haber veriyor, kapılar açılınca içeri serin bir akşam esintisi doluyordu. Kendi durağına yaklaştığında zihnindeki bütün gürültünün dağıldığını, nefesinin sakinleştiğini ve ertesi güne şaşırtıcı biçimde hazır hissettiğini fark etti.',
    },
    {
      id: 'tr-story-market',
      pack: 'stories',
      title: 'Sonbahar Pazarı',
      focus: 'Sıralama yaparken tekdüzeleşmeden canlı ve doğal bir melodi oluştur.',
      body: 'Mahalle pazarı sonbahar sabahlarında bambaşka bir renge bürünürdü. Tezgâhlarda parlak mandalinalar, taze nane demetleri, çıtır köy ekmekleri ve güneş ışığında ışıldayan çiçek balları yan yana dizilirdi. Esnafın neşeli selamlaşmaları, alışveriş yapanların kısa sohbetleri ve rüzgârda hafifçe dalgalanan rengârenk tenteler sokağa sıcacık bir hareket katardı. Bez çantasını omzuna asıp tezgâhlar arasında acele etmeden dolaşmak, haftanın tüm koşturmacasını unutturmaya yetiyordu.',
    },

    // === Drills Pack (tonlama, fry önleme, sert ünsüz geçişleri ve sayılar) ===
    {
      id: 'tr-drill-questions',
      pack: 'drills',
      title: 'Soru ve Canlı Tonlama',
      focus: 'Soru eklerinde (mi, mı, mu) doğal yükseliş yap, cevaplarda sesi yumuşakça taşı.',
      body: 'Bunu duydun mu? Akşam altı gibi buluşsak senin için uygun olur mu, yoksa yedi daha mı rahat? Harika, yedi bana da çok uyar! Şey, defterimi de yanıma alayım mı? Kesinlikle al! Ya bu havada yürümek sence de çok keyifli değil mi?',
    },
    {
      id: 'tr-drill-antifry',
      pack: 'drills',
      title: 'Nefes Akışı ve Fry Önleme',
      focus: 'Cümlelerin son hecesinde sesi kısma; ince ve sürekli bir nefes akışıyla yumuşakça bitir.',
      body: 'Ilık rüzgâr sessizce eserken mavi gökyüzü yavaşça açılıyor. Her nefeste boğazın rahat, sesin hafif ve akıcı kalsın. Cümlenin son kelimesini aşağı bastırmadan, havada süzülen bir tüy gibi yumuşakça bırak. Acele etmeden, sakin ve aydınlık bir tonda devam et.',
    },
    {
      id: 'tr-drill-consonants',
      pack: 'drills',
      title: 'Sert Ünsüz Sonrası Toparlama',
      focus: 'P, Ç, T, K, S, Ş seslerinden hemen sonra gelen ünlülerde hedef perdeni kaybetme.',
      body: 'Küçük çay fincanları tahta masanın üstünde hafifçe tıkırdadı. Serin rüzgâr açık pencereden içeri sızarken taze çiçeklerin kokusu bütün odayı sardı. Sakin sokakta birkaç küçük kedi güneşli taşların üstünde keyifle gerindi.',
    },
    {
      id: 'tr-drill-numbers',
      pack: 'drills',
      title: 'Saatler, Tarihler ve Sayılar',
      focus: 'Sayıları okurken ses alışkanlıkla kalınlaşabilir; her rakamda parlak tonunu koru.',
      body: 'Notlarımı bir kez daha kontrol edeyim: on dört Mayıs Perşembe günü saat dokuz kırk beşte başlıyoruz, on bir yirmi gibi bitiririz. Adres Çınar Sokak numara yirmi sekiz, daire dört. Giriş şifresi ise altı, üç, dokuz, sıfır. Görüşmek üzere!',
    },
  ],

  jp: [
    // === Original Benchmark Stack (untouched for consistent session-to-session comparison) ===
    {
      id: 'jp-orig-intro',
      pack: 'original',
      title: '自己紹介 (Self-Introduction)',
      focus: 'Keep pitch transitions crisp and airy across polite endings (です・ます).',
      body: 'こんにちは。毎日少しずつ日本語と声の練習をしています。本を読んだり、絵を描いたりするのが好きです。これからも楽しく続けていきたいです。よろしくお願いします。',
      reading:
        'こんにちは。まいにち すこしずつ にほんごと こえの れんしゅうを しています。ほんを よんだり、えを かいたり するのが すきです。これからも たのしく つづけて いきたいです。よろしく おねがいします。',
    },
    {
      id: 'jp-orig-cafe',
      pack: 'original',
      title: 'カフェでの会話 (Café)',
      focus: 'Practice warm, bright vowel placement on い (i) and え (e) sounds.',
      body: 'すみません、温かい抹茶ラテを一つお願いします。あ、甘さは控えめで大丈夫です。店内でゆっくり飲んでいきますね。ありがとうございます！',
      reading:
        'すみません、あたたかい まっちゃラテを ひとつ おねがいします。あ、あまさは ひかえめで だいじょうぶです。てんないで ゆっくり のんでいきますね。ありがとうございます！',
    },
    {
      id: 'jp-orig-northwind',
      pack: 'original',
      title: '北風と太陽 (North Wind & Sun)',
      focus: 'Steady phrasing and gentle consonant articulation.',
      body: 'ある日、北風と太陽が、どちらが強いか比べ合うことになりました。そこへ暖かいコートを着た旅人が歩いてきました。二人は、旅人のコートを脱がせた方を勝ちにしようと決めました。',
      reading:
        'あるひ、きたかぜと たいようが、どちらが つよいか くらべあうことに なりました。そこへ あたたかい コートを きた たびびとが あるいてきました。ふたりは、たびびとの コートを ぬがせた ほうを かちにしようと きめました。',
    },

    // === Conversation Pack ===
    {
      id: 'jp-conv-friend',
      pack: 'conversation',
      title: '友達との会話 (Chatting)',
      focus: 'Keep reactions light and expressive without dropping pitch on casual endings.',
      body: 'えっ、本当？その本、週末だけで全部読んだの？すごく面白かったでしょ！私も先週読んで、最後すごく感動したんだよね。今度カフェでゆっくり感想を話そうよ！',
      reading:
        'えっ、ほんとう？その ほん、しゅうまつ だけで ぜんぶ よんだの？すごく おもしろかったでしょ！わたしも せんしゅう よんで、さいご すごく かんどう したんだよね。こんど カフェで ゆっくり かんそうを はなそうよ！',
    },
    {
      id: 'jp-conv-shop',
      pack: 'conversation',
      title: 'お店でのやり取り (At a Shop)',
      focus: 'Bright polite phrasing—lift softly on questions and keep すみません light.',
      body: 'すみません、こちらのノートは他の色もありますか？あ、薄い水色が素敵ですね！それと、このペンも一緒に包んでいただけますか？ありがとうございます、助かります。',
      reading:
        'すみません、こちらの ノートは ほかの いろも ありますか？あ、うすい みずいろが すてきですね！それと、この ペンも いっしょに つつんで いただけますか？ありがとうございます、たすかります。',
    },
    {
      id: 'jp-conv-weekend',
      pack: 'conversation',
      title: '週末の予定 (Weekend Plans)',
      focus: 'Smooth natural conversation rhythm with relaxed breathing between clauses.',
      body: '明日は晴れるみたいだから、朝から少し散歩しようと思ってるんだ。近くの公園を歩いて、帰りに美味しいパン屋さんにも寄りたいな。もし時間があったら一緒に行かない？',
      reading:
        'あしたは はれる みたいだから、あさから すこし さんぽしようと おもってるんだ。ちかくの こうえんを あるいて、かえりに おいしい パンやさんにも よりたいな。もし じかんが あったら いっしょに いかない？',
    },

    // === Stories Pack ===
    {
      id: 'jp-story-bookstore',
      pack: 'stories',
      title: '雨の日の本屋 (Rainy Bookstore)',
      focus: 'Longer calm narration—maintain steady airflow so sentence endings stay clear.',
      body: '午後の静かな雨が、小さな本屋の窓ガラスをやさしく叩いていました。店内には新しい紙の香りと、どこか懐かしい木のぬくもりが広がっています。棚の間をゆっくり歩きながら、表紙の色がきれいな一冊を手に取りました。ページをそっと開くと、外の雨音がまるで音楽のように心地よく聞こえてきました。',
      reading:
        'ごごの しずかな あめが、ちいさな ほんやの まどガラスを やさしく たたいて いました。てんないには あたらしい かみの かおりと、どこか なつかしい きの ぬくもりが ひろがって います。たなの あいだを ゆっくり あるきながら、ひょうしの いろが きれいな いっさつを てに とりました。ページを そっと ひらくと、そとの あまおとが まるで おんがくの ように ここちよく きこえて きました。',
    },
    {
      id: 'jp-story-walk',
      pack: 'stories',
      title: '朝の散歩 (Morning Walk)',
      focus: 'Keep vocal weight light and clear across a longer descriptive passage.',
      body: 'まだ人通りの少ない朝七時、涼しい風を感じながら川沿いの道を歩きました。水面にはやわらかい朝日がきらきらと反射して、遠くの橋の上を電車が静かに渡っていきます。パン屋さんから焼きたてのいい匂いが漂ってきて、思わず足取りも軽くなりました。今日もいい一日になりそうです。',
      reading:
        'まだ ひとどおりの すくない あさ しちじ、すずしい かぜを かんじながら かわぞいの みちを あるきました。すいめんには やわらかい あさひが きらきらと はんしゃして、とおくの はしの うえを でんしゃが しずかに わたって いきます。パンやさんから やきたての いい においが ただよって きて、おもわず あしどりも かるく なりました。きょうも いい いちにちに なりそうです。',
    },
    {
      id: 'jp-story-train',
      pack: 'stories',
      title: '夕暮れの電車 (Evening Train)',
      focus: 'Watch for pitch drops at the end of longer sentences—taper with gentle breath.',
      body: '夕焼けが空を淡いピンク色に染めるころ、帰り道の電車に乗りました。窓の外では街の明かりが一つ、また一つと灯り始めています。少し疲れていたはずなのに、揺れる車内で深呼吸をすると、肩の力がふっと抜けました。家に帰ったら温かいお茶を入れて、好きな音楽を聴きながらゆっくり休もうと思います。',
      reading:
        'ゆうやけが そらを あわい ピンクいろに そめるころ、かえりみちの でんしゃに のりました。まどの そとでは まちの あかりが ひとつ、また ひとつと ともり はじめて います。すこし つかれていた はずなのに、ゆれる しゃないで しんこきゅうを すると、かたの ちからが ふっと ぬけました。いえに かえったら あたたかい おちゃを いれて、すきな おんがくを ききながら ゆっくり やすもうと おもいます。',
    },

    // === Drills Pack ===
    {
      id: 'jp-drill-questions',
      pack: 'drills',
      title: '質問とリアクション (Questions)',
      focus: 'Practice lively upward question endings and warm, airy acknowledgments.',
      body: '元気ですか？今日はどんな一日でしたか？あ、そうなんですね！すごいですね、よく頑張りましたね。明日は何時ごろから始めましょうか？いいですね、楽しみにしています！',
      reading:
        'げんき ですか？きょうは どんな いちにち でしたか？あ、そうなんですね！すごいですね、よく がんばりましたね。あしたは なんじ ごろから はじめましょうか？いいですね、たのしみに しています！',
    },
    {
      id: 'jp-drill-vowels',
      pack: 'drills',
      title: '明るい母音フロー (Bright Vowels)',
      focus: 'Feel bright forward resonance on い・え vowels and smooth な・ま・ら syllables.',
      body: 'きれいな海辺に、やわらかい風が流れています。青い空の下で、白い雲がゆっくりと形を変えながら進みました。声の力を抜いて、明るい響きをそのまま前へ届けましょう。',
      reading:
        'きれいな うみべに、やわらかい かぜが ながれて います。あおい そらの したで、しろい くもが ゆっくりと かたちを かえながら すすみました。こえの ちからを ぬいて、あかるい ひびきを そのまま まえへ とどけましょう。',
    },
    {
      id: 'jp-drill-numbers',
      pack: 'drills',
      title: '数字と時間 (Numbers & Times)',
      focus: 'Keep numbers and times crisp and light instead of dropping into autopilot.',
      body: '次の練習は、三月十四日の火曜日、午前九時十五分から十時四十五分までです。全部で九十分ありますが、途中で十分ほど休憩を入れましょう。無理せず自分のペースで進めますね。',
      reading:
        'つぎの れんしゅうは、さんがつ じゅうよっかの かようび、ごぜん くじ じゅうごふんから じゅうじ よんじゅうごふん までです。ぜんぶで きゅうじゅっぷん ありますが、とちゅうで じゅっぷん ほど きゅうけいを いれましょう。むりせず じぶんの ペースで すすめますね。',
    },
  ],
}

export function getPassagesFor(
  lang: PassageLang,
  pack: PassagePack,
): readonly PracticePassage[] {
  const allForLang = PASSAGES[lang]
  if (pack === 'all') return allForLang
  return allForLang.filter((p) => p.pack === pack)
}
