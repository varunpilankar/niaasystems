#!/usr/bin/env python3
"""Usage: python3 tools/prepare_photos.py photos-in/ (requires Pillow).
Resizes allowed slot images and writes progressive JPEGs to public/assets/photos/.
Update the corresponding page to use the local file, then run npm run build."""
import sys,os
from PIL import Image,ImageOps
SLOTS="home-hero home-careers about-hero about-why brands-hero brands-opencora brands-omnicora services-hero partners-hero careers-hero insights-featured".split()
src=sys.argv[1] if len(sys.argv)>1 else 'photos-in';dest='public/assets/photos';os.makedirs(dest,exist_ok=True)
for f in sorted(os.listdir(src)):
    n,e=os.path.splitext(f)
    if e.lower() not in('.jpg','.jpeg','.png','.webp'):continue
    if n not in SLOTS:print('skip (unknown slot):',f);continue
    im=ImageOps.exif_transpose(Image.open(os.path.join(src,f))).convert('RGB');im.thumbnail((1920,1920))
    im.save(os.path.join(dest,f'{n}.jpg'),'JPEG',quality=80,optimize=True,progressive=True);print('ok',n,im.size,os.path.getsize(os.path.join(dest,f'{n}.jpg'))//1024,'KB')
