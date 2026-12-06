<div align="center">

<img src="docs/icon.png" width="96" height="96" alt="暮钟食堂图标">

# 暮钟食堂 · Duskbell Tavern

**出门追猎荒野，归来点亮食堂。**

一款以几何插画呈现的单人狩猎、烹饪与餐厅经营游戏。

[![License: MIT](https://img.shields.io/badge/Code-MIT-d4aa68?style=flat-square)](LICENSE)
[![Play Online](https://img.shields.io/badge/Play-在线试玩-80384e?style=flat-square)](https://duskbell-tavern.yemin11238.chatgpt.site)
![Canvas 2D](https://img.shields.io/badge/Renderer-Canvas%202D-322638?style=flat-square)
![macOS](https://img.shields.io/badge/Desktop-macOS-322638?style=flat-square)

**[在线试玩](https://duskbell-tavern.yemin11238.chatgpt.site)** · [下载 macOS 桌面版](https://github.com/YEMIN11238/duskbell-tavern/releases/latest) · [本地运行](#本地运行) · [操作方式](#操作方式) · [素材与授权](#素材与授权)

</div>

![暮钟食堂主菜单，实际运行画面](docs/screenshots/title.png)

暮钟七夜未响，荒野里的旅人还在等一口热食。你要带着猎获回店，把食材做成招牌菜，接住客人的订单，也慢慢找回食堂与暮钟之间的故事。

本仓库公开当前可玩的开发版本。游戏使用原生 JavaScript、Canvas 2D 和 Web Audio；浏览器可以直接运行，macOS 版本以 Swift + WKWebView 封装。游戏本体无需账号、后端服务或 API Key。

## 一夜怎么过

**出猎 → 采集与战斗 → 整理行囊 → 回店备菜 → 开张接单 → 上菜与收店。**

| 荒野 | 后厨 | 前厅 |
| --- | --- | --- |
| 在赤木峡谷、提灯雾沼、失声钟场寻找猎物。镜头跟随角色，普攻连段、闪避、重击和武器技能配合精英狩猎。 | 独立房间里完成切配、调味、翻面和搅锅。控制火候，及时处理失误引起的火险。 | 顾客进店、落座、点餐、吃饭和离开。送得快、做得好有小费；久等的客人会催单、差评甚至砸杯离席。 |

### 开场实机片段

![游戏自动开场的实际运行片段](docs/screenshots/opening-demo.gif)

[查看开场实机短片（WebM）](docs/media/opening-demo.webm)

## 目前能玩到什么

- **标题与开场**：动态荒野标题页、约 25 秒的自动开场、出猎与归店短过场，可长按 `Esc` 跳过。
- **实际操作教学**：通过移动、打猎、拾取、回店做菜和上菜逐步学习；首页的教学演练使用独立练习状态。
- **战斗与成长**：追猎、普攻连段、闪避、重击、武器技能、精英怪、掉落拾取、背包与装备打造，猎人经验带来成长。
- **烹饪与营业**：独立后厨、制作与倒酒小窗、食物温度、出餐队列、顾客耐心、桌面清理及起火处理。
- **五个经营页面**：菜单份数与自动补给、菜式研究与配方改良、员工招募与岗位培训、食材买卖、装修购买与装备。费用、库存和效果共用同一份存档数据。
- **每夜输赢与结算**：满意度目标为 60。差评夜会实际扣除赔付；全单送达并取得高满意度可获好评奖励，全员完美料理还有额外奖励。账本列出收入、损坏、赔付、工资和本夜净收益。
- **常客与剧情**：守钟人、羊角工匠、飞蛾信使和旅客有点餐对白、日常交流与逐夜任务。
- **配乐与音效**：餐厅、后厨、探索、战斗四首场景 BGM，以及 29 份刀具、脚步和碰撞采样。挥刀与真实接触帧同步，肉体和护甲命中使用不同声音。
- **本地保存**：浏览器使用本机存储；macOS 应用保存至本机用户设置。教学演练不会覆盖正式进度。

### 每晚都有明确结果

| 营业评价 | 条件 | 结算效果 |
| --- | --- | --- |
| 差评赔付 | 满意度低于 60，或上菜送达率低于 60% | 按实际余额扣除赔付，并降低声望 |
| 平稳营业 | 满意度达到 60，且送达率达标 | 获得小额营业奖金 |
| 满堂好评 | 所有订单均送达，满意度达到 80 | 更高金币奖金，声望 +2 |
| 完美之夜 | 所有订单均为完美料理，满意度达到 93 | 奖金额外增加 35%，声望 +3，炭苔 ×1、完整兽角 ×1 |

顾客评价来自实际料理品质、等待情况和是否吃到饭；账本展示实扣金额，不会把资金不足时未扣到的铜钱算作已支出。

## 实机画面

以下图片均截自本项目实际运行的游戏画面。

| 开场抵店 | 灯下对白 |
| --- | --- |
| ![猎人沿栈桥走向食堂](docs/screenshots/opening-arrival.png) | ![守钟人在食堂门前与主角交谈](docs/screenshots/opening-dialogue.png) |

| 炉火与后厨 | 操作教学 |
| --- | --- |
| ![开场中的独立后厨与几何插画角色](docs/screenshots/opening-kitchen.png) | ![实际游戏内的操作教学](docs/screenshots/tutorial.png) |

### 营业有胜负，客人的反馈会记到账上

| 热菜得到好评 | 久等导致差评 |
| --- | --- |
| ![顾客在实际营业中评价料理，右上显示实时满意度](docs/screenshots/live-praise.png) | ![顾客催单和差评，满意度与损坏支出随实际行为改变](docs/screenshots/live-complaint.png) |

| 完美之夜 | 差评赔付 |
| --- | --- |
| ![完美营业的真实结算页，显示金币、声望和材料奖励](docs/screenshots/perfect-result.png) | ![失败营业的真实结算页，显示差评、赔付与净亏损](docs/screenshots/failed-result.png) |

### 走进猎场

![角色在赤木猎场探索并释放武器技能，右上显示区域地图](docs/screenshots/hunt-action.png)

## 在线试玩

打开 **[暮钟食堂在线试玩](https://duskbell-tavern.yemin11238.chatgpt.site)**。建议使用桌面 Chrome、Edge 或 Safari，并使用键盘与鼠标。浏览器可能在第一次点击或按键后才允许播放声音；音量可在 `Esc → 声音设置` 中调整。

## 本地运行

需要 Python 3 或任意静态 HTTP 服务，无需安装 npm 依赖。

```bash
git clone https://github.com/YEMIN11238/duskbell-tavern.git
cd duskbell-tavern
python3 -m http.server 8080 --directory game
```

随后打开 [http://localhost:8080](http://localhost:8080)。通过 HTTP 服务运行可正常加载本地音频和其他资源。

### 构建 macOS 应用

需要 macOS 和 Xcode Command Line Tools。构建脚本使用系统的 Swift、WebKit、`ditto`、`sips` 与 `iconutil`，生成同时包含 Apple Silicon 和 Intel 架构的应用。

```bash
bash desktop/package.sh
open "releases/暮钟食堂.app"
```

构建产物位于 `releases/`，包括应用和 ZIP。脚本生成本机 ad-hoc 签名，仓库不包含 Apple 开发者签名或公证凭据。也可传入游戏目录、输出目录和图标路径。

```bash
bash desktop/package.sh ./game ./releases ./docs/icon.png
```

## 操作方式

| 场景 | 操作 |
| --- | --- |
| 主菜单 | `↑` / `↓` 选择，`Enter` 确认；也可直接点击 |
| 移动 | `WASD` / 方向键，自由移动，支持斜向 |
| 餐厅与后厨 | `E` / 空格交互，也可点击目标；`Shift` 加速 |
| 猎场普攻 | 鼠标左键朝指针挥刀，或 `空格` / `J` 连击 |
| 猎场闪避 | `Shift`，朝移动方向闪避 |
| 猎场技能 / 重击 | `Q` 武器技能，`R` 重击 |
| 采集、拾取与返店 | 靠近目标按 `E` |
| 喝药 / 行囊 / 地图 | `F` / `I` / `M` |
| 烹饪小窗 | 跟随窗口提示切配、按住调味、翻面或搅锅；倒酒需要按住后在合适位置松开 |
| 暂停与声音 | `Esc`，打开暂停菜单与声音设置 |
| 跳过开场 | 长按 `Esc`，或按住右上角跳过按钮 |

## 项目结构

```text
game/
  index.html               静态入口
  game.js                  主循环、存档和场景衔接
  game-front.js            标题、开场与短过场
  hunt*.js                 地图、狩猎、遭遇和战斗
  room.js                  前厅人物与交互
  kitchen-room.js          独立后厨
  cooking.js               烹饪与倒酒操作
  tavern-management.js     菜单、研究、员工、食材与装修
  service-verdict.js       满意度、奖惩与每夜结算
  game-audio.js            统一音频、混音与场景 BGM
  art/                     场景、人物、物品与动作素材
  audio/                   BGM、音效及逐文件来源
desktop/
  main.swift               macOS WKWebView 外壳与本机存档
  package.sh               macOS 构建与打包
docs/
  screenshots/             本项目实机演示图
scripts/check.mjs           语法、资源和营业结算检查
tests/service-verdict.cjs   真实结算模块的交易与幂等检查
```

### 运行仓库检查

安装 Node.js 22 后，在仓库根目录执行：

```bash
node scripts/check.mjs
```

该命令检查所有游戏 JavaScript 的语法、入口及音频资源是否完整，并运行满意度、奖励、赔付、旧存档迁移和重复结算等实际模块检查。GitHub Actions 会在 Push 与 Pull Request 时执行同一命令；这些工具无需加入游戏运行时。

## 素材与授权

本项目自制代码、AI 生成美术和图标一起采用 [MIT License](LICENSE)，可按该许可复用。音乐与第三方采样保留各自的 **CC0** 授权及来源，见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

- 四首配乐由 **RandomMind** 发布，分别为 *King's Feast*、*Market Day*、*Rising Moon*、*Battle*。
- 刀具、脚步、门、钱币和碰撞等采样来自 **Kenney — RPG Audio / Impact Sounds**。
- 场景与角色美术为本项目制作的 AI 几何插画素材；运行时动作、图集、界面与特效由项目代码实现。部分生成提示词和素材信息保存在 `game/art/`。
- 本项目借鉴狩猎与餐厅经营类游戏的体验方向，不随代码分发《潜水员戴夫》等商业游戏的截图、角色、音频或源码。README 中的演示图来自本项目实机。

## 当前开发范围

这个版本优先支持桌面键鼠游玩。触屏操作、手柄完整映射、云存档、跨设备同步和多语言尚未完成；内容量、战斗平衡与角色动作仍会继续迭代。

欢迎通过 Issue 记录可复现的问题，或提交改进游戏体验的 Pull Request。
