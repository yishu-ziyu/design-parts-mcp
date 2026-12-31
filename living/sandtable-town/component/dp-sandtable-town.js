/**
 * <dp-sandtable-town> — 沙盘小城
 *
 * 零依赖 WebGL2 手写几何：高处斜俯视的原创红瓦小城，金色午后光影、弯街、水渠、钟楼、集市与行人，
 * 可选扫描圈（玩法层）。画面风格参考了 @baothiento 2026-12-26 公开帖子的配图，代码与造型均为原创。
 * 属性：light="gold|clear|dusk"、scan、reduced-motion、theme="dark"。需要浏览器支持 WebGL2。
 */
const TEMPLATE = `
<style>
:host{display:block;width:100%;height:520px;min-width:0;--st-panel:var(--dp-surface,#fffaf2);--st-ink:var(--dp-ink,#2b2622);--st-line:var(--dp-line,rgba(43,38,34,.18));--st-accent:var(--dp-accent,#c4683f)}
:host([theme="dark"]){--st-panel:var(--dp-surface,#201b17);--st-ink:var(--dp-ink,#f6efe4);--st-line:var(--dp-line,rgba(255,255,255,.22));--st-accent:var(--dp-accent,#ffd65c)}
.wrap{position:relative;width:100%;height:100%;overflow:hidden;border-radius:var(--dp-radius,14px);font:12.5px/1.5 var(--dp-font,-apple-system,"PingFang SC",sans-serif);color:var(--st-ink)}
canvas{display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab}
canvas:focus-visible{outline:2px solid var(--st-accent);outline-offset:-2px}
canvas.drag{cursor:grabbing}
.tip,#count,.panel{position:absolute;background:var(--st-panel);border:1px solid var(--st-line);border-radius:10px}
.tip{left:10px;top:10px;padding:3px 9px;max-width:calc(100% - 20px)}
#count{right:10px;bottom:10px;padding:3px 10px}
.panel{left:10px;bottom:10px;padding:6px 10px;max-width:calc(100% - 20px)}
summary{cursor:pointer}
label{display:flex;justify-content:space-between;gap:8px;align-items:center;margin:4px 0}
input[type=range]{width:110px;accent-color:var(--st-accent)}
button{font:inherit;color:inherit;background:transparent;border:1px solid var(--st-line);border-radius:8px;padding:2px 9px;cursor:pointer}
@media (hover:hover) and (pointer:fine){button:hover{border-color:var(--st-accent)}}
[hidden]{display:none}
</style>
<div class="wrap">
<canvas id="c" tabindex="0" aria-label="俯视小城。拖动旋转；聚焦后滚轮缩放；方向键旋转，加减号缩放；打开扫描圈后点击地面或按空格扫描"></canvas>
<div class="tip">拖动旋转 · 点一下后滚轮缩放</div>
<div id="count" role="status" hidden></div>
<details class="panel"><summary>调节</summary>
<label>扫描圈<input id="ring" type="checkbox"></label>
<label>缩放<input id="zm" type="range" min="24" max="90" step="1" value="52"></label>
<label>范围<input id="rad" type="range" min="6" max="26" step="0.5" value="15"></label>
<label>时辰<input id="sun" type="range" min="0" max="1" step="0.01" value="0.7"></label>
<button id="reset" type="button">回到初始视角</button>
</details>
</div>`;

function mount(root, host) {


const cv=root.getElementById('c'),gl=cv.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true});
if(!gl){root.querySelector('.tip').textContent='这个浏览器不支持 WebGL2，无法显示沙盘。';return null}
/* 几何 */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647,pick=a=>a[rnd()*a.length|0];
const hex=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const V=[];let XF=null;
const tf=p=>XF?[XF.x+p[0]*XF.c+p[2]*XF.s,p[1],XF.z-p[0]*XF.s+p[2]*XF.c]:p;
function at(x,z,a,fn){const k=XF;XF={x,z,c:Math.cos(a),s:Math.sin(a)};fn();XF=k}
function tri(a,b,c,col){a=tf(a);b=tf(b);c=tf(c);const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
 let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=[n[0]/l,n[1]/l,n[2]/l];
 for(const p of[a,b,c])V.push(p[0],p[1],p[2],n[0],n[1],n[2],col[0],col[1],col[2])}
const quad=(a,b,c,d,col)=>{tri(a,b,c,col);tri(a,c,d,col)};
function box(x,y,z,w,h,d,col){const a=x-w/2,b=x+w/2,c=y,e=y+h,f=z-d/2,g=z+d/2;
 quad([a,e,g],[b,e,g],[b,e,f],[a,e,f],col);quad([a,c,g],[b,c,g],[b,e,g],[a,e,g],col);quad([b,c,f],[a,c,f],[a,e,f],[b,e,f],col);
 quad([b,c,g],[b,c,f],[b,e,f],[b,e,g],col);quad([a,c,f],[a,c,g],[a,e,g],[a,e,f],col)}
function frustum(x,y,z,r0,r1,h,n,col,turn=0){for(let i=0;i<n;i++){const a=i/n*6.2832+turn,b=(i+1)/n*6.2832+turn,P=(t,r,yy)=>[x+Math.cos(t)*r,yy,z+Math.sin(t)*r];
 quad(P(b,r0,y),P(a,r0,y),P(a,r1,y+h),P(b,r1,y+h),col);if(r1>0)tri([x,y+h,z],P(b,r1,y+h),P(a,r1,y+h),col)}}
const cone=(x,y,z,r,h,n,col,t)=>frustum(x,y,z,r,0,h,n,col,t),prism=(x,y,z,r,h,n,col,t)=>frustum(x,y,z,r,r,h,n,col,t);
function dome(x,y,z,r,col,n=12,m=4){for(let j=0;j<m;j++){const a=j/m*1.5708,b=(j+1)/m*1.5708;frustum(x,y+Math.sin(a)*r,z,Math.cos(a)*r,j===m-1?0:Math.cos(b)*r,(Math.sin(b)-Math.sin(a))*r,n,col)}}
const WALL=[0xead6ae,0xdcb588,0xe6c3ab,0xf0dfbf].map(hex),ROOF=[0xb4552f,0xa84a2a,0xc0663a,0xa04c36].map(hex),
 DARK=hex(0x4a382e),STONE=hex(0xbfae93),TRIM=hex(0xf2e3c4),WOOD=hex(0x8a6544),CLOTH=[0xd9594a,0x3f7f86,0xe0a93f,0x6d8a4c,0xf2e8d5].map(hex);
/* 屋顶：两坡与四坡共用，hipK=0 是两坡 */
function roofTop(x,y,z,w,h,d,col,wall,hipK){const o=.2,ax=w>=d,L=(ax?w:d)/2,S=(ax?d:w)/2,r=hipK?Math.max(.05,L-S*hipK):L+o,P=(u,v,t)=>ax?[x+u,y+v,z+t]:[x+t,y+v,z-u],dim=col.map(c=>c*.9),ln=col.map(c=>c*.8);
 quad(P(-L-o,0,S+o),P(L+o,0,S+o),P(r,h,0),P(-r,h,0),col);quad(P(L+o,0,-S-o),P(-L-o,0,-S-o),P(-r,h,0),P(r,h,0),dim);
 if(hipK){tri(P(L+o,0,S+o),P(L+o,0,-S-o),P(r,h,0),dim);tri(P(-L-o,0,-S-o),P(-L-o,0,S+o),P(-r,h,0),col)}
 else{tri(P(L,0,S),P(L,0,-S),P(L,h,0),wall);tri(P(-L,0,-S),P(-L,0,S),P(-L,h,0),wall)}
 for(let k=1;k<5;k++){const t=k/5,e=(L+o)*(1-t)+r*t,s=(S+o)*(1-t),yy=h*t+.015;for(const q of[1,-1])quad(P(-e,yy,q*s+.03),P(e,yy,q*s+.03),P(e,yy+.008,q*s-.03),P(-e,yy+.008,q*s-.03),ln)}
 const a=P(0,h,0);box(a[0],a[1]-.03,a[2],ax?2*r:.13,.09,ax?.13:2*r,TRIM.map(c=>c*.86))}
/* 一面墙上的窗与底层拱门，只画在外侧 */
function facade(x,z,w,h,d){for(let y=.95;y+.45<h;y+=.78)for(const[len,ox,oz,dx,dz]of[[w,0,d/2,1,0],[w,0,-d/2,1,0],[d,w/2,0,0,1],[d,-w/2,0,0,1]]){
 const out=dx?Math.sign(oz):Math.sign(ox);for(let u=-len/2+.38;u<len/2-.25;u+=.66){const px=x+ox+dx*u+dz*out*.012,pz=z+oz+dz*u+dx*out*.012;
  box(px,y,pz,dx?.2:.03,.34,dx?.03:.2,DARK);box(px+dz*out*.03,y-.05,pz+dx*out*.03,dx?.28:.08,.05,dx?.08:.28,TRIM)}}}
function arches(x,z,w,d){const front=z+d/2+.015;for(let u=-w/2+.42;u<w/2-.3;u+=.72){box(x+u,0,front,.36,.46,.04,DARK);at2(x+u,.46,front,.18)}}
function at2(x,y,z,r){for(let i=0;i<6;i++){const a=i/6*3.1416,b=(i+1)/6*3.1416;tri([x,y,z+.02],[x+Math.cos(a)*r,y+Math.sin(a)*r,z+.02],[x+Math.cos(b)*r,y+Math.sin(b)*r,z+.02],DARK)}}
function roofStuff(x,y,z,w,d,flat){const n=rnd()*4|0;for(let i=0;i<n;i++){const px=x+(rnd()-.5)*(w-.7),pz=z+(rnd()-.5)*(d-.7),k=rnd()*(flat?6:2)|0;
 if(k===0){box(px,y,pz,.22,flat?.45:.85,.22,STONE);box(px,y+(flat?.45:.85),pz,.3,.07,.3,DARK)}
 else if(k===1)box(px,y+(flat?0:.28),pz,.34,.12,.3,DARK.map(c=>c*1.3));
 else if(k===2){for(const a of[-.35,.35])for(const b of[-.3,.3])box(px+a,y,pz+b,.06,.6,.06,WOOD);for(let j=-2;j<3;j++)box(px+j*.18,y+.6,pz,.07,.05,.75,WOOD)}
 else if(k===3){box(px,y,pz,.04,.7,.04,DARK);cone(px,y+.55,pz,.45,.24,8,pick(CLOTH))}
 else if(k===4){prism(px,y,pz,.13,.18,6,hex(0xb46a46));dome(px,y+.18,pz,.17,hex(0x6d8a4c),7,2)}
 else{box(px-.45,y,pz,.04,.6,.04,DARK);box(px+.45,y,pz,.04,.6,.04,DARK);box(px,y+.56,pz,.9,.015,.015,DARK);for(let j=0;j<3;j++)box(px-.28+j*.28,y+.32,pz,.17,.24,.015,pick(CLOTH))}}}
function block(x,z,w,d,h,kind,wall,roof){box(x,0,z,w,h,d,wall);box(x,0,z,w+.06,.16,d+.06,wall.map(c=>c*.72));facade(x,z,w,h,d);
 if(kind<.7){box(x,h-.1,z,w+.2,.1,d+.2,TRIM);const rh=Math.min(w,d)*.21+.12;roofTop(x,h,z,w,rh,d,roof,wall,kind<.55?0:.9);roofStuff(x,h,z,w,d,false)}
 else{box(x,h,z,w,.04,d,hex(0xd2a886));for(const s of[1,-1]){box(x,h,z+s*(d/2-.06),w,.24,.12,TRIM);box(x+s*(w/2-.06),h,z,.12,.24,d,TRIM)}roofStuff(x,h+.04,z,w,d,true)}}
/* 一栋房子由主体加侧翼拼成 L/T 形 */
function house(w,d){const wall=pick(WALL),roof=pick(ROOF),h=1.6+(rnd()*3|0)*.65+rnd()*.2,kind=rnd();
 if(w>2.3&&d>2.3&&rnd()<.7){const md=d*.58;block(0,-d/2+md/2,w,md,h,kind,wall,roof);
  const ww=w*.48,side=pick([-1,0,1]),h2=Math.max(1.5,h-.65);block(side*(w-ww)/2,md/2,ww,d-md,h2,rnd(),wall,pick(ROOF));arches(side*(w-ww)/2,md/2,ww,d-md)}
 else{block(0,0,w,d,h,kind,wall,roof);arches(0,0,w,d)}}
/* 街道、水渠、广场 */
const STREETS=[[[3,6],[10,8],[17,7],[25,11],[36,10]],[[3,6],[2,-3],[5,-10],[3,-19],[7,-32]],[[3,6],[0,13],[-6,18],[-8,26],[-14,36]],
 [[3,6],[-6,4],[-13,6],[-19,4]],[[5,-10],[14,-13],[22,-21],[34,-24]],[[-6,18],[5,21],[16,19],[30,26]],[[2,-3],[-8,-9],[-17,-12]]],
 STW=[.95,.85,.75,.95,.45,.42,.42];
const CANAL=[[-24,-38],[-19,-22],[-17,-8],[-19.5,6],[-17,20],[-20,38]];
const PC=[3,6],PV=[[.1,7.4],[.85,6.7],[1.65,7.6],[2.45,6.8],[3.2,7.5],[3.95,6.6],[4.75,7.3],[5.55,6.9]].map(([a,r])=>[Math.cos(a)*r,Math.sin(a)*r]);
const PE=PV.map((a,i)=>{const b=PV[(i+1)%PV.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/l,-(b[0]-a[0])/l];return[n[0],n[1],n[0]*a[0]+n[1]*a[1]]});
const plazaR=a=>Math.min(...PE.map(([x,z,h])=>{const k=x*Math.cos(a)+z*Math.sin(a);return k>0?h/k:1e9}));
function segDist(px,pz,line){let m=1e9,ang=0;for(let i=0;i<line.length-1;i++){const[ax,az]=line[i],[bx,bz]=line[i+1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz))),q=Math.hypot(px-ax-dx*t,pz-az-dz*t);if(q<m){m=q;ang=Math.atan2(-dz,dx)}}return[m,ang]}
const TOWER=[-3.6,-2.6];
const corners=(o)=>{const c=Math.cos(o.a),s=Math.sin(o.a);return[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[o.x+i*o.w/2*c+j*o.d/2*s,o.z-i*o.w/2*s+j*o.d/2*c])};
function hit(p,q){for(const poly of[p,q])for(let i=0;i<4;i++){const nx=poly[(i+1)%4][1]-poly[i][1],nz=poly[i][0]-poly[(i+1)%4][0];
 const pr=s=>s.map(v=>v[0]*nx+v[1]*nz),a=pr(p),b=pr(q);if(Math.max(...a)<Math.min(...b)||Math.max(...b)<Math.min(...a))return false}return true}
const LOTS=[];
function free(o){const cs=corners(o),pts=[];for(let i=0;i<4;i++){const a=cs[i],b=cs[(i+1)%4];for(let t=0;t<1;t+=.25)pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}pts.push([o.x,o.z]);
 for(const[x,z]of pts){if(STREETS.some((s,i)=>segDist(x,z,s)[0]<STW[i]))return false;if(segDist(x,z,CANAL)[0]<2.4)return false;
  if(Math.hypot(x-PC[0],z-PC[1])<plazaR(Math.atan2(z-PC[1],x-PC[0]))+.15)return false;if(Math.hypot(x-TOWER[0],z-TOWER[1])<2.5)return false}
 return!LOTS.some(l=>Math.hypot(l.x-o.x,l.z-o.z)<6&&hit(corners({...o,w:o.w-.45,d:o.d-.45}),l.cs))}
function layout(){LOTS.length=0;seed=11;for(let i=0;i<26000&&LOTS.length<520;i++){const near=i<9000,x=(rnd()-.5)*(near?40:72),z=(rnd()-.5)*(near?40:72);
 let best=1e9,a=0;for(const s of STREETS){const[q,g]=segDist(x,z,s);if(q<best){best=q;a=g}}
 const o={x,z,a:a+(rnd()-.5)*(best>5?.6:.14),w:i<12000?2+rnd()*2.2:1.3+rnd()*1.2,d:i<12000?1.9+rnd()*1.8:1.2+rnd()};if(free(o)){o.cs=corners(o);LOTS.push(o)}}}
function ribbon(line,half,y,col){for(let i=0;i<line.length-1;i++){const[ax,az]=line[i],[bx,bz]=line[i+1],l=Math.hypot(bx-ax,bz-az),nx=-(bz-az)/l*half,nz=(bx-ax)/l*half;
 quad([ax+nx,y,az+nz],[bx+nx,y,bz+nz],[bx-nx,y,bz-nz],[ax-nx,y,az-nz],col);prism(bx,y-.001,bz,half,.0005,14,col)}}
function canal(){ribbon(CANAL,2.15,.006,STONE);ribbon(CANAL,1.7,.012,hex(0x5f9491));
 for(let i=0;i<CANAL.length-1;i++){const[ax,az]=CANAL[i],[bx,bz]=CANAL[i+1],l=Math.hypot(bx-ax,bz-az),a=Math.atan2(-(bz-az),bx-ax);
  at((ax+bx)/2,(az+bz)/2,a,()=>{for(const s of[1,-1])box(0,0,s*1.92,l,.24,.22,STONE);for(let k=0;k<6;k++)box((rnd()-.5)*l*.9,.016,(rnd()-.5)*2.4,.5+rnd()*.6,.002,.05,hex(0x9cc4bb))})}
 for(const z of[5,-12]){const x=segDist(0,0,CANAL)&&(()=>{for(let i=0;i<CANAL.length-1;i++){const[ax,az]=CANAL[i],[bx,bz]=CANAL[i+1];if(z>=az&&z<=bz)return ax+(bx-ax)*(z-az)/(bz-az)}})();
  for(let k=-5;k<=5;k++){const u=k*.46,y=.55*(1-(k/5.6)**2);box(x+u,y,z,.47,.14,1.3,STONE);for(const s of[1,-1])box(x+u,y+.14,z+s*.6,.47,.26,.1,TRIM);if(Math.abs(k)>=4)box(x+u,0,z,.47,y,1.3,STONE)}}
 for(const[z,c]of[[-3,0],[12,2],[-20,1]]){const x=z<-8?-18.2:z<6?-18.4:-18.3;at(x,z,1.4,()=>{box(0,.03,0,1.2,.2,.5,WOOD);cone(.62,.03,0,.25,.0,4,WOOD);box(0,.23,0,1,.03,.36,DARK);box(-.1,.26,0,.3,.18,.3,CLOTH[c])})}}
const OBST=[];
function stall(x,z,a,c){OBST.push([x,z,1.05]);at(x,z,a,()=>{box(0,0,0,1.3,.52,.7,WOOD);for(const i of[-.65,.65])for(const j of[-.45,.45])box(i,0,j,.06,1.2,.06,DARK);
 for(let i=0;i<5;i++){const u=-.72+i*.36;quad([u,1.36,0],[u,1.14,.68],[u+.36,1.14,.68],[u+.36,1.36,0],i%2?CLOTH[4]:CLOTH[c]);quad([u+.36,1.36,0],[u+.36,1.14,-.68],[u,1.14,-.68],[u,1.36,0],i%2?CLOTH[4]:CLOTH[c])}
 for(let i=0;i<4;i++)dome(-.45+i*.3,.52,.12,.1,pick(CLOTH),6,2);box(.92,0,.2,.34,.32,.34,WOOD);prism(-.95,0,.1,.17,.34,7,hex(0xb46a46))})}
function tower(x,z){at(x,z,.42,()=>{const body=hex(0xe0b487),copper=hex(0x5f9c8a);box(0,0,0,3.5,.6,3.5,STONE);
 [[2.9,.6,3.4],[2.45,4.2,2.6],[2,7,1.9]].forEach(([w,y,h],i)=>{box(0,y,0,w,h,w,body);box(0,y+h,0,w+.34,.2,w+.34,TRIM);
  for(const r of[0,1.5708,3.1416,4.7124]){const k=XF;at(k.x,k.z,.42+r,()=>{if(i<2){box(0,y+h*.3,w/2+.02,.55,h*.36,.04,DARK);at2(0,y+h*.66,w/2+.02,.275)}
   else{for(let n=0;n<16;n++){const a=n/16*6.2832,b=(n+1)/16*6.2832,cy=y+.95;tri([0,cy,w/2+.05],[Math.cos(a)*.66,cy+Math.sin(a)*.66,w/2+.05],[Math.cos(b)*.66,cy+Math.sin(b)*.66,w/2+.05],CLOTH[4])}
    box(0,y+.92,w/2+.08,.07,.5,.02,DARK);box(.18,y+.92,w/2+.08,.38,.07,.02,DARK)}})}});
 prism(0,9.1,0,1.05,.5,8,TRIM);dome(0,9.6,0,1.1,copper,12,5);box(0,10.6,0,.07,1.1,.07,DARK);box(.3,11.4,0,.6,.16,.03,hex(0xe0b447))})}
function tree(x,z,s){box(x,0,z,.14,.7*s,.14,DARK);dome(x,.6*s,z,.6*s,hex(0x6d8a4c),8,3);dome(x+.2*s,.95*s,z,.4*s,hex(0x7e9a52),7,3)}
function buildTown(){V.length=0;XF=null;OBST.length=0;layout();seed=23;
 for(const l of LOTS)at(l.x,l.z,l.a,()=>house(l.w,l.d));
 canal();tower(...TOWER);OBST.push([TOWER[0],TOWER[1],3]);
 const f=[5.4,7.6];OBST.push([f[0],f[1],1.8]);prism(f[0],0,f[1],1.35,.32,8,STONE);prism(f[0],.32,f[1],1.12,.03,8,hex(0x6ea7b0));frustum(f[0],0,f[1],.3,.16,1.2,8,STONE);dome(f[0],1.2,f[1],.3,STONE,8,3);
 for(const[cx,cz,a,n]of[[.3,9.3,.55,5],[8,3.6,-1.1,4],[1.2,2.6,-.2,4]])for(let i=0;i<n;i++){const col=i<3?i:i-3,row=i<3?0:1,u=(col-(row?.5:1))*1.75,v=row*1.75-.6,c=Math.cos(a),s=Math.sin(a);stall(cx+u*c+v*s,cz-u*s+v*c,a+(row?3.1416:0),(i*3+n)%5)}
 for(const[x,z]of[[-.8,11.4],[8.6,10.2],[.2,1.8],[9.6,2]]){tree(x,z,1);OBST.push([x,z,.7])}
 for(let i=0,n=0;i<500&&n<45;i++){const x=(rnd()-.5)*48,z=(rnd()-.5)*48,o={x,z,a:0,w:1,d:1};if(free(o)){tree(x,z,.7+rnd()*.4);n++}}
 quad([-80,-.01,80],[80,-.01,80],[80,-.01,-80],[-80,-.01,-80],hex(0x9a8470))}
let STATIC=0,staticData;buildTown();STATIC=V.length/9;staticData=new Float32Array(V);
/* 行人 */
const SKIN=hex(0xd9a47e),COATS=[0xf2e8d5,0xb4523c,0x3d5a80,0x6d7a3c,0xd9a93f].map(hex);
const clear=(x,z)=>!OBST.some(o=>Math.hypot(x-o[0],z-o[1])<o[2]);
const people=[];seed=41;
const who=p=>Object.assign(p,{coat:pick(COATS),hat:rnd()*4|0,t:rnd(),ph:rnd()*6});
for(let i=0;i<900&&people.length<40;i++){const p={ax:PC[0]+(rnd()-.5)*12,az:PC[1]+(rnd()-.5)*12},an=rnd()*6.28,len=1+rnd()*4;p.bx=p.ax+Math.cos(an)*len;p.bz=p.az+Math.sin(an)*len;
 let ok=true;for(let t=0;t<=1;t+=.08){const x=p.ax+(p.bx-p.ax)*t,z=p.az+(p.bz-p.az)*t;if(!clear(x,z)||Math.hypot(x-PC[0],z-PC[1])>6.4){ok=false;break}}if(ok){p.v=(.45+rnd()*.35)/len;people.push(who(p))}}
for(let g=0,i=0;g<8&&i<300;i++){const x=PC[0]+(rnd()-.5)*11,z=PC[1]+(rnd()-.5)*11;if(!clear(x,z))continue;g++;const n=2+(rnd()*3|0);
 for(let k=0;k<n;k++){const a=k/n*6.28,px=x+Math.cos(a)*.38,pz=z+Math.sin(a)*.38;if(clear(px,pz))people.push(who({ax:px,az:pz,bx:px,bz:pz,v:0,face:Math.atan2(-Math.cos(a),-Math.sin(a))}))}}
for(let i=0;i<55;i++){const s=STREETS[i%STREETS.length],j=rnd()*Math.min(3,s.length-1)|0,[ax,az]=s[j],[bx,bz]=s[j+1],l=Math.hypot(bx-ax,bz-az),o=(rnd()-.5)*.7,nx=-(bz-az)/l*o,nz=(bx-ax)/l*o;
 const p={ax:ax+nx,az:az+nz,bx:bx+nx,bz:bz+nz,v:(.45+rnd()*.35)/l};if(clear((ax+bx)/2,(az+bz)/2))people.push(who(p))}
function drawPerson(p,px,pz,face,swing,lit){at(px,pz,face,()=>{const bob=Math.abs(swing)*.03;if(lit){prism(0,.008,0,.3,.006,10,[1.6,1.2,.35])}else prism(0,.004,0,.19,.002,8,[.3,.24,.2]);
 for(const s of[1,-1])box(s*.07,0,s*swing*.11,.08,.27,.09,DARK);frustum(0,.24+bob,0,.21,.11,.34,7,p.coat);
 quad([-.12,.56+bob,-.08],[.12,.56+bob,-.08],[.18,.27+bob,-.21],[-.18,.27+bob,-.21],p.coat.map(c=>c*.72));
 dome(0,.66+bob,0,.11,SKIN,7,2);frustum(0,.57+bob,0,.05,.11,.09,7,SKIN);
 if(p.hat===0){prism(0,.71+bob,0,.19,.025,9,hex(0xd8b56a));dome(0,.73+bob,0,.1,hex(0xd8b56a),7,2)}else if(p.hat===1)dome(0,.69+bob,-.02,.125,pick([p.coat]),7,2);
 else dome(0,.69+bob,-.015,.115,DARK,7,2);if(p.hat===3)box(0,.3+bob,-.21,.2,.2,.14,WOOD)})}
/* 着色器 */
function prog(vs,fs){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);
 if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p}
const depthP=prog(`#version 300 es
layout(location=0) in vec3 p;uniform mat4 L;void main(){gl_Position=L*vec4(p,1.);}`,`#version 300 es
precision mediump float;void main(){}`);
const mainP=prog(`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 c;
uniform mat4 M,L;out vec3 wp,wn,col;out vec4 lp;void main(){wp=p;wn=n;col=c;lp=L*vec4(p,1.);gl_Position=M*vec4(p,1.);}`,`#version 300 es
precision highp float;precision highp sampler2DShadow;
in vec3 wp,wn,col;in vec4 lp;uniform sampler2DShadow S;uniform vec3 sunDir,sunCol,skyCol,eye;uniform vec2 center;uniform float R,wave,pulse,soft,sat,haze,expo;uniform vec3 hazeCol,shadowCol,pe[8];out vec4 o;
float line(float d,float w){float a=fwidth(d);return 1.-smoothstep(w,w+a*1.5,abs(d));}
void main(){vec3 n=normalize(wn),base=col;
 if(wp.y<.005){vec2 q=wp.xz-vec2(3.,6.);float a=atan(q.y,q.x),r=length(q),e=-1e3;for(int i=0;i<8;i++)e=max(e,dot(q,pe[i].xy)-pe[i].z);if(e<0.){base=vec3(.83,.73,.59);float ring=step(.84,fract(r*1.15)),spoke=step(.91,fract(a*r*.5+floor(r*1.15)*.37));base*=1.-.2*max(ring,spoke);if(e>-.45)base*=.74;}}
 vec3 s=lp.xyz/lp.w*.5+.5;float sh=0.;
 if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.){for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)sh+=texture(S,vec3(s.xy+vec2(i,j)*soft/2048.,s.z-.0015));sh/=9.;}else sh=1.;
 float dif=max(dot(n,sunDir),0.);
 base=mix(vec3(dot(base,vec3(.3,.59,.11))),base,sat);
 vec3 c=base*(shadowCol*(.8+.2*n.y)+sunCol*dif*sh);
 c*=mix(.9,1.,clamp(wp.y/1.6+step(.9,n.y)*.6,0.,1.));
 float d=distance(wp.xz,center),px=fwidth(d);vec3 gold=vec3(1.,.82,.28);
 float front=R*wave;float inside=1.-smoothstep(front-.2,front,d);
 c=mix(c,c*1.12+gold*.05,inside*.6);
 float edge=line(d-front,max(.05,px*.6));float glow=exp(-abs(d-front)*2.2)*.35;
 float inner=line(d-front*.62,max(.015,px*.35))*.45+line(d-front*.86,max(.015,px*.35))*.3;
 float trail=(1.-wave)*smoothstep(front-3.,front,d)*inside*.45;
 c+=gold*(glow*pulse+trail+inner);c=mix(c,gold*1.15,clamp(edge,0.,1.));
 float fog=smoothstep(45.,110.,distance(wp,eye));c=mix(c,hazeCol,clamp(fog*.7+haze*smoothstep(48.,85.,distance(wp,eye)),0.,.85));c*=expo;
 o=vec4(pow(c/(1.+c*.18),vec3(.95)),1.);}`);
const U={};for(const k of['M','L','S','soft','sat','haze','expo','hazeCol','shadowCol','pe','sunDir','sunCol','skyCol','eye','center','R','wave','pulse'])U[k]=gl.getUniformLocation(mainP,k);
const UL=gl.getUniformLocation(depthP,'L');
function vao(data,usage){const a=gl.createVertexArray(),b=gl.createBuffer();gl.bindVertexArray(a);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,data,usage);
 for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,36,i*12)}return{a,b}}
const st=vao(staticData,gl.STATIC_DRAW),dyn=vao(new Float32Array(0),gl.DYNAMIC_DRAW);
const SM=2048,tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);
for(const[k,v]of[['MIN_FILTER',gl.LINEAR],['MAG_FILTER',gl.LINEAR],['COMPARE_MODE',gl.COMPARE_REF_TO_TEXTURE],['WRAP_S',gl.CLAMP_TO_EDGE],['WRAP_T',gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],v);
const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,tex,0);
const texS=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texS);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);
const fbS=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbS);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,texS,0);gl.bindTexture(gl.TEXTURE_2D,tex);let sunKey='';
/* 矩阵 */
const mul=(a,b)=>{const r=new Float32Array(16);for(let c=0;c<4;c++)for(let i=0;i<4;i++)for(let k=0;k<4;k++)r[c*4+i]+=a[k*4+i]*b[c*4+k];return r};
const norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function look(e,t){const z=norm([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),x=norm(cross([0,1,0],z)),y=cross(z,x);
 return{m:new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1]),x,y,z}}
const FOV=28*Math.PI/180;
const persp=a=>{const f=1/Math.tan(FOV/2),n=1,F=250;return new Float32Array([f/a,0,0,0,0,f,0,0,0,0,(F+n)/(n-F),-1,0,0,2*F*n/(n-F),0])};
const ortho=s=>new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-1/80,0,0,0,-1,1]);
/* 交互 */
const mq=matchMedia('(prefers-reduced-motion: reduce)'),still={get matches(){return mq.matches||host.hasAttribute('reduced-motion')}};
const HOME={yaw:.62,dist:62};const cam={yaw:HOME.yaw,dist:HOME.dist,ty:HOME.yaw,td:HOME.dist},pitch=.84,target=[0,1,3];
let center=[2,2],start=-1e9,ray=null;
const LOOK={
 gold:{sun:[1.0,.78,.57],shadow:[.74,.57,.53],hazeCol:[.93,.76,.60],soft:1.7,sat:1.12,haze:.22,expo:1},
 clear:{sun:[1.12,1.02,.86],shadow:[.55,.60,.72],hazeCol:[.76,.84,.93],soft:1.3,sat:1.08,haze:.14,expo:1.02},
 dusk:{sun:[1.45,.72,.40],shadow:[.30,.30,.52],hazeCol:[.66,.48,.60],soft:2.2,sat:1.15,haze:.28,expo:1}};

const ringEl=root.getElementById('ring');ringEl.checked=host.hasAttribute('scan');ringEl.onchange=()=>scanAt(center[0],center[1]);
const radEl=root.getElementById('rad'),sunEl=root.getElementById('sun');
function eyePos(){return[target[0]+Math.sin(cam.yaw)*Math.cos(pitch)*cam.dist,target[1]+Math.sin(pitch)*cam.dist,target[2]+Math.cos(cam.yaw)*Math.cos(pitch)*cam.dist]}
function scanAt(x,z){center=[x,z];start=performance.now()}
function scanScreen(cx,cy){const r=cv.getBoundingClientRect(),e=eyePos(),v=look(e,target),t=Math.tan(FOV/2),nx=((cx-r.left)/r.width*2-1)*t*r.width/r.height,ny=(1-(cy-r.top)/r.height*2)*t;
 const d=[0,1,2].map(i=>v.x[i]*nx+v.y[i]*ny-v.z[i]);if(d[1]<0){const k=-e[1]/d[1];scanAt(e[0]+d[0]*k,e[2]+d[2]*k)}}
let down=null;
cv.addEventListener('pointerdown',e=>{if(e.button)return;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){pinch=span();down=null;cv.classList.remove('drag');return}if(pts.size>2)return;down={x:e.clientX,y:e.clientY,yaw:cam.ty,moved:false}});
cv.addEventListener('pointermove',e=>{if(pts.has(e.pointerId))pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){const s=span();if(s>0&&pinch>0)zoom(pinch/s);pinch=s;return}if(!down)return;const dx=e.clientX-down.x;if(Math.hypot(dx,e.clientY-down.y)>5){down.moved=true;cv.classList.add('drag')}if(down.moved)cam.ty=down.yaw-dx*.006});
const lift=e=>pts.delete(e.pointerId);cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);cv.addEventListener('lostpointercapture',lift);
cv.addEventListener('pointerup',e=>{if(down&&!down.moved)scanScreen(e.clientX,e.clientY);down=null;cv.classList.remove('drag')});
cv.addEventListener('pointercancel',()=>{down=null;cv.classList.remove('drag')});
/* 缩放滑块向右是拉近，所以取值与镜头距离相反 */
const zmEl=root.getElementById('zm'),setDist=d=>{cam.td=Math.min(90,Math.max(24,d));zmEl.value=114-cam.td};
zmEl.oninput=()=>setDist(114-zmEl.value);
const zoom=f=>setDist(cam.td*f);
/* 双指捏合 */
const pts=new Map();let pinch=0;
const span=()=>{const[a,b]=[...pts.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
cv.addEventListener('touchmove',e=>{if(e.touches.length>1)e.preventDefault()},{passive:false});
cv.addEventListener('wheel',e=>{if(root.activeElement!==cv)return;e.preventDefault();zoom(Math.exp(e.deltaY*.0012))},{passive:false});
cv.addEventListener('keydown',e=>{const k=e.key;if(k==='ArrowLeft')cam.ty-=.2;else if(k==='ArrowRight')cam.ty+=.2;else if(k==='+'||k==='=')zoom(.88);else if(k==='-')zoom(1.14);else if(k===' '){const r=cv.getBoundingClientRect();scanScreen(r.left+r.width/2,r.top+r.height/2)}else return;e.preventDefault()});
root.getElementById('reset').onclick=()=>{cam.ty=HOME.yaw;setDist(HOME.dist)};
if(matchMedia('(pointer: coarse)').matches)root.querySelector('.tip').textContent='拖动旋转 · 双指缩放';
/* 绘制 */
let last=performance.now(),shown='',raf=0,dead=false,visible=true;
function frame(now){if(dead)return;if(!visible){raf=0;return}const dt=Math.min(.05,(now-last)/1000);last=now;
 const k=still.matches?1:1-Math.exp(-dt*9);cam.yaw+=(cam.ty-cam.yaw)*k;cam.dist+=(cam.td-cam.dist)*k;
 const R=+radEl.value,x=Math.min(1,Math.max(0,(now-start)/1300)),wave=still.matches?1:1-Math.pow(1-x,3);
 V.length=0;let inRange=0;
 XF=null;for(const p of people){const moving=p.v&&!still.matches;if(moving)p.t=(p.t+p.v*dt)%2;const fwd=p.t<1,t=p.v?(fwd?p.t:2-p.t):0,px=p.ax+(p.bx-p.ax)*t,pz=p.az+(p.bz-p.az)*t;
  const lit=ringEl.checked&&Math.hypot(px-center[0],pz-center[1])<R*wave;if(lit)inRange++;
  drawPerson(p,px,pz,p.v?Math.atan2((p.bx-p.ax)*(fwd?1:-1),(p.bz-p.az)*(fwd?1:-1)):p.face,moving?Math.sin(now/1000*9+p.ph):0,lit)}
 const dd=new Float32Array(V),dc=dd.length/9;gl.bindBuffer(gl.ARRAY_BUFFER,dyn.b);gl.bufferData(gl.ARRAY_BUFFER,dd,gl.DYNAMIC_DRAW);
 const label=ringEl.checked?'圈内 '+inRange+' 人':'';root.getElementById('count').hidden=!label;if(label!==shown)root.getElementById('count').textContent=shown=label;
 const v=host.getAttribute('light'),q=Object.hasOwn(LOOK,v)?LOOK[v]:LOOK.gold;gl.useProgram(mainP);gl.uniform3fv(U.pe,PE.flat());for(const n of['soft','sat','haze','expo'])gl.useProgram(mainP),gl.uniform1f(U[n],q[n]);gl.uniform3fv(U.hazeCol,q.hazeCol);gl.uniform3fv(U.shadowCol,q.shadow);
 const h=+sunEl.value,el=1.15-h*.8,az=-.6+h*1.5,sunDir=norm([Math.cos(el)*Math.sin(az+1.6),Math.sin(el),Math.cos(el)*Math.cos(az+1.6)]);
 const lv=look(sunDir.map(v=>v*70),[0,0,0]),L=mul(ortho(42),lv.m);
 gl.enable(gl.DEPTH_TEST);gl.viewport(0,0,SM,SM);gl.useProgram(depthP);gl.uniformMatrix4fv(UL,false,L);
 if(sunKey!==sunEl.value){sunKey=sunEl.value;gl.bindFramebuffer(gl.FRAMEBUFFER,fbS);gl.clear(gl.DEPTH_BUFFER_BIT);gl.bindVertexArray(st.a);gl.drawArrays(gl.TRIANGLES,0,STATIC-6)}
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fbS);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb);gl.blitFramebuffer(0,0,SM,SM,0,0,SM,SM,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.bindVertexArray(dyn.a);gl.drawArrays(gl.TRIANGLES,0,dc);
 const dpr=Math.min(1.6,devicePixelRatio||1),W=Math.round(cv.clientWidth*dpr),H=Math.round(cv.clientHeight*dpr);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);
 const mixc=(a,b)=>a.map((v,i)=>v+(b[i]-v)*h),sky=q.hazeCol;
 gl.clearColor(...sky,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(mainP);
 const e=eyePos();gl.uniformMatrix4fv(U.M,false,mul(persp(W/H),look(e,target).m));gl.uniformMatrix4fv(U.L,false,L);gl.uniform1i(U.S,0);
 gl.uniform3fv(U.sunDir,sunDir);gl.uniform3fv(U.sunCol,q.sun);gl.uniform3fv(U.skyCol,sky);gl.uniform3fv(U.eye,e);
 gl.uniform2fv(U.center,center);gl.uniform1f(U.R,ringEl.checked?R:-99);gl.uniform1f(U.wave,wave);gl.uniform1f(U.pulse,still.matches?1:.8+.2*Math.sin(now/420));
 gl.bindVertexArray(st.a);gl.drawArrays(gl.TRIANGLES,0,STATIC);gl.bindVertexArray(dyn.a);gl.drawArrays(gl.TRIANGLES,0,dc);
 raf=requestAnimationFrame(frame)}
const io=new IntersectionObserver(([e])=>{visible=e.isIntersecting;if(visible&&!raf&&!dead){last=performance.now();raf=requestAnimationFrame(frame)}});io.observe(host);
scanAt(3,6);raf=requestAnimationFrame(frame);
return{sync(){const on=host.hasAttribute('scan');if(ringEl.checked!==on){ringEl.checked=on;scanAt(center[0],center[1])}},
 destroy(){dead=true;cancelAnimationFrame(raf);io.disconnect();gl.getExtension('WEBGL_lose_context')?.loseContext()}};

}

export class DpSandtableTown extends HTMLElement {
  static observedAttributes = ["scan"];
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }
  connectedCallback() {
    this.shadowRoot.innerHTML = TEMPLATE;
    this._scene = mount(this.shadowRoot, this);
  }
  disconnectedCallback() {
    this._scene?.destroy();
    this._scene = null;
  }
  attributeChangedCallback() {
    this._scene?.sync();
  }
}

if (!customElements.get("dp-sandtable-town")) {
  customElements.define("dp-sandtable-town", DpSandtableTown);
}
