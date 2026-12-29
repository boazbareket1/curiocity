import cv2,numpy as np
from PIL import Image,ImageCms
import io
im=Image.open('/mnt/user-data/uploads/e62944a7-image.jpg'); im=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(im.info['icc_profile'])),ImageCms.createProfile('sRGB'),outputMode='RGB'); im.save('scene.png'); a=cv2.imread('scene.png')
P={ # שם: (קו בסיס, מצולעים)
'front-bench':(1335,[[(264,1176),(300,1140),(360,1128),(560,1146),(922,1132),(928,1205),(866,1222),(866,1352),(784,1358),(780,1224),(560,1222),(452,1218),(456,1330),(380,1366),(340,1352),(346,1212),(270,1196)]]),
'front-stump':(1288,[[(1034,1112),(1100,1094),(1178,1108),(1180,1270),(1150,1290),(1060,1294),(1026,1270)]]),
'right-bench':(1172,[[(1224,962),(1310,954),(1354,1010),(1350,1040),(1328,1088),(1332,1165),(1290,1178),(1234,1166),(1236,1086),(1212,1066),(1232,1010)]]),
'left-bench':(1262,[[(90,1080),(120,1018),(246,1002),(248,1022),(214,1062),(284,1106),(278,1150),(252,1162),(258,1250),(200,1276),(130,1262),(136,1160),(88,1100)]]),
'gate-left':(1100,[[(1520,480),(1642,480),(1642,1040),(1562,1100),(1518,1102)]]),
'gate-right':(1190,[[(2216,470),(2310,470),(2310,1192),(2240,1192),(2212,1110)]])}
prev=Image.new('RGB',(2576,1449),(255,0,255)); out={}
for k,(base,polys) in P.items():
    m=np.zeros(a.shape[:2],np.uint8); 
    for p in polys: cv2.fillPoly(m,[np.array(p)],1)
    big=cv2.dilate(m,np.ones((15,15),np.uint8)); core=cv2.erode(m,np.ones((17,17),np.uint8)); g=np.full(m.shape,cv2.GC_BGD,np.uint8); g[big>0]=cv2.GC_PR_BGD; g[m>0]=cv2.GC_PR_FGD; g[core>0]=cv2.GC_FGD
    x,y,w,h=cv2.boundingRect(big); pad=60; x0,y0,x1,y1=max(0,x-pad),max(0,y-pad),min(2576,x+w+pad),min(1449,y+h+pad)
    gg=g[y0:y1,x0:x1].copy(); cv2.grabCut(a[y0:y1,x0:x1],gg,None,np.zeros((1,65)),np.zeros((1,65)),5,cv2.GC_INIT_WITH_MASK)
    f=np.isin(gg,(1,3)).astype(np.uint8)*255; f=cv2.morphologyEx(f,cv2.MORPH_OPEN,np.ones((5,5),np.uint8)); f=cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); f=cv2.GaussianBlur(f,(0,0),1.1)
    c=Image.open('scene.png').crop((x0,y0,x1,y1)); al=Image.fromarray(f); bb=al.getbbox(); c.putalpha(al); c=c.crop(bb); X,Y=x0+bb[0],y0+bb[1]; prev.paste(c,(X,Y),c); c.save(f'occ-{k}.webp',quality=80,alpha_quality=90); out[k]=(X,Y,*c.size,base)
print(out); prev.crop((0,440,2400,1449)).resize((1600,673)).save('occ.jpg')
