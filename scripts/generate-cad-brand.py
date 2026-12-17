#!/usr/bin/env python3
"""Generate CAD Studio icons from the versioned SVG; no other RJP app resources are touched."""
from pathlib import Path
import argparse, io, json
from xml.etree import ElementTree as ET
import cairosvg
from PIL import Image, ImageDraw

parser = argparse.ArgumentParser()
parser.add_argument("target", choices=["web","android"])
args = parser.parse_args()
source = Path("src/assets/cad-studio.svg").read_bytes()
root = ET.fromstring(source)
for child in list(root):
    if child.get("id") == "background":
        root.remove(child)
foreground = ET.tostring(root, encoding="utf-8")
def render(n, transparent=False):
    return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=foreground if transparent else source, output_width=n, output_height=n))).convert("RGBA")
def save(path, image):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="PNG")
if args.target == "web":
    dest=Path("dist-cad")
    for n in (180,192,512):
        save(dest/f"cad-icon-{n}.png",render(n))
    manifest={"name":"RJP CAD Studio","short_name":"RJP CAD","id":"./","start_url":"./","scope":"./","display":"standalone","background_color":"#10243a","theme_color":"#10243a","icons":[{"src":f"cad-icon-{n}.png","sizes":f"{n}x{n}","type":"image/png","purpose":"any maskable"} for n in (192,512)]}
    (dest/"manifest.webmanifest").write_text(json.dumps(manifest,ensure_ascii=False),encoding="utf-8")
    page=dest/"index.html"
    html=page.read_text()
    html=html.replace("</head>",'<link rel="apple-touch-icon" href="./cad-icon-180.png"/><link rel="manifest" href="./manifest.webmanifest"/></head>')
    page.write_text(html)
else:
    res=Path("android/app/src/main/res")
    for density,n in {"mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192}.items():
        image=render(n)
        folder=res/f"mipmap-{density}"
        save(folder/"ic_launcher.png",image)
        mask=Image.new("L",(n*4,n*4),0)
        ImageDraw.Draw(mask).ellipse((0,0,n*4-1,n*4-1),fill=255)
        rounded=image.copy()
        rounded.putalpha(mask.resize((n,n),Image.Resampling.LANCZOS))
        save(folder/"ic_launcher_round.png",rounded)
        # Keep template foreground references valid, even on older template variants.
        save(folder/"ic_launcher_foreground.png",render(round(n*108/48),True))
    save(res/"drawable-nodpi"/"rjp_cad_foreground.png",render(432,True))
    adaptive='<?xml version="1.0" encoding="utf-8"?><adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/rjp_cad_background"/><foreground android:drawable="@drawable/rjp_cad_foreground"/></adaptive-icon>'
    for name in ("ic_launcher","ic_launcher_round"):
        target=res/"mipmap-anydpi-v26"/f"{name}.xml"
        target.parent.mkdir(parents=True,exist_ok=True)
        target.write_text(adaptive)
    (res/"values"/"rjp_cad_colors.xml").write_text('<resources><color name="rjp_cad_background">#10243A</color></resources>')
    # Replace Capacitor template splash images in every existing screen density/orientation.
    for path in res.glob("drawable*/splash.png"):
        with Image.open(path) as old:
            w,h=old.size
        canvas=Image.new("RGBA",(w,h),"#10243a")
        n=max(1,round(min(w,h)*.40))
        image=render(n,True)
        canvas.alpha_composite(image,((w-n)//2,(h-n)//2))
        save(path,canvas)
    print("RJP CAD launcher, round/adaptive icons and existing PNG splash resources generated.")
