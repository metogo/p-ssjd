/**
 * 品类默认预设寿命配置
 *
 * 前端内置，不走数据库，减少网络请求
 * [Source: architecture.md#Data Architecture]
 */

/**
 * 品类 → 默认预设寿命（天）映射表
 */
export const CATEGORY_DEFAULTS: Record<string, number> = {
  '数码产品': 1095,    // 3 年
  '家用电器': 2555,    // 7 年
  '服装鞋包': 365,     // 1 年
  '家具': 3650,        // 10 年
  '运动器材': 730,     // 2 年
  '其他': 730,         // 2 年（默认）
}

export const CATEGORY_LIST = Object.keys(CATEGORY_DEFAULTS)

// 占位符色盘：低饱和度柔和色系，深色文字可读性好
const PLACEHOLDER_PALETTE = [
  { bg: 'rgba(88,  129, 87,  0.15)', text: '#3A5A40' },
  { bg: 'rgba(91,  141, 184, 0.15)', text: '#2E5F8A' },
  { bg: 'rgba(196, 149, 106, 0.15)', text: '#7A4F1E' },
  { bg: 'rgba(139, 115, 85,  0.15)', text: '#5C3D1A' },
  { bg: 'rgba(212, 149, 106, 0.15)', text: '#8C4A1A' },
  { bg: 'rgba(123, 175, 142, 0.15)', text: '#2D6B4A' },
  { bg: 'rgba(74,  101, 114, 0.15)', text: '#2A4A5A' },
  { bg: 'rgba(163, 177, 138, 0.15)', text: '#4A5E30' },
]

/**
 * 关键词 → Emoji 映射表
 * 按优先级从高到低排列，第一个匹配的生效
 */
const EMOJI_MAP: Array<{ keywords: string[]; emoji: string; bg: string }> = [
  // 手机 & 数码
  { keywords: ['iphone', '苹果手机'], emoji: '📱', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['手机', '电话'], emoji: '📱', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['ipad', '平板'], emoji: '📟', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['macbook', 'mac', '笔记本', '电脑', '台式', 'pc', 'laptop'], emoji: '💻', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['显示器', '屏幕', 'monitor'], emoji: '🖥️', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['键盘'], emoji: '⌨️', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['鼠标'], emoji: '🖱️', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['耳机', 'airpods', 'headphone'], emoji: '🎧', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['音响', '音箱', '喇叭', 'speaker'], emoji: '🔊', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['相机', '摄像', '拍照', 'camera'], emoji: '📷', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['游戏机', '手柄', 'ps5', 'ps4', 'xbox', 'switch', '任天堂'], emoji: '🎮', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['路由', 'wifi', '网络'], emoji: '📡', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['手表', '智能手表', 'watch', 'apple watch'], emoji: '⌚', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['充电', '充电宝', '电池'], emoji: '🔋', bg: 'rgba(91,141,184,0.12)' },
  // 家电
  { keywords: ['电视', 'tv', '电视机'], emoji: '📺', bg: 'rgba(123,175,142,0.12)' },
  { keywords: ['冰箱', '冰柜'], emoji: '🧊', bg: 'rgba(123,175,142,0.12)' },
  { keywords: ['洗衣机'], emoji: '🫧', bg: 'rgba(123,175,142,0.12)' },
  { keywords: ['空调', '暖气', '空气净化', '风扇', '电风扇'], emoji: '❄️', bg: 'rgba(123,175,142,0.12)' },
  { keywords: ['微波炉', '烤箱', '烤'], emoji: '🔥', bg: 'rgba(123,175,142,0.12)' },
  { keywords: ['咖啡机', '咖啡'], emoji: '☕', bg: 'rgba(123,175,142,0.12)' },
  { keywords: ['豆浆机', '榨汁机', '搅拌机'], emoji: '🥤', bg: 'rgba(123,175,142,0.12)' },
  { keywords: ['电饭锅', '电饭煲', '电锅'], emoji: '🍚', bg: 'rgba(123,175,142,0.12)' },
  { keywords: ['吸尘器', '扫地机', '扫地机器人'], emoji: '🧹', bg: 'rgba(123,175,142,0.12)' },
  { keywords: ['加湿器'], emoji: '💧', bg: 'rgba(123,175,142,0.12)' },
  // 服装鞋包
  { keywords: ['鞋', '运动鞋', '皮鞋', '靴子', '凉鞋', '拖鞋'], emoji: '👟', bg: 'rgba(196,149,106,0.12)' },
  { keywords: ['包', '背包', '钱包', '手提包', '旅行包', '行李箱', '行李'], emoji: '👜', bg: 'rgba(196,149,106,0.12)' },
  { keywords: ['外套', '夹克', '大衣', '羽绒服', '棉衣', '风衣'], emoji: '🧥', bg: 'rgba(196,149,106,0.12)' },
  { keywords: ['毛衣', '针织', '卫衣', '绒衫'], emoji: '🧶', bg: 'rgba(196,149,106,0.12)' },
  { keywords: ['裤', '牛仔裤', '短裤', '裙', '连衣裙'], emoji: '👖', bg: 'rgba(196,149,106,0.12)' },
  { keywords: ['t恤', '衬衫', '上衣', '衣服', '服装', '服饰', '衣物'], emoji: '👕', bg: 'rgba(196,149,106,0.12)' },
  { keywords: ['帽子', '棒球帽', '渔夫帽'], emoji: '🧢', bg: 'rgba(196,149,106,0.12)' },
  { keywords: ['眼镜', '太阳镜'], emoji: '👓', bg: 'rgba(196,149,106,0.12)' },
  { keywords: ['手套', '围巾'], emoji: '🧤', bg: 'rgba(196,149,106,0.12)' },
  // 家具
  { keywords: ['沙发'], emoji: '🛋️', bg: 'rgba(139,115,85,0.12)' },
  { keywords: ['床', '床垫', '枕头'], emoji: '🛏️', bg: 'rgba(139,115,85,0.12)' },
  { keywords: ['桌', '桌子', '餐桌', '书桌', '茶几'], emoji: '🪑', bg: 'rgba(139,115,85,0.12)' },
  { keywords: ['椅子', '椅', '凳'], emoji: '🪑', bg: 'rgba(139,115,85,0.12)' },
  { keywords: ['书架', '柜子', '衣柜', '鞋柜', '置物架'], emoji: '🗄️', bg: 'rgba(139,115,85,0.12)' },
  { keywords: ['灯', '台灯', '落地灯', '吊灯'], emoji: '💡', bg: 'rgba(139,115,85,0.12)' },
  { keywords: ['被子', '毯子', '棉被', '羽绒被'], emoji: '🛌', bg: 'rgba(139,115,85,0.12)' },
  { keywords: ['窗帘'], emoji: '🪟', bg: 'rgba(139,115,85,0.12)' },
  // 运动
  { keywords: ['跑步机', '健身', '哑铃', '杠铃', '健身器'], emoji: '🏋️', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['篮球'], emoji: '🏀', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['足球'], emoji: '⚽', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['羽毛球'], emoji: '🏸', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['乒乓球'], emoji: '🏓', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['网球'], emoji: '🎾', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['自行车', '单车', '电动车', '电单车'], emoji: '🚲', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['滑板', '轮滑', '溜冰'], emoji: '🛹', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['游泳', '泳镜', '泳衣'], emoji: '🏊', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['瑜伽', '瑜伽垫'], emoji: '🧘', bg: 'rgba(212,149,106,0.12)' },
  { keywords: ['钓鱼'], emoji: '🎣', bg: 'rgba(212,149,106,0.12)' },
  // 食品 & 日用
  { keywords: ['食品', '零食', '饮料', '保健品', '营养品', '奶粉'], emoji: '🥫', bg: 'rgba(88,129,87,0.12)' },
  { keywords: ['护肤', '化妆', '面膜', '口红', '香水', '洗面', '洗护'], emoji: '💄', bg: 'rgba(88,129,87,0.12)' },
  { keywords: ['药', '药品', '保健'], emoji: '💊', bg: 'rgba(88,129,87,0.12)' },
  // 交通
  { keywords: ['汽车', '车', '轿车', 'suv'], emoji: '🚗', bg: 'rgba(74,101,114,0.12)' },
  { keywords: ['摩托', '摩托车'], emoji: '🏍️', bg: 'rgba(74,101,114,0.12)' },
  // 乐器
  { keywords: ['吉他', '钢琴', '小提琴', '乐器', '鼓'], emoji: '🎸', bg: 'rgba(163,177,138,0.12)' },
  // 书籍 & 办公
  { keywords: ['书', '书籍', '课本', '杂志'], emoji: '📚', bg: 'rgba(91,141,184,0.12)' },
  { keywords: ['打印机', '复印机', '扫描仪'], emoji: '🖨️', bg: 'rgba(91,141,184,0.12)' },
]

/**
 * 根据物品名称匹配 Emoji，未命中时返回 null
 */
export function getNameEmoji(name: string): { emoji: string; bg: string } | null {
  if (!name) return null
  const lower = name.toLowerCase()
  for (const entry of EMOJI_MAP) {
    if (entry.keywords.some(kw => lower.includes(kw))) {
      return { emoji: entry.emoji, bg: entry.bg }
    }
  }
  return null
}

/**
 * 根据物品名称生成确定性首字占位符样式
 * 同一名称每次返回相同颜色，不依赖 category 分类
 */
export function getNamePlaceholder(name: string): { char: string; bg: string; text: string } {
  const char = name?.trim()?.[0] ?? '物'
  // 简单哈希：对名称字符编码求和，取模获得固定色槽
  let hash = 0
  for (let i = 0; i < (name?.length ?? 0); i++) {
    hash = (hash * 31 + (name?.charCodeAt(i) ?? 0)) >>> 0
  }
  const slot = hash % PLACEHOLDER_PALETTE.length
  return { char, ...PLACEHOLDER_PALETTE[slot] }
}

/**
 * 获取品类的默认预设寿命
 * @param category 品类名称
 * @returns 默认预设寿命（天），未知品类返回 730 天
 */
export function getDefaultLifespan(category: string): number {
  return CATEGORY_DEFAULTS[category] ?? 730
}
