"""Two synchronised views. Both are rendered from the same Blender matrices."""
from film import Film
import argparse
from pathlib import Path
import time

def main():
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path)
    p.add_argument('--frames',type=int,nargs='+')
    p.add_argument('--refresh', action='store_true')
    arg=p.parse_args()
    start=time.time()
    folder=arg.folder
    # Avoid switching OpenGL contexts mid-take.
    for name,w,h in [('main',900,1080),('detail',1020,594)]:
        renderer=Film(folder,w,h)
        dest=folder/name
        dest.mkdir(exist_ok=True)
        for f in arg.frames or range(len(renderer.rows)):
            out=dest/('%04d.jpg'%f)
            if arg.refresh or not out.exists():
                im=renderer.draw(f,name=='detail')
                im.save(out,quality=97,subsampling=0)
            if f%100==0:
                print(name,f,round(time.time()-start,2),flush=True)
        renderer.ctx.release()
        del renderer

if __name__=='__main__':
    main()
