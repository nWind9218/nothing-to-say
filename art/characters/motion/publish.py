"""Caption the live FSM samples, mix audio, add MP4 chapters and export GIFs."""
import argparse
from functools import lru_cache
from pathlib import Path
import subprocess
import json
import math
from PIL import Image, ImageFont, ImageDraw
from score import arrange

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'review'
INK='#0b3939'
PAPER='#fff9e6'
SUN='#ffd464'
AQUA='#8cebd0'
CORAL='#ff9674'

# Time offsets are shot-local. Labels in the lower strip come directly from
# the 30 Hz samples. The upper cue holds long enough to read the decision.
CUES=[
 [(0,'P1 giữ chuột trái   ·   P2 dìm chân vịt, lên ga'),
  (2.78,'Chèo ngược khi P2 bẻ lái'),
  (5.16,'Nhả ga và nhấc chân vịt')],
 [(0,'Giữ chuột phải, bấm trái để đẩy'),
  (1.42,'Có điểm tì mới đẩy được xuồng'),
  (2.34,'Va đá khi chống chèo   ·   2,65 m/s'),
  (3.14,'Gãy chèo rồi, quạt tay thôi!'),
  (4.76,'Dừng ở trạm để Anh Khoa leo lên'),
  (6.74,'Đã chờ 2 giây   ·   Thay chèo trong 1,5 giây')],
 [(0,'Vẫn giữ ga dù máy đã nóng'),
  (1.27,'Mũi xuồng va đá   ·   Máy tắt sau 1 giây'),
  (2.8,'Nắm dây   ·   Giật hụt chưa tính'),
  (3.74,'Giật dứt khoát bốn lần'),
  (5.2,'Đã đủ 4 lần   ·   Lên ga trở lại')],
 [(0,'Xuồng vọt tới, Anh Khoa văng về đuôi'),
  (1.3,'Nhả ga, đưa khách tới trạm'),
  (2.59,'Giữ tốc độ ≤ 1 m/s trong 3 giây'),
  (5.14,'Sắp ngồi lại được rồi!')],
 [(0,'Mắc cạn   ·   Anh Khoa ôm chân P2'),
  (1.74,'Chờ khách bám chắc rồi đưa vào trạm'),
  (3.18,'Giữ xuồng chậm để khách tự leo lên'),
  (6.13,'Cả ba lại lên đường')],
 [(0,'Giật lùi   ·   Bám dây ở mũi xuồng'),
  (1.88,'Trên 3 m/s trong nửa giây'),
  (3.21,'Hạ ga, tay vẫn giữ nguyên điểm bám'),
  (4.39,'Chậm lại nửa giây   ·   Bám dây như cũ'),
  (5.55,'F1   ·   Cú giật thứ hai làm khách rơi')],
 [(0,'Giữ khách vui suốt chuyến đi'),
  (1.16,'Nước bẩn bắn lên áo hoa!'),
  (3.13,'Khách cáu rồi, cần ghé trạm'),
  (5.31,'Chỉ còn một chút kiên nhẫn…'),
  (6.60,'F8   ·   Anh Khoa bỏ chuyến')],
 [(0,'Lên ga khi đá chắn trước mũi'),
  (1.50,'Đâm đá   ·   Vỡ thân xuồng'),
  (3.02,'F2   ·   Cả ba rơi xuống sông'),
  (4.98,'Lần sau, nhả ga sớm và chèo ngược!')],
]
TITLES=['Xuất bến','Gãy chèo','Cứu máy','Bám đuôi','Ôm chân','Bay ngang','Giận rồi!','Va đá']

@lru_cache(None)
def font(n,heavy=False):
    return ImageFont.truetype('seguibl.ttf' if heavy else 'seguisb.ttf',n)


def caption(img,i,f,shot,titles):
    d=ImageDraw.Draw(img,'RGBA')
    def box(x,y,w,h,r,c):
        d.rounded_rectangle((x,y,x+w,y+h),r,fill=c)
    def words(x,y,s,sz,c=PAPER,heavy=False,anchor='lm'):
        d.text((x,y),s,c,font=font(sz,heavy),anchor=anchor)
    def tw(s,sz,heavy=False):
        return math.ceil(font(sz,heavy).getlength(s))
    t=f/30
    st=shot['frames'][f]
    n=f/(len(shot['frames'])-1)
    cue=next(text for start,text in reversed(CUES[i]) if t>=start)
    a,b,c=st['P1'],st['NPC'],st['P2']
    title=TITLES[i]
    twidth=tw(title,38,True)
    # Compact counter, animated progress and chapter.
    x,y=43,36
    w=148+twidth
    box(x,y+5,w,78,30,(7,42,43,63))
    box(x,y,w,78,30,INK)
    box(x+10,y+10,81,58,22,SUN)
    words(x+50,y+36,'%02d'%(i+1),34,INK,True,'mm')
    words(x+111,y+36,title,38,PAPER,True)
    for k in range(8):
        left=x+13+(w-26)*k/8
        length=(w-26)/8-5
        box(left,126,length,7,3,(9,55,54,100))
        amount=1 if i>k else n if i==k else 0
        if amount>.03:
            box(left,126,max(3,length*amount),7,3,INK if k<i else '#ed5b37')
    info=(
        'Góc quay   %03d°'%round(n*360),
        ('Ở trạm   %.1f s'%min(3,b['climb'])).replace('.',',') if 4.77<=t<7.74 else
        ('Đã có chèo mới' if t>=8.23 else 'Trạm nghỉ' if t>=7.74 else 'Điều hướng'),
        ('Giật đúng   %d / 4'%(4 if t>=5.2 else c['pulls'])) if t>=3 else 'Nhiệt máy   %d'%round(c['heat']),
        ('Leo lên   %.1f / 3 s'%b['climb']).replace('.',',') if 2.6<=t<5.57 else 'Đã an toàn' if t>=5.57 else 'Bám đuôi',
        ('Leo lên   %.1f / 3 s'%b['climb']).replace('.',',') if 3.2<=t<6.2 else 'Đã an toàn' if t>=6.2 else 'Bám chân',
        'Khách rơi' if t>=5.55 else '3,25 m/s' if 1.89<=t<3.86 else '2,30 m/s',
        'Độ giận   %d / 100'%b['anger'],
        ('Va chạm   %.2f m/s'%shot['contact']['speed']).replace('.',',')
          if i==7 and f*2>=shot['contact']['tick'] else 'Coi chừng đá!',
    )[i]
    if i==1 and 4.77<=t<7.74:
        info=('Leo lên   %.1f / 3 s'%b['climb']).replace('.',',')
    # One line of direction. The changing indicator is kept separate.
    size=33
    while tw(cue,size)>854: size-=1
    cw=tw(cue,size)+59
    x=1556-cw
    box(x,y+4,cw,66,26,(7,42,43,53))
    box(x,y,cw,66,26,PAPER)
    words(x+cw*.5,y+30,cue,size,INK,False,'mm')
    iw=tw(info,26,True)+52
    box(1556-iw,112,iw,51,20,CORAL if (i==7 or b['terminal']) else SUN)
    words(1556-iw*.5,135,info,26,INK,True,'mm')
    # Clip name per character, including an explicit end state after F2.
    for j,(r,who,color) in enumerate([('P1','P1',CORAL),('NPC','ANH KHOA',SUN),('P2','P2',AQUA)]):
        label=titles[r][st[r]['clip'].split('.')[1]]
        for layer in st[r].get('overlays', []):
            if layer['clip'] in ('P2.throttle', 'P2.ease'):
                label+=' · '+titles[r][layer['clip'].split('.')[1]].lower()
        if i==7 and t>=2.2:
            label='Rơi xuống nước' if t<3.35 else 'Nổi trên sông'
        if r=='NPC' and i in (5,6) and b['terminal'] and b['time']>1.77:
            label='Nổi trên sông'
        left=[39,543,1062][j]
        w=[489,504,499][j]
        box(left,808,w,66,26,(7,46,47,232))
        bw=tw(who,24,True)+34
        box(left+10,817,bw,48,19,color)
        words(left+10+bw*.5,840,who,24,INK,True,'mm')
        sz=32
        while tw(label,sz)>w-bw-58: sz-=1
        words(left+30+bw,838,label,sz)
    return img


def encode(folder,river,preview):
    stem='Chuyen-xuong-360' if river else 'Bo-ba'
    fps=30 if river else 20
    src=json.loads((folder/'takes.json').read_text(encoding='utf-8'))
    chapters=[';FFMETADATA1','title=Nothing to Say • '+('Một chuyến xuồng' if river else 'Bộ ba')]
    frames=[]
    if river:
        for i,s in enumerate(src['shots']):
            first=len(frames)
            for f in range(len(s['frames'])): frames.append((i,f))
            chapters+=['[CHAPTER]','TIMEBASE=1/30',f'START={first}',f'END={len(frames)}','title='+s['name']]
    else:
        frames=sorted((folder/'frames').glob('frame-*.png'))
        assert len(frames)==640
    if preview:
        for num in preview:
            i,f=frames[num]
            img=Image.open(folder/'clean'/('%04d.jpg'%num))
            caption(img,i,f,src['shots'][i],src['titles']).save(folder/('hud%04d.png'%num))
        return
    meta=folder/(stem+'.txt')
    meta.write_text('\n'.join(chapters)+'\n',encoding='utf-8')
    audio=folder/(stem+'.wav')
    arrange(audio,river)
    out=OUT/(stem+'.mp4')
    video=['-f','rawvideo','-s','1600x900','-pix_fmt','rgb24'] if river else ['-f','image2pipe','-c:v','png']
    cmd=['ffmpeg','-v','error','-y',*video,'-framerate',str(fps),'-i','pipe:0',
         '-i',str(audio),'-i',str(meta),'-map','0:v','-map','1:a','-map_metadata','2','-map_chapters','2',
         '-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k',
         '-movflags','+faststart',str(out)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for num,entry in enumerate(frames):
            if river:
                i,f=entry
                img=Image.open(folder/'clean'/('%04d.jpg'%num))
                buf=caption(img,i,f,src['shots'][i],src['titles']).tobytes()
            else: buf=entry.read_bytes()
            proc.stdin.write(buf)
            if num%120==0: print(stem,num,flush=True)
        proc.stdin.close()
        if proc.wait(): raise RuntimeError('ffmpeg')
    gif='Vo-xuong' if river else 'Anh-Khoa'
    graph='fps=15,scale=640:-1:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3'
    subprocess.run(['ffmpeg','-v','error','-y','-ss',str(53 if river else 19),'-t',str(6.5 if river else 6.75),'-i',str(out),
                    '-vf',graph,'-loop','0',str(OUT/(gif+'.gif'))],check=True)
    print('OK',out,flush=True)


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('folder',type=Path)
    p.add_argument('--preview',nargs='+',type=int)
    p.add_argument('--front',action='store_true')
    arg=p.parse_args()
    encode(arg.folder,not arg.front,arg.preview)
