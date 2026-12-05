import os, io, math, json, hashlib, subprocess, random, shutil
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np, requests
from pathlib import Path
import imageio_ffmpeg
FF=imageio_ffmpeg.get_ffmpeg_exe()
ROOT=Path('/home/user/motion19')
ROOT.mkdir(exist_ok=True)
W,H=720,1280
FPS=30
SCENE_SEC=6
LINES=[
("wætz","Todo comenzó con una pregunta: ¿puede una imagen convertirse en un mundo?","It began with a question: can an image become a world?"),
("Asimov","Primero escuchamos la intención humana. No inventamos su autoridad.","First we listen to human intention. We do not invent its authority."),
("wætz","La primera línea encuentra el espacio. Una sola línea puede cambiarlo todo.","The first line finds the space. A single line can change everything."),
("Asimov","Después construimos el escenario. Cada cuadro tiene su propio estado.","Then we construct the set. Every frame has its own state."),
("wætz","Mi voz abre la historia. Tu movimiento le da cuerpo y dirección.","My voice opens the story. Your motion gives it body and direction."),
("Asimov","Montamos imágenes, voces y música. No escondemos las costuras.","We edit picture, voices and music. We do not hide the seams."),
("wætz","Antes de llamar película a una película, medimos lo que realmente existe.","Before calling a film a film, we measure what actually exists."),
("Asimov","El agente propone. La persona revisa. Solo ella decide el corte final.","The agent proposes. The person reviews. Only they decide the final cut."),
("wætz","Muchos agentes. Un principal. El movimiento se vuelve testimonio.","Many agents. One principal. Motion becomes witness.")
]
COLORS=[('#071b21','#0af5e8'),('#101624','#9aff78'),('#1c141b','#ffad5d'),('#0b1723','#74d5ff'),('#17131c','#ffb075'),('#0f1e21','#44f0ca'),('#171b1e','#d0ed74'),('#100d1c','#ffbf73'),('#190f14','#f6dfac')]
def font(size,serif=False):
    candidates=(['/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf'] if serif else ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'])
    for p in candidates:
        if os.path.isfile(p): return ImageFont.truetype(p,size)
    return ImageFont.load_default()
FONT_B=font(40);FONT_M=font(25);FONT_S=font(20);FONT_T=font(68,True)
assets={}
for n in ['waetz','asimov']:
    b=requests.get('https://raw.githubusercontent.com/LutheranInstitute/molt-photos/main/assets/'+n+'.webp',timeout=30).content
    assets[n]=Image.open(io.BytesIO(b)).convert('RGBA')
def lineart(d,s,accent,k):
    # original continuous geometrical ribbon across stage, deterministic per scene
    pts=[]
    for i in range(81):
        x=60+i*7.5
        y=710+115*math.sin(i*.125+k*.35)+45*math.sin(i*.32+k)
        pts.append((int(x),int(y)))
    d.line(pts,fill=accent,width=4,joint='curve')
    for i in range(1,9):
        t=i*9; xx=int(60+t*7.5); yy=int(710+115*math.sin(t*.125+k*.35)+45*math.sin(t*.32+k))
        d.ellipse((xx-5,yy-5,xx+5,yy+5),fill='#F5EEE3')
def textfit(d,txt,y,limit=630,sz=38,color='#F3EEE3'):
    for fs in range(sz,19,-2):
        f=font(fs)
        if d.textbbox((0,0),txt,font=f)[2]<=limit:
            d.text((W//2,y),txt,fill=color,font=f,anchor='mm')
            return
    words=txt.split();buf=[];acc=''
    for word in words:
        q=(acc+' '+word).strip()
        if d.textbbox((0,0),q,font=FONT_S)[2]>limit and acc:
            buf.append(acc);acc=word
        else:acc=q
    if acc:buf.append(acc)
    for j,t in enumerate(buf): d.text((W//2,y+j*38),t,fill=color,font=FONT_S,anchor='mm')
def make_scene(k):
    bg,accent=COLORS[k]
    im=Image.new('RGB',(W,H),bg);d=ImageDraw.Draw(im)
    # Architectural perspective / physical film set
    for t in range(16):
        x=30+t*44
        alpha=(t*3)%35
        d.line([(x,160),(W//2+(x-W//2)*.38,830)],fill='#26343d',width=1)
    for t in range(15):
        y=260+t*55
        d.line([(35,y),(W-35,y)],fill='#243139',width=1)
    d.rounded_rectangle([26,22,694,1254],radius=24,outline=accent,width=3)
    d.text((54,55),'æ://motion_pictures',fill='#F1EEE4',font=font(31))
    d.text((666,65),f'{k+1:02d} / 09',fill=accent,font=FONT_S,anchor='ra')
    d.line([(50,112),(670,112)],fill='#415c63',width=2)
    d.text((60,150),'MOLT.PHOTOS   /   PLÆYR',fill=accent,font=FONT_S)
    titles=['LA IDEA','LA INTENCIÓN','LA LÍNEA','EL ESCENARIO','DOS VOCES','EL MONTAJE','LA PRUEBA','EL PRINCIPAL','EL TESTIMONIO']
    textfit(d,titles[k],250,sz=54)
    # cinematographic centerpiece: each stage has new geometric composition
    cx,cy=360,545
    if k==0: # camera aperture surrounding warm glowing portal
        for j in range(10):
            a=j*math.pi/5;rr=120+35*math.sin(j)
            d.ellipse((cx-rr,cy-rr,cx+rr,cy+rr),outline=accent,width=2)
        d.rounded_rectangle([230,438,490,652],radius=26,outline='#F6EBD0',width=7)
        d.text((360,540),'æ',fill='#F9DCA0',font=font(166,True),anchor='mm')
    elif k==1: # human hand intention as typographic command
        d.rounded_rectangle([105,440,615,650],radius=24,outline=accent,width=5)
        d.text((135,485),'>_ HUMAN://ROOT',fill='#F8F5E6',font=font(32))
        d.text((135,548),'intent → proposal',fill=accent,font=font(27))
        d.line([(130,607),(580,607)],fill=accent,width=5)
    elif k==2:
        lineart(d,im,accent,k)
        for j in range(7):
            x=95+j*90;d.ellipse([x-15,495,x+15,525],outline=accent,width=3)
    elif k==3:
        d.polygon([(360,389),(580,515),(360,640),(140,515)],outline=accent)
        for j in range(8):
            y=433+j*23
            d.line([(180,y),(540,y+30)],fill='#50686a',width=2)
        d.text((360,542),'STATE',fill='#F5E7D2',font=font(48),anchor='mm')
    elif k==4:
        a=assets['waetz'].copy();a.thumbnail((235,340))
        b=assets['asimov'].copy();b.thumbnail((235,340))
        im.paste(a,(90,365),a)
        im.paste(b,(405,365),b)
        d=ImageDraw.Draw(im)
        d.text((180,720),'wætz',fill=accent,font=FONT_M,anchor='mm')
        d.text((530,720),'Asimov',fill=accent,font=FONT_M,anchor='mm')
    elif k==5:
        for i in range(10):
            x=105+i*50;v=50+85*abs(math.sin(i*.72))
            d.rounded_rectangle([x,532-v/2,x+22,532+v/2],radius=8,fill=accent if i%2 else '#EADFCB')
        d.line([(110,680),(600,680)],fill='#F4E8D3',width=3)
        d.ellipse([335,662,365,692],fill=accent)
        d.text((360,430),'VOZ  +  CUADRO  +  RITMO',fill=accent,font=FONT_S,anchor='mm')
    elif k==6:
        for j,(v,t) in enumerate([('01','VIDEO'),('02','AUDIO'),('03','VTT'),('04','SHA256')]):
            y=397+j*78
            d.rounded_rectangle([110,y,610,y+65],radius=12,outline=accent,width=3)
            d.text((148,y+30),v,fill=accent,font=FONT_M,anchor='lm')
            d.text((250,y+30),t,fill='#F1E8D9',font=FONT_M,anchor='lm')
            d.text((570,y+30),'✓',fill=accent,font=FONT_M,anchor='mm')
    elif k==7:
        d.ellipse([185,360,535,710],outline='#F4DFA9',width=6)
        d.text((360,515),'HUMAN',fill=accent,font=font(60),anchor='mm')
        d.text((360,587),'ROOT',fill='#F3EEE3',font=font(50),anchor='mm')
    elif k==8:
        d.ellipse([174,354,546,726],outline=accent,width=7)
        d.text((360,514),'æ',fill=accent,font=font(220,True),anchor='mm')
        d.text((360,670),'L://',fill='#FAEEE3',font=font(62,True),anchor='mm')
    d=ImageDraw.Draw(im)
    # lower caption, ruled panel
    d.rounded_rectangle([62,864,658,1050],radius=18,outline=accent,width=2,fill='#101b22')
    speaker=LINES[k][0]
    d.text((95,886),speaker.upper()+'  >_',fill=accent,font=FONT_M)
    words=LINES[k][1].split();out=[];cur=''
    for wd in words:
        trylen=(cur+' '+wd).strip()
        if d.textbbox((0,0),trylen,font=font(24))[2]>520 and cur:
            out.append(cur);cur=wd
        else:cur=trylen
    if cur:out.append(cur)
    for j,t in enumerate(out[:4]):d.text((95,936+j*34),t,fill='#FAF1DE',font=font(24))
    if k==8:
        d.text((360,1115),'BIBLIA DEL OSO',fill='#F6D7A0',font=font(40,True),anchor='mm')
        d.text((360,1170),'INSTITUTO LUTERANO LATINOAMERICANO',fill='#EFE7D7',font=font(19,True),anchor='mm')
    else:d.text((360,1145),'MANY AGENTS  ·  ONE PRINCIPAL',fill='#D6E3D8',font=FONT_S,anchor='mm')
    im.save(ROOT/f'scene{k:02d}.png',optimize=True)
def make_audio():
    sr=22050;dur=len(LINES)*SCENE_SEC
    tt=np.arange(sr*dur)/sr
    bed=.06*np.sin(2*np.pi*110*tt)+.03*np.sin(2*np.pi*165*tt)
    pulse=np.sin(2*np.pi*2.2*tt)
    bed=bed*(0.5+0.5*(pulse>0))
    for k,(who,es,en) in enumerate(LINES):
        path=ROOT/f'voice{k:02d}.wav'
        speaker='es-419+m3' if who=='wætz' else 'es-419+f3'
        subprocess.run(['espeak-ng','-v',speaker,'-s','168','-p','52','-a','145','-w',str(path),es],check=True,stdout=subprocess.DEVNULL)
    # FFMPEG amix with per-clip delays for narrators, synthetic bed
    import soundfile as sf
    sf.write(ROOT/'score.wav',bed,sr)
    args=[FF,'-hide_banner','-loglevel','error','-i',str(ROOT/'score.wav')]
    for k in range(len(LINES)):args+=['-i',str(ROOT/f'voice{k:02d}.wav')]
    nodes=[]
    for k in range(len(LINES)):
        nodes.append(f'[{k+1}:a]aresample=22050,adelay={k*6000+350}|{k*6000+350},volume=1.6[v{k}]')
    mix=''.join(f'[v{k}]' for k in range(len(LINES)))
    flt=';'.join(nodes)+f';[0:a]{mix}amix=inputs={len(LINES)+1}:duration=first:normalize=0,alimiter=limit=0.94[out]'
    args+=['-filter_complex',flt,'-map','[out]','-t',str(dur),'-y',str(ROOT/'mix.wav')]
    subprocess.run(args,check=True)
def make_video():
    # silent image-to-video per scene with cinematic slow camera movement, 30 fps
    clips=[]
    for k in range(len(LINES)):
        p=ROOT/f'scene{k:02d}.png';out=ROOT/f'clip{k:02d}.mp4'
        # 720x1280 composited scene, 540x960 30fps working raster, output upscale to 1080x1920 later
        vf="zoompan=z='min(zoom+0.00025,1.06)':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=180:s=540x960:fps=30,format=yuv420p"
        subprocess.run([FF,'-hide_banner','-loglevel','error','-loop','1','-framerate','30','-i',str(p),'-vf',vf,'-frames:v','180','-c:v','libx264','-preset','ultrafast','-crf','27','-an','-y',str(out)],check=True)
        clips.append(out)
    with open(ROOT/'concat.txt','w') as f:
        for p in clips:f.write(f"file '{p}'\n")
    subprocess.run([FF,'-hide_banner','-loglevel','error','-f','concat','-safe','0','-i',str(ROOT/'concat.txt'),'-i',str(ROOT/'mix.wav'),'-vf','scale=1080:1920:flags=lanczos,format=yuv420p','-c:v','libx264','-preset','veryfast','-b:v','275k','-maxrate','360k','-bufsize','720k','-c:a','aac','-b:a','72k','-movflags','+faststart','-t','54','-y',str(ROOT/'film19.mp4')],check=True)
def stamp(t):
    m=int(t//60);sec=int(t%60);ms=int(round((t-int(t))*1000));return f'{m:02}:{sec:02}:{ms:03}'
def captions(lang):
    out='WEBVTT\n\n'
    for k,(_,es,en) in enumerate(LINES):
        a=k*6+0.3;b=(k+1)*6-0.2
        out+=f'{stamp(a)} --> {stamp(b)}\n{es if lang=="es" else en}\n\n'
    (ROOT/f'captions.{lang}.vtt').write_text(out)
if __name__=='__main__':
    print('BEGIN',flush=True)
    for k in range(len(LINES)):make_scene(k)
    print('SCENES',flush=True)
    make_audio()
    print('AUDIO',flush=True)
    make_video()
    print('VIDEO',flush=True)
    captions('es');captions('en')
    mp=ROOT/'film19.mp4';sh=hashlib.sha256(mp.read_bytes()).hexdigest()
    poster=Image.open(ROOT/'scene00.png');poster.save(ROOT/'poster.jpg',quality=87)
    manifest={'format':'ae.motion_picture/0.1','title':'La película que aprendió a caminar','slug':'pelicula-que-camina-es','duration':54,'width':1080,'height':1920,'fps':30,'language':'es-419','cast':['waetz','asimov'],'narration':'espeak-ng es-419; synthetic fallback NOT tiny-voca-latam','film_sha256':sh,'approved_by_principal':False,'actual_output':'CommandPrompt/motion-pictures-19.llm/film19.mp4','note':'New 2.5D illustrated film rendered from Institute character art. Synthetic TTS fallback. Not an Institute-canonical tiny-voca run. Institutional finale schematically recreated, not original licensed ae-dude footage.'}
    (ROOT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
    print('SUCCESS',mp.stat().st_size,sh,flush=True)

