import sys
from PIL import Image
out,fs=sys.argv[1],sys.argv[2:]
im=[Image.open(f).convert('RGB') for f in fs];w,h=im[0].size;c=2;r=(len(im)+1)//2
o=Image.new('RGB',(w*c,h*r))
for i,x in enumerate(im):o.paste(x,((i%c)*w,(i//c)*h))
o.save(out,quality=85)
