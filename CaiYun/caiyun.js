/*
 * 彩云天气 —— 单一入口脚本（Quantumult X）
 *
 * 一个文件两块，互不干涉：
 *   A. 会员相关：你手动搬入的 wf021325 版本内容，原样保留，本仓不维护、也不改动
 *   B. 去广告 / 去推广：QX-Rules 维护；抓包依据 2026-12-15 App 7.63.4，兼容 7.20.x 的「activities 套 items」组结构
 *
 * 2026-12-27 合并（三份脚本 → 一份）：
 *   · 去广告逻辑来自 caiyun-ad-clean.js
 *   · 从 caiyun-extra.js 吸收三条：
 *       1) capActivityInterval：活动位响应带 interval（服务端让缓存 30 天），超上限就压到 1 小时，
 *          否则改完规则 App 可能还在用旧 JSON
 *       2) removeSearchSuggestions：/v3/config 里删掉 search_suggestions（搜索推荐词）
 *       3) 保留下来的 tabbar 项一律 feature=false（页签不渲染）
 *   · 原 caiyun-ad-clean.js 的 A03/A08 整组清空、AD 卡位、弹窗、消息中心、轮播/官方活动/信息流全部保留
 *
 * 分流位置（B 段处理）：
 *   wrapper.cyapi.cn/v1/activity?type_id=…        活动位：会员引导卡 / 首页运营大图 / AI 语音 / 底栏小助手 / A08 会员年终钜惠
 *   starplucker.cyapi.cn/v3/config                页面卡片序列里的 AD 卡位 + search_suggestions
 *   starplucker.cyapi.cn/v3/config/cypage/…       条件弹窗（W08 会员过期提醒等）
 *   starplucker.cyapi.cn/v3/notification/message_center   消息中心广告
 *   starplucker.cyapi.cn/v3/operation/features    工具箱 / 发现页宫格
 *   starplucker.cyapi.cn/v3/operation/banners     发现页轮播
 *   starplucker.cyapi.cn/v3/campaigns             发现页官方活动
 *   starplucker.cyapi.cn/v3/operation/feeds       发现页信息流
 */

var huihui = {}, url = ($request && $request.url) || '';
var headers = ObjectKeys2LowerCase(($request && $request.headers) || {});
const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ2ZXJzaW9uIjoxLCJ1c2VyX2lkIjoiNWY1YmZjNTdkMmM2ODkwMDE0ZTI2YmI4Iiwic3ZpcF9leHBpcmVkX2F0IjoxNzA1MzMxMTY2LjQxNjc3MSwidmlwX2V4cGlyZWRfYXQiOjB9.h_Cem89QarTXxVX9Z_Wt-Mak6ZHAjAJqgv3hEY6wpps';

// ============================================================================
// A. 会员相关（手动搬入的内容，原样保留，不改动）
// ============================================================================
try {
    if (url.includes("/v2/user")) {
        let obj = JSON.parse($response.body);
        Object.assign(obj.result, {is_vip: true, svip_expired_at: 3742732800, vip_type: "s"});
        huihui.body = JSON.stringify(obj)
    } else if (/v1\/(satellite|nafp\/origin_images)/.test(url)) {
        huihui.headers = {...headers, 'device-token': token};
        if (compareVersions(headers['app-version'], '7.19.0') > 0) {
            huihui.headers['authorization'] = `Bearer ${token}`;
        }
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
} catch (e) {
    // A 段出错不阻断 B 段
}

// ============================================================================
// B. 去广告 / 去推广
// ============================================================================

const OPT = {
  removeMemberPromo: true,   // ① 会员引导卡（guide_svip / invite_svip）
  removeHomeOperation: true, // ② 首页大图运营位（operational / operational_show）与 AI 语音推广（aivoice）
  stripAichat: true,         // ③ 底栏「小助手」兜底：任何层级下的 name=aichat / ai_chat 或 type=tabbar 都摘掉
  clearA03: true,            // ③b A03 活动组整组清空（aichat / aivoice / operational 全在里面）
  clearA08: true,            // ③c A08 整组清空（2026-12-22 抓包：「会员年终钜惠」banner 就在这里）
  dropUnknownPromo: false,   // ③d 激进模式：活动位里认不出来的叶子全删，只留 KEEP_ACTIVITY 白名单
                             //     服务端换 type_id / 换名字时靠它兜底，代价是以后新增的功能入口会一起掉
  capActivityInterval: 3600, // ③e 活动位缓存上限（秒）：interval 超过这个值就压到它；填 0 = 不动
  removeToolbox: true,       // ④ 工具箱 / 发现页宫格（/v3/operation/features 的 data）
  keepFeatureTitles: [],     // ④b 宫格白名单：填空数组 = 整块清空；填 ['万年历'] = 只留这几项
  removeAdSlots: true,       // ⑤ 图片页 / 地图页卡片序列里的 AD 卡位（AD20/21/22、AD30/31/32）
  removeSearchSuggestions: true, // ⑤b /v3/config 里的搜索推荐词 search_suggestions
  removePopups: true,        // ⑥ 条件弹窗（会员过期提醒等）
  removeMessageAds: true,    // ⑦ 消息中心里的广告消息
  clearDiscoverBanners: true,    // ⑧ 发现页顶部轮播
  clearDiscoverCampaigns: true,  // ⑨ 发现页「官方活动」
  clearFeeds: true,              // ⑩ 发现页信息流整块清空
  feedsKeepArticles: false,      //    不想全清就 clearFeeds 改 false、这条改 true，只留「文章」分类
  debugDump: false,          // 排查：活动位命中但一条没删时，把原始响应打到日志（前 900 字）
  log: false                 // 排查：QX「日志」里能看到 [caiyun] 处理了哪个 url、删了几条
};

const MEMBER_PROMO = ['guide_svip', 'invite_svip'];
const HOME_PROMO = ['operational', 'operational_show', 'aivoice'];
const AI_NAME = /^(aichat|ai_chat|aichat_tab|aivoice)$/i;
const AD_PREFIX = 'AD';
const KEEP_ACTIVITY = ['limit', 'aqi', 'theme', 'rainfall_fcst', 'identity_tag'];

const count = { member: 0, home: 0, aichat: 0, a08: 0, tool: 0, adslot: 0, popup: 0, msg: 0, banner: 0, campaign: 0, feed: 0, unknown: 0 };

function isAichatItem(it) {
  const n = String((it && it.name) || '');
  const t = String((it && it.type) || '');
  return (OPT.stripAichat && AI_NAME.test(n)) || t === 'tabbar';
}

// 递归过滤 activities[] / items[]：叶子按 name 删，组（带 items）继续往里走
function filterList(list) {
  const kept = [];
  for (const it of list) {
    if (it && typeof it === 'object') {
      const n = String(it.name || '');
      if (isAichatItem(it)) { count.aichat++; continue; }
      if (OPT.removeMemberPromo && MEMBER_PROMO.indexOf(n) >= 0) { count.member++; continue; }
      if (OPT.removeHomeOperation && HOME_PROMO.indexOf(n) >= 0) { count.home++; continue; }
      if (Array.isArray(it.items)) it.items = filterList(it.items);
      if (OPT.dropUnknownPromo && !Array.isArray(it.items) && KEEP_ACTIVITY.indexOf(n) < 0) { count.unknown++; continue; }
      // 留下来的页签一律不渲染（caiyun-extra 的做法，比整组删更保守）
      if (String(it.type || '') === 'tabbar' && it.feature) it.feature = false;
    }
    kept.push(it);
  }
  return kept;
}

// 活动位缓存时长上限
function capInterval(container) {
  if (!OPT.capActivityInterval) return false;
  if (container && typeof container === 'object' && typeof container.interval === 'number'
      && container.interval > OPT.capActivityInterval) {
    container.interval = OPT.capActivityInterval;
    return true;
  }
  return false;
}

try {
  const obj = JSON.parse(huihui.body || $response.body);
  let dirty = false;

  if (OPT.log) console.log('[caiyun] url=' + url);

  const root = obj && obj.data !== undefined ? obj.data : obj;
  const isA03 = /[?&]type_id=A03(&|$)/.test(url);
  const isA08 = /[?&]type_id=A08(&|$)/.test(url);

  // ① ② ③ 活动位（/v1/activity）
  if (root && typeof root === 'object' && Array.isArray(root.activities)) {
    if (OPT.clearA03 && isA03) {
      // A03 整组清空：这组只有 aichat / aivoice / operational，整组给空数组，底栏小助手不再下发
      count.aichat += root.activities.length;
      root.activities = [];
    } else if (OPT.clearA08 && isA08) {
      // A08 整组清空：个人中心「会员年终钜惠」等推广 banner
      count.a08 = root.activities.length;
      root.activities = [];
    } else {
      root.activities = filterList(root.activities);
    }
    dirty = true;
  }
  // 活动位缓存上限（obj 与 obj.data 两层都看）
  if (capInterval(obj) | capInterval(obj && obj.data)) dirty = true;

  // ⑤ 页面卡片顺序 + 搜索推荐
  if (/\/v3\/config(\?|$)/.test(url) && root && typeof root === 'object') {
    if (OPT.removeAdSlots) {
      for (const key of ['pic_page_card_orders', 'map_page_card_orders']) {
        if (Array.isArray(root[key])) {
          const kept = [];
          for (const it of root[key]) {
            const n = String((it && it.name) || '');
            if (n.indexOf(AD_PREFIX) === 0) { count.adslot++; continue; }
            kept.push(it);
          }
          root[key] = kept;
          dirty = true;
        }
      }
    }
    if (OPT.removeSearchSuggestions) {
      if (obj && typeof obj === 'object' && 'search_suggestions' in obj) { delete obj.search_suggestions; dirty = true; }
      if (root && typeof root === 'object' && 'search_suggestions' in root) { delete root.search_suggestions; dirty = true; }
    }
  }

  // ④ 工具箱 / 宫格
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
    dirty = true;
  }

  // ⑥ 条件弹窗
  if (OPT.removePopups && /\/v3\/config\/cypage\//.test(url) && root && typeof root === 'object') {
    if (Array.isArray(root.popups) && root.popups.length) { count.popup += root.popups.length; root.popups = []; dirty = true; }
    if (Array.isArray(root.actions) && root.actions.length) { root.actions = []; dirty = true; }
    if (Array.isArray(root.results) && root.results.length) { root.results = []; dirty = true; }
  }

  // ⑦ 消息中心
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
    dirty = true;
  }

  // ⑧ 发现页轮播
  if (OPT.clearDiscoverBanners && /\/v3\/operation\/banners/.test(url) && obj && Array.isArray(obj.data)) {
    count.banner = obj.data.length;
    obj.data = [];
    dirty = true;
  }

  // ⑨ 发现页官方活动
  if (OPT.clearDiscoverCampaigns && /\/v3\/campaigns/.test(url) && obj && typeof obj === 'object') {
    if (Array.isArray(obj.campaigns)) { count.campaign = obj.campaigns.length; obj.campaigns = []; dirty = true; }
    else if (Array.isArray(obj.data)) { count.campaign = obj.data.length; obj.data = []; dirty = true; }
  }

  // ⑩ 发现页信息流
  if (/\/v3\/operation\/feeds/.test(url) && obj && Array.isArray(obj.data)) {
    if (OPT.clearFeeds) {
      count.feed = obj.data.length;
      obj.data = [];
      dirty = true;
    } else if (OPT.feedsKeepArticles) {
      const kept = obj.data.filter(function (it) { return it && it.category_name === '文章'; });
      count.feed = obj.data.length - kept.length;
      obj.data = kept;
      dirty = true;
    }
  }

  // 排查：活动位命中了却一条没删 → 结构和 7.63.4 不一样，把原文打出来
  if (OPT.debugDump && /\/v1\/activity/.test(url) && (count.aichat + count.member + count.home + count.a08 + count.unknown) === 0) {
    console.log('[caiyun][dump] ' + url + ' → ' + String($response.body).slice(0, 900));
  }

  if (OPT.log) {
    console.log('[caiyun] 会员卡=' + count.member + ' 运营位=' + count.home + ' 小助手=' + count.aichat +
                ' A08清空=' + count.a08 + ' 未知叶子=' + count.unknown +
                ' 工具箱/宫格=' + count.tool + ' 广告卡位=' + count.adslot +
                ' 弹窗=' + count.popup + ' 消息广告=' + count.msg +
                ' 轮播=' + count.banner + ' 官方活动=' + count.campaign + ' 信息流=' + count.feed);
  }

  if (dirty) huihui.body = JSON.stringify(obj);
} catch (e) {
  // 请求阶段没有 body、或响应不是 JSON：跳过 B 段，保留 A 段结果
}

$done(huihui);

function compareVersions(t, r) {
  "string" != typeof t && (t = "0"), "string" != typeof r && (r = "0");
  const e = t.split(".").map(Number), n = r.split(".").map(Number);
  for (let t = 0; t < Math.max(e.length, n.length); t++) {
    const r = e[t] || 0, i = n[t] || 0;
    if (r > i) return 1;
    if (r < i) return -1;
  }
  return 0;
}
function ObjectKeys2LowerCase(obj) {
  return Object.fromEntries(Object.entries(obj).map(([k, v]) => [k.toLowerCase(), v]));
}
