# 动态图解工作流（Stepwise Animated Diagram Workflow）

把静态图解做成“像 GIF 一样分步讲清楚”的教学动画：**底图几何不动，标签 / 图例逐拍显现，相关门与路径被聚焦，下方同步字幕与公式**。

本目录以你发的 4 张 **LSTM 门控单元**参考动画为原型，完整跑通了一条可复用的工作流，并产出可直接播放的 GIF 与交互 HTML。随后用同一套播放器/导出/QA，在不改代码的情况下又生成了第二个例子 **注意力分数**。

## 先看结果

| 产物 | 文件 |
|---|---|
| 循环动画 GIF（1000×707，23.3s，0.87MB，5 拍） | [`dist/lstm-cell.gif`](dist/lstm-cell.gif) |
| 可交互 HTML（自动播放 / 上一步 / 下一步 / 重播 / 键盘 ← → 空格） | [`dist/lstm-cell-demo.html`](dist/lstm-cell-demo.html) |
| 最终帧海报 PNG | [`dist/lstm-cell-final.png`](dist/lstm-cell-final.png) |
| **第二例：注意力分数 GIF**（1000×707，23.3s，1.26MB，5 拍） | [`dist/attention-score.gif`](dist/attention-score.gif) |
| 注意力分数交互 HTML | [`dist/attention-score-demo.html`](dist/attention-score-demo.html) |
| 注意力分数最终帧 PNG | [`dist/attention-score-final.png`](dist/attention-score-final.png) |
| 工作流总览图 | [`dist/workflow-overview.png`](dist/workflow-overview.png) |
| 完整方法说明（含接入 MemoryLab 方案） | [`工作流说明.md`](工作流说明.md) |
| 实现原理解析（每个文件/代码路径/时间轴/踩坑） | [`实现原理解析.md`](实现原理解析.md) |

> GIF / HTML 均自包含，不依赖网络或 MemoryLab 主程序；直接用 Edge / Chrome 打开 HTML 即可操作。

## 5 拍内容

| 拍 | 画面新增 | 字幕重点 | 时长 |
|---|---|---|---|
| 01 骨架 | 细胞状态主线 C、输入 hₜ₋₁ / xₜ、门与运算符底图；Cₜ₋₁、hₜ₋₁、xₜ 图例 | 一条记忆传送带 + 三个门 | 4.2s |
| 02 遗忘门 | fₜ 标签与图例；高亮左侧红 σ、顶部 × 与顶部 C 主线 | fₜ 决定旧记忆 Cₜ₋₁ 保留多少 | 4.4s |
| 03 输入门 × 候选 | iₜ、c̃ₜ 标签与图例；高亮红 σ、蓝 tanh、下方 × 与 + | iₜ 控制写入比例，c̃ₜ 给出候选内容 | 4.6s |
| 04 输出门 | oₜ、tanh(Cₜ)、Cₜ、hₜ 标签与图例；高亮右侧红 σ、蓝 tanh 与输出 × | oₜ 控制把 Cₜ 的多少读成 hₜ | 4.6s |
| 05 汇总 | 全部元素常亮 + 汇总公式 | 三个门各管一件事：留多少、写多少、读多少 | 5.4s |

与参考 GIF 的关系：参考图用“骨架 → 逐步补标签/图例 → 底部公式”的方式讲同一个模型；本实现保留这条教学主线，但使用**固定几何 + 分层显现 + 聚焦 + 中英双语图例 + 同步字幕/公式**，避免几何跳动，也方便自动生成与校验。

## 第二例：注意力分数（一次 Query 的完整计算）

同一工作流、同一个播放器/导出/QA 脚本，不改一行代码，只新增分镜与底图：

- [`examples/attention-score/storyboard.json`](examples/attention-score/storyboard.json)
- [`examples/attention-score/diagram.svg`](examples/attention-score/diagram.svg)

5 拍内容：**01 骨架**（q、3 个 K/V、四列计算链）→ **02 点积**（s = [2, 1, 0]）→ **03 缩放**（d_k=4，÷√4=2 → z = [1, 0.5, 0]）→ **04 softmax**（α ≈ [0.506, 0.307, 0.186]）→ **05 加权求和**（V=[1,2,3]，out ≈ 1.68）。

数值口径：q=[1,0,1,0]，K₁=[1,1,1,0]→2、K₂=[1,0,0,0]→1、K₃=[0,1,0,1]→0；数值为教学示意，V 暂用标量，实际 V 是向量、多个 Query 可并行。四舍五入后 α 保留三位小数，out 最终给 ≈1.68。

实测：`build_player.py` 0 错误；233 帧 @10fps，页面错误 0；GIF 1000×707、loop=0、40 帧（去重）、23,300ms、1,262,906 字节；海报 1000×707；`qa_check.py` verdict **pass**、blocking_issues `[]`。

## 一键复跑（当前 Windows 环境实测）

依赖：Python 3.10+（含 Pillow）、Node.js 18+（含 `puppeteer-core`）、Microsoft Edge。实测使用 DSH 自带 Python 与 Edge：

```powershell
cd D:\learn\memory-app\动态图解工作流
$py = 'C:\Users\cbr\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\python\python.exe'

# 1) 校验分镜并把 SVG + CSS + JS 打包成单文件交互页面
& $py tools\build_player.py --storyboard examples\lstm-cell\storyboard.json `
    --diagram examples\lstm-cell\diagram.svg --out dist\lstm-cell-demo.html

# 2) 用 Edge 无头逐帧截图（?export=1 的确定性时间轴；10fps）
$env:NODE_PATH = 'D:\learn\node_modules'
node tools\capture_frames.js --html dist\lstm-cell-demo.html --out build\frames --fps 10

# 3) 用 Pillow 以共享调色板合成循环 GIF 与最终帧海报
& $py tools\encode_gif.py --frames build\frames --out dist\lstm-cell.gif `
    --poster dist\lstm-cell-final.png --colors 96

# 4) 机械 QA 闸门（时长/帧数/大小/loop/外链/页面报错）
& $py tools\qa_check.py --storyboard examples\lstm-cell\storyboard.json `
    --html dist\lstm-cell-demo.html --gif dist\lstm-cell.gif `
    --poster dist\lstm-cell-final.png --frames-json build\frames\frames.json
```

> `puppeteer-core` 如不在 `D:\learn\node_modules`，请把 `NODE_PATH` 指向实际所在目录，或用 `npm i puppeteer-core` 安装到本目录；Edge 路径可用 `--edge` 或 `EDGE_PATH` 覆盖。
>
> 复跑注意力分数：同样四步，把 `examples\lstm-cell\...` 换成 `examples\attention-score\...`，输出名换成 `attention-score`，帧目录换成 `build\attention-frames` 即可。

### 机械 QA 结果（本次）

- 分镜：5 步，总时长 23,200 ms；每步 hold 4.2–5.4s
- 捕获：233 帧 @ 10 fps；页面 JS 错误 0
- GIF：1000×707，loop=0，33 个去重帧（相同停留帧由 GIF 合并为长 duration），总时长 23,300 ms，867,691 字节
- 海报：1000×707；交互控件测试：自动播放、暂停、点选步骤、上一步、下一步、重播均正常
- 注意力分数：GIF 40 个去重帧、1,262,906 字节、23,300 ms；海报 81,090 字节；QA **pass**
- QA verdict：**pass**

## 目录结构

```
动态图解工作流/
├─ README.md                        本文件
├─ 工作流说明.md                    通用流程 SOP、质检门、接入 MemoryLab 方案
├─ 实现原理解析.md                  代码级实现拆解（分镜→SVG→播放器→GIF→QA）
├─ schema/storyboard.schema.json    分镜 JSON Schema（v1）
├─ prompts/
│  ├─ 01_storyboard.md              LLM 生成分镜的提示词
│  ├─ 02_diagram_svg.md             LLM 画 SVG 底图 / 图层约定的提示词
│  └─ 03_qa.md                      内容 + 可读性 QA 提示词
├─ player/
│  ├─ template.html                 自包含页面骨架
│  ├─ player.css                    版式 / 淡入 / 聚焦 / 控件样式
│  └─ player.js                     播放器 + ?export=1 确定性时间轴
├─ examples/lstm-cell/
│  ├─ storyboard.json               5 拍分镜（可改）
│  └─ diagram.svg                   1200×620 底图（data-part 图层）
├─ examples/attention-score/
│  ├─ storyboard.json               注意力分数 5 拍分镜
│  └─ diagram.svg                   1200×620 注意力计算链底图
├─ tools/
│  ├─ build_player.py               校验 + 打包单文件 HTML
│  ├─ capture_frames.js             Edge 无头逐帧截图
│  ├─ encode_gif.py                 共享调色板 GIF + 海报
│  └─ qa_check.py                   机械 QA 闸门
├─ dist/                            GIF / HTML / 最终帧 / 工作流总览
└─ build/                           导出帧与 frames.json（不提交，可删）
```

## 换一个知识点怎么做

1. **拆分镜**：照 [`prompts/01_storyboard.md`](prompts/01_storyboard.md) 写 4–6 拍，只改 `examples/lstm-cell/storyboard.json`（或复制成新例子目录）。
2. **画底图**：按 [`prompts/02_diagram_svg.md`](prompts/02_diagram_svg.md) 画静态 SVG；结构层常驻，标签/图例加 `class="part" data-part="…"`，在分镜的 `show` 里逐拍揭示。`build_player.py` 会强制检查 id 存在、不重复、不重复揭示、图例都有出现。
3. **换例子**：`build_player.py --storyboard … --diagram … --out …`，再跑 `capture_frames.js`、`encode_gif.py`、`qa_check.py` 即可。
4. **内容 QA**：用 [`prompts/03_qa.md`](prompts/03_qa.md) 对照截图逐项检查内容正确性、字幕长度、时长与版式。

## 能力边界（v1）

- 已支持：**分层淡入、聚焦辉光、同步字幕/公式、可交互播放、确定性导出 GIF/PNG、自动结构与导出校验**。
- 尚未支持：路径描边动画、对象位移动画（morph / Manim 式）、语音旁白、视频 MP4（可后续用同一分镜接入 Manim/ffmpeg）。
- GIF 的相邻完全相同的帧会被合并成长 duration，因此 GIF 的 `n_frames`（33）小于捕获帧数（233），总时长一致；逐拍淡入由前 7 帧完成（650ms）。

下一步如果要把它接进 **MemoryLab AI 助手**（生成按钮 / API / 缓存 / 安全门），见 [`工作流说明.md`](工作流说明.md) 的“接入 MemoryLab”章节。
