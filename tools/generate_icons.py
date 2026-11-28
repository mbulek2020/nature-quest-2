"""Optional build tool. Requires Pillow, never loaded by the app."""
from pathlib import Path
from PIL import Image, ImageDraw
ROOT = Path(__file__).resolve().parents[1]
for size, name in [(192,'icon-192.png'),(512,'icon-512.png'),(180,'apple-touch-icon.png')]:
    factor = 4
    im = Image.new('RGB', (size*factor, size*factor), '#174d37')
    d = ImageDraw.Draw(im)
    def box(coords): return tuple(round(x*size*factor) for x in coords)
    d.ellipse(box((.13,.13,.87,.87)), fill='#dce9bd')
    d.ellipse(box((.58,.23,.72,.37)), fill='#efc55c')
    d.polygon([box((.27,.69)), box((.47,.31)), box((.67,.69))],fill='#174d37')
    d.polygon([box((.43,.69)), box((.62,.42)), box((.78,.69))],fill='#49754b')
    d.rounded_rectangle(box((.42,.65,.50,.80)), radius=2*factor, fill='#174d37')
    d.line([box((.24,.79)),box((.76,.79))], fill='#174d37', width=max(1,round(size*factor*.025)))
    im = im.resize((size,size),Image.Resampling.LANCZOS)
    target=ROOT/'icons'/name; target.parent.mkdir(exist_ok=True)
    im.save(target)
    print(target, im.size)
