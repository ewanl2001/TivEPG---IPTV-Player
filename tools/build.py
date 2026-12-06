#!/usr/bin/env python3
"""Build the generated files of tivepg.com from src/.

    python3 tools/build.py           build everything
    python3 tools/build.py --check   report which generated files are out of date, write nothing

Outputs (never edit these by hand, edit src/ and rebuild):
    docs/help/remote-help.js   <- src/remote-help/js/*.js   (joined in name order)
    docs/help/remote-help.css  <- src/remote-help/css/*.css (joined in name order)
    docs/try/demo.js           <- src/demo/ (engine + markup/* + logic/*)
    build/TryDemo.dc.html      <- src/demo/, for re-publishing the Claude canvas (not served)
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src')
CHECK = '--check' in sys.argv


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def join_dir(d, ext):
    return ''.join(read(p) for p in sorted(glob.glob(os.path.join(SRC, d, '*' + ext))))


def demo_parts():
    markup = '\n' + join_dir('demo/markup', '.html')
    logic = join_dir('demo/logic', '.js')
    return markup, logic


def build_demo_js():
    markup, logic = demo_parts()
    helmet = markup[markup.index('<helmet>'): markup.index('</helmet>') + 9]
    markup = markup.replace(helmet, '')
    css = re.search(r'<style>(.*?)</style>', helmet, re.S).group(1)
    css = '\n'.join(l for l in css.split('\n') if not l.startswith('body{') and not l.startswith('a{'))
    logic = '\n' + logic
    # Scope class / animation names so they can't clash with the homepage.
    for a, b in {'tvbtn': 'td-btn', 'pop': 'td-pop', 'rise': 'td-rise', 'slidein': 'td-slide', 'blink': 'td-blink'}.items():
        css = re.sub(r'\b' + a + r'\b', b, css)
        markup = re.sub(r'class="' + a + '"', 'class="' + b + '"', markup)
        markup = re.sub(r'class="([^"]*)\b' + a + r'\b', lambda m: 'class="' + m.group(1) + b, markup)
    # Google Analytics: App Store tap from the end screen.
    logic = logic.replace("act: () => { if (typeof window !== 'undefined') window.open(",
                          "act: () => { if (typeof gtag === 'function') gtag('event', 'demo_app_store'); if (typeof window !== 'undefined') window.open(")
    boot = read(os.path.join(SRC, 'demo', 'boot.js'))
    boot = boot.replace('__MARKUP__', json.dumps(markup)).replace('__CSS__', json.dumps(css)).replace('__LOGIC__', logic)
    return read(os.path.join(SRC, 'demo', 'engine.js')) + boot


def build_canvas():
    markup, logic = demo_parts()
    page = read(os.path.join(SRC, 'demo', 'canvas-head.html')) + markup[1:] + read(os.path.join(SRC, 'demo', 'canvas-mid.html')) + logic + read(os.path.join(SRC, 'demo', 'canvas-tail.html'))
    for url, bid in json.load(open(os.path.join(SRC, 'demo', 'canvas-assets.json'))).items():
        page = page.replace(url, '/_blob/' + bid)
    return page


OUT = {
    'docs/help/remote-help.js': lambda: join_dir('remote-help/js', '.js'),
    'docs/help/remote-help.css': lambda: join_dir('remote-help/css', '.css'),
    'docs/try/demo.js': build_demo_js,
    'build/TryDemo.dc.html': build_canvas,
}

stale = 0
for rel, fn in OUT.items():
    path = os.path.join(ROOT, rel)
    text = fn()
    old = read(path) if os.path.exists(path) else None
    if old == text:
        print('  up to date  ' + rel)
        continue
    stale += 1
    if CHECK:
        print('  OUT OF DATE ' + rel)
    else:
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, 'w', encoding='utf-8') as f:
            f.write(text)
        print('  built       ' + rel)
if CHECK and stale:
    sys.exit(1)
