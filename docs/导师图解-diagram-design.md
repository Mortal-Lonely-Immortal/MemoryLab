# 导师图解：diagram-design 默认渲染

## 默认

导师回答完成后，`/api/tutor/visualize` 使用 `skills/diagram-design` 的编辑设计语言生成图：

```text
paper #f5f5f5
ink #2d3142
muted #4f5d75
accent #bf4520（1–2 个焦点）
link #2e5aa8
无阴影
4/10 密度
HTML + inline SVG
```

图通过 iframe 嵌入回答，`sandbox=""`，并加 CSP，禁止脚本和外部资源。

## 例外

如果用户在问题里明确要求：

```text
Mermaid
```

规划器改用 Mermaid，前端继续用 Mermaid 渲染。

如果用户只是指定图类型（流程图、时序图、ER、泳道、热力图等），仍走 diagram-design，由规划器选对应版式。

## 占位符

导师回答可写：

```text
[[FIGURE:1]]
```

图会替换该位置；没有占位符时追加在回答末尾。

## 相关文件

- `skills/diagram-design/SKILL.md`
- `skills/diagram-design/references/style-guide.md`
- `skills/diagram-design/assets/template.html`
- `docs-service/deeptutor/routes/api_tutor.py`
- `p5/deeptutor.js`
- `p5/deeptutor.css`

## 注意

- 当前便携包的 `MemoryLabDocs.exe` 是旧版时，`/api/tutor/visualize` 会 404，前端回退到 `/api/tutor/chat`，速度较慢。
- 新文档服务重建后才会使用上面的快速规划接口。

## 性能优化

- 同一回答的图解按 `问题 + 回答` 缓存，重复渲染不重复请求。
- 每条回答新增 `FIGURE 图解` 按钮，可手动生成/重试。
- 旧文档服务返回 404 时，只有回答含 `[[FIGURE:n]]` 或用户明确要求配图才走慢速 `/api/tutor/chat` 回退；普通回答不再等待。
- 默认只生成 1 张图，减少 HTML 体积和模型耗时。
