"""Bundle the app into one index.html (for easy uploading).
Run from this folder:  python3 build.py   -> writes ../index.html"""
import re, pathlib
src = pathlib.Path(__file__).parent
html = (src / 'index.html').read_text()
html = html.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + (src / 'style.css').read_text() + '</style>')
def inline(m):
    js = (src / m.group(1)).read_text()
    assert '</script' not in js.lower(), m.group(1)
    return '<script>/* ' + m.group(1) + ' */\n' + js + '</script>'
html = re.sub(r'<script src="([^"]+)"></script>', inline, html)
out = src.parent / 'index.html'
out.write_text(html)
print('wrote', out, len(html), 'bytes')
