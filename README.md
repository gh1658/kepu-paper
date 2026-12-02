# kepu-paper · 纸页科普片

一个 AI agent 技能（Skill），用来制作“纸页时光”风格的中文科普动画短片。

它遵循 [Agent Skills](https://agentskills.io/) 开放标准：核心就是一份 `SKILL.md` 说明书加上脚本和模板，不绑定任何一家的模型或工具。Claude Code、Codex、Cursor、Gemini CLI 可以直接加载；接入 DeepSeek、豆包、Kimi、通义千问等模型的 agent，只要能读文件、能运行命令，也都能按它把片子做出来。

整部片子都发生在一张真实光影的纸质桌面上：数字变成纸的厚度，时间变成钟，重复变成盖章。没有配音，也没有音乐，只有中文字幕和程序合成、精确卡点的音效。最后用无头 Chrome 加 GPU 离线渲染成 1080p60 视频。

![《改了十遍的论文为什么还有错字》片头](docs/screenshots/hero.jpg)

## 一句话上手

在任何能读写文件、能运行命令的 agent 里（Claude Code、Codex、Cursor、Trae、Cline 等）发这一句，把「」里换成你的题目：

```text
帮我部署 https://github.com/gh1658/kepu-paper 这个 skill，并以「为什么人会做梦」为题，为我生成一个科普视频
```

agent 会克隆仓库、检查环境、核实资料，先给你看一次脚本和比喻，确认后再做动画并渲染成片。想跳过确认，就在后面加一句“不用确认，直接做完”。

- 网页版或 App 里的聊天机器人不能运行命令，做不了。
- 需要显卡；2 分钟的成片在 RTX 2060 上约 15 分钟。
- 模型越强，画面越精致。

> **如果你是 AI agent**：先读 [`AGENTS.md`](AGENTS.md)，里面是部署和环境检查的步骤，然后按 [`SKILL.md`](SKILL.md) 制作。

## 作品

以下截图都来自用这个技能做出的成片，每部约 2 到 2 分半钟。其中《为什么时间越过越快》的完整工程在 [`examples/time-film/`](examples/time-film/)。

<table>
<tr>
<td width="33%"><img src="docs/screenshots/time.jpg" alt="为什么时间越过越快"><br><sub>为什么时间越过越快</sub></td>
<td width="33%"><img src="docs/screenshots/dk.jpg" alt="愚昧之巅"><br><sub>愚昧之巅</sub></td>
<td width="33%"><img src="docs/screenshots/eye.jpg" alt="近视是看书看出来的吗"><br><sub>近视是看书看出来的吗</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/qiuku.jpg" alt="秋裤"><br><sub>秋裤：冻着了真的会感冒吗</sub></td>
<td><img src="docs/screenshots/pretty.jpg" alt="为什么好看的人性格都不太好"><br><sub>为什么好看的人性格都不太好</sub></td>
<td><img src="docs/screenshots/tear.jpg" alt="从此处撕开为什么撕不开"><br><sub>从此处撕开为什么撕不开</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/typo.jpg" alt="改了十遍的论文为什么还有错字"><br><sub>改了十遍的论文为什么还有错字</sub></td>
<td><img src="docs/screenshots/yangxing.jpg" alt="两道杠"><br><sub>两道杠：阳性就是得病了吗</sub></td>
<td><img src="docs/screenshots/sleep.jpg" alt="为什么睡够了还是累"><br><sub>为什么睡够了还是累</sub></td>
</tr>
<tr>
<td><img src="docs/screenshots/chores.jpg" alt="都是我干的"><br><sub>都是我干的</sub></td>
<td><img src="docs/screenshots/battery.jpg" alt="没电了"><br><sub>没电了</sub></td>
<td><img src="docs/screenshots/byline.jpg" alt="署名"><br><sub>署名</sub></td>
</tr>
</table>

## 特点

- **真实 3D 纸质桌面**：WebGL 渲染，有金色树影、冷色平光、真实失焦和曝光变化。
- **一份时间轴驱动一切**：画面和音效都只读 `film.json`，卡点落在 0.375 秒的网格上，节奏天然对齐。
- **全程程序合成音效**：蝉鸣、空调嗡鸣、翻页、盖章、快门、滴答……都在 `engine/synth.py` 里用 numpy/scipy 合成，不依赖任何音频素材。
- **从脚本到成片的完整流程**：核查科学依据 → 设计脚本和比喻 → 时间轴 → 静帧 → 音效 → 校对片 → 成片，每一步都有检查清单。
- **引擎和内容分离**：`engine/` 通用不改，每部片子只需要写 `film/` 下的四个文件。

## 对 agent 的要求

| 能力 | 是否必需 | 用在哪里 |
|---|---|---|
| 读写文件 | 必需 | 编写 `film/` 下的脚本、场景和音效 |
| 运行命令行 | 必需 | 运行 Python 和 Node，渲染视频 |
| 联网搜索 | 推荐 | 写脚本前核查科学依据。没有的话，agent 会请你提供资料，或把说法标成“未核实” |
| 看图 | 推荐 | 检查静帧有没有裁切、字幕遮挡。用不能看图的模型时，由你打开 `stills/sheet.png` 看过后把问题告诉它 |

## 安装

先把仓库克隆到本地，再按你用的工具选一种方式让 agent 找到它。

```bash
git clone https://github.com/gh1658/kepu-paper.git
```

### 方式一：支持 Agent Skills 的工具

把整个 `kepu-paper` 文件夹放进该工具的技能目录，重启后会自动识别：

| 工具 | 个人技能目录 |
|---|---|
| Claude Code | `~/.claude/skills/kepu-paper` |
| OpenAI Codex | `~/.codex/skills/kepu-paper`，或项目里的 `.agents/skills/kepu-paper` |
| 其他支持该标准的工具（Cursor、Gemini CLI、GitHub Copilot 等） | 见各工具文档中的 skills 目录 |

各工具的目录位置可能随版本变化，以官方文档为准。

### 方式二：任何其他 agent

用 DeepSeek、豆包、Kimi 等模型驱动的 agent 或 IDE，如果还不支持 skills 目录，可以把下面这段话放进项目的规则文件（如 `AGENTS.md`、`.cursorrules`、Trae 或 Cline 的规则），或者每次开工时直接发给它：

```text
做科普视频、知识动画或解释类短片时，先完整阅读 <克隆路径>/kepu-paper/SKILL.md，
严格按照里面的流程制作；需要时再读 references/ 下的文档和 examples/ 下的示例工程。
```

把 `<克隆路径>` 换成你实际克隆到的位置。

### 环境要求

| 依赖 | 说明 |
|---|---|
| Node.js 18+ | 运行渲染服务 `engine/server.mjs` |
| Python 3.8+ | 需要 `numpy scipy opencv-python imageio-ffmpeg` |
| Chrome 或 Edge | 无头模式渲染画面 |
| 显卡 | GPU 渲染；2 分钟成片在 RTX 2060 上约 15 分钟 |
| 思源宋体、思源黑体 | Noto Serif SC、Noto Sans SC。没装也行，检查脚本可以下载一份放进技能目录 |

一条命令检查全部依赖，并试渲染 1 秒：

```bash
python scripts/check_env.py            # 只检查
python scripts/check_env.py --install  # 顺便 pip 安装缺少的 Python 包
python scripts/check_env.py --fonts    # 顺便下载缺少的中文字体（约 43 MB）
```

主要在 Windows 上开发和测试。macOS 和 Linux 的浏览器路径和显卡后端已经适配，但还没有在真机上完整验证，遇到问题可以用下面的环境变量调整：

| 环境变量 | 作用 |
|---|---|
| `CHROME` | 浏览器可执行文件的完整路径 |
| `FFMPEG` | ffmpeg 的完整路径 |
| `NODE` | node 的完整路径（只有检查脚本用） |
| `KEPU_ANGLE` | WebGL 的 ANGLE 后端，默认 Windows 为 `d3d11`、macOS 为 `metal`、Linux 不指定；设为 `none` 表示不加 |
| `KEPU_TIMEOUT` | 页面多少秒没有回传就判定卡死，默认 180 |

## 使用

直接告诉 agent 你想做什么。支持 skills 的工具会自动触发；用方式二接入的 agent 会按规则文件去读 `SKILL.md`。例如：

- “做一个科普视频，讲为什么人会做梦”
- “沿用上次的纸页风格，做一期关于咖啡因的知识动画”
- “像《为什么时间越过越快》那样，解释一下……”

agent 会先核实科学依据，再给出脚本、核心比喻和分镜让你确认，确认后才开始做动画。

### 手动新建工程

```bash
python <克隆路径>/kepu-paper/scripts/new_project.py mv/kepu_<主题>
```

默认放入一个 15 秒的可运行骨架。加 `--example` 会放入《为什么时间越过越快》的完整工程，适合先看效果或参考写法。

### 常用命令

在工程目录下运行：

```bash
# 生成时间轴 film.json
python film/timeline.py

# 出静帧并拼成总览图 stills/sheet.png
node engine/server.mjs --sub 12 --stills 2.5,7.5,12.5,18
python engine/sheet.py 2.5,7.5,12.5,18 4

# 合成音效 out/sfx.wav
python film/cues.py

# 校对片（30fps，快速）并抽帧检查
node engine/server.mjs --fps 30 --sub 6 --out out/proof.mp4
python engine/grab.py out/proof.mp4 stills/qa.png 5.2,5.3,17.3,17.8 6

# 成片（60fps）
node engine/server.mjs --fps 60 --sub 24 --out out/成片.mp4
```

## 目录结构

```
kepu-paper/
├── SKILL.md              技能说明：触发条件和完整制作流程
├── AGENTS.md             给 agent 的部署说明（CLAUDE.md 指向它）
├── references/
│   ├── style.md          视觉规范：配色、光线、构图，以及每条规范的原因
│   ├── scenes.md         场景部件清单、机位换算、常用配方
│   └── qa.md             静帧、校对片、成片和音轨的检查清单
├── scripts/
│   ├── check_env.py      环境检查和试渲染
│   └── new_project.py    新建工程
├── template/
│   ├── engine/           通用引擎（新工程会复制一份）
│   │   ├── server.mjs    离线渲染：无头 Chrome 逐帧出图，送进 ffmpeg 并混音
│   │   ├── world.js      3D 纸质桌面：软阴影、环境光遮蔽、景深、运动模糊
│   │   ├── gl.js         WebGL2 工具和后期（bloom、色调映射、颗粒）
│   │   ├── paint.js      矢量绘图助手
│   │   ├── caption.js    中文字幕：逐字入场，支持强调
│   │   ├── runtime.js    页面端：逐帧渲染并把像素回传给渲染服务
│   │   ├── synth.py      音效合成函数库
│   │   ├── sheet.py      静帧拼图
│   │   └── grab.py       从视频抽帧拼图
│   └── film/             最小可运行骨架
└── examples/
    └── time-film/        《为什么时间越过越快》完整工程和脚本分镜
```

每部片子只写 `film/` 下的四个文件：

| 文件 | 作用 |
|---|---|
| `timeline.py` | 定义全部时刻，生成 `film.json` |
| `art.js` | 分层矢量插画 |
| `scenes.js` | 贴图、机位、光线、场景 |
| `cues.py` | 音效编排 |

## 创作原则

- **用亲身体验开场**，不用定义。
- **先立后破**：摆出大家都听过的说法，用一个反例推翻，再揭示答案。
- **一个贯穿全片的比喻**，而且必须是能在桌面上演出来的实物动作。
- **最大的一击放在约 2/3 处**，之后留白，结尾回到观众自身。
- 字幕每条不超过约 26 字，每秒不超过约 7 字。
- 有争议的说法不说成定论，无法证实的推论在片尾用小字注明。

## 换风格

只改配色、光线或节奏：调整 `film/` 和 `references/style.md` 列出的参数即可。

想要完全不同的视觉（比如水墨、粒子）：渲染管线、字幕和音效可以复用，但 `world.js` 不适用，需要新写渲染器。
