/* 猫良 · 猫咪社区 — 站点内容数据 */

// 待领养 / 云养猫咪档案
const CATS = [
  {
    id: 1, code: 'ML-001', name: '奶糖', age: '2个月', gender: '妹妹', breed: '橘白田园猫',
    weight: '1.2kg', health: '健康，疫苗进行中', vaccine: true, sterilized: false,
    personality: '胆小但很黏人，熟悉后会主动求抱抱', habit: '爱吃炖鸡胸肉，喜欢暖暖的猫窝',
    story: '一窝四只中被救助的两只之一，从小在庄园长大，亲人又乖巧。',
    cover: '#F0DC96', photo: 'https://workbuddy-space-static.codebuddy.work/image/N1D30ZH4n9ahieMsNzSh6H.jpg', status: 'available', mode: 'adopt',
  },
  {
    id: 2, code: 'ML-002', name: '小花', age: '1岁', gender: '妹妹', breed: '中华田园猫',
    weight: '3.4kg', health: '健康，已体内外驱虫', vaccine: true, sterilized: true,
    personality: '温顺亲人，喜欢被摸下巴，会主动蹭人', habit: '不挑食，最爱晒太阳打盹',
    story: '在小区车库被发现时瘦得只剩骨架，经过两个月照顾已恢复活力。',
    cover: '#A9D5C6', photo: 'https://workbuddy-space-static.codebuddy.work/image/clgjRiWC0No3XpiCBRbIax.jpg', status: 'available', mode: 'adopt',
  },
  {
    id: 3, code: 'ML-003', name: '橘座', age: '3岁', gender: '哥哥', breed: '中华田园猫',
    weight: '6.1kg', health: '健康，已完成绝育', vaccine: true, sterilized: true,
    personality: '沉稳黏人，喜欢趴在窗台看鸟，不挑食', habit: '喜欢窗台晒太阳，爱吃小鱼干',
    story: '原主人搬迁无法带走，救助后体检一切正常。性格超好，适合有小孩的家庭。',
    cover: '#8BA8C4', photo: 'https://workbuddy-space-static.codebuddy.work/image/b7qLGdtoho9WxzIVQ8cEVv.jpg', status: 'available', mode: 'cloud',
  },
  {
    id: 4, code: 'ML-004', name: '雪球', age: '6个月', gender: '妹妹', breed: '白色田园猫',
    weight: '2.3kg', health: '健康，疫苗已打全', vaccine: true, sterilized: true,
    personality: '活泼好动，好奇心强，喜欢玩逗猫棒', habit: '喜欢暖暖的被窝，爱追毛线球',
    story: '冬天在垃圾桶旁被捡到，当时冻得发抖。现在是只小活泼。',
    cover: '#D9E4F5', photo: 'https://workbuddy-space-static.codebuddy.work/image/jvkLcr0daRycOgredmYqoF.jpg', status: 'available', mode: 'cloud',
  },
  {
    id: 5, code: 'ML-005', name: '煤球', age: '2岁', gender: '哥哥', breed: '黑色田园猫',
    weight: '4.6kg', health: '健康，已绝育', vaccine: true, sterilized: true,
    personality: '有点慢热，熟悉后非常黏人，喜欢安静陪伴', habit: '喜欢安静角落，爱喝流动水',
    story: '长期在小区流浪，绝育放养后决定找领养家庭。眼神特别温柔。',
    cover: '#8D99AE', photo: 'https://workbuddy-space-static.codebuddy.work/image/WQvgkwzyeMf8DMVrZ1I0x4.jpg', status: 'available', mode: 'adopt',
  },
  {
    id: 6, code: 'ML-006', name: '豆包', age: '8个月', gender: '哥哥', breed: '狸花田园猫',
    weight: '3.0kg', health: '健康，体内外已驱虫', vaccine: true, sterilized: true,
    personality: '聪明活泼，会听名字，喜欢和人互动', habit: '喜欢爬高，最爱纸箱',
    story: '在庄园后院发现时更是个小不点，如今已长成活力满满的小伙子。',
    cover: '#B8A99A', photo: 'https://workbuddy-space-static.codebuddy.work/image/0WG9nxj0rQQP449TjiicL7.jpg', status: 'available', mode: 'cloud',
  },
];

// 社区贴吧帖子
const POSTS = [
  { id: 1, author: '布丁妈妈', color: '#A9D5C6', tag: '养猫日常', title: '布丁今天终于愿意睡在我床边啦！', excerpt: '用了整整三个月，从躲床底到主动跳上床，这一步真的等了好久…', emoji: 'cat', likes: 128, comments: 24, date: '2小时前', hot: true },
  { id: 2, author: '志愿者阿禾', color: '#A8C99A', tag: '流浪救助', title: '下班路上遇到一只瘸腿的小橘，求助！', excerpt: '在路口绿化带发现，右后腿不敢着地，已经先带去医院检查了…', emoji: 'paw', likes: 96, comments: 41, date: '5小时前', hot: true },
  { id: 3, author: '橘子汽水', color: '#8BA8C4', tag: '养护科普', title: '新手养猫必看：第一周要准备的 10 样东西', excerpt: '整理了超全清单，猫砂盆、猫粮、猫抓板…附避坑指南，建议收藏！', emoji: 'book', likes: 302, comments: 58, date: '昨天', hot: false },
  { id: 4, author: '奶糖家', color: '#D9E4F5', tag: '领养反馈', title: '领养奶糖一个月啦，来交作业！', excerpt: '从躲在角落到到处巡视领地，现在已经是家里的小霸主了哈哈。', emoji: 'home', likes: 215, comments: 33, date: '昨天', hot: false },
  { id: 5, author: '猫良庄园', color: '#F0DC96', tag: '官方公告', title: '本周六庄园开放日，欢迎来撸猫！', excerpt: '可以近距离接触云养的猫咪，还有义卖市集和科普小课堂，免费参加～', emoji: 'sun', likes: 178, comments: 19, date: '2天前', hot: false },
  { id: 6, author: '小鱼干', color: '#B8C5E0', tag: '猫咪趣事', title: '我家猫半夜跑酷，监控拍到了这一幕…', excerpt: '凌晨三点，它像个小疯子一样在客厅来回冲刺，笑死我了。', emoji: 'moon', likes: 421, comments: 67, date: '3天前', hot: false },
];

// 公益活动 / 志愿者招募
const EVENTS = [
  { id: 1, title: '猫良庄园开放日', type: '线下活动', date: '2026-12-06 周六', place: '猫良生态庄园 · 阳光草坪', slots: 40, joined: 27, emoji: 'sun', color: '#F0DC96', desc: '走进庄园，近距离看看你云养的猫咪，参加义卖市集与科普小课堂。' },
  { id: 2, title: '流浪猫救助市集', type: '公益活动', date: '2026-12-13 周六', place: '社区中心广场', slots: 60, joined: 41, emoji: 'heart', color: '#A9D5C6', desc: '手作、义卖、领养咨询，所有收入用于流浪猫救助基金。' },
  { id: 3, title: '日常照料志愿者招募', type: '志愿者招募', date: '长期招募', place: '猫良生态庄园', slots: 15, joined: 9, emoji: 'paw', color: '#A8C99A', desc: '负责猫咪喂食、清洁与陪伴，每周至少半天，有志愿者培训。' },
  { id: 4, title: '猫咪急救科普讲座', type: '科普讲座', date: '2026-12-20 周六', place: '线上直播 + 庄园现场', slots: 100, joined: 63, emoji: 'book', color: '#D9E4F5', desc: '兽医志愿者分享常见疾病识别与应急处理，含互动答疑环节。' },
];

// AI 问答常见问题
const FAQS = [
  { q: '领养猫咪需要什么条件？', a: '需要年满 18 周岁、有稳定住所与收入，同意接受回访与绝育。具体以每只猫咪的送养要求为准。' },
  { q: '领养流程大概多久？', a: '一般 3–7 天：提交申请 → 电话沟通 → 家访审核 → 签订领养协议 → 接猫回家。' },
  { q: '云养的资金用在哪里？', a: '全部用于猫咪的猫粮、猫砂、疫苗、绝育与医疗。庄园每月公示资金使用明细与猫咪近况。' },
  { q: '可以参观庄园吗？', a: '可以！每周六开放日免费参观，也可在「公益预约」中报名其他活动。' },
  { q: '如何成为志愿者？', a: '在「公益预约」中找到志愿者招募，填写报名表，我们会联系你安排培训。' },
  { q: '猫咪生病了怎么办？', a: '请及时联系合作医院，我们为云养猫咪提供就医专项资助，并可协助报销。' },
];

// 五级权限体系
const ROLES = [
  { name: '游客', desc: '仅浏览内容，评论区与预约需注册', color: '#F1EFE8' },
  { name: '普通用户', desc: '发帖评论、私聊、预约、云养资助、AI 问答', color: '#EAF3DE' },
  { name: '会员', desc: '含普通用户全部权限，另享动态优先推送、活动优先报名、专属科普', color: '#DCEBF5' },
  { name: '志愿者', desc: '含普通权限，另可接收咨询转接、发布招募、线下签到、整理救助信息', color: '#E6F1FB' },
  { name: '管理员', desc: '全平台最高权限：内容审核、用户管理、资金统计、知识库编辑', color: '#EEEDFE' },
];

// 猫良的四季手记 · 志愿者与猫咪的四季陪伴
const SEASONS = [
  { key: 'spring', name: '春', en: 'SPRING', color: '#A8C99A', season: '春日 · 花开',
    photo: 'https://workbuddy-space-static.codebuddy.work/image/B4IZO3MsJO4oEIObXMJuOl.jpg',
    title: '草地上的第一次相遇',
    desc: '三月的草坪刚冒出新芽，志愿者蹲下身，橘白的小奶猫试探着靠近。春风里，一场温柔的相遇就这样开始了。',
    note: '春天是救助最忙的季节，也是新生命最容易出现的时候。' },
  { key: 'summer', name: '夏', en: 'SUMMER', color: '#F0D98A', season: '夏日 · 树荫',
    photo: 'https://workbuddy-space-static.codebuddy.work/image/EflKVGBVixsZJBdl02RQip.jpg',
    title: '树荫下的午后陪伴',
    desc: '阳光透过树叶洒下斑驳的光影，志愿者抱着白猫坐在院子里，一碗猫粮、一盆清水，是夏天最踏实的守候。',
    note: '夏日炎炎，补水与驱虫是志愿者们的日常功课。' },
  { key: 'autumn', name: '秋', en: 'AUTUMN', color: '#E0A96D', season: '秋日 · 落叶',
    photo: 'https://workbuddy-space-static.codebuddy.work/image/A1q6ndr879tVFEDjZvb1bS.jpg',
    title: '落叶里的梳理时光',
    desc: '金黄的银杏叶铺满台阶，狸花猫舒服地趴在志愿者腿上，一下一下的梳理，是秋天里最安静的治愈。',
    note: '换毛季里，志愿者会用梳子帮猫咪打理毛发，减少毛发打结。' },
  { key: 'winter', name: '冬', en: 'WINTER', color: '#8BA8C4', season: '冬日 · 暖阳',
    photo: 'https://workbuddy-space-static.codebuddy.work/image/6bRmWezkQBMKBd1bhoKxqi.jpg',
    title: '毛毯里的小小暖意',
    desc: '窗外飘着雪花，志愿者用毛毯裹住怕冷的小黑猫，它探出脑袋打量这个世界。冬天，我们给它们一个温暖的家。',
    note: '冬季是猫咪最容易受冻的时候，保暖与寄养是志愿者的重点。' },
];

// 平台数据
const PLATFORM_STATS = [
  { value: '1,286', label: '只猫咪找到家', suffix: '' },
  { value: '5,300', label: '位社区伙伴', suffix: '+' },
  { value: '86', label: '场公益活动', suffix: '' },
  { value: '100', label: '% 资金透明', suffix: '' },
];

// 社会价值数据（立意拔高：生态建设 + 社会建设 + 人与自然和谐共生）
const SOCIAL_VALUE_STATS = [
  { value: '120', suffix: '', label: '个社区流浪猫数量受控', icon: 'home' },
  { value: '68', suffix: '%', label: 'TNR 科学绝育普及率提升', icon: 'shield' },
  { value: '35', suffix: '吨', label: '绿色环保猫砂投入使用', icon: 'bowl' },
  { value: '2,000', suffix: '+', label: '小时生态巡护志愿服务', icon: 'paw' },
];

// 浏览器全局挂载（const 声明不会自动成为 window 属性）
if (typeof window !== 'undefined') {
  Object.assign(window, { CATS, POSTS, EVENTS, FAQS, ROLES, PLATFORM_STATS, SOCIAL_VALUE_STATS, SEASONS });
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { CATS, POSTS, EVENTS, FAQS, ROLES, PLATFORM_STATS, SOCIAL_VALUE_STATS, SEASONS };
}
