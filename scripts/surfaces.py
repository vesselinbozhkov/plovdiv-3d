# Смалява заснетите настилки и зида (Poly Haven, CC0; свалени в data/raw/pbr2) за public/pbr. Пускане: python -I scripts/surfaces.py
from PIL import Image
for n,k in (('asphalt_04','asphalt'),('asphalt_02','cracked'),('patterned_cobblestone','setts'),('cobblestone_floor_001','cobble'),('hexagonal_concrete_paving','hex')):
    Image.open(f'data/raw/pbr2/{n}_diff.jpg').convert('RGB').resize((512,512),Image.LANCZOS).save(f'public/pbr/g_{k}.jpg',quality=88)
# скала, горска постеля и суха пръст (Poly Haven, CC0; data/raw/pbr3)
for n,k,w in (('rock_boulder_dry','rock',768),('mud_forest','litter',512),('brown_mud_dry','soil',512)): Image.open(f'data/raw/pbr3/{n}_diff_1k.jpg').convert('RGB').resize((w,w),Image.LANCZOS).save(f'public/pbr/g_{k}.jpg',quality=84)
for s in ('diff',): Image.open(f'data/raw/pbr2/old_stone_wall_{s}.jpg').convert('RGB').save(f'public/pbr/g_wall_{s}.jpg',quality=88)
