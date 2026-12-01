# 新建一个科普片工程：python new_project.py <目标文件夹> [--example]
# 默认放入可运行的最小骨架；--example 放入《为什么时间越过越快》完整工程
import os, shutil, sys

sys.stdout.reconfigure(encoding='utf-8')     # Windows 终端默认 GBK，管道输出时中文会乱码
HERE = os.path.dirname(os.path.abspath(__file__))
SK = os.path.dirname(HERE)
args = [a for a in sys.argv[1:] if not a.startswith('--')]
if len(args) != 1:
    sys.exit(__doc__ or '用法：python new_project.py <目标文件夹> [--example]')
dest = os.path.abspath(args[0])
if os.path.exists(os.path.join(dest, 'film')):
    sys.exit(f'{dest} 里已有 film/，为避免覆盖已有工程，已停止')
os.makedirs(dest, exist_ok=True)
shutil.copytree(os.path.join(SK, 'template', 'engine'), os.path.join(dest, 'engine'), dirs_exist_ok=True)
src = os.path.join(SK, 'examples', 'time-film') if '--example' in sys.argv else os.path.join(SK, 'template', 'film')
shutil.copytree(src, os.path.join(dest, 'film'), ignore=shutil.ignore_patterns('__pycache__'))
for d in ('out', 'stills'):
    os.makedirs(os.path.join(dest, d), exist_ok=True)
print('工程已创建：', dest)
