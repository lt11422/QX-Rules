# QX-Rules

我自用的 Quantumult X 去广告规则。不跟上游同步、不参与 PR，只保证自己设备上能用。

目前五个 App：**彩云天气 / 淘宝 / 京东 / 什么值得买 / 拼多多**。

## 一、懒人版（推荐）：两条引用全开

圈 X 里加两条引用，重载配置，完事。

| 类型 | 在哪加 | 地址 |
|---|---|---|
| 重写 | 重写 → 引用 | `https://raw.githubusercontent.com/lt11422/QX-Rules/main/lazy.rewrite.conf` |
| 分流 | 分流 → 引用 | `https://raw.githubusercontent.com/lt11422/QX-Rules/main/lazy.filter.conf` |

- `lazy.rewrite.conf`：75 条重写，按 App 分成五段，每段前有 `════` 分隔注释。想临时关掉某个 App，把那一段删掉再重载即可。
- `lazy.filter.conf`：99 条域名/IP 规则（reject 广告域、放行必须直连的域）。缺了它也能去广告，只是开屏、统计上报这类域名层拦不到。

raw 域名在国内经常抽风，拉不下来时可以改用 jsDelivr 镜像（把 `raw.githubusercontent.com/` 换成 `cdn.jsdelivr.net/gh/`，`/main/` 换成 `@main/`）。

## 二、分模块（想单独控制时用）

五个 App 的独立配置仍在 `lt11422/Surge-Modules` 里，本仓目前只放懒人汇总，避免两处维护两套规则。需要拆的时候说一声，我搬过来。

## 三、各模块说明

### 彩云天气
脚本 `CaiYun/caiyun-ad-clean.js`。去会员引导卡、首页运营位、AI 语音推广、底栏小助手、我的→工具箱、图片/地图页 AD 卡位、cypage 弹窗、消息中心广告、发现页轮播与活动、信息流。

开屏广告靠 `ad.cyapi.cn/v2/req` 的 reject-dict，v4 之后加上的，实测该版本不一定还会请求。

> 不包含「解锁 VIP」：那类做法是把别人账号的 token 写死进 `authorization` 冒充会员，既违规也过不了服务端校验（云图、潮汐这些接口会直接失败）。

### 淘宝
非脚本，纯规则。29 条 URL 重写 + 37 条分流域名，合了 `fmz200/wool_scripts` 与 `xingjiu29/Taobao` 两边能用的部分：

- 开屏：`amdc.mobileDispatch` 拦下发（正则带任意 IP 分支，淘宝每次启动换 IP，写死会漏）
- 弹层/浮层：poplayer、社交弹窗、商详浮条、首页弹窗、投放弹窗
- mtop 广告位：advertisementservice、etao_advertise、tao_splash、idle.home.welcome 等
- 菜鸟驿站：横幅、悬浮球、身份码页引流条

**做不到的**：「我的」页领券卡、首页金刚区、信息流卡片、商详促销词条、下单页顺手买。这些要改 JSON 字段，而淘宝页面接口走 TNet/XQUIC 私有协议，圈 X 看不见明文，重写根本不会触发。领域层只能拦域名，拦了整页就废。

### 京东
依赖上游 `Hey-sayiwanna/JD/JDPure.v20.js`（版本化文件名，地址稳定）。本仓的定制：

- `JD/JDPure.homekeep.js`：接管 `welcomeHome`，首页只删广告楼层，图标排/金刚区/活动卡片/分类栏都保留
- 秒送页原样：`hours_home` / `hours_feeds_*` 不交给脚本，楼层、横幅、顶部图标、常点标签全保留

去广告开关在 App 内：京东「我的 → 设置 → 去广告设置」。

### 什么值得买
脚本 `SMZDM/smzdm-feed-ad-clean.js`。信息流广告、首页卡片、搜索热榜、悬浮气泡等。

### 拼多多
依赖上游 `PDD/PDDPure.v13.js`，`PDD/PDDPure.homekeep.js` 保留首页楼层。大量 IP 直拦规则逼它不走私有通道。

## 四、注意事项

1. 圈 X 的 `[filter_local]` 里只认 `reject` / `direct` / 节点名。写 `reject-200`、`reject-dict` 会被当策略名，自动生一个同名空策略组（功能不影响，看着难受就删）。`reject-*` 系列只在 `[rewrite_local]` 成立。
2. `url reject` 和 `url reject-dict` 的区别：前者让请求失败（适合素材、上报、下发通道），后者返回合法空 JSON `{}`（适合数据结构，App 不会走错误分支）。
3. 证书里要有各模块 `mitm` 段列出的 hostname，否则 HTTPS 解密不了，规则看上去配了其实不生效。
4. 京东/淘宝这类 App 大版本更新后，接口名和楼层结构会变，本仓不做跟进承诺，以能用为准。

## 五、更新日志

### 2026-12-18
- 建仓。汇总彩云 v4、淘宝合并版、京东 v20（含秒送原样与首页不精简）、什么值得买、拼多多。
