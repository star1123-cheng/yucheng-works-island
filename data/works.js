// 祐誠作品島・島嶼與自製作品資料檔（純前端靜態，無個資與金鑰）
export const SITE_CONFIG = {
  title: '祐誠作品島',
  subtitle: 'Yucheng Works Island',
  tagline: '國小教學遊戲 × 班級經營 × 設計工具 × 心靈療癒的 3D 數位群島',
  author: '祐誠老師',
  dashboardUrl: 'https://star1123-cheng.github.io/AI-Tools-Dashboard/',
  dashboardLabel: 'AI 教學工具儀表板（160 款）'
};

export const ANIMAL_COMPANIONS = [
  { id: 'otter', name: '海霧水獺', emoji: '🦦', bodyColor: 0x8d6e63, bellyColor: 0xe6d5c3 },
  { id: 'shiba', name: '暖沙柴犬', emoji: '🐕', bodyColor: 0xd9a05b, bellyColor: 0xf7efe4 },
  { id: 'fox',   name: '晨光小狐', emoji: '🦊', bodyColor: 0xd47a46, bellyColor: 0xf5efe6 },
  { id: 'cat',   name: '奶霜貓咪', emoji: '🐱', bodyColor: 0xe8dfd3, bellyColor: 0xffffff },
  { id: 'penguin', name: '雲藍企鵝', emoji: '🐧', bodyColor: 0x4c6b82, bellyColor: 0xf5f1ea },
  { id: 'deer',  name: '森林小鹿', emoji: '🦌', bodyColor: 0xb68d65, bellyColor: 0xf0e4d2 }
];

export const OUTFIT_COLORS = [
  { id: 'blue',  name: '雲霧藍', hex: '#90AFC5', num: 0x90afc5 },
  { id: 'sand',  name: '暖沙米', hex: '#D9C9B1', num: 0xd9c9b1 },
  { id: 'cream', name: '奶霜白', hex: '#F5F1EA', num: 0xf5f1ea },
  { id: 'grey',  name: '岩灰',   hex: '#8E847A', num: 0x8e847a }
];

// 六角軸向座標 (q, r)：中心 (0,0) + 外圍 6 座相鄰六角浮島
export const ISLANDS = [
  {
    id: 'island-00',
    code: '00',
    name: '序章港灣',
    zone: '入口起點',
    subtitle: '歡迎登島！從中央燈塔出發，探索祐誠老師的 21 款原創教學與生活網頁作品。',
    q: 0,
    r: 0,
    elevation: 0.45,
    topColor: 0xefe7da,      // 奶霜暖米
    rimColor: 0xd9c9b1,      // 暖沙米
    cliffColor: 0x9e9285,    // 溫潤岩灰
    badgeColor: '#5A829E',
    landmark: 'lighthouse',
    isHub: true,
    quickPaths: [
      { label: '🎮 我想玩課堂互動遊戲', targetIsland: 'island-01' },
      { label: '🏫 我想找班級經營神器', targetIsland: 'island-03' },
      { label: '🎨 我想看設計與論文工具', targetIsland: 'island-04' },
      { label: '☕ 我想喘口氣放鬆一下', targetIsland: 'island-05' }
    ],
    works: []
  },
  {
    id: 'island-01',
    code: '01',
    name: '課堂冒險島',
    zone: '遊戲化學習',
    subtitle: '把單字、反應與學科複習變成全班沸騰的大螢幕競技場。',
    q: 1,
    r: -1,
    elevation: 0.2,
    topColor: 0xd8e5ee,      // 淡雲霧藍草地感
    rimColor: 0x90afc5,      // 雲霧藍
    cliffColor: 0x8e847a,
    badgeColor: '#5A829E',
    landmark: 'arena',
    works: [
      {
        id: 'xinnan-english-adventure',
        name: '英語大冒險',
        shortDesc: '五年級英語互動闖關遊戲',
        fullDesc: '專為國小五年級設計的英語遊戲化學習網站，結合趣味關卡與即時回饋，讓學生在闖關挑戰中自然熟練單字與句型。',
        url: 'https://star1123-cheng.github.io/xinnan-english-adventure/',
        hostType: 'GitHub Pages',
        icon: '🗺️',
        tags: ['遊戲化學習', '五年級英語', '課堂闖關']
      },
      {
        id: 'tug-of-war-game',
        name: '大電視觸控雙人拔河對戰遊戲',
        shortDesc: '支援大螢幕同屏即時多點觸控對抗',
        fullDesc: '專為教室大觸控電視打造的雙人同屏競技工具，支援即時多點觸控拔河對抗，瞬間炒熱分組複習與課堂搶答氣氛。',
        url: 'https://star1123-cheng.github.io/tug-of-war-game/',
        hostType: 'GitHub Pages',
        icon: '🪢',
        tags: ['大螢幕觸控', '雙人對戰', '遊戲化學習']
      },
      {
        id: 'paint-battle',
        name: '顏料大作戰',
        shortDesc: '槍戰類學習遊戲',
        fullDesc: '結合色彩塗鴉射擊感與學科答題機制的互動學習遊戲，讓學生在快節奏的顏料攻防中邊玩邊複習。',
        url: 'https://paint-battle-tw.netlify.app/',
        hostType: 'Netlify Web App',
        embeddable: false,
        icon: '🎨',
        tags: ['遊戲化學習', '互動射擊', '課堂複習']
      },
      {
        id: 'vibe-coding-game-lab',
        name: 'Vibe Coding｜六堂課互動學習單',
        shortDesc: '專為國小高年級設計，6 堂獨立單節課互動網頁與跨電腦進度接力',
        fullDesc: '專為國小高年級的學生設計。拆分為 6 個獨立單節課互動網頁，實現跨節課、跨電腦進度接力，引導學生一步步體驗 Vibe Coding 創作樂趣。',
        url: 'https://star1123-cheng.github.io/vibe-coding-game-lab/',
        hostType: 'GitHub Pages',
        embeddable: true,
        icon: '💻',
        tags: ['學習單', '遊戲化學習', 'Vibe Coding']
      },
      {
        id: 'mathcard-arena',
        name: 'Mathcard 數域決戰',
        shortDesc: '數學卡牌遊戲',
        fullDesc: '結合策略出牌與數學運算的互動卡牌對戰遊戲，讓學生在競技思考中練就敏銳數感。',
        url: 'https://mathcard-arena.vercel.app/',
        hostType: 'Vercel Web App',
        embeddable: false,
        icon: '🃏',
        tags: ['遊戲化學習', '數學卡牌', '課堂競技']
      },
      {
        id: 'pdca-tower',
        name: 'PDCA互動教學網站',
        shortDesc: '收集積木，蓋出你的 PDCA 塔',
        fullDesc: '透過趣味積木堆疊體驗 Plan-Do-Check-Act 循環思維，讓學生在動手蓋塔中自然內化反思與改進流程。',
        url: 'https://claude.ai/artifact/2vJugyKWJoZeKz7fHRWyJt',
        hostType: 'Claude Artifact',
        embeddable: false,
        icon: '🧱',
        tags: ['遊戲化學習', 'PDCA 思維', '素養備課']
      },
      {
        id: 'tokyo-magnitude-8',
        name: '東京地震8.0 教學素材',
        shortDesc: '防災教育、生命教育',
        fullDesc: '結合《東京地震 8.0》情境設計的防災教育與生命教育課堂教學素材庫，引導高年級學生思考災難應變與人際互助。',
        url: 'https://github.com/star1123-cheng/Tokyo-Magnitude-8.0',
        hostType: 'GitHub Repo',
        embeddable: false,
        icon: '🌋',
        tags: ['防災教育', '生命教育', '素養備課']
      },
      {
        id: 'ai-course-upper-grade',
        name: '高年級 AI 探險學院',
        shortDesc: 'Gemini 提問家教與 NotebookLM 知識整理，含任務與 Classroom 繳交站',
        fullDesc: '從 Gemini 提問家教到 NotebookLM 知識整理神器！每堂課都有一般任務、進階挑戰與 Classroom 一鍵繳交站，專為國小高年級設計的 AI 素養探索課程。',
        url: 'https://star1123-cheng.github.io/AI-Course-for-Upper-Grade-Students/',
        hostType: 'GitHub Pages',
        embeddable: true,
        icon: '🚀',
        tags: ['AI 課程', 'Gemini', 'NotebookLM']
      }
    ]
  },
  {
    id: 'island-02',
    code: '02',
    name: '推理密室島',
    zone: '解謎創作',
    subtitle: '把閱讀理解與邏輯線索化為沉浸式線上密室逃脫工坊。',
    q: 1,
    r: 0,
    elevation: 0.3,
    topColor: 0xe9dfd0,      // 暖沙米高地
    rimColor: 0xcab699,
    cliffColor: 0x867c72,
    badgeColor: '#8B6F4E',
    landmark: 'mystery',
    works: [
      {
        id: 'reasoning-platform',
        name: '推理工坊',
        shortDesc: '密室逃脫產出網站',
        fullDesc: '專為教學現場打造的密室逃脫互動產出平台，引導學生抽絲剝繭、破解關卡密碼，提升閱讀理解與高層次邏輯推理力。',
        url: 'https://star1123-cheng.github.io/reasoning-platform/',
        hostType: 'GitHub Pages',
        icon: '🔍',
        tags: ['密室逃脫', '邏輯推理', '遊戲化學習']
      }
    ]
  },
  {
    id: 'island-03',
    code: '03',
    name: '班級經營島',
    zone: '教室管理',
    subtitle: '讓導師少一點瑣碎耗神、多一點優雅掌控的日常班經神器。',
    q: 0,
    r: 1,
    elevation: 0.15,
    topColor: 0xe4dfd6,      // 淺岩米
    rimColor: 0xd9c9b1,
    cliffColor: 0x8e847a,
    badgeColor: '#6D7F8E',
    landmark: 'classroom',
    works: [
      {
        id: 'class-management-school',
        name: '班級管理平台',
        shortDesc: '全校導師共用的免安裝班級經營網頁（公開版）',
        fullDesc: '整合學生作業缺交記錄、教室大螢幕投影看板、課堂抽籤獎勵與榮譽卡片背包，免安裝開啟即用，大幅減輕導師日常行政負擔。',
        url: 'https://star1123-cheng.github.io/class-management-school/intro.html',
        hostType: 'GitHub Pages',
        icon: '📋',
        tags: ['班級經營', '投影看板', '作業管理']
      },
      {
        id: 'noise-point',
        name: 'Noise Point',
        shortDesc: '太吵超過門檻就跳數學題',
        fullDesc: '趣味與實用兼具的教室音量管理神器！即時偵測環境分貝，只要班上太吵突破門檻就會自動跳出數學挑戰題，讓秩序維護變得妙趣橫生。',
        url: 'https://star1123-cheng.github.io/noise-point/',
        hostType: 'GitHub Pages',
        embeddable: true,
        icon: '🔊',
        tags: ['班級經營', '音量管理', '數學趣味']
      },
      {
        id: 'wordcloud-interactive',
        name: '文字雲互動網站',
        shortDesc: '發表問題、提出解法、投票、心得',
        fullDesc: '專為班級討論與專題探究設計的即時互動文字雲，支援學生發表問題、提出解法、同儕投票與反思心得投影。',
        url: 'https://star1123-cheng.github.io/class602-space-capsule/challenge-lesson/screen.html',
        hostType: 'GitHub Pages',
        embeddable: true,
        icon: '☁️',
        tags: ['班級經營', '即時互動', '文字雲']
      }
    ]
  },
  {
    id: 'island-04',
    code: '04',
    name: '設計閱讀島',
    zone: '效率創作',
    subtitle: '從簡報 UI 配色美學到學術論文中英對照閱讀的專業工具站。',
    q: -1,
    r: 1,
    elevation: 0.25,
    topColor: 0xdce6ec,      // 柔雲藍白
    rimColor: 0x90afc5,
    cliffColor: 0x847b72,
    badgeColor: '#4E7490',
    landmark: 'studio',
    works: [
      {
        id: 'color-design-app',
        name: '色境 ColorRealm',
        shortDesc: '配色推薦 PWA，自動推薦五層和諧色彩',
        fullDesc: '專為簡報與網頁介面設計打造的配色推薦 PWA，任選一個靈感色即可自動推算主色、輔色、底色、字色與點綴色，一鍵複製色碼。',
        url: 'https://star1123-cheng.github.io/color-design-app/',
        hostType: 'GitHub Pages PWA',
        icon: '🎨',
        tags: ['UI 配色', '簡報設計', 'PWA']
      },
      {
        id: 'yiflow',
        name: '譯流 YiFlow',
        shortDesc: '平板、電腦專用：論文翻譯與中英同步閱讀工具',
        fullDesc: '專為平板與電腦閱讀外文論文打造的沉浸式中英並排翻譯工具，支援逐段對照、原檔 PDF 檢視、劃記筆記與術語表管理。',
        url: 'https://yiflow.pages.dev/',
        hostType: 'Cloudflare Pages',
        embeddable: false,
        icon: '📖',
        tags: ['PDF 工具', '論文翻譯', '中英同步']
      }
    ]
  },
  {
    id: 'island-05',
    code: '05',
    name: '寧靜生活島',
    zone: '療癒生活',
    subtitle: '卸下教學與行政的忙碌節奏，留給老師片刻沉澱與追劇小確幸。',
    q: -1,
    r: 0,
    elevation: 0.2,
    topColor: 0xf1ebe0,      // 奶霜白高地
    rimColor: 0xd9c9b1,
    cliffColor: 0x968c82,
    badgeColor: '#7A7066',
    landmark: 'sanctuary',
    works: [
      {
        id: 'teacher-calm-app',
        name: '寧靜時光',
        shortDesc: '教師心靈工具',
        fullDesc: '獻給第一線教育工作者的療癒系心靈小站，搭配柔和日夜氛圍、背景聲景與貼心小語，在課間與下班後溫柔接住每一份疲憊。',
        url: 'https://star1123-cheng.github.io/teacher-calm-app/',
        hostType: 'GitHub Pages PWA',
        icon: '🍵',
        tags: ['教師心靈', '療癒舒壓', '離線可用']
      },
      {
        id: 'vyra-drama-tracker',
        name: 'VYRA｜追劇儀錶板 (邀請制)',
        shortDesc: '記錄看劇進度、更新提醒',
        fullDesc: '清爽直覺的個人追劇進度儀錶板，輕鬆管理正在追的影集集數、待看清單與更新提醒（採邀請制使用）。',
        url: 'https://drama-tracker-jj7.pages.dev',
        hostType: 'Cloudflare Pages',
        embeddable: true,
        icon: '🎬',
        tags: ['生活工具', '追劇進度', '邀請制']
      },
      {
        id: 'tarot-fortune',
        name: '塔羅牌算命',
        shortDesc: '偉特塔羅（Rider-Waite）體系・手機版',
        fullDesc: '本頁採用最廣為流傳的偉特塔羅（Rider-Waite）體系，專為手機直覺操作打造的療癒抽牌與牌義指引體驗。',
        url: 'https://muse.ai/s/ta-luo-pai-gong-kai-ban-dd7kxesxoxnxv7xr/baylZRqzCL98H44sfzPll5qQ0L9k01obwQ2Vbqv9kFA',
        hostType: 'Muse Web App',
        embeddable: false,
        icon: '🔮',
        tags: ['療癒生活', '塔羅占卜', '手機專用']
      },
      {
        id: 'chinese-fortune-app',
        name: '中國命理 App',
        shortDesc: '籤詩、易經占卜、測字、八字、紫微斗數、姓名學、黃曆與生肖運勢',
        fullDesc: '整合傳統文化與數位互動的多功能命理小站，涵蓋求籤、易經占卜、測字、八字、紫微斗數、姓名學、黃曆與生肖運勢。',
        url: 'https://muse.ai/s/zhong-guo-ming-li-app-gong-kai-ban-jl7kxkwxooxpxdxt/RVtbQRHag3MkT0VxlwablBQsGbiJiP_kBnrepmuiK94',
        hostType: 'Muse Web App',
        embeddable: false,
        icon: '☯️',
        tags: ['療癒生活', '易經命理', '文化探索']
      }
    ]
  },
  {
    id: 'island-06',
    code: '06',
    name: '工具全覽港',
    zone: '圖鑑與跨海傳送',
    subtitle: '收錄網站原理圖鑑、Claude 外掛與簡報 Skill 目錄，並可搭船直達 160 款完整 AI 教學工具儀表板！',
    q: 0,
    r: -1,
    elevation: 0.12,
    topColor: 0xe3e9ed,      // 霧藍石板
    rimColor: 0x8e847a,      // 岩灰港岸
    cliffColor: 0x7b7268,
    badgeColor: '#5B534B',
    landmark: 'portal',
    isPortal: true,
    works: [
      {
        id: 'web-anatomy-guide',
        name: '網站運作入門圖鑑',
        shortDesc: '介紹網站各種構成元素，方便程式小白理解',
        fullDesc: '以視覺化圖鑑方式拆解網頁前端、後端、伺服器、網域與互動元素，幫助零基礎師生快速看懂網站是如何運作的。',
        url: 'https://claude.ai/artifact/Uox6uK9VRhmNh6ejjQvBYJ',
        hostType: 'Claude Artifact',
        embeddable: false,
        icon: '🗺️',
        tags: ['網站基礎', 'UI', '素養備課']
      },
      {
        id: 'claude-plugins-directory',
        name: 'Claude 外掛目錄',
        shortDesc: '已驗證 1,901 個（Anthropic 官方 104、合作夥伴驗證 1,797）',
        fullDesc: '完整整理與檢索 1,901 個已驗證 Claude 外掛與擴充工具目錄，涵蓋 Anthropic 官方 104 款與合作夥伴驗證 1,797 款。',
        url: 'https://claude.ai/artifact/Xm2aF72gdkKncHCDUvfGjN',
        hostType: 'Claude Artifact',
        embeddable: false,
        icon: '🧩',
        tags: ['Claude', '外掛目錄', '效率工具']
      },
      {
        id: 'github-slides-skill-selector',
        name: 'GitHub 簡報 Skill 選型工具',
        shortDesc: '收錄 495 個簡報製作、美編、設計與資料／文件轉簡報項目',
        fullDesc: '收錄 495 個 GitHub 簡報製作、美編、設計與資料／文件轉簡報 Skill 項目，提供互動檢索與快速選型參考。',
        url: 'https://muse.ai/s/jian-bao-skill-hu-dong-sou-b4617631-xhxp7lbzxtfxu4xb/Gd7vZvgjDzleGl0FCYqBnQ6EgE5OvNG4PxCy1iVTYW0',
        hostType: 'Muse Web App',
        embeddable: false,
        icon: '📊',
        tags: ['簡報 Skill', '工具目錄', '互動選型']
      },
      {
        id: 'ai-tools-dashboard',
        name: 'AI 教育與教學工具全彙整 智慧儀表板',
        shortDesc: '收錄 160 款教育現場實用 AI 工具與教學資源',
        fullDesc: '涵蓋自製網站、綜合教學平台、學科與特教教材、測驗評量與班管、創意遊戲與行政評語六大分類，支援即時搜尋、收藏與 JSON／CSV 匯出。',
        url: 'https://star1123-cheng.github.io/AI-Tools-Dashboard/',
        hostType: 'GitHub Pages',
        embeddable: true,
        icon: '🧭',
        isPortalLink: true,
        tags: ['160 款工具', '六大分類', '跨海傳送']
      }
    ]
  }
];

// 取得所有自製作品扁平清單（排除跨海儀表板傳送門，計 21 款原創作品）
export function getAllSelfMadeWorks() {
  const list = [];
  for (const island of ISLANDS) {
    if (island.isHub) continue;
    for (const work of island.works) {
      if (work.isPortalLink) continue;
      list.push({
        ...work,
        islandId: island.id,
        islandCode: island.code,
        islandName: island.name,
        zone: island.zone
      });
    }
  }
  return list;
}
