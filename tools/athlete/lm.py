import mediapipe as mp, numpy as np
from mediapipe.tasks import python as t; from mediapipe.tasks.python import vision as v
from PIL import Image,ImageDraw
L=v.FaceLandmarker.create_from_options(v.FaceLandmarkerOptions(base_options=t.BaseOptions(model_asset_path='fl.task'),min_face_detection_confidence=.2)); out=[]
for n in ('fh','fm'):
    im=Image.open(n+'.png').convert('RGB'); r=L.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.array(im))); print(n,len(r.face_landmarks))
    if r.face_landmarks:
        q=np.array([[p.x*900,p.y*900] for p in r.face_landmarks[0]]); np.save(n+'_lm.npy',q); d=ImageDraw.Draw(im)
        for x,y in q: d.ellipse([x-2,y-2,x+2,y+2],fill=(0,255,0))
    out.append(im)
o=Image.new('RGB',(1800,900)); o.paste(out[0],(0,0)); o.paste(out[1],(900,0)); o.save('lm.png')
