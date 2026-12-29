import { nhFaceRecord } from './nhfaces.js';

// 文德站東側的梯廳外觀與植生護坡。沿用原來的四角、退縮牆及碰撞盒，
// 由街區程式照常登記立面。這裡沒有車站出入口、樓梯通道或店面。
export function nhSlope(N) {
  const lots = [];
  for (const b of N.bld) {
    if (!b.gen || !b.rect || !b.core || b.rect[0]<1505 || b.rect[0]>1546) continue;
    const [a,c] = b.P;
    if (a[1]<1184 || a[1]>1185 || a[0]<=c[0]) continue;
    const trim = nhFaceRecord(a,c)?.trim;
    if (trim!=='exitGlass' && trim!=='slope') continue;
    b.f = trim==='exitGlass' ? 2 : 1;
    b.st = 4; // 平頂，取消住宅的鐵皮加蓋、水塔與隨機雨棚
    b.e[0] = 0; // 保留一樓退縮，不生店招和騎樓柱
    lots.push({b,trim});
  }

  return ({bank,TB,facade,quad3,cylG}) => {
    const white=[232,235,231], silver=[176,186,187], grey=[128,142,144], dark=[51,67,73];
    const uv=[[.3,.3],[.7,.3],[.7,.7],[.3,.7]];
    for (const {b,trim} of lots) {
      const [cx,cz,,hz] = b.rect;
      const g=bank('wall',cx,cz,TB);
      const F=facade(g,b.P[0],b.P[1]), G=facade(g,b.core[0],b.core[1]);
      const L=F.L, m=L/2, inset=Math.hypot(b.P[0][0]-b.core[0][0],b.P[0][1]-b.core[0][1]);
      // 原第 0 邊由東向西。以下 x 從西向東增加，v 正向朝文德路。
      const pt=(x,y,v)=>{
        const [X,Z]=F.pt(L-x,v);
        return [X,y,Z];
      };
      const quad=(a,c,d,e,col)=>quad3(g,[a,c,d,e],uv,20,col);
      const band=(x,X,y,Y,v,h,col)=>quad(pt(x,y,v),pt(X,Y,v),pt(X,Y+h,v),pt(x,y+h,v),col);
      const soffit=(y,out,col)=>quad(pt(0,y,-inset),pt(L,y,-inset),pt(L,y,out),pt(0,y,out),col);

      if (trim==='exitGlass') {
        // 連續白灰石板基座和高窗，走道一側全封閉。
        G.face(m,.025,L,0,3.6,silver);
        G.face(m,.045,L,.04,.46,grey);
        G.face(m,.055,L,1.74,2.7,dark);
        for(let i=0;i<12;i++) {
          const w=L/12, k=(i+.5)*w;
          G.face(k,.075,w-.09,1.81,2.62,i%3 ? [83,121,131] : [100,135,142]);
          G.face(k-w/2+.03,.085,.055,.46,2.8,white);
        }
        soffit(2.94,.44,silver);
        F.box(m,.12,L,.64,2.94,3.12,white);
        F.box(m,.13,L,.62,3.12,3.66,grey);
        for (const x of [.1,L-.1]) F.box(x,-inset/2,.2,inset+.68,2.94,6.96,white);
        // 二樓整排幕牆。上升梯段的踏面、梯梁、欄杆與斜簷共用坡度。
        F.face(m,.045,L,3.6,6.95,white);
        F.face(m,.065,L-.5,3.72,6.64,dark);
        for (let i=0;i<12;i++) {
          const w=(L-.56)/12, k=.28+(i+.5)*w;
          F.face(k,.08,w-.06,3.78,6.58,i%3 ? [69,100,111] : [88,121,132]);
          F.face(k,.09,w-.06,6.18,6.41,[117,147,155]);
        }
        const start=1.2, end=L-5.4, steps=24;
        const rise=x=>3.14+2.18*(x-start)/(end-start);
        const pane=x=>rise(x)+1.35;
        for(let i=0;i<8;i++) {
          const x=start+(end-start)*i/8, X=start+(end-start)*(i+1)/8;
          band(x,X,rise(x),rise(X),.24,1.35,i%3 ? [63,111,126] : [81,133,143]);
          band(x,X,rise(x)+.64,rise(X)+.64,.25,.25,[110,156,163]);
          F.box(L-x,.31,.095,.16,rise(x)-.06,pane(x),white);
        }
        for(let i=0;i<steps;i++) {
          const w=(end-start)/steps, x=start+i*w;
          F.face(L-x-w/2,.335,w,rise(x)-.13,rise(x)+.025,silver);
        }
        band(start,end,rise(start)-.25,rise(end)-.25,.35,.18,white);
        band(start,end,rise(start)+.79,rise(end)+.79,.36,.055,dark);
        quad(pt(start,pane(start),.78),pt(end,pane(end),.78),pt(end,pane(end),.12),pt(start,pane(start),.12),silver);
        quad(pt(start,pane(start),.12),pt(end,pane(end),.12),pt(end,pane(end),.78),pt(start,pane(start),.78),grey);
        band(start,end,pane(start)-.16,pane(end)-.16,.78,.23,white);
        for(const x of [.25,end,L-.25]) F.box(L-x,.36,.25,.2,3.1,6.98,white);
        F.box(m,-hz,L+.16,2*hz+.2,6.64,7.13,silver);
        F.box(m,.23,L+.2,.82,6.76,7.16,white);
        F.face(m,.65,L,6.81,6.88,grey);
      } else {
        // 退縮牆到路邊的淨空不變。深色洩水孔、灰色壓頂，上方是向後斜的植生格網。
        // 側面與背面也覆上擋土牆，避免露出原本的窗戶。
        for (let i=0;i<b.core.length;i++) {
          const wall=i===0 ? G : facade(g,b.core[i],b.core[(i+1)%b.core.length]);
          wall.face(wall.L/2,.025,wall.L+.05,0,3.6,[137,149,128]);
        }
        G.face(m,.05,L,0,.45,grey);
        for(let i=0;i<10;i++) {
          const w=L/10;
          G.face((i+.5)*w,.07,.12,.54,.65,dark);
          G.face(i*w+.03,.055,.06,.45,3.5,[103,117,106]);
        }
        soffit(3.32,.08,grey);
        F.box(m,0,L,.16,3.32,3.7,[162,168,152]);
        F.box(m,0,L,.35,3.62,3.78,silver);
        F.box(m,-hz,L,2*hz,3.59,3.73,[74,103,53]);
        const slope=(x,t,v=0)=>pt(x,3.73+2.1*t,-.16-3.6*t+v);
        const grid=(x,X,t,T,v,col)=>quad(slope(x,t,v),slope(X,t,v),slope(X,T,v),slope(x,T,v),col);
        const stone=[169,173,155], leaves=[[64,101,56],[85,119,60],[54,88,48]];
        for(let j=0;j<3;j++)for(let i=0;i<12;i++){
          grid(L*i/12,L*(i+1)/12,j/3,(j+1)/3,0,leaves[(i+2*j+i*j)%3]);
        }
        for(let i=0;i<=12;i++) {
          const x=L*i/12;
          grid(Math.max(0,x-.06),Math.min(L,x+.06),0,1,.04,stone);
        }
        for(let i=0;i<=3;i++)grid(0,L,Math.max(0,i/3-.018),Math.min(1,i/3+.018),.06,stone);
        F.box(m,-hz-1.88,L,2*hz-3.76,3.72,5.83,leaves[1]);
        for(const x of [0,L]) {
          const side=[pt(x,3.72,-3.76),pt(x,3.72,-.16),slope(x,0),slope(x,1)];
          quad(...(x ? side.reverse() : side),leaves[0]);
        }
        // 樹根在平台上，沿用同一塊牆網格，不在街面增加樹幹碰撞。
        for (const [x,depth,h,r] of [[2.6,5,2.9,1.9],[6.3,6.1,3.8,2.6],[10.6,5,2.8,2],[14.7,6.4,4.3,2.8],[18,4.4,2.6,1.8]]) {
          const [X,Z]=F.pt(L-x,-depth), y=5.8+h;
          cylG(g,X,Z,.17,5.8,y,[87,73,54],6);
          // 不同寬的樹冠錯開高度，樹梢朝光面較亮。
          const ring=(i,size,dy)=>{
            const a=i*Math.PI/4+x, R=r*size*(1+.12*Math.sin(3*a));
            return [X+R*Math.cos(a),y+r*dy+.15*Math.sin(2*a),Z+R*Math.sin(a)];
          };
          for(let i=0;i<8;i++) {
            const j=i+1;
            quad(ring(i,.3,-.67),ring(i,1,-.13),ring(j,1,-.13),ring(j,.3,-.67),leaves[2]);
            quad(ring(i,1,-.13),ring(i,.8,.44),ring(j,.8,.44),ring(j,1,-.13),leaves[0]);
            quad(ring(i,.8,.44),ring(i,.18,.76),ring(j,.18,.76),ring(j,.8,.44),leaves[1]);
          }
          for(let i=1;i<7;i+=2) {
            const ids=[0,i,i+1,i+2];
            quad(...ids.map(k=>ring(k,.3,-.67)),leaves[2]);
            quad(...ids.reverse().map(k=>ring(k,.18,.76)),leaves[1]);
          }
        }
      }
    }
  };
}
