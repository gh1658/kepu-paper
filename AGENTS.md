# 给 AI agent 的说明

这个仓库是一个 Agent Skill：kepu-paper，用来制作“纸页时光”风格的中文科普动画短片。真正的制作说明在 [`SKILL.md`](SKILL.md)，本文件只讲怎么把它装好、跑起来。

用户常见的说法是：

> 帮我部署 https://github.com/gh1658/kepu-paper 这个 skill，并以「某个题目」为题，为我生成一个科普视频

收到这类请求时，按下面的顺序做。

## 1. 放到合适的位置

- 你的工具支持 Agent Skills 时，把仓库克隆或复制到它的技能目录，例如 Claude Code 的 `~/.claude/skills/kepu-paper`、Codex 的 `~/.codex/skills/kepu-paper`。
- 不支持时，克隆到任意位置即可，之后直接读 `SKILL.md` 照做。
- 已经装过的话，先 `git pull` 更新。

下文的 `<技能目录>` 指仓库所在的文件夹。

## 2. 检查环境

```bash
python <技能目录>/scripts/check_env.py
```

它会检查 Python 包、Node.js、Chrome 或 Edge、ffmpeg、中文字体和显卡，最后试渲染 1 秒。按它最后列出的问题处理：

| 问题 | 怎么办 |
|---|---|
| 缺 Python 包 | **先征得用户同意**，再运行 `check_env.py --install` |
| 缺中文字体 | **先征得用户同意**（会从 Google Fonts 官方仓库下载约 43 MB），再运行 `check_env.py --fonts` |
| 缺 Node.js、Chrome 或 Edge | 告诉用户去哪里装，装好后重跑检查。不要擅自安装系统软件 |
| Node 已装但找不到 | 把 node 的完整路径设到环境变量 `NODE` 后重跑 |
| 显卡显示为软件渲染 | 提醒用户出片会非常慢；Linux 可以试 `KEPU_ANGLE=vulkan` 或 `KEPU_ANGLE=gl` |

全部通过后再继续。检查失败时，不要绕过它直接开始写片子。

## 3. 新建工程

工程放在**用户的工作目录**下，不要放进技能目录：

```bash
python <技能目录>/scripts/new_project.py <用户工作目录>/kepu_<主题拼音或英文>
```

## 4. 按 SKILL.md 制作

完整读一遍 `SKILL.md`，从“流程”第 1 步开始，用用户给的题目做。需要时再读 `references/` 下的文档，写法参考 `examples/time-film/`。

- 脚本、比喻和分镜要先给用户确认一次再做动画。用户明确说了“不用确认”“直接做完”时可以跳过，交付时说明跳过了。
- 用户没给题目时，先按 `SKILL.md` 第 2 步的原则提 3 个候选题，让用户挑。
- 成片要渲染十几分钟，放到后台运行。

## 5. 交付

告诉用户成片的完整路径，并照 `SKILL.md` 第 8 步如实说明：你听不到声音、哪些画面是示意、哪些说法有争议。

## 不要做的事

做片子时：
- 不要修改 `<技能目录>` 里的文件，包括 `template/engine/`。每部片子只写工程里的 `film/`。`check_env.py --fonts` 下载的字体除外。
- 不要向这个仓库提交或推送任何东西。

用户明确要求修改技能本身（比如修引擎的缺陷）时，以上两条不适用。
