// 彩云天气：按 name 精确删推广位（保留 A02 快捷入口、rainfall_fcst 降雨预报卡等功能项）
// 同时清空「我的 → 工具箱」/ 发现页宫格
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
} else if (url.includes('/v1/activity')) {
  try {
    var obj = JSON.parse($response.body);
    if (obj && Array.isArray(obj.activities)) {
      obj.activities.forEach(function (group) {
        if (group && Array.isArray(group.items)) {
          group.items = stripPromo(group.items);
        }
      });
    }
    huihui.body = JSON.stringify(obj);
  } catch (e) {
    // 响应不是合法 JSON 时保持原样，不影响 App
  }
}
$done(huihui);
