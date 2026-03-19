const FALLBACK_RESULTS = [
  {
    world: { name: "魔法が死んだ世界・ネオ廃墟", description: "一个魔力已经枯竭的末日废墟世界，居民靠捡魔法碎片过活" },
    class: { name_ja: "廃墟美食家", name_en: "Ruin Gourmet", level: 1, rarity: "R", description: "你没有战斗力，但你能把魔物做成米其林三星料理" },
    skills: [
      { name: "鉄鍋結界", description: "用炒锅挡住一切物理攻击（耐久度与心情挂钩）" },
      { name: "食材鑑定眼", description: "能看出任何生物最好吃的部位（包括魔王）" }
    ],
    cheat: { name: "胃袋異次元", description: "吃下任何食材都能获得该生物10%的能力。恭喜你，吃掉一只史莱姆后你获得了…弹性+3" },
    bond: { name: "暗黒料理姫・マヨネーラ", description: "她是这个世界的公主，但她做的料理是生化武器级别的。你的命运就是教会她做饭，否则王国会被她的料理毁灭。" },
    deathFlag: { percentage: 78, description: "你大概率会因为试吃不明魔物而中毒身亡。但至少死前吃得很开心。" },
    quote: "Your cheat skill is cooking. You will die doing what you love."
  },
  {
    world: { name: "永遠の放課後・学園迷宮", description: "一个被封印在永远下午四点的学校，走廊会自动变成迷宫" },
    class: { name_ja: "転生海亀 Lv.1", name_en: "Reincarnated Sea Turtle", level: 1, rarity: "N", description: "你转生成了一只海龟。没有手。" },
    skills: [
      { name: "甲羅防御MAX", description: "缩进壳里就无敌了，但也不能做任何其他事" },
      { name: "潮流感知", description: "能感知海流的方向，在陆地上完全没用" }
    ],
    cheat: { name: "千年寿命", description: "你可以活一千年，但你是一只海龟，所以你会花999年在游泳" },
    bond: { name: "海賊王子・シェルド", description: "一个想要征服七海的少年，把你当成了传说中的神兽。你只是一只普通海龟。" },
    deathFlag: { percentage: 12, description: "海龟很难死，但你可能会被当成珍稀食材被抓走。" },
    quote: "You're a sea turtle. There is no punchline. You're just a turtle."
  },
  {
    world: { name: "資本主義魔王城", description: "魔王城其实是一家跨国企业，勇者们都是来面试的" },
    class: { name_ja: "勇者の税理士", name_en: "Hero's Accountant", level: 1, rarity: "R", description: "勇者团队的会计，负责报销魔王城差旅费" },
    skills: [
      { name: "経費精算", description: "能在0.3秒内计算出任何冒险的成本收益比" },
      { name: "税務結界", description: "在你周围展开一个领域，领域内所有交易自动合规" }
    ],
    cheat: { name: "確定申告の極意", description: "你的报税技能如此强大，连魔王都雇你当顾问。但副作用是你现在每次打怪都会先计算税务影响" },
    bond: { name: "経理部長・ゴブリ田中", description: "哥布林族出身的经理部长，他是你在魔王企业里唯一的盟友。你们一起策划了史上最大的税务合规改革。" },
    deathFlag: { percentage: 45, description: "你会因为发现了魔王的逃税证据而被灭口。职业病。" },
    quote: "Even the Demon King needs to file taxes. Respect the grind."
  },
  {
    world: { name: "無限回廊・ダンジョンシティ", description: "整个世界就是一座无限延伸的迷宫，没有地上世界" },
    class: { name_ja: "迷宮不動産", name_en: "Dungeon Realtor", level: 1, rarity: "SR", description: "在迷宫里开房产中介，把怪物巢穴装修成公寓出租" },
    skills: [
      { name: "間取り透視", description: "一眼看穿任何迷宫房间的户型和采光情况" },
      { name: "魔物立退き交渉", description: "用话术让怪物自愿搬出巢穴，成功率87%" }
    ],
    cheat: { name: "空間リフォーム", description: "能随意改变迷宫房间的大小和布局，但每次改造后都要提交48页的许可申请" },
    bond: { name: "ミミック嬢・チェス子", description: "一只假装是宝箱的拟态怪，是你最忠实的房产客户。她每周都要换一个新巢穴，因为她不断地把冒险者吓跑。" },
    deathFlag: { percentage: 62, description: "你会因为擅自把最终BOSS房改造成豪华公寓而触怒世界意志。" },
    quote: "Location, location, location. Even in a dungeon."
  },
  {
    world: { name: "神々のSNS・天界ネット", description: "一个神明都在用社交媒体的世界，信仰值就是粉丝数" },
    class: { name_ja: "異世界WiFi管理者", name_en: "Isekai WiFi Admin", level: 1, rarity: "SR", description: "全世界只有你能提供网络，你是最强の基础设施" },
    skills: [
      { name: "電波支配", description: "控制一切无线信号，可以让任何人断网" },
      { name: "パスワード天眼", description: "知道所有人的WiFi密码，包括魔王的" }
    ],
    cheat: { name: "5G結界", description: "你的5G信号覆盖范围就是你的绝对领域，在里面你是神。但信号不好的地方你就是普通人" },
    bond: { name: "配信の女神・ストリーマ", description: "直播之女神，她需要稳定的网络来进行她的神级直播。你是唯一能让她不卡顿的人，你们的关系是甲方乙方。" },
    deathFlag: { percentage: 33, description: "你会因为在BOSS战中缓冲太久而被队友投票踢出。" },
    quote: "You control the WiFi. In this world, you are basically God."
  },
  {
    world: { name: "全員主人公・メタ世界", description: "一个所有人都觉得自己是主角的世界，路人NPC已经灭绝" },
    class: { name_ja: "Lv.99 村人A", name_en: "Lv.99 Villager A", level: 99, rarity: "R", description: "满级但职业是路人甲，没有任何特殊技能" },
    skills: [
      { name: "存在感ゼロ", description: "你的存在感为零，连魔王都会忽略你。这其实是最强的隐匿技能" },
      { name: "日常耐性MAX", description: "对一切日常琐事拥有无限耐心，但战斗中完全没用" }
    ],
    cheat: { name: "経験値泥棒", description: "站在战斗附近就能偷取10%经验值，你就是这样满级的。但你的能力值还是村人级别" },
    bond: { name: "勇者パーティー・全員", description: "每个勇者队伍都会不小心把你当成路人忽略。你已经默默跟在37个勇者队伍后面偷经验了。" },
    deathFlag: { percentage: 91, description: "你会因为太没有存在感，在最终决战时被己方AOE误伤致死。" },
    quote: "Lv.99 but you're literally just a guy. Respect."
  },
  {
    world: { name: "機械仕掛けの楽園・ベンドシティ", description: "一个所有生物都是自动贩卖机的世界，货币是零钱" },
    class: { name_ja: "転生自販機", name_en: "Reincarnated Vending Machine", level: 1, rarity: "N", description: "你是一台自动贩卖机。真的。" },
    skills: [
      { name: "商品補充", description: "每天自动补充饮料，但口味随机" },
      { name: "硬貨防御", description: "被投入硬币时获得临时护盾，越多硬币越硬" }
    ],
    cheat: { name: "万能自販", description: "你可以贩卖任何东西，包括勇气、记忆和存档点。但每次交易都要找零" },
    bond: { name: "自販機ハンター・コイ子", description: "一个专门寻找稀有自贩机的冒险者女孩。她觉得你是传说中能卖出'希望'的自贩机。你只是卖可乐的。" },
    deathFlag: { percentage: 8, description: "自贩机很难死，但你可能会因为被熊踹倒而报废。" },
    quote: "You got reincarnated as a vending machine. Even God gave up on you."
  },
  {
    world: { name: "恋愛迷宮・ハートダンジョン", description: "一个所有战斗都是恋爱模拟的世界，攻击力就是魅力值" },
    class: { name_ja: "魔王の元カノ", name_en: "Demon King's Ex", level: 1, rarity: "SR", description: "你的金手指是'前任滤镜'，魔王见你就心软" },
    skills: [
      { name: "未練ビーム", description: "发射'未了之情光线'，让对方陷入回忆杀" },
      { name: "既読スルー", description: "已读不回对方的攻击，造成精神伤害" }
    ],
    cheat: { name: "元カノ結界", description: "只要说出'你变了'三个字，对方的攻击力就下降50%。对魔王效果翻倍" },
    bond: { name: "魔王・デモニカス", description: "你的前任，现在是世界最强BOSS。他征服世界的原因其实是想引起你的注意。你们的关系很复杂。" },
    deathFlag: { percentage: 55, description: "你会在和魔王的最终对决中因为'复合讨论'拖延太久而被勇者误杀。" },
    quote: "The Demon King is your ex. This is a horror isekai now."
  },
  {
    world: { name: "創世の観測所・カミノメ", description: "存在于世界之外的观测空间，能看到一切但无法触碰" },
    class: { name_ja: "神の観測者", name_en: "Divine Observer", level: 1, rarity: "SSR", description: "你就是这个异世界的创世神，但你只能看不能动" },
    skills: [
      { name: "全知の目", description: "你能看到世界上发生的一切事情，包括每个人的浏览记录" },
      { name: "時間巻戻し（視聴のみ）", description: "能倒放时间线观看历史，但只有观看权限，没有编辑权限" }
    ],
    cheat: { name: "創世コード", description: "你拥有改写世界规则的代码，但每次使用都需要通过148道验证码" },
    bond: { name: "管理AI・シスタ", description: "你的助手AI，她已经运行了三万年，现在主要工作是吐槽你的管理决策。她比你更像这个世界的实际管理者。" },
    deathFlag: { percentage: 3, description: "神很难死，但你可能会因为无聊到自我消解。永生也是一种诅咒。" },
    quote: "You are literally God. But you can only watch. Suffering."
  },
  {
    world: { name: "猫之国・ニャンコランド", description: "所有居民都是猫的世界，人类才是被驯化的宠物" },
    class: { name_ja: "全属性MAX・但是猫", name_en: "Max Stats Cat", level: 99, rarity: "SSR", description: "全能力999，但你是一只猫" },
    skills: [
      { name: "全属性999", description: "力量、速度、魔力全部999，但你的猫脑只想追逗猫棒" },
      { name: "にゃんにゃん覇気", description: "释放猫系霸气，让所有生物都想撸你" }
    ],
    cheat: { name: "九命", description: "你有九条命，但每次死亡都会变成不同花色的猫。第九次会变成无毛猫" },
    bond: { name: "猫又メイド・タマ", description: "你的专属女仆，是一只双尾猫又。她负责管理你的日常起居，主要工作是阻止你去追激光笔。" },
    deathFlag: { percentage: 15, description: "猫有九条命不容易死，但你可能会因为好奇心杀死自己。经典。" },
    quote: "All stats 999. You are a cat. The universe has a sense of humor."
  },
  {
    world: { name: "記憶の図書館・メモリア", description: "所有记忆都变成书本的世界，偷看别人的记忆是重罪" },
    class: { name_ja: "前世の記憶：全部", name_en: "Full Past Memory", level: 1, rarity: "SSR", description: "你记得前世所有事，包括手机密码" },
    skills: [
      { name: "完全記憶", description: "你记得前世每一秒的事情，包括那些你想忘记的黑历史" },
      { name: "知識チート", description: "前世的所有知识都能使用，但你前世是文科生所以理科知识约等于零" }
    ],
    cheat: { name: "前世スマホ", description: "你的手机也跟着转生了，但没有WiFi和充电器。电量7%" },
    bond: { name: "記憶泥棒・ブランク", description: "一个能偷取他人记忆的神秘人。他想偷你的前世记忆来获取异世界的知识。你们的关系是猫鼠游戏。" },
    deathFlag: { percentage: 42, description: "你会因为手机没电的绝望而做出不理智的决定。" },
    quote: "You remember everything. Including your browser history. Good luck."
  },
]

export async function generateReincarnation(name, rollCount) {
  try {
    const response = await fetch('/api/reincarnate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name || '勇者', rollCount }),
    })

    if (response.ok) {
      const data = await response.json()
      if (data && data.class) return data
    }
  } catch (err) {
    console.warn('API call failed, using fallback:', err.message)
  }

  // Fallback: pick a random result from the pool
  await new Promise(r => setTimeout(r, 1500 + Math.random() * 1500))
  const pick = FALLBACK_RESULTS[Math.floor(Math.random() * FALLBACK_RESULTS.length)]

  // Deep clone and customize
  const result = JSON.parse(JSON.stringify(pick))
  if (name && name !== '勇者') {
    result.quote = result.quote // keep original quote
  }

  // Randomly adjust death flag
  result.deathFlag.percentage = Math.max(1, Math.min(99,
    result.deathFlag.percentage + Math.floor(Math.random() * 20) - 10
  ))

  return result
}

export function getRarityColor(rarity) {
  switch (rarity) {
    case 'SSR': return 'var(--rarity-ssr)'
    case 'SR': return 'var(--rarity-sr)'
    case 'R': return 'var(--rarity-r)'
    default: return 'var(--rarity-n)'
  }
}

export function getRarityPercentage(rarity) {
  switch (rarity) {
    case 'SSR': return (Math.random() * 3 + 1).toFixed(1)
    case 'SR': return (Math.random() * 8 + 5).toFixed(1)
    case 'R': return (Math.random() * 15 + 15).toFixed(1)
    default: return (Math.random() * 15 + 25).toFixed(1)
  }
}
