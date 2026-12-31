"""Build the published files from src/.

    python tools/build.py          write the hashed files and update the pages
    python tools/build.py --check  only report what would change

src/ holds every script, style sheet and resource list under a plain name.
The build adds the content hash to the name, points every reference at it and
removes the previous version. The root HTML pages are edited directly; only
the hashed names inside them are kept in step. Images, models and fonts keep
the hashed name they were added with.
"""
import hashlib
import json
import os
import posixpath
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FOLDERS = ('common', 'index', 'docs', 'assets')
HASHED = re.compile(r'\.[0-9a-f]{16}\.(js|css|json)$')
# A file name without a folder is prose, not a reference.
PLAIN = re.compile(r'(?<![\w./%-])((?:\.{0,2}/|[\w%-]+/)(?:[\w%-]+/)*[\w-]+(?:\.[\w-]+)*\.(?:json|js|css))(?![\w])')
STAMPED = re.compile(r'((?:\.{0,2}/)?(?:[\w%-]+/)*[\w-]+(?:\.[\w-]+)*?)\.[0-9a-f]{16}\.(json|js|css)(?![\w])')
INCLUDE = re.compile(r'^([ \t]*)(?://@include (\S+)|/\*@include (\S+) \*/)\r?\n', re.M)


def read(path):
    with open(os.path.join(ROOT, path), encoding='utf8', newline='') as f:
        return f.read()


def digest(text):
    return hashlib.sha256(text.encode('utf8')).hexdigest()


def sources():
    found = {}
    base = os.path.join(ROOT, 'src')
    for folder, _, names in os.walk(base):
        for name in names:
            full = os.path.join(folder, name)
            found[os.path.relpath(full, base).replace('\\', '/')] = full
    return found


class Build:
    def __init__(self):
        self.parts = {}
        self.text = {}
        for name in sources():
            (self.parts if '/parts/' in name else self.text)[name] = read('src/' + name)
        self.done = {}
        self.open = []

    def include(self, text):
        # A classic script cannot import. Shared text is written once here.
        def put(m):
            name = m[2] or m[3]
            part = self.include(self.parts[name] if name in self.parts else self.text[name])
            return ''.join(m[1] + line if line.strip() else line for line in part.splitlines(True))
        return INCLUDE.sub(put, text)

    def target(self, ref, owner):
        if ref.startswith('/'):
            options = [ref[1:]]
        else:
            options = [posixpath.normpath(posixpath.join(posixpath.dirname(owner), ref)), posixpath.normpath(ref)]
        return next((o for o in options if o in self.text), None)

    def stamp(self, text, owner):
        def put(m):
            name = self.target(m[1], owner)
            if not name or name == owner:
                return m[0]
            stem, ext = m[1].rsplit('.', 1)
            return f'{stem}.{self.resolve(name)[1][:16]}.{ext}'
        return PLAIN.sub(put, text)

    def resolve(self, name):
        if name in self.done:
            return self.done[name]
        if name in self.open:
            raise SystemExit('Circular reference: ' + ' > '.join([*self.open, name]))
        self.open.append(name)
        text = self.stamp(self.include(self.text[name]), name)
        self.open.pop()
        self.done[name] = text, digest(text)
        return self.done[name]

    def path(self, name):
        stem, ext = name.rsplit('.', 1)
        return f'{stem}.{self.resolve(name)[1][:16]}.{ext}'

    def page(self, name):
        text = read(name)

        def put(m):
            found = self.target(m[1] + '.' + m[2], name)
            return f'{m[1]}.{self.resolve(found)[1][:16]}.{m[2]}' if found else m[0]
        text = STAMPED.sub(put, text)
        # The page also names the full digest of its resource list.
        return re.sub(r'(\|/([\w/-]+/resources)\.[0-9a-f]{16}\.json\|)[0-9a-f]{64}',
                      lambda m: m[1] + self.resolve(m[2] + '.json')[1], text)


def pages():
    names = [n for n in os.listdir(ROOT) if n.endswith('.html')]
    for top in ('assets', 'presentations', 'docs'):
        for folder, _, files in os.walk(os.path.join(ROOT, top)):
            names += [os.path.relpath(os.path.join(folder, f), ROOT).replace('\\', '/') for f in files if f.endswith('.html')]
    return names


def check_assets(build):
    """Every file a resource list names must exist with the listed size."""
    for name in build.text:
        if not name.endswith('/resources.json'):
            continue
        for key, item in json.loads(build.resolve(name)[0])['assets'].items():
            path = os.path.join(ROOT, item['url'].lstrip('/'))
            if not os.path.isfile(path) or os.path.getsize(path) != item['spec'][0]:
                raise SystemExit(f'{name}: {key} does not match {item["url"]}')


def main():
    dry = '--check' in sys.argv
    build = Build()
    out = {build.path(name): build.resolve(name)[0] for name in build.text}
    check_assets(build)
    out.update({name: build.page(name) for name in pages()})
    changed = [p for p, t in out.items() if not os.path.isfile(os.path.join(ROOT, p)) or read(p) != t]
    stale = []
    for top in FOLDERS:
        for folder, _, names in os.walk(os.path.join(ROOT, top)):
            for n in names:
                p = os.path.relpath(os.path.join(folder, n), ROOT).replace('\\', '/')
                if HASHED.search(p) and p not in out:
                    stale.append(p)
    if not dry:
        for p in changed:
            os.makedirs(os.path.dirname(os.path.join(ROOT, p)), exist_ok=True)
            with open(os.path.join(ROOT, p), 'w', encoding='utf8', newline='') as f:
                f.write(out[p])
        for p in stale:
            os.remove(os.path.join(ROOT, p))
    print(f'{len(out)} files, {len(changed)} changed, {len(stale)} removed')
    for p in [*changed, *('- ' + s for s in stale)][:20]:
        print(' ', p)
    return 1 if dry and (changed or stale) else 0


if __name__ == '__main__':
    sys.exit(main())
