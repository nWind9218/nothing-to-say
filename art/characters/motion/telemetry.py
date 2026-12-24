"""Two synchronised cameras and a same-impact A/B replay from the fixed-step log."""
from pathlib import Path
import json, math, subprocess, sys, wave
import numpy as np
from PIL import Image,ImageDraw
from publish import font, INK, PAPER, AQUA, SUN, CORAL, OUT

folder=Path(sys.argv[1])
shots=json.loads((folder/'takes.json').read_text(encoding='utf8'))['shots']
runtime=[(i,j,s) for i,scene in enumerate(shots) for j,s in enumerate(scene['frames'])]
assert len(runtime)==1005 and [s['result'] for s in shots]==[None,'F1',None,'F2']
cut=780
extra=105
total=len(runtime)+extra
BASE='#092e33'
MINT='#a6f1d0'
RED='#ff895f'

def display(n):
    return ('%.2f'%n).replace('.',',')


def render(frame):
    out=Image.new('RGB',(1920,1080),BASE)
    d=ImageDraw.Draw(out,'RGBA')
    def label(x,y,text,size,color=PAPER,heavy=False,anchor='lm',space=953):
        while font(size,heavy).getlength(text)>space: size-=1
        d.text((x,y),text,font=font(size,heavy),anchor=anchor,fill=color)
    def box(x,y,w,h,col,r=20):
        d.rounded_rectangle((x,y,x+w,y+h),r,fill=col)
    def gauge(x,y,w,f,color):
        box(x,y,w,13,'#2a5052',6)
        if f>.005: box(x,y,max(10,min(1,f)*w),13,color,6)
    if cut<=frame<cut+extra:
        beat=frame-cut
        label(64,74,'Cùng một cú va',60,SUN,True)
        label(1855,74,'Hai lượt chạy lại cùng tốc độ   /   Va đá ở 2,79 m/s',34,PAPER,False,'rm')
        for j,k in enumerate([390,585]):
            x=54+j*932
            img=Image.open(folder/'detail'/('%04d.jpg'%(k+53+beat)))
            out.paste(img.resize((880,512),Image.Resampling.LANCZOS),(x,158))
            hit=shots[j+1]['hit']
            col=RED if j==0 else MINT
            label(x,736,['Không chống','Giơ chèo kịp lúc'][j],45,col,True)
            label(x,817,['Anh Khoa rơi xuống nước','Chèo gãy, Anh Khoa còn trên xuồng'][j],39,PAPER)
            label(x,912,'Độ sốc tại ghế',33,AQUA)
            label(x+875,912,display(hit['shock'])+' m/s',42,PAPER,True,'rm')
            gauge(x,976,875,hit['shock']/4,col)
            marker=x+875*.75
            box(marker-2,966,4,32,PAPER,2)
            label(marker,1033,'Ngưỡng rơi  3,00',24,PAPER,False,'mm')
        return out

    n=frame-(extra if frame>=cut else 0)
    i,f,s=runtime[n]
    t=f/30
    b,e,a=s['boat'],s['P2'],s['P1']
    hit=s['hit']
    out.paste(Image.open(folder/'main'/('%04d.jpg'%n)),(0,0))
    out.paste(Image.open(folder/'detail'/('%04d.jpg'%n)),(900,0))
    box(897,0,6,1080,BASE,0)
    title=['Chạy thử máy','Không chống','Chống kịp','Va tốc độ cao'][i]
    box(37,35,102,59,INK)
    label(88,62,'0%d / 04'%(i+1),23,SUN,True,'mm')
    w=int(font(35,True).getlength(title))+52
    box(152,35,w,59,PAPER)
    label(178,62,title,35,INK,True)
    box(34,960,255,85,(3,45,50,222),26)
    label(57,981,'TỐC ĐỘ XUỒNG',19,AQUA,True)
    label(56,1017,display(b['speed'])+' m/s',35,PAPER,True)
    box(952,29,226,46,INK)
    tag='CẬN CẢNH MÁY' if i==0 else ['','GHẾ GIỮA','ĐIỂM CHỐNG','VA CHẠM'][i]
    if i==0 and 6.82<=t<10.48: tag='MÁI CHÈO'
    label(1065,51,tag,22,PAPER,True,'mm')
    # The left panel is never covered by a full-width caption or a dial.
    if i==0:
        beats=[
          (0,'P2 bấm trái để dìm chân vịt','Chân vịt hạ trong 0,25 giây. Chưa lên ga, lực đẩy bằng 0.'),
          (1,'P2 giữ chuột phải để tăng ga','P1 chèo ở mũi. P2 bẻ cần để chỉnh hướng lực ở đuôi.'),
          (3,'Hết ga sau 2 giây','Cùng mức ga, lực đẩy giảm dần khi xuồng chạy nhanh lên.'),
          (4,'Nhấc chân vịt, vẫn giữ ga','Cánh còn quay trên không. Xuồng tiếp tục trôi theo quán tính.'),
          (5.61,'Dìm lại khi máy còn quay','Chân vịt trở xuống nước, lực đẩy trở lại theo độ dìm.'),
          (6.25,'Nhả ga, chèo chỉnh hướng','Mái chèo ở mũi tạo lực ngang. Máy giảm ga dần trong 5 giây.'),
          (9.28,'Chèo ngược để hãm','P1 quạt nước về phía trước, tạo lực hãm 200 N trong 0,4 giây.'),
          (11.25,'Đã hết ga, xuồng vẫn trôi','Lực cản của nước tiếp tục làm chậm xuồng.')]
        head,body=next((h,txt) for start,h,txt in reversed(beats) if t>=start)
        color=SUN
    elif not hit:
        head=['','Giữ ga khi đến gần đá','Cùng tốc độ, giơ chèo sớm','Lấy đà trên đoạn sông dài hơn'][i]
        body=['','P1 không chống. Theo dõi ghế giữa khi mũi xuồng bị chặn.',
              'P1 giữ chuột phải trước khi va. P2 vẫn tăng ga như lượt trước.',
              'Cả hai giữ hướng thẳng. Mốc vỡ do một cú va là 3,50 m/s.'][i]
        color=SUN
    else:
        head=['','F1   Anh Khoa rơi rồi!','Gãy chèo, giữ được khách','F2   Thân xuồng vỡ đôi'][i]
        body=['','Sốc vượt 3,00 m/s. Máy khựng, khách văng khỏi ghế giữa.',
              'Chống trừ 2,00 m/s khỏi mức va tính sát thương. Khách chỉ chao.',
              'Mức va vượt 3,50 m/s. Cả ba rơi xuống sông.'][i]
        color=MINT if i==2 else RED
    label(951,665,head,48,color,True,space=915)
    label(951,736,body,32,PAPER,False,space=918)
    d.line((953,788,1865,788),'#2a5757',3)
    if not hit:
        for j,(title,v,col) in enumerate([('GA',e['throttle'],SUN),('ĐỘ DÌM',e['depth'],MINT),
                                          ('LỰC ĐẨY',b['thrust']/2500,CORAL)]):
            x=952+j*316
            label(x,833,title,24,AQUA,True)
            label(x,893,('%d%%'%round(100*v)) if j<2 else ('%d N'%round(b['thrust'])),46,PAPER,True)
            gauge(x,943,271,v,col)
        if i==0:
            low='Cần lái   %+.0f°       Trục đẩy   %+.1f°       Sốc tại ghế   %.2f m/s'%(e['angle'],e['angle']*.5,b['shock'])
            if 6.82<=t<10.48:
                low='Lực chèo ngang   %+.0f N       Lực hãm   %.0f N       Sốc   %.2f m/s'%(b['paddleY'],max(0,-b['paddleX']),b['shock'])
            low=low.replace('.',',')
        else:
            low='Còn '+display(max(0,s['rock']['x']-b['x']-3.3))+' m tới đá      ·      '+('Đã chống' if a['clip']=='P1.brace' else 'Đang giơ chèo' if a['clip']=='P1.raise' else 'Chưa chống')
        label(954,1015,low,29,PAPER)
    else:
        for j,(title,key) in enumerate([('TỐC ĐỘ VA','speed'),('SAU KHI ĐỠ','effective'),('SỐC TẠI GHẾ','shock')]):
            x=952+j*316
            label(x,833,title,24,AQUA,True)
            label(x,893,display(hit[key])+' m/s',42,color if j==2 else PAPER,True)
            gauge(x,944,270,hit[key]/6.3,color if j==2 else SUN)
        note=['','Giảm ga hoặc chống sớm trước khi tới đá.',
              'P2 nhấc chân vịt. Về trạm nghỉ để nhận chèo mới.',
              'Giảm tốc và chuyển hướng sớm hơn ở lượt sau.'][i]
        label(954,1014,note,30)
    box(903,1072,1016,8,'#477374',0)
    box(903,1072,max(2,1016*(f+1)/len(shots[i]['frames'])),8,SUN,0)
    return out


def mix():
    """Synthesize a motor that follows throttle, the slap of water and collisions."""
    sr=48000
    t=np.arange(total*sr//30)/sr
    seq=runtime[:cut]+runtime[443:443+extra]+runtime[cut:]
    def envelope(fn):
        return np.interp(t*30,np.arange(total),[fn(s) for _,_,s in seq])
    rng=np.random.default_rng(87)
    def noise(rate):
        return np.interp(t*rate,np.arange(int(t[-1]*rate)+2),rng.standard_normal(int(t[-1]*rate)+2))
    g=envelope(lambda s:s['P2']['throttle'])
    live=envelope(lambda s:s['P2']['state'] not in ('dead','pulling','restart') and not s['result'])
    water=envelope(lambda s:s['P2']['depth'])
    speed=envelope(lambda s:min(1,s['boat']['speed']/5))
    tau=math.tau
    phi=np.cumsum(39+43*g+6*g*(1-water)+.58*noise(6))*tau/sr
    motor=(.50*np.sin(phi)+.25*np.sin(2*phi)+.16*np.sin(3*phi)+.06*np.sin(phi*5)+.025*noise(3000))
    motor*=live*(.059+.186*g)*(1+.095*np.sin(phi*.5))
    wake=(.011+speed*.026+.017*water*g)*(.62*noise(3700)+.56*noise(1000)+.29*noise(10400))
    fx=np.zeros_like(t)
    def sample(start,dur):
        first=int(sr*start)
        end=min(len(t),first+int(sr*dur))
        return slice(first,end),np.arange(end-first)/sr
    for start,amp in [(.62,.20),(4,.17),(5.65,.24),(13.15,.15),(19.65,.15),(21.9,.18),(29.65,.18),
                      (1.09,.09),(1.9,.09),(2.7,.09),(6.96,.11),(7.74,.10),(9.49,.13),
                      (15.97,.38),(27.20,.25),(34.21,.42),(34.56,.35),(34.88,.23)]:
        k,u=sample(start,.94)
        white=rng.standard_normal(len(u))
        splash=np.convolve(white,np.ones(11)/3.317,mode='same')
        fx[k]+=amp*(splash*.54+np.sin(tau*(194*u-61*u*u))*.36)*(1-np.exp(-u*50))*np.exp(-u*6.3)
    for start,amp in [(15+11/30,.56),(21+26/30,.42),(26.6,.51),(33.70,.70),(33.82,.53),(34,.31)]:
        k,u=sample(start,.89)
        bump=.77*np.sin(tau*(44*u+2*(1-np.exp(-u*20))))*np.exp(-u*6)
        crack=rng.standard_normal(len(u))*.33*np.exp(-u*27)+np.sin(1131*u)*.37*np.exp(-u*18)
        fx[k]+=amp*(bump+crack)
    for start in [0,13,19.5,26,29.5]:
        for j,hz in enumerate([659.255,987.767]):
            k,u=sample(start+j*.11,.5)
            fx[k]+=.058*np.sin(tau*hz*u)*(1-np.exp(-u*175))*np.exp(-u*9)
    stereo=[]
    fade=np.minimum(1,t*9)*np.minimum(1,(t[-1]-t)*3)
    for i in [-1,1]:
        stream=motor*(1+.06*i)+fx+np.roll(wake,9*i)+.005*noise(3000)
        stereo.append((np.tanh(1.41*stream)*fade*32200).astype('<i2'))
    with wave.open(str(folder/'motor.wav'),'wb') as w:
        w.setparams((2,2,sr,0,'NONE','not compressed'))
        w.writeframes(np.stack(stereo,axis=1).tobytes())


def export():
    mix()
    chapters=[';FFMETADATA1','title=Thử máy • Hai Người Một Xuồng']
    for lo,hi,title in zip([0,390,585,780,885],[390,585,780,885,total],
                           ['Ga, độ dìm và lái','Không chống • F1','Chống kịp','So cùng một cú va','Vỡ xuồng • F2']):
        chapters+=['[CHAPTER]','TIMEBASE=1/30',f'START={lo}',f'END={hi}','title='+title]
    meta=folder/'pilot.txt'
    meta.write_text('\n'.join(chapters)+'\n',encoding='utf8')
    movie=OUT/'Thu-may.mp4'
    cmd=['ffmpeg','-v','error','-y','-f','rawvideo','-s','1920x1080','-pix_fmt','rgb24','-framerate','30',
         '-i','pipe:0','-i',str(folder/'motor.wav'),'-i',str(meta),'-map','0:v','-map','1:a',
         '-map_metadata','2','-map_chapters','2','-c:v','libx264','-crf','16','-preset','fast',
         '-pix_fmt','yuv420p','-af','volume=-1.6dB','-c:a','aac','-b:a','192k','-movflags','+faststart',str(movie)]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for n in range(total):
            proc.stdin.write(render(n).tobytes())
            if n%100==0: print(n,flush=True)
        proc.stdin.close()
        if proc.wait(): raise RuntimeError('ffmpeg')
    graph='fps=12,scale=768:-1:flags=lanczos,split[s0][s1];[s0]palettegen=stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3'
    subprocess.run(['ffmpeg','-v','error','-y','-t','7.5','-i',str(movie),'-vf',graph,
                    '-loop','0',str(OUT/'Chan-vit.gif')],check=True)
    print('OK',movie,flush=True)


if __name__=='__main__':
    if len(sys.argv)>2:
        for f in sys.argv[2:]:
            render(int(f)).resize((1152,648),Image.Resampling.LANCZOS).save(folder/f'test-{f}.jpg',quality=94)
    else:
        export()
