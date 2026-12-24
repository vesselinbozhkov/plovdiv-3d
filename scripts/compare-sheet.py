# Снимка | кадър, по 8 двойки на лист: python scripts/compare-sheet.py ПАПКА [места,...]
import sys,json;from PIL import Image,ImageDraw
D=sys.argv[1];o=json.load(open('data/photo-places.json',encoding='utf8'));K=sys.argv[2].split(',') if len(sys.argv)>2 else sorted(o)
for g in range(0,len(K),8):
  k=K[g:g+8];s=Image.new('RGB',(1620,((len(k)+1)//2)*256));d=ImageDraw.Draw(s)
  for i,n in enumerate(k):
    x,y=(i%2)*812,(i//2)*256
    for j,f in enumerate((f'data/raw/photos/m_{n}.jpg',f'{D}/{n}.jpg')): s.paste(Image.open(f).resize((402,252)),(x+j*404,y))
    d.text((x+6,y+3),n,fill='yellow',stroke_fill='black',stroke_width=2,font_size=22)
  s.save(f'{D}/sheet{g//8}.jpg',quality=88)
