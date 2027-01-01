# QX-Rules

自用的 Quantumult X（圈 X）去广告重写规则与脚本。全部 conf 放在仓库根目录，脚本放各自的 App 文件夹。

> **参数开关（2027-01-01 起）**：全部 `.qx.conf` 已加资源解析器参数开关。需要 Quantumult X **build 993+** 并开启新版资源解析器，更新资源后在资源的「可视化」面板里按功能拨开关（如开屏广告、弹窗、信息流清理）。开关默认开启（原注释掉的可选规则默认关闭），不调开关时行为与之前完全一致。直连规则与 `[mitm] hostname` 不受开关控制。

---

## 一、总表

| App | 规则文件（根目录） | 添加位置 | 脚本 |
|---|---|---|---|
| 彩云天气 | `CaiYun.qx.conf` | 重写 → 引用 | `CaiYun/caiyun.js` |
| 淘宝 | `Taobao.qx.conf` | 重写 → 引用 | 无（纯规则） |
| 京东 | `JDPure.qx.conf` | 重写 → 引用 | `JD/JDPure.homekeep.js` + 上游 v20 |
| 什么值得买 | `SMZDM.qx.conf` | 重写 → 引用 | `SMZDM/smzdm-feed-ad-clean.js` |
| 拼多多 | `PDDPure.qx.conf` + `PDDPure.qx.filter.conf` | 重写 / 分流 → 引用 | `PDD/PDDPure.homekeep.js` + 上游 v13 |
| 中国联通 | `Unicom.qx.conf` | 重写 → 引用 | 本仓 Loon-Rules `Unicom/` 脚本 |
| 12306 | `12306.qx.conf` | 重写 → 引用 | 本仓 Loon-Rules `12306/12306.js` |
| 高德地图 | `AmapPure.qx.conf` | 重写 → 引用 | 上游 `Amap/AmapPure.v6.js` |
| 酷安 | `Coolapk.qx.conf` | 重写 → 引用 | `Coolapk/coolapk.js` |
| 汽水音乐 | `QiShuiMusic.qx.conf` | 重写 → 引用 | `QiShuiMusic/qishui.js` |

自己写的 3 个脚本（JDPure.homekeep / smzdm / PDDPure.homekeep）已全部在本仓，conf 里就是本仓地址；彩云天气的 `CaiYun/caiyun.js` 为原样搬运自 wf021325/qx；上游大脚本（JDPure.v20.js、PDDPure.v13.js、AmapPure.v6.js）仍指 Hey-sayiwanna / Surge-Modules，方便跟上更新。

---

## 二、彩云天气

- 规则：`CaiYun.qx.conf`；脚本：`CaiYun/caiyun.js`（搬运自 wf021325/qx）
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/CaiYun.qx.conf
```

2026-12-27 起 `CaiYun.qx.conf` 已与上游 `wf021325/qx` 的 `js/caiyun.js` 规则完全对齐（18 条重写 + `[mitm] hostname = *.cyapi.cn`），脚本为本仓原样搬运的 `CaiYun/caiyun.js`，效果与直接使用上游链接一致。

当前规则覆盖：
- 开屏广告、限时福利 Svip、亲友卡、账号迁移提示、会员限时弹窗、通知广告、发现页轮播/宫格/官方活动/信息流等 reject-dict 与脚本改写。
- `/v1/activity` 回空 activities（含小助手、首页运营位、AI 语音推广等）；`/v3/config`、`/v3/operation/features`、`/v3/campaigns`、`/v3/operation/feeds` 由脚本处理。
- `/v2/user`、`/user_detail` 伪造会员状态；卫星云图/48 小时预报等注入 header，`starplucker.cyapi.cn/v3/` 注入脚本内置的 Bearer token —— 这些不是去广告，属于伪造会员/借用他人 token，请自行评估风险；要稳妥使用请开会员。

- 2026-12-27 按界面反馈清空推广位：`CaiYun/caiyun-extra.js` 让 `/v3/operation/features` 返回 `{"data":[]}`（工具箱/宫格整块消失），`/v1/activity` 改为按 `name` 精确删 `guide_svip`、`invite_svip`、`operational`、`operational_show`、`aivoice`、`aichat`（保留 A02 快捷入口、`rainfall_fcst` 降雨预报卡及以后新增的功能卡片；如需连会员身份小标 `identity_tag` 一起删，在脚本名单里加一行即可）。
- 2026-12-27 抓包补强：`[filter_local]` 整域拦 `ad.cyapi.cn`（挡掉 `ad.cyapi.cn/v2/log` 上报）；`cypage` 弹窗改为整段 `reject-dict`，清掉「27年元旦限时特惠」「W08会员过期提醒弹窗」等漏网推广弹窗。

- 2026-12-27 第二份抓包：拦截「奖励计划 → 分享得SVIP」的 `h5.caiyunapp.com/invite-reward` 页面、`biz.cyapi.cn/api/v1/invitation_campaign/*` 与相关易盾/Sentry 风控上报。

- 2026-12-27 参考 `ishowshu/loon` 的 `caiyun.lpx`：底栏小助手与「我的」页「会员年终钜惠」横幅实际由 `api.caiyunapp.com/v1/activity` 下发（此前 `[mitm]` 只开了 `*.cyapi.cn` 未解密该域名）。现加入 `api.caiyunapp.com` 解密：A03 底栏把 `interval` 设为 2592000 并将带 `feature` 的 tabbar 项设为 `false`（小助手消失且不破坏底栏布局），其他 `type_id` 清空以去掉会员推广横幅；同时补拦 `abyss.cyapi.cn`、`starplucker.cyapi.cn/v3/operation/homefeatures`。`wrapper.cyapi.cn/v1/activity` 仍按 `name` 精确删，保留 A02 与降雨预报卡。

（原自写去广告版 `caiyun-ad-clean.js` 已删除，其精准删卡位、`keepFeatureTitles` 等设计不再生效。）

---

## 三、淘宝

- 规则：`Taobao.qx.conf`（纯规则，无脚本）
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/Taobao.qx.conf
```

内容：37 条域名层拦截（fmz200 的 32 条 + 杏九 Surge 版里 QX 能表达的部分）+ 29 条 url 重写（开屏、弹窗、首页金刚区、信息流、消息页 AI 助手、购物车瀑布流、我的页、搜索页、商详页、下单确认、闪购、菜鸟驿站、订单/支付页）。

做不到：页内精修基本没戲——mtop 走 TNet/XQUIC，明文看不到；上游用「拦 IP 段上无 SNI 的 TCP/UDP 443」逼它降级的玩法，QX 的 filter 没有 PROTOCOL、没有 SNI 条件，写不了。

---

## 四、京东

- 规则：`JDPure.qx.conf`；脚本：`JD/JDPure.homekeep.js`（本仓）+ 上游 `JDPure.v20.js`
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/JDPure.qx.conf
```

去掉了：开屏、弹窗/引导气泡/底栏角标/搜索框推广词、曝光与监控上报、HTTPDNS、刷视频活动页。

本 fork 的差异：首页不精简，只删广告楼层（图标排、金刚区、活动卡片、分类栏都保留）；秒送页（hours_home）与外卖信息流（hours_feeds_*）完全不碰，楼层、横幅、顶部图标、常点标签原样。顶栏「新品」默认不在白名单，要它就在 App 内「去广告设置」开开关。

---

## 五、什么值得买

- 规则：`SMZDM.qx.conf`；脚本：`SMZDM/smzdm-feed-ad-clean.js`
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/SMZDM.qx.conf
```

去掉了：信息流广告位（adx_template）、首页焦点图与天天领红包、好价页神价四宫格/券 banner/红包条/三标签、搜索页红包卡片、我的页新人福利与 banner、开屏、悬浮窗与挂件、发布页气泡、顶部「AI 小值」头像入口。

保留：首页兴趣金刚区留前 5 个（把那一行填满），搜索热榜不动，「我的 → 更多服务」不动（清了会被内置 5 项兑掉）。

---

## 六、拼多多

- 重写：`PDDPure.qx.conf`（11 条）；分流：`PDDPure.qx.filter.conf`（29 个 host + 5 条 ip-cidr + 5 条直连）
- 脚本：`PDD/PDDPure.homekeep.js`（本仓）+ 上游 `PDDPure.v13.js`
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/PDDPure.qx.conf
```

- 分流 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/PDDPure.qx.filter.conf
```

去掉了：开屏 splash、网页浮层弹窗、搜索热词、聊天/订单/收藏页底部推荐、商品页弹窗横幅、全屏弹窗层、悬浮领券条、多多视频红点。首页只删广告楼层与搜索框推广词，底栏 tab、金刚区、分类栏、模块顺序、皮肤都保留。

为什么分两份：QX 的「重写 → 引用」只解析重写与 MitM 段，`[filter_local]` 不会被加载；`host / ip-cidr / direct` 必须走「分流 → 引用」。不想加两条，就把 filter 文件里那 39 行直接贴进配置文件 `[filter_local]`。

---

## 七、高德地图

- 规则：`AmapPure.qx.conf`；脚本：上游 `Amap/AmapPure.v6.js`
- 重写 → 引用添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/AmapPure.qx.conf
```

去掉了：开屏广告（固定回「没有开屏」）、首页推送流里的打车卡与双列卡、扫街榜/城市动态信息流、打车页活动横幅与券包弹窗、顶部券包横条、我的页达人任务与活动卡、地图推荐气泡与顶部投放消息、订单/搜索/导航页纯推广接口；另外把阿里内网与 HTTPDNS 明文请求直接拒掉，启动少等 10 秒。

不动：导航、路线规划、搜索、打车下单、公交、定位、离线地图、探索页。

注意：高德是 QX 原生语法，不靠资源解析器硬转；如果你懒人配置里已经引了墨鱼版 `AmapAds.conf`，两套别同时开（会重复改写同一批接口）。

---

## 八、注意事项

1. 改完 conf 要「重载配置」（或关掉再开 QX），只点「资源更新」不会重载 `[mitm]` 主机表；脚本本体要「资源更新」，再杀进程冷启动一次。
2. 证书：设置 → MitM 里总开关打开、hostname 列表包含对应域名、证书已安装且已信任。
3. `[filter_local]` 只认 `reject` / `direct` / 节点名。写 `reject-200`、`reject-dict` 会被当成自定义策略名，QX 会自动建一个同名空策略组（功能不受影响，只是列表多一个）；`reject-*` 系列只在 `[rewrite_local]` 里成立。
4. `url reject` = 请求失败（连接被断）；`url reject-dict` = 返回合法空 JSON `{}`。分不清就用 reject-dict，不会触发重试。
5. `raw.githubusercontent.com` 抽风时，把 `raw.githubusercontent.com/` 换成 `cdn.jsdelivr.net/gh/`，`/main/` 换成 `@main/`。
6. 本仓不放整份 QX 配置文件：里面有 MITM 证书私钥（p12）和带 token 的订阅链接，公开仓库不合适。

---

## 九、更新日志

### 2027-01-02
- 汽水音乐去广告 v2.0（QiShuiMusic.qx.conf + QiShuiMusic/qishui.js，按 2027-01-01 抓包复核，汽水音乐 15.2.0 / HAR 513 条）：
  - 修视频开屏漏放：旧脚本只过滤 creative_type=1 的图片开屏，4 次 dsp/retrieve 里 3 次是 creative_type=2 的视频开屏；改为 ad_launch_list 整表清空，图/视频都不放，并补 ads/retrieve（slot 100 备用位）兜底。
  - 新增 api.qishui.com/luna/ads/config 脚本摘开屏位：ad_unit_configs 只留 ad_type != 1（激励视频 ad_type=2 保留，「看视频领时长」靠它），splash_config 广告源与 dsp_list 清空。
  - commerce_info 由整包 reject-200 改为脚本只清「会员3元开通」文案和退订挽留弹窗：整包拦会丢 play_entitlements（免费听时长）、benefit_base（音质档位）、treasure（金币入口）。
  - feed 广告 slot 过滤扩到 /luna/feed/ 全部接口（type=slot / slot_wrapper.slot.type=feed_ads）。
  - media_ads、upsell 改 reject-dict 回空 JSON，不再 reject-200。
  - 激励视频链路保留：pangolin-sdk-toutiao*.com、ad.zijieapi.com 强制 direct（通用去广告规则会 reject 穿山甲域名，领时长会加载失败）。

### 2027-01-01
- 新增汽水音乐去广告（QiShuiMusic.qx.conf + QiShuiMusic/qishui.js，抓包依据）：拦广告下发/会员推广弹窗，清理我的页横幅/会员引导/活动与信息流广告位，带参数开关；首次启用建议卸载重装。（v1.0 已被 2027-01-02 v2.0 取代）
- 新增酷安去广告（Coolapk.qx.conf + Coolapk/coolapk.js，自写版替换原 fmz200 引用）：
  - 首页 indexV8 删赞助卡、值得买/红包卡、图标行（iconLinkGridCard：值得看/热闻/活动/选机中心/AI 等）。
  - 详情/评论删推广卡与带货商品；发现页删酷品入口；init 删热门搜索/开屏/首页 Tab 配置位。
  - 带参数开关（feed_detail / home_feed / init_config / page_list 默认开，hot_search 默认关）；首次启用建议清缓存或重装酷安。
- 参数开关补中文说明：面板标题显示英文参数名看不懂，给全部开关补 `#!arg info`（写清控制什么、关掉会怎样）；开关名/默认值/规则未改。
- 全部 14 个 `.qx.conf` 加资源解析器参数开关（文件头 `#!name/desc/author/version/updated/homepage` + `#!arg switch` 按功能分组，行首 `{{{开关}}}` 控制整条规则）：需 QX build 993+ 并开启新版资源解析器，在「可视化」面板调整；默认开启行为与原来一致，原注释可选规则改为默认关闭的开关。规则匹配内容未改，脚本未改。

### 2026-12-31
- 什么值得买（SMZDM.qx.conf + SMZDM/smzdm-feed-ad-clean.js）：
  - 首页推荐流删新广告卡（model_type=ads / cell_type=23008，一文一图模式），此前只删 adx_template 空壳广告位导致漏删。
  - 首页原创文章/笔记全删（cell_type=22001），只留好价商品卡；搜索结果文章/值友说/视频同删（cell_type 38010/38011/38012）。
  - 好价详情页活动横幅删除（签到礼包，haojia.m.smzdm.com/detail_modul/other_modul 的 activity_banner）。
- 新增京喜（JingXi.qx.conf）、吉象优选（JiXiang.qx.conf）去广告，分开两个插件。
  - 吉象首页轮播/推广与商品流共用加密配置接口，整包拦会删商品流，已回退不拦。

### 2026-12-29
- 什么值得买：删首页年终活动横幅（yixing_banner + theme 换皮），兴趣频道行全删。

### 2026-12-28
- 中国联通重写上线（Unicom.qx.conf）：净化 + 签到凭证抓取，由 Surge 模块转换；定时签到需手动加任务。
- 12306 重写上线（12306.qx.conf）：去开屏广告 + 埋点拦截，开屏脚本自写；首页推广在加密接口里删不掉，推广图拦截会留空白已回退。

### 2026-12-27
- 彩云天气合并旧脚本 wf021325/qx caiyun.js：小助手加跨组兜底 `stripAichat`，工具箱/宫格加白名单 `keepFeatureTitles`，补 `biz.cyapi.cn` 三条可选 reject。
- 同日将上游 `caiyun.js` 原样搬运至 `CaiYun/caiyun.js`，conf 规则与 `[mitm]` 完全对齐上游（18 条重写 + `*.cyapi.cn`）。

### 2026-12-18
- 全部 conf 移到根目录（脚本仍在各自 App 文件夹）；新增高德地图模块；脚本搬入本仓；删掉两份懒人汇总。

### 2026-12-17
- 建仓；淘宝合并 fmz200 域名层；京东秒送楼层恢复原样。
