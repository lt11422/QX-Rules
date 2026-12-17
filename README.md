# QX-Rules

我自用的 Quantumult X 去广告规则，一个 App 一份，各自独立引用。不跟上游同步，以能用为准。

| App | 规则文件 | 圈 X 里添加在 |
|---|---|---|
| 彩云天气 | `CaiYun.qx.conf` | 重写 → 引用 |
| 淘宝 | `Taobao/Taobao.qx.conf` | 重写 → 引用 |
| 京东 | `JD/JDPure.qx.conf` | 重写 → 引用 |
| 什么值得买 | `SMZDM/SMZDM.qx.conf` | 重写 → 引用 |
| 拼多多 | `PDD/PDDPure.qx.conf` + `PDD/PDDPure.qx.filter.conf` | 重写 / 分流 → 引用 |
| 可选：一条全开 | `lazy.rewrite.conf` + `lazy.filter.conf` | 重写 / 分流 → 引用 |

---

## 一、彩云天气（圈X）

- 规则：`CaiYun.qx.conf`
- 脚本：`CaiYun/caiyun-ad-clean.js`（在 `lt11422/Surge-Modules`，不用管，QX 会自己拉）

圈 X 里「重写 → 引用」添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/CaiYun.qx.conf
```

去掉了：会员引导卡（`guide_svip`/`invite_svip`）、首页运营位、AI 语音推广、底栏「小助手」、我的→工具箱、图片/地图页 AD 卡位、cypage 弹窗、消息中心广告、发现页轮播与活动、信息流（`clearFeeds`）、开屏 `ad.cyapi.cn/v2/req`。

> 不包含「解锁 VIP」：那类做法是把别账号的 token 写死进 `authorization` 冒充会员，过不了服务端校验（云图、潮汐会直接失败）。

---

## 二、淘宝（圈X）

- 规则：`Taobao/Taobao.qx.conf`（纯规则，无脚本）

圈 X 里「重写 → 引用」添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/Taobao/Taobao.qx.conf
```

去掉了：开屏下发（`amdc.mobileDispatch`，正则带任意 IP 分支）、弹层浮层（poplayer / 社交弹窗 / 商详浮条 / 首页弹窗）、mtop 广告位（advertisementservice / etao_advertise / tao_splash / idle.home.welcome 等）、菜鸟驿站一整套。

> 做不到的：「我的」页领券卡、首页金刚区、信息流卡片、商详促销词条、下单页顺手买。这些要改 JSON 字段，而淘宝页面接口走 TNet/XQUIC 私有协议，圈 X 看不到明文，重写不会触发。

---

## 三、京东（圈X）

- 规则：`JD/JDPure.qx.conf`
- 脚本：`JD/JDPure.v20.js`（上游 Hey-sayiwanna，版本化文件名，地址稳定）+ `JD/JDPure.homekeep.js`（本仓定制）

圈 X 里「重写 → 引用」添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/JD/JDPure.qx.conf
```

本 fork 的定制：

- **首页不精简**：`welcomeHome` 交给 `JDPure.homekeep.js`，只删广告楼层，图标排 / 金刚区 / 活动卡片 / 分类栏都保留；想要「新品」tab 就去 App 内「去广告设置」打开对应开关。
- **秒送原样**：`hours_home` / `hours_feeds_*` 不交给脚本，楼层、横幅、顶部图标、常点标签全保留。

去广告开关在 App 内：京东「我的 → 设置 → 去广告设置」。

---

## 四、什么值得买（圈X）

- 规则：`SMZDM/SMZDM.qx.conf`
- 脚本：`SMZDM/smzdm-feed-ad-clean.js`（在 `lt11422/Surge-Modules`）

圈 X 里「重写 → 引用」添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/SMZDM/SMZDM.qx.conf
```

去掉了：穿山甲 / 欢效 / roiplusad / 广点通等广告 SDK 整域丢弃；首页、好价、搜索按 `adx_template` 清信息流广告；搜索热榜、悬浮气泡、AI 头像开关。

---

## 五、拼多多（圈X）

- 规则：`PDD/PDDPure.qx.conf`（重写）+ `PDD/PDDPure.qx.filter.conf`（分流）
- 脚本：`PDD/PDDPure.v13.js`（上游）+ `PDD/PDDPure.homekeep.js`（本仓定制，保留首页楼层）

圈 X 里「重写 → 引用」添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/PDD/PDDPure.qx.conf
```

再在「分流 → 引用」添加：

```
https://raw.githubusercontent.com/lt11422/QX-Rules/main/PDD/PDDPure.qx.filter.conf
```

去掉了：开屏 splash、弹窗浮层、直播红点、各类 IP 直拦规则逼它不走私有通道；首页楼层保留（homekeep）。

---

## 附：想一条引用全开

不想挂五六条的话，这两份是同一批规则的汇总版（内容逐行一致，只是合并成一份）：

- 重写：`https://raw.githubusercontent.com/lt11422/QX-Rules/main/lazy.rewrite.conf`
- 分流：`https://raw.githubusercontent.com/lt11422/QX-Rules/main/lazy.filter.conf`

代价是粒度变粗，只能按段（App）整段删。

---

## 注意事项

1. 圈 X 的 `[filter_local]` 里只认 `reject` / `direct` / 节点名。写 `reject-200`、`reject-dict` 会被当策略名，自动生一个同名空策略组（不影响功能）。`reject-*` 系列只在 `[rewrite_local]` 成立。
2. `url reject` 让请求失败（适合素材、上报、下发），`url reject-dict` 返回合法空 JSON `{}`（适合数据结构，App 不走错误分支）。
3. 证书里要有各模块 `mitm` 段列出的 hostname，否则 HTTPS 解不开，规则看着配了但不生效。
4. `raw.githubusercontent.com` 国内经常抽风，拉不到时把 `raw.githubusercontent.com/` 换成 `cdn.jsdelivr.net/gh/`，`/main/` 换成 `@main/`。
5. 重写文件里的 `[filter_local]` 段不一定被 QX 的「重写引用」吃下；域名层没生效的话，把对应行贴到「分流 → 本地」即可。

## 更新日志

### 2026-12-18
- 建仓。彩云 v4 / 淘宝合并版 / 京东 v20（秒送原样 + 首页不精简）/ 什么值得买 / 拼多多，各一份独立 conf，外加一份懒人汇总。
