# love-demo

a small demo for a girl — 纯静态前端演示仓库，包含两个独立页面：

## 页面入口

| 页面 | 说明 |
| --- | --- |
| [`love.html`](./love.html) | **表白爱心树主题页（主推页面）**：HTML5 Canvas 心形花冠动画、衬线情书打字机、相伴纪念计时器、轻音乐/跳过/重播控制，适配桌面端与移动端。 |
| [`index.html`](./index.html) | **洪号统计设置页**：水文场次洪水统计与模拟计算界面（顶部栏提供直达 `love.html` 的导航入口），含模型/区域/洪号联动筛选、日期校验与三曲线折线图。 |

## 本地预览

仓库无需构建工具，在根目录启动任意静态服务器即可预览：

```bash
python3 -m http.server 8000
```

- 表白爱心树页：`http://localhost:8000/love.html`
- 洪号统计设置页：`http://localhost:8000/index.html`

## 说明

- `love.html` 中的相伴计时起点保留原代码 `setFullYear(2017, 8, 23)`（JavaScript 月份从 `0` 开始，对应 2017 年 9 月 23 日；若实际纪念日为 8 月 23 日，可将月份参数调整为 `7`）。
- 所有第三方脚本与样式均使用本地文件加载，不依赖外部 HTTP CDN。
