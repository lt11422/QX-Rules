// 彩云天气：清空「我的 → 工具箱」/ 发现页宫格、以及全部活动推广位（含 A03 底栏小助手 aichat、C01 会员引导卡）
var huihui = {}, url = $request.url || '';
if (url.includes('/operation/features')) {
  huihui.body = JSON.stringify({data: []});
} else if (url.includes('/v1/activity')) {
  // 严格返回空 activities，避免上游脚本在缺少 app-version 头时回的 [{"items":[{}]}] 让 tabbar 留空位
  huihui.body = JSON.stringify({status: 'ok', activities: []});
}
$done(huihui);
