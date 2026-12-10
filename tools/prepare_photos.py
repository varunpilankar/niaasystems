#!/usr/bin/env python3
"""Usage: python3 tools/prepare_photos.py photos-in/   (files named after slots, e.g. home-hero.jpg)
Resizes to max 1920px, compresses to progressive JPEG in assets/photos/. Then run: python3 build.py"""
import sys,os
from PIL import Image,ImageOps
SLOTS="home-hero home-careers about-hero about-why brands-hero brands-opencora brands-omnicora services-hero partners-hero careers-hero insights-featured".split()
src=sys.argv[1] if len(sys.argv)>1 else 'photos-in';os.makedirs('assets/photos',exist_ok=True)
for f in sorted(os.listdir(src)):
    n,e=os.path.splitext(f)
    if e.lower() not in('.jpg','.jpeg','.png','.webp'):continue
    if n not in SLOTS:print('skip (unknown slot):',f);continue
    im=ImageOps.exif_transpose(Image.open(os.path.join(src,f))).convert('RGB');im.thumbnail((1920,1920))
    im.save(f'assets/photos/{n}.jpg','JPEG',quality=80,optimize=True,progressive=True);print('ok',n,im.size,os.path.getsize(f'assets/photos/{n}.jpg')//1024,'KB')
