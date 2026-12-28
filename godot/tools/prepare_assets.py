"""Generate Godot-ready visual assets from the existing Animal Instinct artwork."""
from pathlib import Path
from PIL import Image
import shutil
root = Path(__file__).resolve().parents[2]
out = root / 'godot' / 'assets'
actors = out / 'actors'
actors.mkdir(parents=True, exist_ok=True)
for face, file in [('front','torso.png'), ('rear','rear.png')]:
    sheet = Image.open(root/'assets/characters'/file).convert('RGBA')
    px = sheet.load()
    for y in range(sheet.height):
        for x in range(sheet.width):
            r,g,b,a = px[x,y]
            if (r>135 and g<65 and b>130) or (b>110 and g<45 and r>100):
                px[x,y] = (0,0,0,0)
    for i in range(8):
        col, row = i%4, i//4
        cell = sheet.crop((round(col*sheet.width/4),round(row*sheet.height/2),round((col+1)*sheet.width/4),round((row+1)*sheet.height/2)))
        cell.resize((180,180), Image.Resampling.LANCZOS).save(actors/f'mammal_{i}_{face}.png')
for file,kind in [('insect.png','insect'),('mantis.png','beetle')]:
    sheet=Image.open(root/'assets/characters'/file).convert('RGBA')
    for col in range(4):
        for row, face in enumerate(['front','rear']):
            sheet.crop((col*240,row*240,(col+1)*240,(row+1)*240)).resize((180,180),Image.Resampling.LANCZOS).save(actors/f'{kind}_{col}_{face}.png')
shutil.copyfile(root/'maps/terminal.json',out/'maps/terminal.json')
Image.open(root/'assets/environment/harbor.png').save(out/'harbor.webp',quality=90)
for file in ['BarlowCondensed_700Bold.ttf','BarlowCondensed_700Bold_Italic.ttf']:
    shutil.copyfile(root/'assets/fonts'/file,out/file)
