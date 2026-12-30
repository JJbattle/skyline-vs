"""Build both the self-contained WebGL page and the offline share package with Python 3."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
root = Path(__file__).resolve().parent
def read(name):
    return (root/'src'/name).read_text(encoding='utf-8')
modules = ['engine', 'campus', 'armor', 'motion', 'cinder-geometry', 'cinder', 'models', 'arsenal', 'skyline-ui', 'equipment', 'combat-state', 'grapple', 'battle', 'tutorial', 'input', 'render']
js = '\n;\n'.join(read(m+'.js') for m in modules)
lib = '/*'+read('license')+'*/\n'+read('three.js')+'\n'
html = read('sky.html').replace('/*LIB*/',lib).replace('/*GAME*/',js)
(root/'index.html').write_bytes(html.replace('\n','\r\n').encode('utf-8'))
with ZipFile(root/'skyline.zip','w',ZIP_DEFLATED) as z:
    z.write(root/'index.html','晴空交锋.html')
    notes = (root/'README.md').read_text(encoding='utf-8')
    guide = '晴空交锋 · SKYLINE VS\n\n解压后，请用支持 WebGL 的浏览器打开「晴空交锋.html」。\n\n'
    guide += notes[notes.index('手机建议横屏'):notes.index('## 构建')].replace('## ', '').replace('**', '')
    z.writestr('操作指南.txt', guide.encode('utf-8-sig'))
