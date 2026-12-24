# Лазерни точки по земята от GEDI и ICESat-2 (NASA), Zenodo 4724549, CC BY 4.0 -> data/raw/gedi/plovdiv.json: [lat, lon, височина над геоида EGM2008, източник, горска покривка %]
import pyreadr, json, numpy as np
from pyproj import Transformer
d = list(pyreadr.read_r('data/raw/gedi/gedi.rds').values())[0]; t = Transformer.from_crs(3035, 4326, always_xy=True); x0, y0 = Transformer.from_crs(4326, 3035, always_xy=True).transform(24.75, 42.1425)
q = d[(abs(d.x - x0) < 16000) & (abs(d.y - y0) < 16000)].copy(); q['lon'], q['lat'] = t.transform(q.x.values, q.y.values)
print(d.source_data.value_counts().to_dict(), 'край Пловдив', len(q), q.source_data.value_counts().to_dict()); m = q[(q.lon > 24.7066) & (q.lon < 24.7934) & (q.lat > 42.1198) & (q.lat < 42.1706)]; print('в модела', len(m), m.source_data.value_counts().to_dict())
json.dump([[round(a, 6), round(b, 6), round(h, 2), s, float(c), round(g, 1)] for a, b, h, s, c, g in zip(q.lat, q.lon, q['elev_lowestmode.f'], q.source_data, q['treecover2010_'].fillna(-1), q['eu_GLO30_30m_'].fillna(-1))], open('data/raw/gedi/plovdiv.json', 'w'))
