# Моделите ги прави scripts/models.mjs. Смалява оригиналите от data/raw/pbr до 1024 px за public/pbr. Пускане: python -I scripts/materials.py
import os
from PIL import Image
S, D = 'data/raw/pbr', 'public/pbr'; os.makedirs(D, exist_ok=True)
for f in sorted(os.listdir(S)):
    p = os.path.join(S, f)
    if f.endswith('.jpg'): Image.open(p).convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(D, f), quality=90, subsampling=0)
