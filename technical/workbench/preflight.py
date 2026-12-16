"""Authorship in the Making | 12. Compare original and flat, then optional independent trials.
Python 3.10+, Pillow, NumPy. Nothing is uploaded. No source or prior report is overwritten.
"""
import argparse, hashlib, json, io
from pathlib import Path
import numpy as np
from PIL import Image, ImageCms, ImageOps

def signature(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def dump(obj):
    return json.dumps(obj, indent=2, ensure_ascii=False, allow_nan=False)+'\n'
def pct(n,den):
    return round(float(n)*100/int(den),4) if den else None
def lab(pts):
    r,g,b=LUT[pts].T
    def f(x): return np.where(x>216/24389,np.cbrt(x),(24389/27*x+16)/116)
    X=f((.4124564*r+.3575761*g+.1804375*b)/.95047)
    Y=f( .2126729*r+.7151522*g+.0721750*b)
    Z=f((.0193339*r+.1191920*g+.9503041*b)/1.08883)
    a,b=500*(X-Y),200*(Y-Z)
    return 116*Y-16,a,b,np.hypot(a,b),np.degrees(np.arctan2(b,a))%360
s=np.arange(256,dtype=np.float64)/255
LUT=np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)

def largest(mask):
    # Four-connected components. Count on a copy of the mask.
    a=np.pad(mask,1).ravel()
    stride=mask.shape[1]+2
    biggest=0
    for v in np.flatnonzero(a):
        if not a[v]:continue
        stack=[int(v)]
        a[v]=False
        size=0
        while stack:
            u=stack.pop()
            size+=1
            for z in (u+1,u-1,u+stride,u-stride):
                if a[z]:
                    a[z]=False
                    stack.append(z)
        biggest=max(biggest,size)
    return biggest

def geometry(L):
    H,W=L.shape
    bycut={}
    for cut in (30,35,40):
        n=int((L<cut).sum())
        b=largest(L<cut)
        bycut[str(cut)]=dict(largest_cells=b,dark_cells=n,whole_pct=pct(b,L.size),among_dark_pct=pct(b,n))
    contrast={}
    for gap in (5,13,26):
        delta=np.concatenate((abs(L[gap:]-L[:-gap]).ravel(),abs(L[:,gap:]-L[:,:-gap]).ravel()))
        contrast[str(gap)]={'pair_count':int(delta.size),'at_least':{str(t):pct((delta>=t).sum(),delta.size) for t in (20,30,40)}}
    return dict(width=W,height=H,components_at_L=bycut,contrast=contrast)

def measure(path,rectangles=None):
    with Image.open(path) as raw:
        img=ImageOps.exif_transpose(raw)
        if img.mode!='RGB' or 'transparency' in img.info:
            raise ValueError('Use opaque RGB files with sRGB encoding.')
        icc=img.info.get('icc_profile')
        if icc and 'srgb' not in ImageCms.getProfileDescription(ImageCms.ImageCmsProfile(io.BytesIO(icc))).lower():
            raise ValueError('Convert the reference file to sRGB first.')
        W,H=img.size
        if min(W,H)<256:raise ValueError('Minimum short side is 256.')
        gw,gh=(round(x*256/min(W,H)) for x in (W,H))
        gx=np.arange(gw+1)*W//gw
        gy=np.arange(gh+1)*H//gh
        grid=np.zeros((gh,gw),dtype=np.float64)
        total=np.zeros(11,dtype=np.float64)
        for j in range(0,gh,16):
            stop=min(j+16,gh)
            start=gy[j]
            p=np.asarray(img.crop((0,int(start),W,int(gy[stop])))).reshape(-1,3)
            L,a,b,C,h=lab(p)
            y=(h>=70)&(h<110)
            total += [len(L),L.sum(),C.sum(),(L<35).sum(),(L>75).sum(),*[(y&(C>=u)).sum() for u in (10,40,50,60,70)], ((h>=110)&(h<165)&(C>=10)).sum()]
            z=np.add.reduceat(L.reshape(-1,W),gx[:-1],axis=1)
            grid[j:stop]=np.add.reduceat(z,gy[j:stop]-start,axis=0)
        area=np.outer(np.diff(gy),np.diff(gx))
        assert total[0]==W*H and np.isclose(grid.sum(),total[1])
        grid/=area
        n=total[0]
        full=dict(L=round(total[1]/n,4),C=round(total[2]/n,4),dark=pct(total[3],n),mid=pct(n-total[3]-total[4],n),light=pct(total[4],n),
                  yellow_at_min_C={str(t):pct(total[5+i],n) for i,t in enumerate((10,40,50,60,70))},green=pct(total[-1],n))
        areas={}
        for name,rr in (rectangles or {}).items():
            pts=[]
            for x0,y0,x1,y1 in rr:
                if not(0<=x0<x1<=W and 0<=y0<y1<=H):raise ValueError('Check region coordinates.')
                pts.append(np.asarray(img.crop((x0,y0,x1,y1))).reshape(-1,3))
            L,a,b,C,h=lab(np.concatenate(pts))
            warm=((h>=350)|(h<70))&(a>12)&(C>=18)&(L>=42)
            areas[name]=dict(xyxy_exclusive=rr,N=len(L),dark=pct((L<35).sum(),len(L)),light=pct((L>75).sum(),len(L)),mean_L=round(float(L.mean()),3),warm=pct(warm.sum(),len(L)))
        return dict(sha256=signature(path),width=W,height=H,full=full,grid=geometry(grid),regions=areas)

def compare(a,b):
    x,y=a['full'],b['full']
    out={f:round(y[f]-x[f],4) for f in ['L','C','dark','mid','light']}
    out['contrast_13_30']=round(b['grid']['contrast']['13']['at_least']['30']-a['grid']['contrast']['13']['at_least']['30'],4)
    return out

def brief(title,results):
    lines=[f'# {title}｜平面转译后的复核','',
        '| 版本 | L* | C* | 暗部 % | 中间调 % | 亮部 % | 最大暗块 % | 强对比 % | 黄 C*≥50 % | 黄 C*≥60 % |',
        '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|']
    for k,r in results.items():
        f=r['full'];g=r['grid']
        nums=[f[x] for x in ['L','C','dark','mid','light']]+[g['components_at_L']['35']['whole_pct'],g['contrast']['13']['at_least']['30'],f['yellow_at_min_C']['50'],f['yellow_at_min_C']['60']]
        lines.append('| '+k+' | '+' | '.join(f'{x:.2f}' for x in nums)+' |')
    lines.extend(['','L* 低于 35 为暗部，高于 75 为亮部。黄的色相角为 70° 至 110°，不含 110°。短边分成 256 格，汇总每格平均明度。最大暗块为上下左右连通的最大暗区占全图的格数比。强对比为水平或竖直间隔 13 格的点对中，明度差至少 30 的比例。该值不代表画面质量。','',
      '## 先分开看','',
      '- 色彩。标出主色、邻色与一处透底。暗色在哪里连成片，又在哪里被浅色打断？注明取样区。黄只作本轮示例，换作品先选相关颜色。',
      '- 线条。沿一条主线从起点走到终点。标出转折、离开轮廓、穿过色块和折返的位置。留出的空隙是否连通？',
      '- 核对平面稿。分别写出保留、丢失、可接受的变化。若丢失关键关系，先修正平面稿或标记未解决。','',
      '## 再构图','',
      '- 指出一处线与颜色必须如何相遇，写明允许改变的部分。',
      '- 纵向从平面稿出发，保留题材和主要空间关系，改变一个内部关系。',
      '- 横向另从同一平面稿出发，改变题材或整体构图，说明新形状如何承担原线条与颜色的关系。',
      '- 两个方向分别记录输入、种子、唯一修改项。回看原画，分别评价线色继承和探索价值。作者单独决定是否展示。',''])
    return '\n'.join(lines)

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('original',type=Path)
    ap.add_argument('flat',type=Path)
    ap.add_argument('trials',type=Path,nargs='*')
    ap.add_argument('--title',default='项目三')
    ap.add_argument('--out',type=Path,required=True)
    a=ap.parse_args()
    if a.out.exists():ap.error('Choose a new output folder.')
    files={'原画':a.original,'平面稿':a.flat,**{f'试稿{i+1}':p for i,p in enumerate(a.trials)}}
    r={k:measure(p) for k,p in files.items()}
    a.out.mkdir(parents=True,exist_ok=False)
    (a.out/'review.json').write_text(dump(dict(title=a.title,results=r,flat_minus_original=compare(r['原画'],r['平面稿']))),encoding='utf8')
    (a.out/'review.md').write_text(brief(a.title,r),encoding='utf8')
if __name__=='__main__':main()
