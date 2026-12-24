import sys,json,numpy as np,mediapipe as mp
from mediapipe.tasks.python import vision,BaseOptions
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB')
if len(sys.argv)>3: im=im.resize((im.width*int(sys.argv[3]),)*2,Image.LANCZOS)
o=vision.FaceLandmarkerOptions(base_options=BaseOptions(model_asset_path='face.task'),output_facial_transformation_matrixes=True,output_face_blendshapes=True,num_faces=1)
r=vision.FaceLandmarker.create_from_options(o).detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.array(im)))
print('faces',len(r.face_landmarks))
if r.face_landmarks:
  L=np.array([[p.x,p.y,p.z] for p in r.face_landmarks[0]]);np.save(sys.argv[2],L)
  print(np.round(r.facial_transformation_matrixes[0],3));print([(b.category_name,round(b.score,2)) for b in r.face_blendshapes[0] if b.score>.15])
  for i,n in((1,'nose'),(152,'chin'),(10,'top'),(33,'eyeR'),(263,'eyeL'),(61,'mR'),(291,'mL'),(234,'sideR'),(454,'sideL')):print(n,np.round(L[i]*700,1))
