/*
 * 彩云天气 去广告 / 去推广 —— Quantumult X 脚本
 * 依据 2026-12-15 抓包（App 7.63.4 / iOS，user_type=paid）真实响应写成，
 * 并合并了 wf021325/qx 的 caiyun.js 里验证过的去广告做法（开屏接口、底栏小助手、发现页轮播 / 官方活动 / 信息流、宫格白名单）。
 *
 * 抓包里带推广内容的位置，一个脚本按 url 分流：
 *   wrapper.cyapi.cn/v1/activity?type_id=…        活动位配置：会员引导卡 / 首页大图运营位 / AI 语音推广 / 底栏小助手页签
 *   starplucker.cyapi.cn/v3/config                页面卡片顺序里夹着的 AD 卡位（AD20/21/22、AD30/31/32）
 *   starplucker.cyapi.cn/v3/config/cypage/…       条件弹窗：会员过期提醒（W08）等
 *   starplucker.cyapi.cn/v3/notification/message_center   消息中心里的广告消息
 *   starplucker.cyapi.cn/v3/operation/features    「我的 → 工具箱」那排功能入口（16 个）/ 发现页宫格
 *   starplucker.cyapi.cn/v3/operation/banners     发现页顶部轮播（运营推荐）
 *   starplucker.cyapi.cn/v3/campaigns             发现页「官方活动」
 *   starplucker.cyapi.cn/v3/operation/feeds       发现页信息流
 *
 * 识别依据（全部来自真实响应）：
 *   会员引导卡 → activities[].name ∈ {guide_svip, invite_svip}（type=card，点进去是会员页）
 *   首页运营位 → activities[].name ∈ {operational, operational_show}（type=homepic，运维大图）
 *   AI 语音推广 → activities[].name = aivoice（type=homepic / cardbtn）
 *   底栏小助手 → activities[].name = aichat、或 activities[].type = tabbar；A03 这一组 5 项全是推广，整组清空最干净，
 *               但新版可能把小助手撑到别的 type_id，所以再加一道兜底：任何组里出现 tabbar / aichat 都摘掉
 *   功能入口不能删 → limit / aqi / theme（A02 快捷入口）、rainfall_fcst（降雨预报卡）
 *   广告卡位   → /v3/config 的 pic_page_card_orders / map_page_card_orders 里 name 以 AD 开头的项
 *   条件弹窗   → cypage 的 popups / actions / results（例如「W08 会员过期提醒弹窗」）
 *
 * 2026-12-27 合并 wf021325/qx 旧 caiyun.js 时新增：
 *   stripAichat       底栏小助手兜底（跟 type_id 无关，不再依赖 A03 一定在）
 *   keepFeatureTitles 宫格白名单模式：只留指定 title，其余删；留空数组则整块清空（工具箱现状）
 */

const OPT = {
  removeMemberPromo: true,   // ① 会员引导卡（guide_svip / invite_svip）
  removeHomeOperation: true, // ② 首页大图运营位（operational / operational_show）与 AI 语音推广（aivoice）
  stripAichat: true,         // ③ 底栏「小助手」兜底：任何 type_id 下的 name=aichat 或 type=tabbar 都摘掉
  clearA03: true,            // ③b 底栏「小助手」：A03 活动组整组清空（aichat / aivoice / operational 全在里面）
  clearA08: true,            // ③c 个人中心活动位：A08 整组清空（2026-12-22 抓包新增「会员年终钜惠」banner，type_id=A08）
  removeToolbox: true,       // ④ 「我的 → 工具箱」那排功能入口 / 发现页宫格（/v3/operation/features 的 data）
  keepFeatureTitles: [],     // ④b 宫格白名单：填入 title（如 '万年历'）就只留这几项；留空 = 整块清空（默认，工具箱已去掉）
  removeAdSlots: true,       // ⑤ 图片页 / 地图页卡片序列里的 AD 广告卡位（AD20/21/22、AD30/31/32）
  removePopups: true,        // ⑥ 条件弹窗（会员过期提醒等）
  removeMessageAds: true,    // ⑦ 消息中心里的广告消息
  clearDiscoverBanners: true,    // ⑧ 发现页顶部轮播（运营推荐）
  clearDiscoverCampaigns: true,  // ⑨ 发现页「官方活动」
  clearFeeds: true,              // ⑩ 发现页信息流整块清空（data 置空）
  feedsKeepArticles: false,      //    不想全清就把 clearFeeds 改 false、这条改 true，只留「文章」分类
  log: false                 // 排查时改 true：QX「日志」里能看到 [caiyun] 处理了哪个 url、删了几条
};

const MEMBER_PROMO = ['guide_svip', 'invite_svip'];
const HOME_PROMO = ['operational', 'operational_show', 'aivoice'];
const AD_PREFIX = 'AD';

const count = { member: 0, home: 0, aichat: 0, a08: 0, tool: 0, adslot: 0, popup: 0, msg: 0, banner: 0, campaign: 0, feed: 0 };
const url = ($request && $request.url) || '';

try {
  const obj = JSON.parse($response.body);

  if (OPT.log) console.log('[caiyun] url=' + url);

  const root = obj && obj.data !== undefined ? obj.data : obj;
  const isA03 = /[?&]type_id=A03(&|$)/.test(url);
  const isA08 = /[?&]type_id=A08(&|$)/.test(url);

  // ① ② ③ 活动位（/v1/activity）：按 activities[].name 精确删，功能入口一个不动
  if (root && Array.isArray(root.activities)) {
    // A03 整组清空：这组只有 aichat（小助手）/ aivoice / operational，跟上游一样直接给空数组，
    // 清空后底栏那个「小助手」入口不再下发，客户端自然不显示
    if (OPT.clearA03 && isA03) {
      count.aichat = root.activities.length;
      root.activities = [];
    } else if (OPT.clearA08 && isA08) {
      // A08 是个人中心活动位（会员年终钜惠等推广 banner），整组清空
      count.a08 = root.activities.length;
      root.activities = [];
    } else {
      const kept = [];
      for (const it of root.activities) {
        const n = String((it && it.name) || '');
        const t = String((it && it.type) || '');
        // 兜底：不论挂在哪个 type_id 下，底栏页签（type=tabbar / name=aichat）一律摘掉
        if (OPT.stripAichat && (n === 'aichat' || t === 'tabbar')) { count.aichat++; continue; }
        if (OPT.removeMemberPromo && MEMBER_PROMO.indexOf(n) >= 0) { count.member++; continue; }
        if (OPT.removeHomeOperation && HOME_PROMO.indexOf(n) >= 0) { count.home++; continue; }
        kept.push(it);
      }
      root.activities = kept;
    }
  }

  // ⑤ 页面卡片顺序（/v3/config）：把 name 以 AD 开头的广告卡位从序列里摘掉，其余卡片顺序不变
  if (OPT.removeAdSlots && /\/v3\/config(\?|$)/.test(url) && root && typeof root === 'object') {
    for (const key of ['pic_page_card_orders', 'map_page_card_orders']) {
      if (Array.isArray(root[key])) {
        const kept = [];
        for (const it of root[key]) {
          const n = String((it && it.name) || '');
          if (n.indexOf(AD_PREFIX) === 0) { count.adslot++; continue; }
          kept.push(it);
        }
        root[key] = kept;
      }
    }
  }

  // ④ 工具箱 / 宫格（/v3/operation/features）：keepFeatureTitles 为空就整块清空，否则只留白名单 title
  if (OPT.removeToolbox && /\/v3\/operation\/features/.test(url) && obj && Array.isArray(obj.data)) {
    if (OPT.keepFeatureTitles.length) {
      const allow = OPT.keepFeatureTitles;
      const kept = obj.data.filter(function (it) { return it && allow.indexOf(String(it.title || '')) >= 0; });
      count.tool = obj.data.length - kept.length;
      obj.data = kept;
    } else {
      count.tool = obj.data.length;
      obj.data = [];
    }
  }

  // ⑥ 条件弹窗（/v3/config/cypage/…）：popups 是弹窗本体，actions / results 是它的调度与结果，一起清
  if (OPT.removePopups && /\/v3\/config\/cypage\//.test(url) && root && typeof root === 'object') {
    if (Array.isArray(root.popups) && root.popups.length) { count.popup += root.popups.length; root.popups = []; }
    if (Array.isArray(root.actions) && root.actions.length) { root.actions = []; }
    if (Array.isArray(root.results) && root.results.length) { root.results = []; }
  }

  // ⑦ 消息中心：带 ad_ 字段或 type 是广告/推广的消息删掉，系统通知保留
  if (OPT.removeMessageAds && /\/v3\/notification\/message_center/.test(url) && root && Array.isArray(root.messages)) {
    const kept = [];
    for (const m of root.messages) {
      const s = JSON.stringify(m || {});
      const t = String((m && (m.type || m.msg_type)) || '').toLowerCase();
      if (s.indexOf('"ad_') >= 0 || t === 'ad' || t === 'advert' || t === 'promotion') { count.msg++; continue; }
      kept.push(m);
    }
    const removed = root.messages.length - kept.length;
    root.messages = kept;
    if (removed > 0 && typeof root.unread_count === 'number') {
      root.unread_count = Math.max(0, root.unread_count - removed);
    }
  }

  // ⑧ 发现页顶部轮播：整块清掉，只剩空 data，运营推文不再占着首页/发现页第一屏
  if (OPT.clearDiscoverBanners && /\/v3\/operation\/banners/.test(url) && obj && Array.isArray(obj.data)) {
    count.banner = obj.data.length;
    obj.data = [];
  }

  // ⑨ 发现页「官方活动」：campaigns 清空，活动卡片不再出现
  if (OPT.clearDiscoverCampaigns && /\/v3\/campaigns/.test(url) && obj && typeof obj === 'object') {
    if (Array.isArray(obj.campaigns)) { count.campaign = obj.campaigns.length; obj.campaigns = []; }
    else if (Array.isArray(obj.data)) { count.campaign = obj.data.length; obj.data = []; }
  }

  // ⑩ 发现页信息流：clearFeeds 为 true 就整块清空；否则 feedsKeepArticles 为 true 时只留「文章」分类
  if (/\/v3\/operation\/feeds/.test(url) && obj && Array.isArray(obj.data)) {
    if (OPT.clearFeeds) {
      count.feed = obj.data.length;
      obj.data = [];
    } else if (OPT.feedsKeepArticles) {
      const kept = obj.data.filter(function (it) { return it && it.category_name === '文章'; });
      count.feed = obj.data.length - kept.length;
      obj.data = kept;
    }
  }

  if (OPT.log) {
    console.log('[caiyun] 会员卡=' + count.member + ' 运营位=' + count.home + ' 小助手=' + count.aichat +
                ' A08清空=' + count.a08 +
                ' 工具箱/宫格=' + count.tool + ' 广告卡位=' + count.adslot +
                ' 弹窗=' + count.popup + ' 消息广告=' + count.msg +
                ' 轮播=' + count.banner + ' 官方活动=' + count.campaign + ' 信息流=' + count.feed);
  }
  $done({ body: JSON.stringify(obj) });
} catch (e) {
  $done({});   // 解析失败原样放过，避免页面异常
}
 */
var huihui = {}, url = $request.url, headers = ObjectKeys2LowerCase($request.headers);
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2ZXJzaW9uIjoxLCJ1c2VyX2lkIjoiNWY1YmZjNTdkMmM2ODkwMDE0ZTI2YmI4Iiwic3ZpcF9leHBpcmVkX2F0IjoxNzA1MzMxMTY2LjQxNjc3MSwidmlwX2V4cGlyZWRfYXQiOjB9.h_Cem89QarTXxVX9Z_Wt-Mak6ZHAjAJqgv3hEY6wpps';
if (url.includes("/v2/user")) {
    let obj = JSON.parse($response.body);
    Object.assign(obj.result, {is_vip: true, svip_expired_at: 3742732800, vip_type: "s"});
    huihui.body = JSON.stringify(obj)
} else if (/v1\/(satellite|nafp\/origin_images)/.test(url)) {
    huihui.headers = {...headers, 'device-token': token};
    if (compareVersions(headers['app-version'], '7.19.0') > 0) {
        huihui.headers['authorization'] = `Bearer ${token}`;
    }
} else if (url.includes('v1/activity')) {
    const body = compareVersions(headers['app-version'], '7.20.0') < 0 ? '{"status":"ok","activities":[{"items":[{}]}]}' : '{"status":"ok","activities":[]}';
    huihui.body = body;
} else if (url.includes('/user_detail')) {
    const obj = JSON.parse($response.body);
    Object.assign(obj.vip_info.svip, {is_auto_renewal: true, expires_time: '3742732800'});
    huihui.body = JSON.stringify(obj)
} else if (url.includes('starplucker.cyapi.cn/v3/')) {
    if (!url.includes('starplucker.cyapi.cn/v3/favorite_places')) {
        headers['authorization'] = `Bearer ${token}`;
        huihui.headers = headers;
    }
}

// 轮播
if (url.includes('/operation/banners')) {
    huihui.body = `{"data": [{"avatar": "https://cdn-w.caiyunapp.com/p/app/operation/prod/banner/668502d5c3a2362582a2a5da/d9f198473e7f387d13ea892719959ddb.jpg","url": "https://cdn-w.caiyunapp.com/p/app/operation/prod/article/66850143c3a2362582a2a5d9/index.html","title": "暴雨来袭，这些避险“秘籍”你学会了吗？","banner_type": "article"}],"interval": 5000}`
}
// 宫格
if (url.includes('/operation/features')) {
    //const obj = JSON.parse($response.body);
    //obj.data = obj?.data.filter(item => item?.title !== '水汽之旅' && item?.title !== '生活指数');
    huihui.body = `{"data":[{"avatar":"https://cdn-w.caiyunapp.com/p/app/operation/prod/feature/66a881fbd428d25287131ed0/7c0bc08d8bde602523220d05c3a1f148.png","url":"https://h5.caiyunapp.com/calender","title":"万年历","feature_type":"","badge_type":""},{"avatar":"https://cdn-w.caiyunapp.com/p/app/operation/prod/feature/665579a9a16f650e019e41b0/37f5cb7e2e4bd46fe5162e8adf8cd9ff.png","url":"cy://page_driving_weather","title":"驾驶天气","feature_type":"","badge_type":""},{"avatar":"https://cdn-w.caiyunapp.com/p/app/operation/prod/feature/6556d0853aad9a16ec615563/f3d65d4e56a01de218d51bd57f236a03.png","url":"cy://page_cycling_weather","title":"骑行天气","feature_type":"","badge_type":""},{"avatar":"https://cdn-w.caiyunapp.com/p/app/operation/prod/feature/64100001aa27c7a808e3d3fd/f0377e1e49e60a2dd4d19a095c3273be.png","url":"cy://page_index_fish","title":"钓鱼指数","feature_type":"","badge_type":""},{"avatar":"https://cdn-w.caiyunapp.com/p/app/operation/prod/feature/642555ed55a01b072a6db687/ee2c1efe31ba36445779ae940c5c6901.png","url":"cy://page_index_clothing","title":"穿衣指数","feature_type":"","badge_type":""},{"avatar":"https://cdn-w.caiyunapp.com/p/app/operation/prod/feature/668cf839367625ff6748e635/3e2f27c8642a8e1a49f9619878194845.png","url":"cy://page_earthquake_view","title":"地震地图","feature_type":"","badge_type":""},{"avatar":"https://cdn-w.caiyunapp.com/p/app/operation/prod/feature/66f50b56908a75e646cf76df/1de5a65fc905b2a26c260a377bfa24c2.png","url":"https://h5.caiyunapp.com/mountain-view/list","title":"登山天气","feature_type":"","badge_type":"","badge":""},{"avatar":"https://cdn-w.caiyunapp.com/p/app/operation/prod/feature/66f50fdb908a75e646cf76e1/a57e9c6400ab6c407d565e354d3347a8.png","url":"cy://page_tide_view","title":"60天潮汐","feature_type":"","badge_type":""}]}`
}
// 官方活动
if (url.includes('starplucker.cyapi.cn/v3/campaigns')) {
    huihui.body = `{"campaigns": []}`
}
//瀑布流
if (url.includes('/operation/feeds')) {
    const obj = JSON.parse($response.body);
    obj.data = obj?.data.filter(item => item?.category_name == '文章');
    huihui.body = JSON.stringify(obj)
}
$done(huihui);

function compareVersions(t,r){"string"!=typeof t&&(t="0"),"string"!=typeof r&&(r="0");const e=t.split(".").map(Number),n=r.split(".").map(Number);for(let t=0;t<Math.max(e.length,n.length);t++){const r=e[t]||0,i=n[t]||0;if(r>i)return 1;if(r<i)return-1}return 0}
function ObjectKeys2LowerCase(obj){return Object.fromEntries(Object.entries(obj).map(([k,v])=>[k.toLowerCase(),v]))};



















//eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2ZXJzaW9uIjoxLCJ1c2VyX2lkIjoiNWY1YmZjNTdkMmM2ODkwMDE0ZTI2YmI4Iiwic3ZpcF9leHBpcmVkX2F0IjoxNzA1MzMxMTY2LjQxNjc3MSwidmlwX2V4cGlyZWRfYXQiOjB9.h_Cem89QarTXxVX9Z_Wt-Mak6ZHAjAJqgv3hEY6wppslet //eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2ZXJzaW9uIjoxLCJ1c2VyX2lkIjoiNWY1YmZjNTdkMmM2ODkwMDE0ZTI2YmI4Iiwic3ZpcF9leHBpcmVkX2F0IjoxNjc0MjI3MTY2LjQxNjc3MSwidmlwX2V4cGlyZWRfYXQiOjB9.wbgfCRp3W9zEvzEYsiWxerta4G-d-b0qlYCcilevOKY
