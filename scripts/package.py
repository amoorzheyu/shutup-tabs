"""Package only extension runtime files; run from any directory."""
import hashlib
import json
import os
from pathlib import Path
import zipfile

root = Path(__file__).resolve().parent.parent
manifest = json.loads((root / 'manifest.json').read_text())
version = manifest['version']
package = json.loads((root / 'package.json').read_text())
if package['version'] != version:
    raise SystemExit('package.json and manifest.json versions must match')
tag = os.environ.get('RELEASE_TAG')
if tag and tag != f'v{version}':
    raise SystemExit(f'Tag {tag} does not match manifest version v{version}')
files = [root / 'manifest.json', root / 'background.js']
for directory in ('popup', 'utils', 'icons', 'data'):
    files.extend(p for p in sorted((root / directory).rglob('*')) if p.is_file() and not p.name.startswith('.'))
out = root / 'dist'
out.mkdir(exist_ok=True)
archive = out / f'shutup-tabs-v{version}.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as z:
    for path in files:
        z.write(path, path.relative_to(root))
with zipfile.ZipFile(archive) as z:
    if z.testzip() is not None:
        raise SystemExit('Archive integrity check failed')
    for path in [manifest['background']['service_worker'], manifest['action']['default_popup'], *manifest['icons'].values()]:
        if path not in z.namelist():
            raise SystemExit(f'Missing runtime file: {path}')
checksum = hashlib.sha256(archive.read_bytes()).hexdigest()
(out / 'SHA256SUMS.txt').write_text(f'{checksum}  {archive.name}\n')
print(archive)
