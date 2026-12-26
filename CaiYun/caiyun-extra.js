// 彩云天气：清空「我的 → 工具箱」/ 发现页宫格
var huihui = {};
if ($request.url.includes('/operation/features')) {
  huihui.body = JSON.stringify({data: []});
}
$done(huihui);
