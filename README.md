# QX-Rules

自用的 Quantumult X（圈 X）去广告重写规则与脚本，每个 App 一份 conf，脚本就在本仓。

只做两件事：把推广、广告、上报干掉；不伪造会员、不改 VIP 状态、不解锁付费内容。

---

## 一、总表

| App | 规则文件 | 添加位置 |
|---|---|---|
| 彩云天气 | `CaiYun.qx.conf` | 重写 → 引用 |
| 淘宝 | `Taobao/Taobao.qx.conf` | 重写 → 引用 |
| 京东 | `JD/JDPure.qx.conf` | 重写 → 引用 |
| 什么值得买 | `SMZDM/SMZDM.qx.conf` | 重写 → 引用 |
| 拼多多 | `PDD/PDDPure.qx.conf`（重写）+ `PDD/PDDPure.qx.filter.conf`（分流） | 重写 → 引用 / 分流 → 引用 |

脚本全部在本仓，conf 里已经是本仓地址，不用再手动改。

---

## 二、彩云天气（圈 X）

- 规则：`CaiYun.qx.conf`
- 脚本：`CaiYun/caiyun-ad-clean.js`
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/CaiYun.qx.conf
```

去掉了：会员引导卡（guide_svip / invite_svip）、首页运营大图、AI 语音推广、底栏「小助手」页签、图片/地图页的 AD 卡位（AD20~AD32）、会员过期弹窗、消息中心广告、发现页轮播与官方活动、工具箱那排入口、发现页信息流。

做不到：不碰天气本体、雷达图、地图瓦片、证书校验（拦了会白屏）。

---

## 三、淘宝（圈 X）

- 规则：`Taobao/Taobao.qx.conf`（纯规则，无脚本）
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/Taobao/Taobao.qx.conf
```

内容：37 条域名层拦截（fmz200 的 32 条 + 杏九 Surge 版里 QX 能表达的部分）+ 29 条 url 重写（开屏、弹窗、首页金刚区、信息流、消息页 AI 助手、购物车瀑布流、我的页、搜索页、商详页、下单确认、闪购、菜鸟驿站、订单/支付页）。

做不到：页内精修基本没戲——淘宝 mtop 走 TNet/XQUIC，明文看不到；上游用「拦 IP 段上无 SNI 的 TCP/UDP 443」逼它降级的玩法，圈 X 的 filter 没有 PROTOCOL、没有 SNI 条件，写不了。

---

## 四、京东（圈 X）

- 规则：`JD/JDPure.qx.conf`
- 脚本：`JD/JDPure.homekeep.js`（本仓）+ 上游大脚本 `JDPure.v20.js`
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/JD/JDPure.qx.conf
```

去掉了：开屏、弹窗/引导气泡/底栏角标/搜索框推广词、曝光与监控上报、HTTPDNS、刷视频活动页。

本 fork 的差异：首页不精简，只删广告楼层（图标排、金刚区、活动卡片、分类栏都保留）；秒送页（hours_home）与外卖信息流（hours_feeds_*）完全不碰，楼层、横幅、顶部图标、常点标签原样。顶栏「新品」默认不在白名单里，要它就在 App 内「去广告设置」里开开关。

---

## 五、什么值得买（圈 X）

- 规则：`SMZDM/SMZDM.qx.conf`
- 脚本：`SMZDM/smzdm-feed-ad-clean.js`
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/SMZDM/SMZDM.qx.conf
```

去掉了：信息流广告位（adx_template）、首页焦点图与天天领红包、好价页神价四宫格/券 banner/红包条/三标签、搜索页红包卡片、我的页新人福利与 banner、开屏、悬浮窗与挂件、发布页气泡、顶部「AI 小值」头像入口。

保留：首页兴趣金刚区留前 5 个（把那一行填满），搜索热榜默认不动，「我的 → 更多服务」不动（清了会被内置 5 项兑掉）。

---

## 六、拼多多（圈 X）

- 重写：`PDD/PDDPure.qx.conf`（11 条重写）
- 分流：`PDD/PDDPure.qx.filter.conf`（29 个 host + 5 条 ip-cidr + 5 条直连）
- 脚本：`PDD/PDDPure.homekeep.js`（本仓）+ 上游 `PDDPure.v13.js`
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/PDD/PDDPure.qx.conf
```

- 分流 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/PDD/PDDPure.qx.filter.conf
```

去掉了：开屏 splash、网页浮层弹窗、搜索热词、聊天/订单/收藏页底部推荐、商品页弹窗横幅、全屏弹窗层、悬浮领券条、多多视频红点。首页只删广告楼层与搜索框推广词，底栏 tab、金刚区、分类栏、模块顺序、皮肤都保留。

为什么分两份：QX 的「重写 → 引用」只解析重写与 MitM 段，`[filter_local]` 不会被加载；`host / ip-cidr / direct` 这类必须走「分流 → 引用」。真不想加两条链接，就把 filter 文件里那 39 行直接贴进配置文件 `[filter_local]`。

---

## 七、注意事项

1. 改完 conf 要「重载配置」（或关掉再开 QX），只点「资源更新」不会重载 `[mitm]` 主机表；脚本本体要「资源更新」，再杀进程冷启动一次。
2. 证书：设置 → MitM 里总开关打开、hostname 列表包含对应域名、证书已安装且已信任。
3. `[filter_local]` 只认 `reject` / `direct` / 节点名。写 `reject-200`、`reject-dict` 会被当成自定义策略名，QX 会自动建一个同名空策略组（功能不受影响，只是列表多一个）；`reject-*` 系列只在 `[rewrite_local]` 里成立。
4. `url reject` = 请求失败（连接被断）；`url reject-dict` = 返回合法空 JSON `{}`。分不清就用 reject-dict，不会触发重试。
5. `raw.githubusercontent.com` 抽风时，把 `raw.githubusercontent.com/` 换成 `cdn.jsdelivr.net/gh/`，`/main/` 换成 `@main/`。
6. 本仓不放整份 QX 配置文件：里面有 MITM 证书私钥（p12）和带 token 的订阅链接，公开仓库不合适。想要的话跟我说，我放脱敏版或建私有仓。

---

## 八、更新日志

- 2026-12-18：按 App 拆成独立 conf；脚本全部搬入本仓；删掉两份懒人汇总（`lazy.rewrite.conf` / `lazy.filter.conf`）
- 2026-12-17：建仓，淘宝合并 fmz200 域名层，京东秒送楼层恢复原样
