"""检查能不能用本技能出片：python check_env.py [--install] [--fonts] [--no-render]

逐项检查 Python 包、Node、Chrome/Edge、ffmpeg、中文字体和显卡，最后用骨架工程试渲染 1 秒，确认真的能出片。
  --install    用 pip 安装缺少的 Python 包（会修改用户的 Python 环境，agent 应先征得用户同意）
  --fonts      系统没装思源字体时，从 Google Fonts 官方仓库下载到 template/engine/fonts/（约 43 MB，SIL OFL 许可）
  --no-render  跳过试渲染
全部通过时退出码为 0，否则为 1，并在最后列出每个问题的处理办法。
"""
import glob, importlib.util, os, platform, re, shutil, subprocess, sys, tempfile, time, urllib.request

sys.stdout.reconfigure(encoding='utf-8')
SK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENGINE = os.path.join(SK, 'template', 'engine')
FONT_DIR = os.path.join(ENGINE, 'fonts')
FONTS = {  # 引擎里用到的字体族 -> 兜底文件名、官方下载地址
    'Noto Serif SC': ('NotoSerifSC.ttf', 'https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf'),
    'Noto Sans SC': ('NotoSansSC.ttf', 'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf'),
}
PKGS = {'numpy': 'numpy', 'scipy': 'scipy', 'cv2': 'opencv-python', 'imageio_ffmpeg': 'imageio-ffmpeg'}
SOFTWARE_GPU = re.compile(r'swiftshader|llvmpipe|softpipe|basic render|software', re.I)
problems, warnings = [], []


def ok(name, detail=''): print(f'  [通过] {name}  {detail}')
def bad(name, detail, fix): print(f'  [缺少] {name}  {detail}'); problems.append(f'{name}：{fix}')
def warn(name, detail, fix): print(f'  [注意] {name}  {detail}'); warnings.append(f'{name}：{fix}')


def run(cmd, timeout=60, cwd=None):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=timeout, cwd=cwd)
        return r.returncode, (r.stdout or '') + (r.stderr or '')
    except FileNotFoundError:
        return None, ''
    except subprocess.TimeoutExpired as e:
        out = e.stdout.decode('utf-8', 'replace') if isinstance(e.stdout, bytes) else (e.stdout or '')
        return 'timeout', out


def check_python():
    v = sys.version_info
    if v < (3, 8): bad('Python', platform.python_version(), '需要 Python 3.8 或更高版本')
    else: ok('Python', platform.python_version())
    missing = [pip for mod, pip in PKGS.items() if importlib.util.find_spec(mod) is None]
    if missing and '--install' in sys.argv:
        print('  正在安装：', ' '.join(missing))
        subprocess.run([sys.executable, '-m', 'pip', 'install', *missing])
        importlib.invalidate_caches()
        missing = [pip for mod, pip in PKGS.items() if importlib.util.find_spec(mod) is None]
    if missing: bad('Python 包', '缺 ' + ' '.join(missing), f'{sys.executable} -m pip install {" ".join(missing)}（或带 --install 重跑本脚本）')
    else: ok('Python 包', ' '.join(PKGS.values()))


def check_node():
    node = os.environ.get('NODE') if os.path.isfile(os.environ.get('NODE', '')) else shutil.which('node')
    if not node:
        bad('Node.js', '没找到 node', '安装 Node.js 18 或更高版本：https://nodejs.org 。已装但不在 PATH 里时，把 node 的完整路径设到环境变量 NODE')
        return None
    code, out = run([node, '--version'])
    m = re.match(r'v(\d+)', out.strip())
    if m and int(m.group(1)) < 18: bad('Node.js', out.strip(), '需要 Node.js 18 或更高版本')
    else: ok('Node.js', out.strip())
    return node


def check_browser(node):
    code, out = run([node, os.path.join(ENGINE, 'server.mjs'), '--probe'])
    line = next((l for l in out.splitlines() if l.startswith('{')), '')
    if code == 0 and line:
        import json
        info = json.loads(line)
        ok('Chrome/Edge', info['chrome'])
        ok('ffmpeg', info['ffmpeg'])
        return True
    msg = out.strip().splitlines()[-1] if out.strip() else '未知错误'
    if 'ffmpeg' in msg: bad('ffmpeg', msg, 'pip install imageio-ffmpeg，或把 ffmpeg 路径设到环境变量 FFMPEG')
    else: bad('Chrome/Edge', msg, '安装 Google Chrome 或 Microsoft Edge，或把可执行文件路径设到环境变量 CHROME')
    return False


def system_has_font(family):
    key = family.replace(' ', '')                    # Google Fonts 的文件名形如 NotoSerifSC-VF.ttf、NotoSerifSC[wght].ttf
    if shutil.which('fc-list'):
        code, out = run(['fc-list', ':', 'family'])
        if code == 0 and any(family in l.split(',') for l in out.splitlines()): return True
    dirs = {
        'win32': [os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts'), os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Microsoft/Windows/Fonts')],
        'darwin': ['/Library/Fonts', os.path.expanduser('~/Library/Fonts'), '/System/Library/Fonts'],
    }.get(sys.platform, ['/usr/share/fonts', '/usr/local/share/fonts', os.path.expanduser('~/.local/share/fonts'), os.path.expanduser('~/.fonts')])
    for d in dirs:
        if d and os.path.isdir(d) and glob.glob(os.path.join(d, '**', key + '*'), recursive=True): return True
    return False


def check_fonts():
    for family, (file, url) in FONTS.items():
        local = os.path.join(FONT_DIR, file)
        if os.path.exists(local): ok('字体 ' + family, '使用技能自带：' + local); continue
        if system_has_font(family): ok('字体 ' + family, '系统已安装'); continue
        if '--fonts' in sys.argv:
            os.makedirs(FONT_DIR, exist_ok=True)
            print(f'  正在下载 {family}（{url}）')
            try:
                urllib.request.urlretrieve(url, local + '.part'); os.replace(local + '.part', local)
                ok('字体 ' + family, '已下载到 ' + local); continue
            except Exception as e:
                bad('字体 ' + family, f'下载失败：{e}', f'手动下载 {url} 并保存为 {local}')
                continue
        bad('字体 ' + family, '系统没装，字幕会变成别的字体（Linux 上可能显示成方块）',
            '带 --fonts 重跑本脚本，自动下载到技能目录（约 43 MB）；或自行安装 Google Fonts 的 Noto Serif SC 和 Noto Sans SC')


def check_render(node):
    tmp = tempfile.mkdtemp(prefix='kepu_check_')
    try:
        code, out = run([sys.executable, os.path.join(SK, 'scripts', 'new_project.py'), tmp])
        if code != 0: bad('试渲染', '新建骨架工程失败', out.strip()[-300:]); return
        code, out = run([sys.executable, os.path.join('film', 'timeline.py')], cwd=tmp)
        if code != 0: bad('试渲染', '生成时间轴失败', out.strip()[-300:]); return
        code, out = run([sys.executable, os.path.join('film', 'cues.py')], cwd=tmp, timeout=180)
        if code != 0: bad('音效合成', '运行 film/cues.py 失败', out.strip()[-300:]); return
        ok('音效合成', 'out/sfx.wav')
        t0 = time.time()
        code, out = run([node, os.path.join('engine', 'server.mjs'), '--to', '1', '--fps', '30', '--sub', '2', '--out', 'out/check.mp4'], cwd=tmp, timeout=300)
        secs = time.time() - t0
        gpu = next((l.split('GPU:', 1)[1].strip() for l in out.splitlines() if 'GPU:' in l), '')
        if gpu:
            if SOFTWARE_GPU.search(gpu):
                warn('显卡', gpu, '浏览器在用软件渲染，出片会非常慢。确认装了显卡驱动；Linux 可试 KEPU_ANGLE=vulkan 或 KEPU_ANGLE=gl')
            else: ok('显卡', gpu)
        mp4 = os.path.join(tmp, 'out', 'check.mp4')
        if code == 0 and os.path.exists(mp4) and os.path.getsize(mp4) > 1000:
            ok('试渲染', f'1 秒 30 帧用时 {secs:.0f} 秒（含启动浏览器）')
        elif code == 'timeout':
            bad('试渲染', '超过 5 分钟没有完成', '浏览器可能卡在 WebGL 初始化。更新显卡驱动，或换 ANGLE 后端：环境变量 KEPU_ANGLE=gl / vulkan / swiftshader')
        else:
            tail = '\n'.join(out.strip().splitlines()[-6:])
            bad('试渲染', '没有生成视频', '看下面的输出排查：\n' + tail)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def main():
    print(f'kepu-paper 环境检查（{platform.system()} {platform.release()}，技能目录 {SK}）')
    check_python()
    node = check_node()
    browser = check_browser(node) if node else False
    check_fonts()
    if '--no-render' in sys.argv: print('  [跳过] 试渲染')
    elif node and browser and not any(p.startswith('Python 包') for p in problems): check_render(node)
    else: print('  [跳过] 试渲染：先解决上面缺少的项')
    print()
    for w in warnings: print('注意 -', w)
    if problems:
        print('还不能出片，需要处理：')
        for p in problems: print(' -', p)
        sys.exit(1)
    print('全部通过，可以开始做片子了。')


if __name__ == '__main__':
    main()
