"""מטביע את מספר הגרסה בכל הקבצים, כדי שדפדפנים לא ישתמשו בקבצים ישנים.
להריץ לפני כל העלאה: python3 tools/stamp.py 0.3.2"""
import re, sys, glob, json
v = sys.argv[1]; p = 'js/config.js'; s = open(p).read(); s = re.sub(r"VERSION = '[^']+'", f"VERSION = '{v}'", s); open(p, 'w').write(s)
mods = [f for f in sorted(glob.glob('js/**/*.js', recursive=True) + glob.glob('data/*.js')) if 'vendor' not in f]
m = '<script type="importmap">' + json.dumps({'imports': {'./' + f: f'./{f}?v={v}' for f in mods}}) + '</script>'
h = open('index.html').read(); h = re.sub(r'<script type="importmap">.*?</script>\n', '', h)
h = re.sub(r'css/style\.css(\?v=[^"]*)?', f'css/style.css?v={v}', h); h = re.sub(r'<script type="module" src="js/main\.js[^"]*">', f'<script type="module" src="js/main.js?v={v}">', h)
h = h.replace('</head>', m + '\n</head>'); open('index.html', 'w').write(h); open('version.json', 'w').write(json.dumps({'v': v}) + '\n')
