# 内容 JSON Schema

根对象：

```json
{
  "brand": {
    "author": "@刘铁柱",
    "series": "内容复盘"
  },
  "cards": []
}
```

## 通用字段

每张卡：

```json
{
  "type": "cover",
  "title": ["第一行", "第二行"],
  "subtitle": "一句解释",
  "footer": "可选页脚系列名"
}
```

`title` 可以是字符串，也可以是字符串数组。数组会自动换行。

## cover

```json
{
  "type": "cover",
  "title": ["我做了个 Skill", "复盘笔记内容"],
  "subtitle": "帮你定位内容到底卡在哪。",
  "panels": [
    {"label": "诊断", "title": "问题诊断", "items": ["卡在第一屏？", "还是正文交付？"]},
    {"label": "重写", "title": "重写方向", "items": ["标题怎么改", "封面怎么改"]}
  ],
  "miniCards": [
    {"label": "链接", "value": "公开笔记"},
    {"label": "表格", "value": "导出数据", "accent": true},
    {"label": "下一步", "value": "改写建议"}
  ]
}
```

## two-column

```json
{
  "type": "two-column",
  "title": ["你只需要给它", "两种东西"],
  "subtitle": "公开链接负责看结构，导出表格负责看数据。",
  "columns": [
    {"label": "输入一", "title": "公开笔记链接", "body": "优先读取公开页面内容。", "items": ["第一屏", "正文交付", "结尾"]},
    {"label": "输入二", "title": "导出数据表", "body": "判断点击前和点击后的问题。", "items": ["曝光、观看", "收藏、评论", "关注、分享"], "accent": true}
  ],
  "note": {"strong": "先读公开链接。", "text": "如果页面限制读取，再补标题正文或图文截图。"}
}
```

## diagnosis

```json
{
  "type": "diagnosis",
  "title": ["别只看数据高低", "要看它卡在哪"],
  "subtitle": "封面点击率不是单独看封面。",
  "feature": {
    "label": "典型症状",
    "metric": ["点击率高", "收藏低"],
    "pill": "承诺强",
    "text": "第一屏能把人点进来，但正文没有把经验打包成方法。",
    "chips": ["封面", "标题", "选题承诺", "推荐人群"]
  },
  "symptoms": [
    {"metric": ["点击率低", "停留长"], "text": "内容可能不差，但标题封面没有把价值讲清楚。"},
    {"metric": ["收藏高", "曝光低"], "text": "用户看完觉得有用，适合换标题封面再试一次。"}
  ],
  "note": {"strong": "先拆点击率。", "text": "它可能是封面、标题、选题承诺，或推荐人群问题。"}
}
```

## flow

```json
{
  "type": "flow",
  "title": ["它不是只看表格", "而是按 5 件事复盘"],
  "subtitle": "先定目标，再看类型、第一屏、正文交付和数据症状。",
  "steps": [
    {"step": "先", "title": "内容目标", "body": "这条更想新增关注、收藏、评论、转发，还是成交。", "accent": true}
  ],
  "note": {"strong": "先定位，再重写。", "text": "它不会上来就说“内容不行”。"}
}
```

## case

```json
{
  "type": "case",
  "title": ["用 5 件事", "跑一遍旧帖"],
  "subtitle": "数据不单独下结论，而是放回 5 个判断里看。",
  "caseTitle": "半年烧了 $1200 Claude，我为什么转投 Codex",
  "rows": [
    {"key": "内容目标", "result": "关注 + 经验复盘", "copy": "真实花费和转投选择，天然有关注理由。"}
  ]
}
```

## rewrite

```json
{
  "type": "rewrite",
  "title": ["所以它给我的", "完整改法"],
  "subtitle": "保留真实经历，把故事改成工具分工方法。",
  "headlineBox": {"label": "标题", "title": ["Claude / Codex / Cursor", "我现在怎么分工"]},
  "directions": [
    {"label": "封面", "title": ["别再问", "哪个更强"], "body": "先看这张分工表。"},
    {"label": "正文结构", "items": ["花了多少钱", "为什么换工具", "三个工具怎么分工"], "accent": true}
  ],
  "actions": [
    {"label": "保留", "body": "$1200 花费、真实转投经历。", "accent": true},
    {"label": "删减", "body": "少写情绪转折，多给选择规则。"}
  ],
  "closing": {"strong": "最终目标：", "text": "让用户拿走一张自己的 AI 工具分工表。"},
  "searchPhrase": "evanchai xhs-skill"
}
```
