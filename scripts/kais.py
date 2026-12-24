# Кадастър (АГКК, отворени данни) -> data/raw/kais/{buildings,streets}.json в местни метри. Без имена, адреси и собственост.
import sys, json, zipfile, struct, math, io
D = sys.argv[1]; sys.stdout.reconfigure(encoding='utf-8')
def dbf(Z, want):
    n = [i for i in Z.namelist() if i.endswith('.dbf')][0]; f = Z.open(n); h = f.read(32); N, hl, rl = struct.unpack('<IHH', h[4:12]); b = f.read(hl - 32); o = 1; F = {}
    for i in range(0, len(b) - 1, 32):
        if b[i] == 13: break
        F[b[i:i+11].split(b'\0')[0].decode()] = (o, b[i+16]); o += b[i+16]
    for _ in range(N):
        r = f.read(rl); yield [r[F[k][0]:F[k][0]+F[k][1]].decode('utf8', 'replace').strip() for k in want]
def shp(Z):
    b = Z.read([i for i in Z.namelist() if i.endswith('.shp')][0]); p = 100
    while p < len(b):
        L = struct.unpack('>i', b[p+4:p+8])[0] * 2; q = p + 8; t = struct.unpack('<i', b[q:q+4])[0]
        if t in (5, 15, 25):
            np_, nt = struct.unpack('<ii', b[q+36:q+44]); parts = list(struct.unpack(f'<{np_}i', b[q+44:q+44+4*np_])) + [nt]; o = q + 44 + 4 * np_; xy = struct.unpack(f'<{2*nt}d', b[o:o+16*nt]); yield [[(xy[2*i], xy[2*i+1]) for i in range(parts[k], parts[k+1])] for k in range(np_)]
        else: yield []
        p += 8 + L
print(zipfile.ZipFile(D + '/buildings.zip').read([i for i in zipfile.ZipFile(D + '/buildings.zip').namelist() if i.endswith('.prj')][0]).decode())
out = {}
Y = []
for name, z, want in (('buildings', 'buildings.zip', ['flrcount', 'funccode']), ('streets', 'parcels.zip', ['usecode', 'usetype'])):
    Z = zipfile.ZipFile(f'{D}/{z}'); R = []; use = {}
    for a, g in zip(dbf(Z, want), shp(Z)):
        if name == 'streets':
            use[(a[0], a[1])] = use.get((a[0], a[1]), 0) + 1
            if a[0][:1] in ('1', '3', '4', '5', '6', '7', '8') and g and 60 < abs(sum(p[0]*q[1]-q[0]*p[1] for p, q in zip(g[0], g[0][1:]))) / 2 < 60000: Y.append([int(a[0]), 0, [[(round(x, 2), round(y, 2)) for x, y in g[0]]]])
            if a[0] not in ('2100', '2110', '2310', '2120', '2200', '2300', '2320'): continue
        if g: R.append([int(a[0] or 0), int(a[1]) if name == 'buildings' and a[1] else 0, [[(round(x, 2), round(y, 2)) for x, y in r] for r in g]])
    json.dump(R, open(f'{D}/{name}_raw.json', 'w')); print(name, len(R), R[0][2][0][:3]); 
    if use: print(sorted([(k, v) for k, v in use.items() if k[0].startswith('2')], key=lambda t: -t[1])[:14])
    if use: print(sorted(use.items(), key=lambda t: -t[1])[:45])
json.dump(Y, open(f'{D}/yards_raw.json', 'w')); print('дворове', len(Y))
