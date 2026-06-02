---
name: xhs-card-template-skill
description: 复现刘铁柱小红书图文卡片模板，用于把内容选题、教程、复盘、案例、工具流、AI 工作流或账号发布文案做成 1080x1530 小红书图文卡片。适用于用户要求“用这套卡片模板”“刘铁柱风格”“清透蓝模板”“做成小红书图文”“生成 6 页/9 宫格卡片”“把正文可视化成图片”或需要渲染 PNG 发布图时。
---

# 小红书卡片模板 Skill

用这个 Skill 把内容做成刘铁柱账号的固定图文模板：清透蓝、温暖纸感、宋体大标题、低密度信息、页脚签名、1080x1530 竖图。

## 核心视觉

先读 [references/style-system.md](references/style-system.md)，再开始排版。

固定方向：
- `1080x1530` 竖图，适合小红书 3:4 图文。
- 背景使用温暖纸色，不用纯白。
- 主色使用清透蓝：`#347FC4`、`#DDEFFD`、`#F5FAFE`。
- 大标题使用宋体气质，正文使用中文黑体。
- 不要放右上角页码、背景大数字、英文 eyebrow 或过多装饰。
- 页脚统一使用 `@刘铁柱`、一条细线、系列名和页码。

## 工作流程

### 1. 先收敛内容

每页只表达一个判断。不要把正文原样塞进卡片。

推荐 6 页结构：
- `cover`：一句话讲清这个系列解决什么问题。
- `two-column`：说明输入、对象、方法或对比。
- `diagnosis`：放最抓眼的核心判断。
- `flow`：把方法拆成 4 到 5 步。
- `case`：拿真实案例或数据跑一遍。
- `rewrite`：给最终改法、结论或搜索提示。

如果用户要求 9 宫格，仍然保持“一页一个判断”，不要把卡片做成文章截图。

### 2. 用结构化 JSON 写页面

参考 [references/content-schema.md](references/content-schema.md) 和 [assets/example-cards.json](assets/example-cards.json)。

每张卡至少要有：
- `type`
- `title`
- `subtitle`

根据页面类型补充：
- `cover`：`panels`、`miniCards`
- `two-column`：`columns`、`note`
- `diagnosis`：`feature`、`symptoms`、`note`
- `flow`：`steps`、`note`
- `case`：`caseTitle`、`rows`
- `rewrite`：`headlineBox`、`directions`、`actions`、`closing`、`searchPhrase`

### 3. 渲染图片

用脚本渲染：

```bash
node scripts/render-xhs-cards.mjs assets/example-cards.json output/demo
```

脚本会生成：
- `final-preview.html`
- `01.png` 到 `06.png`
- `final-01.png` 到 `final-06.png`
- `overview.png`
- `final-overview.png`

如果当前环境没有 Playwright，先在工作区安装或切到已有 Playwright 的项目里运行。

### 4. 视觉验收

渲染后必须检查：
- 图片尺寸是 `1080x1530`。
- 页脚没有和正文重叠。
- 每页大标题不超过 2 到 3 行。
- 重点卡片有蓝色背景，不是全白。
- 没有 `github.com`、`http`、斜杠链接、二维码或过强导流文案。
- 没有 `REDSkill`、结果承诺、平台玄学或“自动代发”。
- 最后一页如果需要入口，用 `搜索 evanchai xhs-skill` 这种搜索提示，不要写成链接。

## 文案密度

每页按这个优先级压缩：
- 大标题：一句判断。
- 副标题：解释为什么。
- 卡片区：只放 2 到 5 个短点。
- 页脚：只做品牌和页码，不承载信息。

如果文字塞不下，优先删解释，不要缩小到看不清。

## 输出口径

交付时告诉用户：
- 图片文件夹路径。
- 发布用 `01.png` 到最后一张。
- 如需复制正文，正文文件另存，不要把正文塞进卡片 Skill。
