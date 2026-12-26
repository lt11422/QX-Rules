// 彩云天气：按 name 精确删推广位（保留 A02 快捷入口、rainfall_fcst 降雨预报卡等功能项）
// 同时清空「我的 → 工具箱」/ 发现页宫格，并处理 api.caiyunapp.com 的底栏与会员推广位
var huihui = {}, url = $request.url || '';

// 需要删除的推广/会员引导卡片 name（参考彩云 7.61.1 抓包与旧版 caiyun-ad-clean.js）
var PROMO_NAMES = [
  'guide_svip',        // C01 会员引导卡
  'invite_svip',       // C01 邀请开会员
  'operational',       // A03 首页运营大图
  'operational_show',  // A03 首页运营位
  'aivoice',           // AI 语音推广
  'aichat'             // 底栏小助手（跨组按 name 摘掉）
  // 如需连「身份标签」会员小标一起删，可加入 'identity_tag'（默认保留）
];

function stripPromo(items) {
  if (!Array.isArray(items)) return items;
  return items.filter(function (it) {
    if (!it || typeof it !== 'object') return true;
    return PROMO_NAMES.indexOf(String(it.name || '')) === -1;
  });
}

if (url.includes('/operation/features')) {
  huihui.body = JSON.stringify({data: []});
} else if (url.includes('api.caiyunapp.com/v1/activity')) {
  // 参考 ishowshu/loon caiyun.lpx：底栏控制项与「我的」页会员推广位来自 api.caiyunapp.com
  try {
    var obj = JSON.parse($response.body);
    if (/[?&]type_id=A03(&|$)/.test(url)) {
      // A03 底栏：延长刷新间隔并把带 feature 的 tabbar 项关掉（天气助手 / 彩云AI / 小助手）
      if (obj && obj.interval) obj.interval = 2592000;
      if (obj && Array.isArray(obj.activities)) {
        obj.activities.forEach(function (group) {
          if (group && Array.isArray(group.items)) {
            group.items = stripPromo(group.items).map(function (it) {
              if (it && typeof it === 'object' && it.name && it.type && it.feature) {
                it.feature = false;
              }
              return it;
            });
          }
        });
      }
      huihui.body = JSON.stringify(obj);
    } else {
      // 其他 type_id：会员年终钜惠等会员推广横幅整组清空
      huihui.body = JSON.stringify({status: 'ok', activities: [{items: []}]});
    }
  } catch (e) {
    // 响应不是合法 JSON 时保持原样，不影响 App
  }
} else if (url.includes('/v3/config')) {
  // starplucker v3/config：删搜索推荐与广告卡片排序（Axx/C01），保留其余配置
  // 参考 Zeaphyou/Surge CaiyunWeather 模块（字段来源 RuCu6 等）
  try {
    var obj = JSON.parse($response.body);
    if (obj && typeof obj === 'object') {
      delete obj.search_suggestions;
      ['pic_page_card_orders', 'map_page_card_orders'].forEach(function (k) {
        if (Array.isArray(obj[k])) {
          obj[k] = obj[k].filter(function (it) {
            var n = it && typeof it === 'object' ? String(it.name || '') : '';
            return !/^(A[0-9]+|AD[0-9]+|C01)([^a-zA-Z0-9]|$)/.test(n);
          });
        }
      });
    }
    huihui.body = JSON.stringify(obj);
  } catch (e) {}
} else if (url.includes('/v1/activity')) {
  // wrapper.cyapi.cn：按 name 精确删；A03 底栏项是 activities 顶层 type=tabbar，
  // 需把 feature 置 false 才能去掉小助手（参考 Zeaphyou/Surge 模块）
  try {
    var obj = JSON.parse($response.body);
    if (obj && Array.isArray(obj.activities)) {
      obj.activities = stripPromo(obj.activities);
      obj.activities.forEach(function (group) {
        if (group && group.type === 'tabbar' && group.feature) group.feature = false;
        if (group && Array.isArray(group.items)) {
          group.items = stripPromo(group.items).map(function (it) {
            if (it && it.type === 'tabbar' && it.feature) it.feature = false;
            return it;
          });
        }
      });
      if (/[?&]type_id=A03(&|$)/.test(url) && obj.interval) obj.interval = 2592000;
    }
    huihui.body = JSON.stringify(obj);
  } catch (e) {
    // 响应不是合法 JSON 时保持原样，不影响 App
  }
}
$done(huihui);
