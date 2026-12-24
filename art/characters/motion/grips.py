"""Make the two close-ups from the 30 Hz river capture and its stereo mix."""
import argparse
from math import cos, sin, radians
from pathlib import Path
import subprocess

import numpy as np
from PIL import ImageDraw

from film import Film, soft
from publish import OUT, INK, SUN, PAPER, font


def frame_camera(film, frame, yaw, elev, width, target):
    a,b = radians(yaw),radians(elev)
    z = np.array([sin(a)*cos(b),-cos(a)*cos(b),sin(b)])
    x = np.array([cos(a),sin(a),0.])
    film.va[frame,:3,:] = np.column_stack((x,np.cross(z,x),z,np.array(target)+22*z))
    film.ortho[frame] = width


def closeup(film, f):
    # Show the approach, the planted knuckles, then the whole vault.
    if 290<=f<=415:
        move=soft((f-290)/125)
        z=1.15+.54*(1-soft((f-290)/9))+.58*soft((f-393)/22)
        frame_camera(film,f,190-21*move,25+4*move,5.85-.57*move,(.24,-1.31,z))
    elif 746<=f<=750:
        z=1.04+.85*(1-soft((f-746)/5))
        frame_camera(film,f,96,38,5.78,(5.06,-1.08,z))
    image=film.draw(f)
    draw=ImageDraw.Draw(image,'RGBA')
    num,title=('01','Bám mạn') if f<500 else ('02','Bám đuôi')
    draw.rounded_rectangle((39,36,343,112),radius=28,fill=INK)
    draw.rounded_rectangle((49,46,125,102),radius=20,fill=SUN)
    draw.text((87,72),num,font=font(32,True),fill=INK,anchor='mm')
    draw.text((144,72),title,font=font(36,True),fill=PAPER,anchor='lm')
    return image


def build(folder,out):
    film=Film(folder)
    audio=folder/'Chuyen-xuong-360.wav'
    target=out/'Khoa-bam-xuong.mp4'
    # Twelve seconds in real time. Use an audio fade at the chapter cut.
    edit=((270,462),(717,885))
    filters=[]
    for j,(begin,end) in enumerate(edit):
        filters.append(f'[1:a]atrim=start_sample={1600*begin}:end_sample={1600*end},'
                       f'asetpts=PTS-STARTPTS,afade=in:d=0.035,afade=out:st={(end-begin)/30-.09}:d=0.09[a{j}]')
    filters.append('[a0][a1]concat=n=2:v=0:a=1,volume=-1.8dB[audio]')
    cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-s','1600x900','-pix_fmt','rgb24',
         '-framerate','30','-i','pipe:0','-i',str(audio),'-filter_complex',';'.join(filters),
         '-map','0:v','-map','[audio]','-c:v','libx264','-crf','16','-preset','fast',
         '-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',str(target)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for first,last in edit:
            for f in range(first,last):
                proc.stdin.write(closeup(film,f).tobytes())
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError('ffmpeg')
    graph=("select='between(n,20,96)+between(n,222,312)',setpts=N/(30*TB),"
           "fps=15,scale=640:-1:flags=lanczos,split[v][colors];"
           "[colors]palettegen=stats_mode=diff[p];[v][p]paletteuse=dither=bayer:bayer_scale=3")
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(target),'-vf',graph,'-loop','0',
                    str(target.with_suffix('.gif'))],check=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('folder',type=Path)
    parser.add_argument('--out',type=Path,default=OUT)
    args=parser.parse_args()
    build(args.folder,args.out)
