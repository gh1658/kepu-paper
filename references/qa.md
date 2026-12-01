# 检查清单

## 静帧阶段

每个镜头至少一张，看 `stills/sheet.png`：

- [ ] 主体和标签没有被画面边缘裁切
- [ ] 字幕没有压住标签或主体
- [ ] 主体和桌面的颜色拉得开
- [ ] 文字卡上的字看得清，换成手机屏幕大小也能读
- [ ] 红色只用在最重要的元素上
- [ ] 图表标注了“示意图”，或者用的是真实数据并写明来源

## 校对片阶段

用 `engine/grab.py` 在每个转场和卡点前后抽帧：

- [ ] 转场前后没有内容残留，也没有长时间的空画面
- [ ] 硬切和甩镜落在预定时刻
- [ ] 上一场景的物体已经离开，下一场景的物体按时出现
- [ ] 卡片显影后停留得够久，看得清
- [ ] 字幕都在对应画面上，没有提前或拖后
- [ ] 结尾淡出干净，片尾说明在黑场上可读

## 成片阶段

```python
import subprocess, numpy as np, imageio_ffmpeg as f
exe = f.get_ffmpeg_exe()
p = 'out/成片.mp4'
print(subprocess.run([exe, '-hide_banner', '-i', p], capture_output=True).stderr.decode('utf-8', 'replace'))
r = subprocess.run([exe, '-v', 'error', '-i', p, '-f', 'f32le', '-'], capture_output=True)
a = np.frombuffer(r.stdout, dtype=np.float32)
print('峰值', np.abs(a).max(), '削波采样数', (np.abs(a) >= 1).sum())
```

- [ ] 视频 1920×1080、60fps，时长正确，有音轨
- [ ] 解码后的音轨没有削波。一定要解码成片检查，AAC 编码会让峰值升高，只看 wav 不够
- [ ] 响度用 `ffmpeg -i out/sfx.wav -af ebur128=peak=true -f null -` 测量，目标约 -20 LUFS。重击的动态要保留，不要压到平
- [ ] 主要卡点的波形峰值在画面动作后 80ms 以内
- [ ] 片中说了具体亮度比时，抽帧实测屏幕上的亮度比，和字幕一致
- [ ] 用了递归屏幕时，抽切点前后两帧，确认完全衔接
- [ ] 抽一两帧全尺寸看细节，缩略图看不出来字迹模糊

## 交付时要说明

- 音效只验证了波形和时间，请用户试听
- 示意画面和存在争议的说法
- 成片时长和要求的差距

## 常见问题

| 现象 | 原因和处理 |
|---|---|
| 页面报 `SyntaxError` 或 `ReferenceError` | 看 `[page error]` 那一行。`ReferenceError` 多半是 `setup` 开头解构时漏了 |
| `贴图要在 setup() 里注册` | 把 `label`、`tile` 等调用移到 `setup` 顶层 |
| GPU 显示 SwiftShader 或核显 | 确认启动日志 `[page] GPU:`。软件渲染慢几十倍，应先解决再渲染 |
| 找不到 ffmpeg | `pip install imageio-ffmpeg`，或设置环境变量 `FFMPEG` |
| 中文字体变成方块 | 确认系统装了 Noto Sans SC、Noto Serif SC |
| 物体闪一下或穿帮 | 查时间窗，物体要在进入和离开画面的时段都存在 |
| 显存不足或页面崩溃 | 降低 `--sub`，或减少实例数。单帧实例上限 9000，超出的物体会被静默丢弃 |
| 递归屏幕切回时跳一下 | 基准机位没有正俯视，或屏幕不是 16:9，或屏幕中心不在视线上 |
| 正俯视时画面异常 | `cam(t)` 没有传 `up: [0, 0, -1]` |
| 局部清晰时镜框发虚、有重影 | 机位不是正俯视，或 `focus` 对应的焦平面没有落在镜框上 |
| 失焦段有颗粒状重影 | `rad` 太大。校对片子采样少时更明显，先用高 `--sub` 出静帧判断 |
| 自发光贴图上下或左右反了 | 手写矩阵的轴方向错了。贴图的 v 轴从画布顶部开始 |
