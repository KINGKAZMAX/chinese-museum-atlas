import { AtlasFocusMode, RegionKey } from '../types/museum';

export interface CuratedTrailStop {
  label: string;
  region: RegionKey;
  matchKeywords: string[];
  storyNote: string;
}

export interface CuratedTrail {
  id: string;
  title: string;
  subtitle: string;
  themeColor: string;
  description: string;
  stops: CuratedTrailStop[];
}

export const CURATED_TRAILS: CuratedTrail[] = [
  {
    id: 'trail-imperial-axis',
    title: '华夏中轴：紫禁至西九双院',
    subtitle: 'IMPERIAL TO CONTEMPORARY',
    themeColor: '#8c3b32',
    description: '从北京故宫太和殿与国博启程，南下台北双院故宫，至香港故宫与 M+ 见证千年宫廷与当代的对话。',
    stops: [
      {
        label: '故宫博物院（北京）',
        region: 'beijing',
        matchKeywords: ['故宫博物院'],
        storyNote: '重檐庑殿顶下藏尽华夏礼制与六百年紫禁风云，全中国舆图第一枚中轴印信。',
      },
      {
        label: '中国国家博物馆',
        region: 'beijing',
        matchKeywords: ['国家博物馆'],
        storyNote: '后母戊鼎与中华通史主轴所在，俯瞰中华五千年文明演进。',
      },
      {
        label: '台北故宫（北部院区）',
        region: 'taiwan',
        matchKeywords: ['北部院区', '台北故宫'],
        storyNote: '外双溪绿琉璃宫殿，书画青铜法度遥呼紫禁城。',
      },
      {
        label: '香港故宫文化博物馆',
        region: 'hong_kong',
        matchKeywords: ['香港故宫'],
        storyNote: '方鼎轮廓面朝维多利亚港，续写新时代故宫叙事。',
      },
      {
        label: 'M+ 博物馆',
        region: 'hong_kong',
        matchKeywords: ['M+博物馆', 'M+'],
        storyNote: '倒 T 形巨构面向对岸，记录当代设计、建筑与流动影像。',
      },
    ],
  },
  {
    id: 'trail-jiangnan-bronze',
    title: '江河秘境：青铜、江南与瓷都',
    subtitle: 'BRONZE, JIANGNAN & KILNS',
    themeColor: '#537473',
    description: '贯穿四川三星堆、南京博物院、苏州贝聿铭山水馆、上海鼎形馆与景德镇双曲红砖御窑。',
    stops: [
      {
        label: '三星堆博物馆新馆',
        region: 'sichuan',
        matchKeywords: ['三星堆'],
        storyNote: '青铜纵目与神树破土而出，唤醒三千年前古蜀幻想。',
      },
      {
        label: '南京博物院',
        region: 'jiangsu',
        matchKeywords: ['南京博物院'],
        storyNote: '仿辽代木构老大殿领衔「一院六馆」，纵览六朝至民国风云。',
      },
      {
        label: '苏州博物馆（本馆）',
        region: 'jiangsu',
        matchKeywords: ['苏州博物馆本馆', '苏州博物馆'],
        storyNote: '贝聿铭以几何灰瓦白墙重新诠释江南粉墙黛瓦与山水池园。',
      },
      {
        label: '上海博物馆（人民广场馆）',
        region: 'shanghai',
        matchKeywords: ['上海博物馆人民广场', '上海博物馆'],
        storyNote: '「天圆地方」铜鼎形态耸立都市中心，收藏海内青铜书画重器。',
      },
      {
        label: '景德镇御窑博物馆',
        region: 'jiangxi',
        matchKeywords: ['御窑博物馆'],
        storyNote: '双曲面红砖窑拱映于静水之上，复现千年官窑碎瓷重生奇迹。',
      },
    ],
  },
  {
    id: 'trail-maritime-silk',
    title: '丝路海风：大漠敦煌至珠江黑潮',
    subtitle: 'SILK ROAD TO SOUTH CHINA SEA',
    themeColor: '#b58952',
    description: '沿陆海丝绸之路穿越陕西、敦煌、岭南「月光宝盒」、澳门大炮台至台湾海峡单面山。',
    stops: [
      {
        label: '陕西历史博物馆',
        region: 'shaanxi',
        matchKeywords: ['陕西历史博物馆'],
        storyNote: '「古都明珠，华夏宝库」，周秦汉唐气象尽收于此。',
      },
      {
        label: '广东省博物馆',
        region: 'guangdong',
        matchKeywords: ['广东省博物馆'],
        storyNote: '珠江新城「月光宝盒」红灰漆盒造型，见证海上丝路外销贸易繁华。',
      },
      {
        label: '澳门博物馆与大炮台',
        region: 'macau',
        matchKeywords: ['澳门博物馆'],
        storyNote: '十七世纪花岗岩堡垒腹中嵌入三层展厅，俯瞰中西交融半岛。',
      },
      {
        label: '澳门科学馆',
        region: 'macau',
        matchKeywords: ['澳门科学馆'],
        storyNote: '贝聿铭银色倾斜圆锥耸立海滨，续写当代天文星野。',
      },
      {
        label: '兰阳博物馆',
        region: 'taiwan',
        matchKeywords: ['兰阳博物馆'],
        storyNote: '北关单面山岩石斜剖面破水而出，呼应黑潮拍岸的东海岸。',
      },
    ],
  },
];

export interface QuestDef {
  id: string;
  sealTitle: string;
  title: string;
  description: string;
  rewardNote: string;
  checkMode: 'regions' | 'museums' | 'material3d' | 'note' | 'cocreate' | 'story';
}

export const QUEST_CATALOG: QuestDef[] = [
  {
    id: 'seal-explorer',
    sealTitle: '三地履迹',
    title: '任务一 · 珠江至蓬莱',
    description: '在三维舆图中先后潜入香港、澳门与台湾三个区域，亲眼踏勘 357 座馆舍地理脉络。',
    rewardNote: '盖下「三地履迹」朱砂章',
    checkMode: 'regions',
  },
  {
    id: 'seal-reader',
    sealTitle: '开卷考据',
    title: '任务二 · 披览档案三卷',
    description: '在舆图或总录中打开至少 3 座不同博物馆的档案抽屉，查阅馆史、镇馆文物与来源链接。',
    rewardNote: '盖下「开卷考据」朱砂章',
    checkMode: 'museums',
  },
  {
    id: 'seal-architect',
    sealTitle: '格物显影',
    title: '任务三 · 铜版与实景双态',
    description: '打开任意 3D 建筑或器物模型，切换至「实景材质」模式对照真实光影轮廓。',
    rewardNote: '盖下「格物显影」朱砂章',
    checkMode: 'material3d',
  },
  {
    id: 'seal-story',
    sealTitle: '修图传薪',
    title: '任务四 · 《山海图谱修复师》完卷',
    description: '阅读并抉择全部 4 章互动剧情，确立你的专属博物馆观览流派徽章。',
    rewardNote: '盖下「修图传薪」朱砂章',
    checkMode: 'story',
  },
  {
    id: 'seal-note',
    sealTitle: '边注题跋',
    title: '任务五 · 随处题跋一则',
    description: '点击右下角「随处题跋」，在任意页面或博物馆画面坐标上留下你的真实感受。',
    rewardNote: '盖下「边注题跋」朱砂章并写入后台',
    checkMode: 'note',
  },
  {
    id: 'seal-cocreate',
    sealTitle: '共笔长卷',
    title: '任务六 · 创作或续绘一卷',
    description: '在「共创画坊」发布一张个人铜版藏书票，或为港澳台百人共创长卷续绘一段。',
    rewardNote: '盖下「共笔长卷」朱砂章并永久陈列',
    checkMode: 'cocreate',
  },
];

export interface StoryChoice {
  id: string;
  label: string;
  archetype: '考据派' | '建筑派' | '漫游派' | '共创派';
  response: string;
}

export interface StoryChapter {
  id: string;
  chapterNo: string;
  title: string;
  character: string;
  role: string;
  regionHint: AtlasFocusMode;
  narrative: string;
  choices: StoryChoice[];
}

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'ch1',
    chapterNo: '第一回',
    title: '残卷现身：铜版舆图的缺印',
    character: '林修远',
    role: '铜版修复师 · 序幕',
    regionHint: 'china',
    narrative:
      '2026 年冬，一册标着《珠江与黑潮博物志》的古铜版册页被送入修复室。海图精确勾勒了香港维港、澳门半岛与台湾中央山脉，却独独缺失了六枚朱砂藏书印与数段边注——仿佛在等待后来的观览者亲手补完。',
    choices: [
      {
        id: 'ch1-a',
        label: '先核验古图上的建馆年代、藏品目录与文献出处',
        archetype: '考据派',
        response: '林修远颔首：「好眼力。考据是一切复刻的骨血，全中国九百零六座真实馆舍的年表与来源已为您展开。」',
      },
      {
        id: 'ch1-b',
        label: '先架起 3D 透视仪，测绘各馆最标志性的建筑天际线',
        archetype: '建筑派',
        response: '林修远笑道：「从倒 T 形、方鼎、银锥到单面山——每一座建筑本身，就是一件放大的展品。」',
      },
    ],
  },
  {
    id: 'ch2',
    chapterNo: '第二回',
    title: '维港石青：在红砖与新塔之间',
    character: '陈嘉敏',
    role: '维港建筑档案员 · 香港篇',
    regionHint: 'hong_kong',
    narrative:
      '穿过鲤鱼门与中环海风，陈嘉敏指着维港西岸新落成的两座巨构与老城区大馆红砖：“香港最迷人处，在于百余年殖民与岭南记忆并没有被抹去，而是与当代视觉文化彼此对望。”',
    choices: [
      {
        id: 'ch2-a',
        label: '沿西九文化区寻访香港故宫与 M+ 的当代张力',
        archetype: '建筑派',
        response: '「西九把古器形方鼎和像素立面并排放在海边，这是属于今日维港的对话。」',
      },
      {
        id: 'ch2-b',
        label: '走入新界与离岛村落，记录客家围屋与渔港记忆',
        archetype: '漫游派',
        response: '「上窑民俗、三栋屋、屏山邓族与海岛故事馆，恰恰是城市呼吸最慢的背面。」',
      },
    ],
  },
  {
    id: 'ch3',
    chapterNo: '第三回',
    title: '濠镜赭石：炮台与东望洋的钟声',
    character: '方伯伦',
    role: '濠镜海图收藏家 · 澳门篇',
    regionHint: 'macau',
    narrative:
      '石板路从大三巴牌坊斜向上通往大炮台。方伯伦展开一幅十七世纪葡式手绘海图：“不到四十平方公里却藏着六十座展馆与故居。有些已经悄然闭馆化作记忆——比如旧日的葡萄酒博物馆——而新的空间如保利美高梅博物馆又正在续写海丝传奇。”',
    choices: [
      {
        id: 'ch3-a',
        label: '同时记录已闭馆的历史遗痕，不让旧馆从舆图上消失',
        archetype: '考据派',
        response: '「记住曾经存在的展馆，正如记住已经沉入海底的旧航道，那是真正的档案良心。」',
      },
      {
        id: 'ch3-b',
        label: '在海图边注留下一句题跋，邀请下一个旅人接着写',
        archetype: '共创派',
        response: '「好极了。一座活的博物馆，从来不止策展人一人落款。」',
      },
    ],
  },
  {
    id: 'ch4',
    chapterNo: '第四回',
    title: '蓬莱黛绿：共笔补完最后一枚朱印',
    character: '阿浪 · 东海岸口述史守望者',
    role: '跨海收官 · 台湾与共创篇',
    regionHint: 'taiwan',
    narrative:
      '从台北外双溪到嘉义湖畔，从台南凤凰花影到台东史前玉器与澎湖金门离岛，黑潮把所有岛屿记忆串联成卷。阿浪将一支蘸满朱砂与石青的画笔递到你手中：“山海图谱缺的不是砖瓦，而是今天看展之人的笔迹。”',
    choices: [
      {
        id: 'ch4-a',
        label: '前往「共创画坊」，亲手为长卷续绘属于我的这一段',
        archetype: '共创派',
        response: '「落笔即成史。你的笔迹与藏书票已准备好被永久收录进舆图后台！」',
      },
      {
        id: 'ch4-b',
        label: '开启「导览路线」，独自踏遍离岛与山海间的冷门小馆',
        archetype: '漫游派',
        response: '「愿海风与灯塔照亮你的航路，别忘了在喜欢的馆页留下边注题跋。」',
      },
    ],
  },
];
