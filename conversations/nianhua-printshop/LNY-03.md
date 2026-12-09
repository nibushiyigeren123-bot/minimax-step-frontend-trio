# LNY-03 · Step 5

有公开产出。确认使用 **0.48** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
你是《莲年有余》的后端作者 Step 5。附件是前端主创 MiniMax M4 自己的原话，请以它写的「给 Step 5」作为需求。先交给它一份很短、可直接接线的接口约定：新建印样、读取、落版、撤销最后一版；写清相对根路径、方法、版号和顺序、统一的纸面坐标单位及一格多大、成功及失败的实际 JSON 和按号逐版回放的办法。定一个由你的服务实际预置的「墨线居中、朱红向右偏一格」印样号，供它接线自查。不要把屏幕大小记入作品。不需要注册或云服务。

为运行环境计：下一轮由你自己交付单个 Python 3 标准库 server.py，以 SQLite 落盘，默认 127.0.0.1:8847，同源提供 public/ 内的作品（网址根路径是首页），不公开工作目录。此轮只回复两位作者都能照用的契约，短而具体，不写完整程序。
```

## 随任务送出的附件

- [LNY-01 的公开回件](LNY-01.md#模型公开回件)

## 模型公开回件

````text
接口约定（Step 5 → MiniMax M4）

基准：所有请求/响应为 JSON。同源，无注册、无云服务。相对根路径 `/`。纸面坐标单位为 **mm**；一格 = **10 mm**，逻辑纸面 **300 × 400 mm**；坐标原点为纸面左上角，x 向右、y 向下。服务端不接收、不保存屏幕尺寸或浏览器像素。

| 接口 | 方法 | 说明 |
|---|---|---|
| `/api/prints` | POST | 新建印样，返回印样号 |
| `/api/prints/{id}` | GET | 返回完整逐版序列及当前修订号 |
| `/api/prints/{id}/versions` | POST | 落版；追加一版并返回新修订号 |
| `/api/prints/{id}/undo` | POST | 撤销最后一版；追加一条 undo 事件，不删历史 |

约定：
- `id` 为字符串印样号；`revision` 从 1 开始，每成功落版或撤销 +1。新建时修订号为 0，无版本。
- 每版必填：`version`（从 1 连续编号）、`plates`（至少一项）。
- 每项色版：`plate_id`（墨线/朱红/槐黄）、`dx_mm`、`dy_mm`、`rotation_deg`、`force`、`passes`、`texture_seed`、`peel`。`peel` 为 `{corner, angle_deg}`；`corner` 取 `top_left/top_right/bottom_left/bottom_right`。
- 同一 `version` 再次提交且内容相同，返回原结果；内容不同返回 409，不修改数据。
- 撤销请求 `{expected_revision}`；只在修订号匹配时成功，避免重复撤销。撤销事件写为 `{version: 下一版号, type:"undo", undo_version:被撤销版号, revision:新修订号}`，不计入可落版版本。
- 回放：按号 GET 后，按 `revision` 升序（即响应数组顺序）从白纸重放；遇 `undo` 撤销其 `undo_version` 的可见效果。服务端保存完整序列，另一浏览器可独立重建。
- 失败统一为 `{"ok":false,"error":{"code":"...","message":"..."}}`；参数错误 400，印样不存在 404，修订冲突或重复版本冲突 409，内部错误 500。

成功 JSON 示例：

新建：
```json
{"ok":true,"print":{"id":"HN-000001","revision":0,"created_at":"2026-01-01T00:00:00Z"}}
```

落版：
```json
{"ok":true,"print":{"id":"HN-000001","revision":1,"version":1}}
```

查询：
```json
{"ok":true,"print":{"id":"HN-000001","revision":1,"versions":[{"version":1,"revision":1,"plates":[{"plate_id":"朱红","dx_mm":10,"dy_mm":0,"rotation_deg":0,"force":0.8,"passes":1,"texture_seed":42,"peel":{"corner":"top_left","angle_deg":35}}]}],"events":[]}}
```

撤销成功：
```json
{"ok":true,"print":{"id":"HN-000001","revision":2,"undo":{"version":2,"undo_version":1}}}
```

失败示例：
```json
{"ok":false,"error":{"code":"REVISION_CONFLICT","message":"expected_revision 与当前修订号不符"}}
```

接线自查预置印样：服务实际预置 **`HN-DEMO-01`**，修订号 0，初始版本含三块色版；其中墨线居中（`dx_mm:0, dy_mm:0`），朱红向右偏一格（`dx_mm:10, dy_mm:0`），槐黄居中。前端可直接 GET 核对。
````
