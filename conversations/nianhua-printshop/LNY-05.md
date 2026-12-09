# LNY-05 · Step 5

有公开产出。确认使用 **0.17** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
你是 Step 5，为自己做的年画后端完成三处小修。这条工单只给症状，不附源文件。请直接提供三小段 Python 代码，由主持人按位置贴入，不需重写服务或解释。

1. 已有 for version in (1, 2) 初始化种子，保留循环和后面的写入，只给新的 plates 赋值。现有 make_plate(版名,横移mm) 可用。version 1 的 plates 只能是墨线居中；version 2 只能是朱红右偏 10mm。每步列表长度都为 1。
2. 统一写入分派已经取得 print_id，请给紧接其后的一段判断，拒绝对 HN-DEMO-01 的写入，抛 ApiError(HTTP状态,错误代码,中文说明)。GET 不经过此处。
3. 新建接口已有 unknown 字段检测，请只给 allowed 集合的正确赋值，让 {} 或仅含 artwork_version 合法。
```

## 模型公开回件

````text
```python
if version == 1:
    plates = [make_plate("墨线", 0)]
else:
    plates = [make_plate("朱红", 10)]
```

```python
if print_id == "HN-DEMO-01":
    raise ApiError(403, "FORBIDDEN", "HN-DEMO-01 为只读示例，禁止写入")
```

```python
allowed = {"artwork_version"}
```
````
