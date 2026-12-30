// 江南街試玩。沿用街屋原始分戶和招牌資料，只在超高畫質建立近景這一層。
// 局部座標 u 沿門面由右往左，v 往街道。所有新增物件都只參與繪圖。
import * as THREE from 'three';
export function jiangnanDetail(parent, rows, mats, font) {
  const group = new THREE.Group();
  group.name = 'jn-ultra';
  const night = {value:0};
  const materials = {
    base:new THREE.MeshStandardMaterial({roughness:.78}),
    metal:new THREE.MeshStandardMaterial({roughness:.33,metalness:.64}),
    glass:new THREE.MeshStandardMaterial({roughness:.12,metalness:.32}),
    glow:new THREE.MeshStandardMaterial({roughness:.44,emissive:0xffcf8c,emissiveIntensity:1.2})
  };
  const batches = new Map(), textures = [];
  const up = new THREE.Vector3(0,1,0);
  const colorOf = c => Array.isArray(c) ? new THREE.Color().setRGB(c[0]/255,c[1]/255,c[2]/255,THREE.SRGBColorSpace) : new THREE.Color(c);
  function add(type,make,mat,p,q,s,c) {
    const key = mat+'-'+type;
    if (!batches.has(key)) batches.set(key,{geo:make(),mat,items:[]});
    batches.get(key).items.push([new THREE.Matrix4().compose(p,q,s),colorOf(c)]);
  }

  // 同張大圖收納店頭及雙面側招，替換近看會糊掉的小字。避免每店一個材質。
  const canvas = document.createElement('canvas');
  canvas.width=4096; canvas.height=2048;
  const ctx=canvas.getContext('2d'), signs=[], panes=[], fronts=[];
  const uv=(x,y)=>[x/canvas.width,1-y/canvas.height];
  let plaque=0,bladeNo=0;
  function paint(shop,side) {
    const [,kind,name,bg,fg,blade]=shop;
    const i=side?bladeNo++:plaque++;
    const [x,y,w,h]=side?[i*192+4,1604,184,436]:[i%5*816+4,Math.floor(i/5)*200+4,808,192];
    const clinic=side&&blade.includes('診');
    const ink=clinic?'#ffdd91':'#'+fg;
    ctx.save(); ctx.translate(x,y);
    ctx.fillStyle=clinic?'#22476d':'#'+bg;ctx.fillRect(-3,-3,w+6,h+6);
    const g=ctx.createLinearGradient(0,0,0,h);
    g.addColorStop(0,'#0005');g.addColorStop(.09,'#fff1');g.addColorStop(.63,'#fff0');g.addColorStop(1,'#0004');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=ink;ctx.lineWidth=3;
    if(side||kind==='tea'||kind==='meal') {
      ctx.strokeRect(12,11,w-24,h-22);
      for(const X of [21,w-21]) for(const Y of [20,h-20]){ctx.fillStyle=ink;ctx.fillRect(X-3,Y-3,6,6);}
    }
    if(kind==='mart') {
      for(const Y of [4,h-21]) {ctx.fillStyle='#2263af';ctx.fillRect(0,Y,w,17);}
      ctx.fillStyle='#e04f7d';ctx.fillRect(0,23,w,9);
    }
    function label(text,X,Y,size,limit) {
      ctx.font='900 '+size+'px '+font;
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='rgba(0,0,0,.34)';ctx.fillText(text,X+2,Y+4,limit);
      ctx.fillStyle=ink;ctx.fillText(text,X,Y,limit);
    }
    if(side) {
      const dy=(h-48)/blade.length;
      [...blade].forEach((s,k)=>label(s,w/2,24+(k+.5)*dy,Math.min(dy*.93,130),w-40));
    } else {
      const short=name.length<=4;
      if(short) for(const X of [68,w-68]) {
        ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(X-16,h/2);ctx.lineTo(X,h/2-7);
        ctx.lineTo(X+16,h/2);ctx.lineTo(X,h/2+7);ctx.fill();
      }
      const tag=/鍋貼/.test(name)?'手 工 餃 子    •    D U M P L I N G S':/海南/.test(name)?'H A I N A N    C H I C K E N    R I C E':
        kind==='tea'?'T A I W A N    T E A':/便當/.test(name)?'每 日 現 做    •    外 帶 餐 盒':null;
      if(tag) label(tag,w/2,153,24,w*.68);
      label(short?[...name].join(' '):name,w/2,h*(tag?.38:.49),tag?102:kind==='mart'?108:132,w-(short?200:77));
    }
    // 壓克力面板上方受雨遮投影，底部有回光。
    const shade=ctx.createLinearGradient(0,0,w,h*.2);
    shade.addColorStop(0,'#211a1850');shade.addColorStop(.32,'#fffbdf0c');
    shade.addColorStop(.72,'#f8f4e112');shade.addColorStop(1,'#16131426');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    ctx.restore();
    return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
  }
  function sheet(data,material,name) {
    const g=new THREE.BufferGeometry(), pos=[],tex=[],idx=[];
    for(const [corners,uvs] of data) {
      const j=pos.length/3;
      for(const p of corners) pos.push(...p.toArray());
      for(const t of uvs) tex.push(...t);
      idx.push(j,j+1,j+2,j,j+2,j+3);
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,material);mesh.name=name;group.add(mesh);return mesh;
  }
  // 店內照明的間接光與櫃腳遮光，按實際櫃檯和騎樓的位置畫到地圖上。
  const spill=document.createElement('canvas');spill.width=1536;spill.height=1024;
  const pen=spill.getContext('2d');pen.fillStyle='#000';pen.fillRect(0,0,1536,1024);
  pen.scale(6,6);pen.translate(-464,-1320);
  function spot(p,angle,rx,rz,rgb) {
    pen.save();pen.translate(p.x,p.z);pen.rotate(angle);pen.scale(rx,rz);
    const g=pen.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba('+rgb+',.94)');g.addColorStop(.45,'rgba('+rgb+',.55)');g.addColorStop(1,'rgba('+rgb+',0)');
    pen.globalCompositeOperation='lighter';pen.fillStyle=g;pen.fillRect(-1,-1,2,2);pen.restore();
  }

  rows.forEach(([a,b,depth,f,style,shops],row)=>{
    const dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz), ux=dx/L, uz=dz/L;
    const angle=Math.atan2(uz,ux);
    const point=(u,v,y)=>new THREE.Vector3(a[0]+ux*u+uz*v,y,a[1]+uz*u-ux*v);
    const rotation=(turn=0)=>new THREE.Quaternion().setFromAxisAngle(up,turn-angle);
    const box=(u,v,w,d,lo,hi,c,m='base',turn=0)=>add('box',()=>new THREE.BoxGeometry(),m,point(u,v,(lo+hi)/2),
      rotation(turn),new THREE.Vector3(w,hi-lo,d),c);
    const ball=(u,v,y,ru,rv,ry,c,m='base')=>add('ball',()=>new THREE.SphereGeometry(1,8,4),m,point(u,v,y),
      rotation(),new THREE.Vector3(ru,ry,rv),c);
    function rod(u,v,y,U,V,Y,r,c,m='base',r2=r,n=8) {
      const p=point(u,v,y), dir=point(U,V,Y).sub(p), h=dir.length();
      if(h<.0001||r<=0) return;
      const shape=r2/r;
      add('rod'+n+':'+shape,()=>new THREE.CylinderGeometry(shape,1,1,n),m,p.addScaledVector(dir,.5),
        new THREE.Quaternion().setFromUnitVectors(up,dir.normalize()),new THREE.Vector3(r,h,r),c);
    }
    let seed=31415+row*1709;
    const helpers={L,shops,style,f,row,box,rod,ball,rand:()=>((seed=Math.imul(16807,seed)>>>0)/4294967296)};
    upper(helpers);stall(helpers);paving(helpers);

    const front=(u,v,w,lo,hi)=>[point(u+w/2,v,lo),point(u-w/2,v,lo),point(u-w/2,v,hi),point(u+w/2,v,hi)];
    const windowPane=(u,v,w,lo,hi)=>panes.push([front(u,v,w,lo,hi),[[0,0],[1,0],[1,1],[0,1]]]);
    fronts.push({mid:point(L/2,.12,2),n:new THREE.Vector3(uz,0,-ux),L});
    const count=Math.max(1,Math.round(L/(shops.length?5.1:3.6))), span=L/count;
    for(let j=0;j<count;j++) for(let i=1;i<f;i++) {
      const stair=j%3===1, k=(i*3+j*5)%7, y=4+(i-1)*3.2;
      const d=!shops.length?(stair?.12:.74):stair?.12:(k===2||k===6)?1.02:.15;
      windowPane((j+.5)*span,d+.062,span-(!shops.length?.87:stair?1.62:.52),y+1.1,y+(!shops.length?2.86:stair?2.23:2.95));
    }
    if(!shops.length) { windowPane(L/2,.08,L-.35,.25,3.44);return; }
    const unit=L/shops.reduce((s,r)=>s+r[0],0);
    let edge=0;
    for(const shop of shops) {
      const [weight,kind,name,,,blade]=shop,w=weight*unit,u=edge+w/2;
      edge+=w;
      if(kind==='door'||kind==='plain'||kind==='clinic'||kind==='salon'||kind==='print'||kind==='mart')
        windowPane(u,.112,w-.36,.24,2.65);
      if(kind!=='door'&&kind!=='shutter'&&name) {
        spot(point(u,.65,0),angle,w*.84,4.4,'215,0,0');
        spot(point(u,.15,0),angle,w*.74,1.95,'0,185,0');
        if(['meal','cart','tea','wood'].includes(kind))
          spot(point(u-.11*w,kind==='cart'?1.35:.68,0),angle,w*.49,.83,'0,230,0');
        for(const side of [-1,1]) {
          const place=point(u+side*w*.165,kind==='cart'?1.35:.67,0);
          spot(place,angle,.84,.88,kind==='tea'?'0,0,135':'0,0,255');
        }
      }
      if(!name) continue;
      const main=paint(shop,false);
      signs.push([front(u,1.409,w-.12,2.918,3.902),main]);
      // 壓條、鉚釘及側招背板
      for(const s of [-1,1]) {
        box(u+s*(w/2-.047),1.414,.039,.046,2.9,3.916,0x65615a,'metal');
        for(const y of [3.01,3.8]) ball(u+s*(w/2-.047),1.443,y,.016,.009,.016,0xd4d9d2,'metal');
      }
      if(blade) {
        const side=paint(shop,true), t=u+w*.39;
        box(t,1.81,.14,1,3.79,6.57,0x2c2d32,'metal');
        for(const s of [-1,1]) {
          const X=t+s*.077;
          signs.push([[[1,0],[-1,0],[-1,1],[1,1]].map(([j,h])=>point(X,1.81-j*s*.475,3.815+2.73*h)),side]);
        }
      }
    }
  });
  for(const [key,{geo,items,mat}] of batches) {
    const mesh=new THREE.InstancedMesh(geo,materials[mat],items.length);
    mesh.name='jn-'+key;
    items.forEach(([mx,c],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,c);});
    mesh.computeBoundingSphere();group.add(mesh);
  }
  const atlas=new THREE.CanvasTexture(canvas);
  atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=8;
  const field=new THREE.CanvasTexture(spill);field.flipY=false;
  textures.push(atlas,field);
  materials.sign=new THREE.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.25,roughness:.45});
  sheet(signs,materials.sign,'jn-shopfronts');

  // 取視線前方最靠近的一排作為垂直鏡面。只讓同方向、靠近這個平面的窗戶取樣。
  // 斜截面沿用 look.js 雨天路面的做法。反射時收起整批玻璃，避免讀寫同張圖。
  const mirror = new THREE.PerspectiveCamera(), project=new THREE.Matrix4();
  const plane=new THREE.Plane(), clip=new THREE.Vector4(), corner=new THREE.Vector4();
  const forward=new THREE.Vector3(), target=new THREE.Vector3(), delta=new THREE.Vector3();
  const surface=new THREE.Vector4(), strength={value:0};
  const rt=new THREE.WebGLRenderTarget(640,384,{type:THREE.HalfFloatType});
  materials.window=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{reflection:{value:rt.texture},project:{value:project},surface:{value:surface},night,strength},
    vertexShader:`
      varying vec3 P,N;
      varying vec2 pane;
      varying float lamp;
      void main(){
        P=position; N=normal; pane=uv;
        // 同一片玻璃的四個角共用一個亮燈狀態。
        lamp=step(.63,fract(floor(float(gl_VertexID)/4.)*.618034))*step(4.,P.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      uniform sampler2D reflection;
      uniform mat4 project;
      uniform vec4 surface;
      uniform float night,strength;
      varying vec3 P,N;
      varying vec2 pane;
      varying float lamp;
      void main(){
        vec3 V=normalize(cameraPosition-P);
        float rim=pow(1.-clamp(dot(V,N),0.,1.),3.);
        float dist=length(cameraPosition-P);
        vec4 q=project*vec4(P,1.);
        vec2 uv=.5+.5*q.xy/max(q.w,.0001);
        vec2 edge=min(uv,1.-uv);
        float k=strength*smoothstep(.97,.999,dot(N,surface.xyz))
          *(1.-smoothstep(1.3,3.3,abs(dot(surface,vec4(P,1.)))))
          *smoothstep(.0,.07,min(edge.x,edge.y));
        vec3 sky=mix(vec3(.034,.074,.098),vec3(.38,.56,.68),smoothstep(-.13,.75,-V.y))*(1.-.95*night);
        vec3 reflected=texture2D(reflection,uv).rgb;
        if(any(isnan(reflected)) || any(isinf(reflected))) reflected=sky;
        vec3 c=mix(sky,min(reflected,vec3(4.))*vec3(.69,.84,.9),k);
        // 玻璃內層的摺簾，在反射較弱處透出細紋。
        float curtain=smoothstep(.19,.32,abs(pane.x-.5)+.05*sin(pane.y*4.));
        float fold=.74+.26*cos(pane.x*86.+1.6*sin(pane.y*4.));
        c=mix(c,vec3(.25,.21,.154)*fold,curtain*(.24+.2*lamp)*(1.-rim)*(1.-night));
        vec2 e=min(pane,1.-pane);
        c+=lamp*night*vec3(.64,.36,.14)*smoothstep(.04,.5,pane.y);
        c*=.69+.31*smoothstep(.0,.055,min(e.x,e.y));
        gl_FragColor=vec4(c, (.26+.33*rim+.16*k)*(1.-smoothstep(70.,106.,dist)));
      }`
  });
  const windows=sheet(panes,materials.window,'jn-glass');
  function reflect(cam,scene,renderer,render) {
    if(!group.visible) return;
    cam.getWorldDirection(forward);
    strength.value=0;
    let front,score=39;
    for(const face of fronts) {
      delta.subVectors(face.mid,cam.position);
      const d=-delta.dot(face.n);
      if(d<.28||d>32||forward.dot(face.n)>.32) continue;
      const along=Math.max(0,Math.abs(delta.x*face.n.z-delta.z*face.n.x)-face.L*.5);
      const cost=d+along*1.6+Math.max(0,-delta.dot(forward))*.75+forward.dot(face.n)*5;
      if(cost<score) {front=face;score=cost;}
    }
    if(!front) return;
    const {mid,n}=front;
    plane.setFromNormalAndCoplanarPoint(n,mid);
    surface.set(n.x,n.y,n.z,plane.constant);
    mirror.position.copy(cam.position).addScaledVector(n,-2*plane.distanceToPoint(cam.position));
    mirror.up.copy(up).applyQuaternion(cam.quaternion).reflect(n);
    mirror.lookAt(target.copy(forward).reflect(n).add(mirror.position));
    mirror.far=cam.far;mirror.projectionMatrix.copy(cam.projectionMatrix);mirror.updateMatrixWorld();
    const pm=mirror.projectionMatrix;
    project.multiplyMatrices(pm,mirror.matrixWorldInverse);
    plane.constant-=.11;
    plane.applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(cam.projectionMatrixInverse);
    if(clip.dot(corner)<.001) return;
    clip.multiplyScalar(2/clip.dot(corner));
    const e=pm.elements;e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
    mirror.projectionMatrixInverse.copy(pm).invert();
    const prev=renderer.getRenderTarget(), shadow=renderer.shadowMap.needsUpdate;
    windows.visible=false;
    try {
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(rt);renderer.clear();render(scene,mirror);
      strength.value=1;
    } finally {
      renderer.setRenderTarget(prev);renderer.shadowMap.needsUpdate=shadow;
      windows.visible=true;
    }
  }

  // 按江南街中心線量距離，材質在巷口漸淡，不改到共用貼圖的其他街道。
  const path=[[472.1,1485],[521.3,1447.7],[551.9,1431.8],[580.1,1415.4],[624.6,1386.9],[726.7,1290.9],[807.6,1204.2]];
  const region=`
    uniform sampler2D jnSpill;
    uniform float jnNight;
    float jnSeg(vec2 p,vec2 a,vec2 b){
      vec2 v=b-a;
      return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
    }
    float jnDistance(vec2 p){
      float d=1.e6;
      ${path.slice(1).map(([x,z],i)=>`d=min(d,jnSeg(p,vec2(${path[i].join(',')}),vec2(${x},${z})));`).join('\n')}
      return d;
    }`;
  const asphalt=`
    float chips=bnoise(vBW*58.);
    float scrub=bnoise(vec3(p*.91,7.))*.55+bnoise(vec3(p*4.5,2.))*.45;
    float tyre=min(abs(d-1.32),abs(d-2.99));
    float tracks=1.-smoothstep(.07,.43,tyre+.21*(scrub-.5));
    float edge=smoothstep(3.6,5.25,d);
    float grain=1.+(chips-.5)*.49+(scrub-.5)*.47;
    // 磨亮的輪跡，路緣積塵，修補柏油時留下的深色接縫。
    float seam=abs(d-3.87-.052*bnoise(vBW*3.));
    float tar=(1.-smoothstep(.016,.047,seam))*smoothstep(.32,.6,bnoise(vBW*.17));
    albedo*=grain*mix(vec3(.89,.86,.84),vec3(.76,.65,.5),edge);
    albedo*=1.-.29*tracks-.68*tar;
    albedo+=vec3(.08,.064,.046)*edge*smoothstep(.58,.78,scrub);
    gloss=mix(.805,.48,tracks*.77+tar*.78);
    gloss-=.11*(chips-.5);`;
  const cladding=`
    vec3 n=bN();
    float side=1.-smoothstep(.1,.6,abs(n.y));
    // 用固定街向定位溝縫，避免在遠處放大微小法線誤差。
    vec2 grid=vec2(dot(p-vec2(605.,1400.),vec2(.83205,-.55470)),vBW.y);
    // 小口磚、勾縫與沿樓板流下的水痕。以螢幕導數做遠處抗鋸齒。
    vec2 tile=grid*vec2(4.8,10.);
    vec2 edge=abs(fract(tile+.5)-.5);
    vec2 footprint=max(fwidth(tile),vec2(.001));
    vec2 joint=(1.-smoothstep(vec2(.0),vec2(.027,.051)+footprint*.55,edge))
      *(1.-smoothstep(vec2(.1),vec2(.67),footprint));
    float grout=max(joint.x,joint.y);
    float cell=bhash(vec3(floor(tile),4.));
    float drips=bnoise(vec3(grid*vec2(13.,.47),12.))*.46+bnoise(vec3(grid*vec2(2.9,.23),6.))*.54;
    float decay=fract((vBW.y-.88)/3.2);
    float brick=side*smoothstep(3.97,4.18,vBW.y)*smoothstep(.17,.51,max(albedo.r,albedo.g));
    albedo*=1.-brick*(.18+.29*grout+.12*(cell-.5)+.38*pow(decay,3.)*smoothstep(.39,.76,drips));
    albedo*=mix(.68,1.,smoothstep(.12,.67,vBW.y));
    // 原來的牆用線性頂點色，降低亮部漫反射，保留釉面反光。
    albedo*=mix(vec3(1.),.57+.43*albedo,side*.83);
    gloss-=.34*brick*(1.-grout);
    float blue=step(albedo.r*1.23,albedo.b)*(1.-smoothstep(.18,.32,albedo.r))*side;
    gloss=mix(gloss,.22,blue);
    albedo*=1.-blue*.48;
`;

  function patch(sh,m) {
    const road=m===mats.road, paint=m===mats.paint, wall=m===mats.wall;
    const floor=m===mats.ground||m===mats.walk;
    if(!road&&!paint&&!wall&&!floor&&m!==materials.base&&m!==materials.metal&&m!==materials.glass) return;
    sh.uniforms.jnSpill={value:field};
    sh.uniforms.jnNight=night;
    const detail=road?asphalt:wall?cladding:paint?`
      float chip=smoothstep(.54,.75,.52*bnoise(vBW*8.)+.48*bnoise(vBW*26.));
      albedo=mix(albedo,vec3(.048,.044,.04),.76*chip);
      gloss=.65+.22*chip;`:'';
    sh.fragmentShader=region+'\n'+sh.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      {
        vec2 p=vBW.xz;
        float d=jnDistance(p);
        float amount=(1.-smoothstep(12.,19.,d))*(1.-smoothstep(58.,110.,vBD));
        vec2 lightUV=(p-vec2(464.,1320.))/vec2(256.,170.6667);
        vec3 glowMap=texture2D(jnSpill,clamp(lightUV,0.,1.)).rgb;
        vec3 albedo=diffuseColor.rgb,lit=vec3(0.);
        float gloss=roughnessFactor;
        ${detail}
        float foot=1.-smoothstep(.16,.41,vBW.y);
        albedo*=1.-.58*glowMap.g*foot;
        float pool=glowMap.r*(1.-smoothstep(2.6,3.25,vBW.y));
        lit+=pool*(.58+.24*jnNight)*vec3(1.,.75,.48)*(albedo+.018)*(1.-foot*glowMap.g*.56);
        float task=glowMap.b*(1.-smoothstep(.21,.91,abs(vBW.y-1.08)));
        lit+=task*mix(vec3(1.,.94,.84),vec3(1.,.65,.34),glowMap.b)
          *(albedo+.039)*(.47+.8*max(0.,bN().y));
        // 陽光經柏油與對面牆反射，騎樓底下仍看得到暖色調。
        float bounce=(1.-jnNight)*(1.-smoothstep(3.2,9.,vBW.y));
        lit+=bounce*albedo*vec3(.146,.112,.074)*smoothstep(1.5,5.5,d);
        totalEmissiveRadiance+=lit*amount;
        diffuseColor.rgb=mix(diffuseColor.rgb,albedo,amount);
        roughnessFactor=mix(roughnessFactor,clamp(gloss,.11,1.),amount*(1.-wWet));
      }`);
  }
  function variant(m) {
    return m===mats.wall?'tile':m===mats.road?'asphalt':m===mats.paint?'stripe':
      m===mats.ground||m===mats.walk||m===materials.base||m===materials.metal||m===materials.glass?'pool':'';
  }
  // 依同一條街道中心線逐漸切換曝光。以場景的深度分出遠景，保留近處暗部細節。
  function cameraPass(cam,pp,time) {
    if(!group.visible||!cam.isPerspectiveCamera) return;
    const {x,z}=cam.position;
    let d=Infinity;
    for(let i=1;i<path.length;i++) {
      const [a,b]=path[i-1], dx=path[i][0]-a,dz=path[i][1]-b;
      const t=THREE.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
      d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
    }
    const blend=1-THREE.MathUtils.smoothstep(d,10,18);
    if(!blend) return;
    if(!materials.film) {
      const base=pp.q.material;
      materials.film=new THREE.RawShaderMaterial({
        uniforms:{...base.uniforms,depthTex:{value:null},params:{value:new THREE.Vector4()},pixel:{value:new THREE.Vector2()}},
        vertexShader:base.vertexShader,depthTest:false,depthWrite:false,
        fragmentShader:base.fragmentShader.replace('varying vec2 vUv;',`
          varying vec2 vUv;
          uniform sampler2D depthTex;
          uniform vec4 params;
          uniform vec2 pixel;
          vec3 develop(vec3 raw) {
            float d=texture2D(depthTex,vUv).x;
            float depth=params.x/(1.-d*(1.-params.x/params.y));
            float day=params.z;
            // 小範圍採樣，消掉斜邊和金屬反光的孤立亮點，保留筆畫和輪廓。
            vec2 h=pixel*.72;
            vec3 a=texture2D(tDiffuse,vUv+h.xy).rgb;
            vec3 b=texture2D(tDiffuse,vUv-h.xy).rgb;
            vec3 c=texture2D(tDiffuse,vUv+vec2(h.x,-h.y)).rgb;
            vec3 e=texture2D(tDiffuse,vUv+vec2(-h.x,h.y)).rgb;
            vec3 avg=(a+b+c+e)*.25;
            vec3 src=mix(raw,avg,.22);
            src=min(src,avg*2.7+.13);
            // 陰天、背光面用天空和對面牆反射的色溫補光。高光平緩過渡。
            float lum=dot(src,vec3(.2126,.7152,.0722));
            float dark=1./(1.+2.6*lum);
            vec3 target=src*mix(vec3(.84,.98,1.16),vec3(1.14,1.05,.97),day);
            target*=1.+dark*mix(.28,1.06,day);
            vec3 rgb=ACESFilmicToneMapping(target);
            float y=dot(rgb,vec3(.2126,.7152,.0722));
            rgb=mix(vec3(y),rgb,.89);
            float air=1.-exp(-min(155.,max(depth-5.,0.))*.0027);
            vec3 mist=mix(vec3(.026,.043,.073),vec3(.61,.70,.79),day);
            return mix(ACESFilmicToneMapping(raw),mix(rgb,mist,air),params.w);
          }`).replace('c.rgb = ACESFilmicToneMapping(c.rgb);','c.rgb = develop(c.rgb);')
      });
    }
    const u=materials.film.uniforms;
    u.depthTex.value=pp.a.depthTexture;
    u.params.value.set(cam.near,cam.far,time.day,blend);
    u.pixel.value.set(1/pp.w,1/pp.h);
    return materials.film;
  }
  function motorcycles() {
    const saved = new Map();
    parent.traverse(o => {
      if (o.isInstancedMesh && o.name.startsWith('nh-scooter-jn-')) saved.set(o, o.material);
    });
    if (!saved.size) return () => {};
    // 近遠兩款共用車色。只換材質，保留原車列、碰撞索引與輾壓後的矩陣。
    const mat = new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true});
    materials.moto=mat;
    mat.name = 'jn-scooter-enamel';
    mat.customProgramCacheKey = () => 'jn-moto-89a';
    mat.onBeforeCompile = sh => {
      const decl = 'varying vec3 vJnFinish;\n';
      // 車殼頂點有一圈明暗漸層，依四種原漆的線性色比例辨認，避開燈具及黑塑膠。
      sh.vertexShader = decl + `
        bool jnEnamel(vec3 c, vec3 refColor) {
          float k = clamp(dot(c,refColor)/dot(refColor,refColor),.75,1.);
          return length(c-refColor*k)<.94;
        }
      ` + sh.vertexShader.replace('#include <color_vertex>', `
        #include <color_vertex>
        {
          vec3 c = color.rgb*255.;
          vec2 p = instanceMatrix[3].xz;
          float pick = fract(dot(p,vec2(.31657,.73213)));
          float tone = fract(dot(p,vec2(.71747,-.49113)));
          vJnFinish = vec3(.79,.025,.0);
          if(position.y>.31 && (jnEnamel(c,vec3(9.,15.,24.)) ||
             jnEnamel(c,vec3(222.,202.,157.)) || jnEnamel(c,vec3(59.,79.,91.)) ||
             jnEnamel(c,vec3(96.,5.,9.)))) {
            vec3 paint = pick<.18 ? vec3(.032,.043,.057) :
                         pick<.34 ? vec3(.68,.66,.59) :
                         pick<.49 ? vec3(.25,.31,.35) :
                         pick<.63 ? vec3(.034,.102,.212) :
                         pick<.76 ? vec3(.39,.029,.024) :
                         pick<.86 ? vec3(.039,.16,.145) :
                         pick<.94 ? vec3(.37,.25,.17) : vec3(.136,.072,.131);
            vColor.rgb = mix(paint,color.rgb,.17)*(.81+.31*tone);
            vJnFinish = vec3(.245+.15*tone,.32,.026);
          } else if(position.x<0. && position.y>.66 && position.y<.84 && c.g<30. && c.b<17.) {
            vColor.rgb *= .58+.29*tone;
            vJnFinish = vec3(.94,0.,0.);
          } else if(c.r>130. && c.g<105. && c.b<36.) {
            vColor.rgb *= vec3(.88,.62,.47);
            vJnFinish = vec3(.19,.18,.115);
          } else if(position.x>.49 && c.r>180. && c.g>c.b+20.) {
            vJnFinish = vec3(.15,.36,.084);
          } else if(c.b>95. && c.r<c.b) {
            vJnFinish = position.y>1.15 ? vec3(.11,.84,.015) : vec3(.27,.73,.013);
          }
        }`);
      // 以車位固定的小幅差別拉開後箱、把手和鏡桿高度。輪子與車位不動。
      sh.vertexShader=sh.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        {
          vec2 slot=instanceMatrix[3].xz;
          float size=fract(dot(slot,vec2(.751,.528)))-.5;
          if(position.x<-.49 && position.y>.84)
            transformed.y+=(position.y-.84)*size*.63;
          else if(position.x>.24 && position.y>.94) {
            transformed.y+=(position.y-.94)*size*.5;
            transformed.z+=sign(position.z)*size*.044;
          }
        }`);
      // look.js 會在此後替換同名 include。先展開原色，略過地面法線與水窪，
      // 保留 common、project_vertex、opaque_fragment 給環境與曝光處理。
      sh.fragmentShader = decl + sh.fragmentShader
        .replace('#include <color_fragment>', THREE.ShaderChunk.color_fragment)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vJnFinish.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vJnFinish.y;')
        .replace('#include <normal_fragment_maps>', '')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vJnFinish.z;');
    };
    for (const o of saved.keys()) o.material = mat;
    return () => {
      if (!saved.size) return;
      for (const [o,original] of saved) if (o.material === mat) o.material = original;
      saved.clear();

    };
  }
  function menus() {
    // 一戶一格，左段給櫃檯後牆，右段給店內側貼。與路邊立牌分開。
    const atlas=document.createElement('canvas'), faces=[];
    atlas.width=4096; atlas.height=2048;
    const c=atlas.getContext('2d'), paper='#fff1ce', ink='#30231e', gold='#ffc75f';
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function label(s,x,y,n,w,color) {
      c.font='900 '+n+'px '+font;c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=color;c.fillText(s,x,y,w);
    }
    function dab(x,y,w,h,color,a=0) {
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill();
    }
    // 試玩用菜色，沿用各店商品類別。
    const dishes=[
      [/海南/,'海南雞飯 油蔥雞腿 雞油飯 燙青菜 雞湯'],[/燒臘|港味/,'脆皮燒鴨 叉燒飯 油雞腿 雙拼飯 燒肉'],
      [/福州/,'福州乾麵 魚丸湯 肉燕湯 麻醬麵 滷蛋'],[/鍋貼/,'招牌鍋貼 韭菜鍋貼 水餃 酸辣湯 豆漿'],
      [/便當|盒餐/,'滷排骨飯 雞腿飯 三杯雞 鱈魚飯 時蔬'],[/雞湯/,'香菇雞湯 雞肉粥 雞湯麵 皮蛋粥 小菜'],
      [/魷魚/,'魷魚羹 羹米粉 魷魚麵 羹飯 油豆腐'],[/牛肉/,'紅燒牛肉麵 牛腱麵 清燉麵 牛肉湯 小菜'],
      [/酸菜/,'酸菜魚 水煮魚 金湯魚 白飯 涼拌菜'],[/涼麵/,'芝麻涼麵 雞絲涼麵 辣味涼麵 味噌湯 貢丸湯'],
      [/飯糰/,'午餐肉飯糰 鮪魚飯糰 玉子燒 海苔飯糰 紅茶'],[/吐司|早餐/,'火腿蛋吐司 鮪魚吐司 豬排堡 蛋餅 豆漿'],
      [/雞肉飯/,'雞肉飯 雞片飯 雞腿飯 滷蛋 筍絲'],[/湯屋/,'排骨湯 雞湯 瓜仔肉飯 香菇湯 青菜'],
      [/萊樂/,'鮮食便當 三角飯糰 茶葉蛋 咖啡 飲料'],[/烏龍/,'清香烏龍 焙茶烏龍 烏龍鮮奶 春茶 青茶'],
      [/熟成/,'熟成紅茶 乳香紅茶 熟成檸檬 白玉紅茶 春茶'],[/鮮奶|珍煮/,'珍珠鮮奶茶 黑糖鮮奶 紅茶拿鐵 烏龍奶茶 青茶'],
      [/紅茶/,'招牌紅茶 鮮奶紅茶 檸檬紅茶 冬瓜茶 仙草茶']
    ];
    let index=0,seed=891;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function dish(x,y,item) {
      c.save();c.translate(x,y);
      dab(1,31,62,9,'#09050399');
      if (/茶|鮮奶|咖啡|拿鐵|豆漿/.test(item)) {
        const milk=/奶|拿鐵|豆漿|乳/.test(item);
        rect(-27,-31,54,61,milk?'#d49c60':/青|綠|春/.test(item)?'#929739':'#a54a13');
        rect(-27,-31,9,60,'#fff4');rect(16,-30,11,60,'#43140955');
        for(let j=0;j<12;j++) dab(rnd()*42-21,-23+rnd()*16,6,5,'#ffe4ae66',rnd());
        if (/珍珠|黑糖|白玉/.test(item)) for(let j=0;j<15;j++) dab(rnd()*44-22,24-rnd()*10,4,4,ink);
        dab(0,-31,29,5,paper);rect(-11,-6,22,18,'#73271d');label('茶',0,3,14,18,paper);
        dab(33,17,18,6,'#719045',-.65);
      } else {
        const soup=/湯|麵|羹|粥|魚/.test(item), bun=/吐司|蛋餅|堡|飯糰/.test(item);
        dab(0,6,69,35,'#baa086');dab(0,1,70,35,'#fffaf0');
        dab(0,1,62,30,soup?'#a74c1c':'#eccd97');
        for(let i=0;i<88;i++) {
          const t=rnd()*6.28,r=Math.sqrt(rnd());
          dab(56*r*Math.cos(t),26*r*Math.sin(t),2+rnd()*5,1.6,soup?'#ffcd6888':'#fffbe5bc',t);
        }
        for(let i=0;i<7;i++) dab(24+rnd()*25,rnd()*26-14,11,6,i%2?'#60852a':'#344f24',rnd()*2);
        const light=/雞|魚|鍋貼|餃|蛋|丸|飯糰/.test(item);
        for(let i=0;i<5;i++) {
          const a=i*17-42,b=Math.sin(i)*4;
          dab(a,b,13,22,'#6e2b11',.37);dab(a,b-3,11,20,light?'#f7ce8d':'#bd5522',.37);
          dab(a-3,b-6,5,14,light?'#fff1ce':'#ee9455',.37);
        }
        if (bun) {
          rect(-46,-16,90,35,'#b6652b');rect(-42,-13,82,26,paper);
          rect(-42,-4,82,7,/飯糰/.test(item)?'#263c32':'#bd5522');rect(-42,3,82,5,gold);
        }
        for(let i=0;i<26;i++) dab(rnd()*72-40,rnd()*29-16,2.7,1.6,['#618a2e','#b83013',paper][i%3],rnd()*3);
      }
      c.restore();
    }
    for(const [a,b,,,,shops] of rows) {
      if (!shops.length) continue;
      const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),unit=L/shops.reduce((s,t)=>s+t[0],0);
      const point=(u,v,h)=>new THREE.Vector3(a[0]+(dx*u+dz*v)/L,h,a[1]+(dz*u-dx*v)/L);
      let edge=0;
      for(const [weight,kind,name='',bg,fg] of shops) {
        const w=weight*unit,u=edge+w/2;edge+=w;
        if(!['meal','cart','wood','tea','mart'].includes(kind)) continue;
        const x=index%4*1024,y=Math.floor(index++/4)*256;
        const tea=kind==='tea', accent=tea?'#174c44':'#982e1e';
        const items=(dishes.find(([re])=>re.test(name))?.[1] || (tea?'高山青茶 台灣紅茶 茉香綠茶 鮮奶茶 檸檬茶':'')).split(' ');
        c.save();c.translate(x,y);
        rect(0,0,768,256,'#271c18');
        // 畫面左邊留給側貼，三張招貼在檯燈下，最下層是瓶罐和碗碟。
        for(let j=0;j<3;j++) {
          const X=190+j*188,s=items[j];
          rect(X,12,182,123,j===1?accent:'#493531');
          if (!s) { for(let k=0;k<6;k++) dab(X+91,116-k*13,64,9,k%2?paper:"#c6b59e"); }
          else {dish(X+91,53,s);rect(X,97,182,38,paper);label(s,X+91,115,29,169,ink);}
        }
        for(let j=0;j<20;j++) {
          const X=j*37+16,H=32+rnd()*32;
          rect(X,211-H,27,H,[accent,'#906135','#575b35','#b3814b'][j%4]);
          rect(X-1,208-H,29,6,gold);rect(X+5,217-H,16,21,paper);rect(X+2,214-H,3,H-6,'#fff4');
        }
        rect(0,211,768,9,'#987157');rect(0,220,768,3,'#ffe4ae');
        rect(768,0,256,256,paper);rect(772,4,248,248,accent);rect(779,11,234,234,paper);
        rect(779,11,234,47,bg?'#'+bg:ink);
        label(name||'現場供應',896,34,32,218,fg?'#'+fg:paper);
        if(name) items.forEach((s,i)=>{
          const h=77+i*36;
          label(s,896,h,29,204,i===0?accent:ink);rect(792,h+17,208,1,'#aa9065');
        });
        else for(let j=0;j<3;j++) label(['歡迎光臨','現場點餐','內用・外帶'][j],896,96+j*52,31,206,ink);
        c.restore();
        function quad(mid,v,width,lo,hi,left,right) {
          const uv=(i,j)=>[(x+i)/4096,1-(y+j)/2048],l=mid+width/2,r=mid-width/2;
          faces.push([[point(l,v,lo),point(r,v,lo),point(r,v,hi),point(l,v,hi)],
            [uv(left,251),uv(right,251),uv(right,5),uv(left,5)]]);
        }
        quad(u,kind==='wood' ? .103 : .076,w-.35,.49,kind==='mart'?2.53:2.37,5,763);
        quad(u+w*.31,.196,w*.22,1.45,2.48,773,1019);
      }
    }
    if(!faces.length) return;
    const map=new THREE.CanvasTexture(atlas);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;textures.push(map);
    materials.menu=new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.46,roughness:.66});
    sheet(faces,materials.menu,'jn-menu-prints');
  }
  menus();
  const restore=motorcycles();
  parent.add(group);
  return {
    group,patch,variant,reflect,cameraPass,materials,
    update(cam,k) {
      const {x,z}=cam.position;
      group.visible=x>360&&x<820&&z>1210&&z<1600&&Math.abs(z-1400+.68*(x-605))<156;
      night.value=k;
      materials.glow.emissiveIntensity=1.7+3.2*k;
    },
    dispose(){
      restore();
      group.removeFromParent();
      group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();});
      for(const m of Object.values(materials))m.dispose();
      for(const t of textures)t.dispose();
      rt.dispose();
    }
  };

  function upper({L,shops,style,f,row,box,rod,ball,rand}) {
    if (f < 2) return;
    // 依 buildRow 的分間排窗。從街上看，u 小的一端在右，v 正向朝街。
    const tall = !shops.length, count = Math.max(1,Math.round(L/(tall ? 3.6 : 5.1)));
    const span = L/count, top = 4+(f-1)*3.2;
    const steel = 0x9da8a7, dark = 0x404a4e, cream = 0xe2dfd1;
    const rim = ({red:0xa67862,orange:0xd7c3a0,grey:0x90a19d,stone:0xbca48b,silver:0x778c99})[style] || 0xd4ccba;
    const metal = (x,v,w,d,a,b,c=steel)=>box(x,v,w,d,a,b,c,'metal');
    const tube = (x,v,y,X,V,Y,r,c)=>rod(x,v,y,X,V,Y,r,c,'metal',r,6);
    const blades = [];
    let edge = 0;
    const sum = shops.reduce((n,s)=>n+s[0],0);
    for (const [weight,,,,,blade] of shops) {
      const width = L*weight/sum;
      if (blade) blades.push(edge+width*.89);
      edge += width;
    }
    const clear = (x,r,y)=>y>6.55 || blades.every(b=>Math.abs(b-x)>r+.06);

    // 原機殼正面在 d+.46，印刷面在 d+.48。向外依序疊風圈、葉輪與護網。
    function condenser(x,d,y) {
      const a=x-.1, h=y+1.425, p=d+.49;
      const disc=(v,len,r,c,n)=>rod(a,p+v,h,a,p+v+len,h,r,c,'metal',r,n);
      disc(-.039,.056,.287,steel,16);
      disc(.014,.012,.258,0x222e32,16);
      const phase=rand()*Math.PI*2;
      for (let j=0;j<3;j++) {
        const t=phase+j*Math.PI*2/3;
        rod(a,p+.037,h,a+.172*Math.cos(t),p+.037,h+.172*Math.sin(t),
            .027,0x617076,'metal',.066,5);
      }
      disc(.028,.074,.063,0xa1adab,8);
      for (let i=-3;i<=3;i++) {
        const z=i*.072, w=2*Math.sqrt(.27*.27-z*z);
        metal(a,p+.112,w,.016,h+z-.008,h+z+.008,0xb4bcba);
      }
      for (const s of [-1,1]) {
        metal(a+s*.117,p+.128,.015,.017,h-.245,h+.245);
        for (const z of [-.24,.24]) metal(a+s*.117,p+.068,.024,.128,h+z-.012,h+z+.012);
        const q=x+s*.32;
        tube(q,d+.013,y+.752,q,d+.443,y+1.065,.022,dark);
      }
      metal(x+.308,p-.011,.122,.044,y+1.598,y+1.647,row%2 ? 0x387b87 : 0x647581);
      tube(x+.421,d+.282,y+1.28,x+.516,d+.288,y+1.167,.033,cream);
      tube(x+.516,d+.288,y+1.167,x+.516,d+.012,y+.844,.033,cream);
    }

    // 沿樓梯窗旁的實牆走管，每層有接頭和管夾；低端轉入樓板。
    function riser(x,d) {
      const v=d+.094;
      tube(x,v,4.26,x,v,top-.177,.052,0xb6b5a8);
      tube(x,d,4.14,x,v,4.26,.052,0xb6b5a8);
      tube(x,v,top-.177,x,d,top-.07,.052,0xb6b5a8);
      for (let y=4.62;y<top;y+=3.2) {
        metal(x,d+.048,.166,.11,y-.043,y+.043,dark);
        tube(x,v,y-.057,x,v,y+.057,.068,steel);
        tube(x,v,y+.19,x,v,y+.28,.063,cream);
      }
    }

    // 長盆沿用原花台，補垂藤。鐵窗的淺架放獨立小陶盆。
    function garden(x,v,y,potted) {
      if (potted) {
        rod(x,v,y,x,v,y+.208,.092,0xa65335,'base',.128,8);
        rod(x,v,y+.177,x,v,y+.224,.139,0xcc7950,'base',.139,8);
        y+=.217;
      }
      const size=.85+rand()*.36;
      for (let i=0;i<6;i++) {
        const t=i*2.4+row, r=(.105+i*.025)*size;
        const a=x+Math.sin(t)*r, b=v+Math.cos(t)*r*(potted ? .38 : .7);
        const h=y+(.44-i*.049)*size;
        rod(x,v,y-.014,a,b,h,.049,i%2 ? 0x548042 : 0x346839,'base',.009,5);
        if (i<3) ball(a,b,h-.045,.086,.068,.115,[0x89a94d,0x487b39,0x699947][i]);
      }
      if (!potted) {
        tube(x,v,y+.048,x+.09,v+.293,y+.045,.014,0x42582b);
        tube(x+.09,v+.293,y+.045,x+.12,v+.342,y-.41,.012,0x42582b);
        for (let i=0;i<5;i++) ball(x+(i%2 ? .063 : .143),v+.322,y+.018-.096*i,
          .089,.069,.103,i%2 ? 0x4d7c32 : 0x799d42);
      }
    }

    // 衣桿兩頭嵌進側柱。布巾留在欄杆後、原窗前，錯開外機。
    function laundry(u,d,w,y) {
      const v=d-.224;
      tube(u-w/2-.028,v,y+2.51,u+w/2+.028,v,y+2.51,.021,steel);
      const colors=[0x9caebd,0x9c5051,0xeee5cf,0x42687a,0xc19059];
      for (let i=0;i<3;i++) {
        const x=u-w*.245+i*.463, z=y+1.62+rand()*.37;
        const tint=colors[(row+i+Math.floor(rand()*3))%colors.length];
        box(x,v+.025,.378,.029,z,y+2.535,tint);
        box(x,v-.009,.375,.043,y+2.323,y+2.531,tint);
        box(x,v+.043,.376,.011,z+.045,z+.071,cream);
        metal(x-.121,v+.026,.026,.063,y+2.466,y+2.563,0xb89c71);
      }
    }

    for (let j=0;j<count;j++) {
      const u=(j+.5)*span, stair=!tall && j%3===1;
      const w=span-(stair ? 1.58 : tall ? .83 : .46);
      if (stair) riser(j*span+.254,.12);
      for (let level=1;level<f;level++) {
        const y=4+(level-1)*3.2, k=(level*3+j*5)%7;
        const d=tall ? (j%3===1 ? .12 : .74) : stair ? .12 : k===3 ? .46 : 1.02;
        const closed=k===2 || k===6, open=!tall && !stair && !closed;
        const grating=stair || k===1 || k===2 || k===4;
        const v=open ? .15 : d, sill=y+(tall || stair ? 1.06 : .96);
        const head=sill+(tall ? 1.86 : stair ? 1.2 : k%3===0 ? 2 : 2.09);
        // 窗台滴水邊、上框、鋁料直框跟隨原本的玻璃分割。
        const printed=tall ? style==='stone' && j%3!==1 && j>count/2 : !stair && k%3!==0;
        const panes=stair ? 2 : !tall && k%3===0 ? 4 : 3;
        if (open) {
          // 凹窗原來只有一層薄片，補窗洞兩側及上下緣到背牆。
          for (const s of [-1,1]) box(u+s*(w/2+.024),.113,.054,.158,sill-.026,head+.014,0x655f56);
          box(u,.103,w,.146,sill-.047,sill+.012,dark);
          box(u,.103,w,.146,head-.012,head+.026,dark);
        }
        const transom=sill+(head-sill)*(printed ? .766 : .74);
        metal(u,v+.056,w,.041,transom-.015,transom+.015,printed ? rim : steel);
        metal(u,v+.073,w+.144,.161,sill-.068,sill,rim);
        metal(u,v+.067,w+.092,.101,head-.03,head+.027,dark);
        for (let i=0;i<=panes;i++) {
          metal(u+w*(i/panes-.5),v+.064,.039,.06,sill,head-.03,i%2 ? steel : rim);
        }
        if (tall) {
          if (j%3!==1) {
            const s=style==='stone' ? 1 : -1;
            metal(u+s*(w/2+.123),d+.124,.074,.263,y+.53,y+3.165,rim);
            metal(u,d+.095,w+.252,.21,y+.382,y+.44,dark);
          } else if (level<=4 && (level+j)%2===0) {
            box(u,d+.186,1.05,.401,y+.835,y+1.093,rim);
            for (const s of [-1,1]) tube(u+s*.38,d,y+.603,u+s*.38,d+.318,y+.839,.022,dark);
            garden(u,d+.223,y+1.093,false);
          }
          continue;
        }
        if (k%2===0 && clear(u+span/2-.64,.568,y)) condenser(u+span/2-.64,d,y);
        if (stair) {
          // 窗頂與原有鐵窗之間的通風百葉。
          box(u,d+.011,w*.71,.04,y+2.396,y+2.816,dark);
          for (let i=0;i<4;i++) metal(u,d+.053,w*.717,.068,y+2.427+i*.1,y+2.471+i*.1,rim);
          continue;
        }
        if (open) {
          metal(u,d+.062,w+.071,.088,y+1.004,y+1.065);
          for (const s of [-1,1]) metal(u+s*(w/2+.012),d+.008,.041,.109,y+.843,y+1.041);
          // 深陽台的頂面及內側燈座從下方也能看見。
          box(u,(d+.03)/2,w+.06,d-.03,y+3.112,y+3.18,rim);
          if (d>.6 && (k===4 || k===1)) {
            metal(u,.55,.71,.143,y+3.059,y+3.116,dark);
            box(u,.55,.641,.093,y+3.037,y+3.06,0xffdfac,k===4 ? 'glow' : 'base');
          }
          if (d>.6 && (k===5 || (k===1 && j%2))) laundry(u,d,w,y);
        }
        if (grating) {
          for (const s of [-1,1]) {
            const x=u+s*(w/2-.022);
            metal(x,d+.11,.047,.246,y+1.09,y+2.93);
            tube(x,d+.014,y+.827,x,d+.291,y+1.054,.018,dark);
          }
          const x=u-w*.307;
          if (clear(x,.34,y)) garden(x,d+.226,y+1.09,true);
        }
        if (k===3 || k===5) {
          const x=u+w*(rand()-.5)*.45;
          if (clear(x,.34,y)) garden(x,d+.211,y+1.32,false);
        }
      }
    }
  }

  function stall({L,shops,style,f,row,box,rod,ball,rand}) {
    if (!shops.length) return;
    const ink=0x302829, brass=0xc08b45, oak=0x98562e, steel=0xc5c8c3, milk=0xffefd3, warm=0xffd584;
    const red=0xb73421, leaf=0x699043, yolk=0xffb933, roast=0x963d1b, rice=0xfff4db, sea=0x173b35;
    const metal='metal', glow='glow', glass='glass', sides=[-1,1];
    const tin=(x,v,y,h,r,c,m='base',end=r)=>rod(x,v,y,x,v,y+h,r,c,m,end,10);
    const line=(x,v,w,y,c=warm)=>box(x,v,w,.046,y,y+.022,c,glow);
    const set=(n,step,fn)=>{for(let i=0;i<n;i++) fn((i-(n-1)/2)*step,i);};
    function bottle(x,v,y,c,h=.23,cap=ink) {
      tin(x,v,y,h*.69,.046,c,glass);
      tin(x,v,y+h*.69,h*.19,.046,c,glass,.024);
      tin(x,v,y+h*.88,h*.12,.026,cap);
      tin(x,v,y+h*.21,h*.29,.0475,milk);
    }
    function lamp(x,v,top,paper,c) {
      const base=top-.19-rand()*.1;
      tin(x,v,base,top-base,.011,ink,metal);
      tin(x,v,base-.035,.035,.045,brass,metal);
      if(paper) {
        ball(x,v,base-.165,.114,.114,.16,c,glow);
        for(const dy of [.037,.30]) tin(x,v,base-dy-.016,.022,.068,ink);
        tin(x,v,base-.389,.077,.018,red);
      } else {
        tin(x,v,base-.146,.114,.142,c,metal,.052);
        tin(x,v,base-.158,.012,.142,brass,metal);
        ball(x,v,base-.155,.068,.068,.065,warm,glow);
      }
    }
    const scale=L/shops.reduce((s,t)=>s+t[0],0);
    let edge=0;
    for(const [weight,kind,name='',bg,fg] of shops) {
      const w=weight*scale,u=edge+w/2;
      edge+=w;
      const cart=kind==='cart',tea=kind==='tea',wood=kind==='wood',mart=kind==='mart',meal=kind==='meal';
      const theme=bg?parseInt(bg,16):oak, accent=fg?parseInt(fg,16):milk;
      const food=cart||tea||wood||meal||mart;
      // 各自對準木簷、綠棚和招牌下的黑色底板，避開原有三盞工作燈。
      if(kind==='door'||(!name&&!food)) continue;
      const deep=cart&&style!=='orange', lip=wood?1.9:deep?2.27:1.287;
      const top=wood?2.66:deep?2.73:food?2.8:2.855;
      if(!food) box(u,.673,w-.35,1.34,2.81,top,ink,metal);
      const count=Math.max(4,Math.round((w-.4)/.47)), pitch=(w-.4)/count;
      if(food&&!mart) set(count,pitch,(a,i)=>{
        const y=top-(wood?.25:cart?.176:tea?.125:.205)+(i%2)*.012;
        box(u+a,lip,pitch-.013,.039,y,top,cart&&i%2?milk:theme);
        box(u+a,lip+.022,pitch-.019,.009,y+.021,y+.04,cart?red:accent);
      });
      const z=deep?1.94:wood?1.55:food?.427:.92;
      if(mart||kind==='clinic'||kind==='print') line(u,z,w*.82,top-.022,0xfff1cb);
      else if(kind!=='shutter') {
        const paper=kind==='steps'||/燒臘|港味|牛肉|酸菜|湯屋/.test(name);
        set(Math.max(2,Math.floor(w/1.55)),1.29,a=>lamp(u+a,z,top,paper,paper?0xff8b46:theme));
      } else {
        box(u,.72,w*.62,.135,2.72,2.81,ink);
        line(u,.72,w*.59,2.698);
        continue;
      }
      // 玻璃門側的展示格，維持入口淨空。無明確業種只做壁燈。
      if(!food) {
        const x=u-.23*w, width=.32*w;
        if(kind==='salon'||kind==='clinic') {
          const dental=kind==='clinic';
          box(x,.126,width,.067,1.28,2.38,dental?0x90cbd0:brass,metal);
          box(x,.166,width-.064,.024,1.32,2.34,0x48636a,glass);
          for(const s of sides) set(5,.208,a=>ball(x+s*(width/2-.049),.189,1.83+a,.028,.025,.028,milk,glow));
          set(Math.floor(width/.148),.132,(a,i)=>{
            if(dental) box(x+a,.386,.101,.164,1.18,1.37+i%3*.042,[milk,0x77acb9,0x99cfae][i%3]);
            else bottle(x+a,.41,1.18,[theme,brass,sea,accent][i%4],.2+rand()*.15,brass);
          });
        } else if(kind==='print') {
          box(x,.36,width*.82,.45,1.18,1.54,ink);
          box(x,.36,width*.86,.47,1.54,1.605,milk);
          box(x,.602,width*.56,.14,1.26,1.285,steel);
          box(x,.619,width*.46,.156,1.285,1.317,rice);
          set(4,.17,(a,i)=>tin(x+a,.37,1.605,.17+.065*i,.071,[0x159ece,0xd74275,yolk,ink][i]));
        } else if(/配件/.test(name)) {
          box(x,.111,width,.1,.69,2.41,ink);
          set(8,.204,(a,i)=>set(5,.302,(b,j)=>{
            const y=1.359+b, c=[red,milk,leaf,0x7a9dcc,brass][(i+j*2)%5];
            box(x+a,.19,.147,.057,y,y+.237,c);
            box(x+a+.038,.224,.043,.018,y+.161,y+.216,ink,glass);
          }));
        } else if(kind==='steps') {
          box(x,.29,1.64,.39,.53,1.06,oak);
          box(x,.29,1.7,.42,1.06,1.105,brass,metal);
          set(5,.31,(a,i)=>{
            tin(x+a,.29,1.105,.108,.082,ink,'base',.137);
            ball(x+a,.29,1.21,.113,.113,.053,[red,leaf,rice,roast,yolk][i]);
          });
        }
        continue;
      }
      // 依主程式櫃體定位。保留左側菜單與進出空間，陳列不往人行道加深。
      const x=u-.11*w, cw=w*(mart?.22:cart?.58:.63), v=cart?1.35:.68;
      const rail=cw-.12;
      box(x,v+.334,rail,.029,.205,.25,ink,metal);
      box(x,v+.349,rail,.056,1.012,1.04,brass,metal);
      if(tea) {
        // 茶葉罐、拉桿茶桶、堆疊紙杯和吸管。避開原本的收銀機及四杯樣品。
        const dark=/熟成|紅茶|珍煮/.test(name), color=dark?0x803821:/奶茶/.test(name)?0xdca876:0x878635;
        const n=Math.floor((cw-.30)/.221);
        box(x,.18,cw-.22,.319,1.863,1.909,oak);
        line(x,.304,cw-.2,1.841);
        set(n,.221,(a,i)=>{
          tin(x+a,.207,1.909,.254,.085,i%3?theme:color,metal);
          tin(x+a,.207,2.163,.025,.089,brass,metal);
          box(x+a,.294,.071,.012,1.971,2.111,accent);
        });
        for(const s of sides) {
          const t=x+s*.24;
          tin(t,.462,1.13,.525,.145,steel,metal);
          tin(t,.462,1.655,.039,.158,ink,metal);
          tin(t,.462,1.428,.142,.147,theme);
          rod(t,.59,1.25,t,.626,1.25,.023,brass,metal);
          box(t,.619,.028,.024,1.25,1.32,s===1?red:ink);
        }
        set(3,.163,(a,i)=>{
          const t=x+cw*.303+a;
          tin(t,.884,1.13,.188+i*.061,.05,i===1?theme:milk,'base',.069);
          for(let j=0;j<4;j++) tin(t,.884,1.28+i*.061+j*.012,.006,.07,accent);
        });
        tin(x-.28,.874,1.13,.153,.078,brass,metal);
        set(5,.022,(a,i)=>rod(x-.28+a,.874,1.271,x-.28+a*1.8,.891,1.39+rand()*.06,.009,i%2?red:milk));
        continue;
      }
      if(cart||mart) {
        line(x,v+.283,rail,1.778);
        set(3,cw*.29,(a,i)=>set(3,.13,(b,j)=>{
          const dumpling=/鍋貼/.test(name), c=dumpling?0xffd394:mart?[leaf,yolk,red][i]:[roast,leaf,milk][j];
          ball(x+a+b,v,1.318,.055,.123,.049,c);
          if(dumpling) set(3,.055,d=>box(x+a+b,v+d,.081,.016,1.354,1.374,oak));
        }));
        if(mart) {
          for(let j=0;j<2;j++) {
            const y=1.9+j*.33;
            if(j) box(x,v,rail,.44,y-.044,y,steel,metal);
            set(14,.137,(a,i)=>bottle(x+a,v+.097,y,[theme,red,leaf,0x3d9ec8,yolk][(i+j)%5],.263,red));
          }
          for(const s of sides) box(x+s*(rail/2-.03),v,.044,.44,1.9,2.59,ink);
          box(x,v,rail,.44,2.59,2.637,steel,metal);
          line(x,v+.19,rail-.12,2.568);
          continue;
        }
        set(4,.13,(a,i)=>bottle(x-cw*.292+a,v+.061,1.9,[roast,red,ink,yolk][i],.224,i%2?red:milk));
        for(let j=0;j<5;j++) tin(x+cw*.287,v,1.9+j*.052,.083,.091,milk,'base',.157);
      }
      // 燒臘檔掛鴨與叉燒，兩側立柱直接坐在檯面。
      if(/燒臘|港味/.test(name)) {
        const span=cw-.2;
        for(const s of sides) tin(x+s*span/2,.855,1.13,.97,.024,steel,metal);
        rod(x-span/2,.855,2.1,x+span/2,.855,2.1,.029,brass,metal);
        set(Math.floor(span/.42),.39,(a,j)=>{
          const t=x+a;
          tin(t,.855,1.955,.145,.009,steel,metal);
          if(j%3===1) {
            for(const s of sides) ball(t+s*.056,.855,1.778,.052,.061,.205,roast);
          } else {
            ball(t,.855,1.811,.123,.092,.179,0xbd5422);
            for(const s of sides) ball(t+s*.084,.861,1.679,.048,.057,.091,roast);
          }
        });
      }
      // 料理樣品沿用原本三盤的中心，餐車的湯鍋和碗盤擺在上層。
      if(wood&&name.includes('吐司')) {
        // 吐司盤後的牛皮紙袋與三色醬瓶。
        set(3,.115,(a,i)=>bottle(x+a,.421,1.13,[red,yolk,roast][i],.193+.031*i,milk));
        for(const s of sides) box(x+s*cw*.29,.433,.218,.102,1.13,1.31,0xcd9e61);
      }
      const soup=/羹|湯|牛肉|酸菜/.test(name), cold=/涼麵/.test(name);
      set(cart?1:3,cw*.28,(a,i)=>{
        const t=x+a, y=cart?1.9:1.28;
        if(wood||/早餐/.test(name)) {
          if(/飯糰/.test(name)) {
            ball(t,v,y+.076,.155,.112,.105,rice);
            box(t,v,.107,.237,y,y+.16,sea);
          } else [oak,rice,leaf,yolk,roast,0xdf9b48].forEach((c,j)=>box(t,v,.31,.228,y+.027*j,y+.027*(j+1),c,'base',.09*i));
        } else if(/便當|盒餐/.test(name)) {
          box(t,v,.401,.28,y,y+.047,milk);
          box(t-.077,v,.201,.254,y+.047,y+.072,rice);
          set(3,.083,(b,j)=>box(t+.104,v+b,.154,.074,y+.047,y+.089,[leaf,yolk,roast][j]));
          set(3,.05,b=>box(t-.077+b,v,.039,.186,y+.072,y+.097,i===2?0xdb8435:roast,'base',-.14));
        } else if(soup||cart) {
          tin(t,v,y,.135,.115,cart?steel:ink,metal,.17);
          tin(t,v,y+.134,.012,.155,cold?0xe6bc79:soup?0xae5423:0xe2a541);
          set(5,.049,(b,j)=>ball(t+b,v+.042*Math.sin(j*3.76),y+.155,.026,.038,.027,j%2?leaf:/牛肉/.test(name)?roast:milk));
          if(/麵/.test(name)) set(6,.026,(b,j)=>rod(t-.096,v+b,y+.164,t+.09,v+b+.012,y+.17,.01,cold?rice:yolk));
          if(/魷魚/.test(name)) set(4,.05,b=>box(t+b,v+.047,.035,.074,y+.15,y+.186,0xeac3b1,'base',.22));
          for(const s of sides) rod(t+s*.01,v-.08,y+.145,t+s*.014+.09,v+.07,y+.319,.009,oak);
        } else {
          ball(t-.084,v,y+.029,.078,.102,.049,rice);
          set(5,.038,(b,j)=>box(t+.055,v+b,.164,.034,y,y+.052+rand()*.024,i===1?leaf:/海南|雞肉/.test(name)?0xefbc7e:roast,'base',.12));
          ball(t+.076,v,y+.078,.044,.045,.031,i===1?red:leaf);
        }
      });
    }
  }

  function paving({L, shops, style, f, row, box, rod, ball, rand}) {
    // u 從街上看由右向左，v 往街道。原有騎樓地磚和縫線最高 0.109 公尺。
    const office = !shops.length, metal = 'metal', iron = 0x424641, rust = 0x884e30;
    const cool = style === 'silver' || style === 'grey';
    const stone = cool ? [148,153,151] : [165,154,136];
    const tint = (rgb, scale) => rgb.map(c => Math.round(c * scale));
    const jitter = (rgb, base) => tint(rgb, base + (rand()-.5)*.105);
    const end = office ? 1.70 : 1.78; // 辦公樓花台前緣在 1.73
    const total = shops.reduce((s, t) => s+t[0], 0);
    const bays = office ? [[1,'lobby']] : shops;

    // 低一層的黑色槽底透過鑄鐵肋條露出，兩端留把手孔，邊框做鏽斑和積泥。
    function drain(x, v, width) {
      const a = width/2, bars = Math.round(width/.061);
      const stain = 0x786651;
      for (let j=0;j<5;j++) {
        const size=.048+rand()*.103;
        box(x+(j-2)*.112,v-.14-size/2,.037+rand()*.041,size,.121,.13,stain,'base',rand()*.22-.11);
      }
      box(x,v,width+.076,.306,.117,.137,0x665e51);
      box(x,v,width+.037,.269,.133,.142,iron,metal);
      box(x,v,width-.015,.213,.138,.146,0x1d211f);
      for (let j=1; j<bars; j++) {
        const t = x-a+j*width/bars;
        box(t,v,.026,.219,.143,.155,rand()<.16 ? 0x715440 : 0x60635b,metal);
      }
      box(x,v,width-.007,.022,.147,.158,0x535750,metal);
      for (const j of [-1,1]) {
        box(x+j*width*.326,v,.116,.052,.153,.161,0x67655a,metal);
        box(x+j*width*.326,v,.084,.029,.16,.165,0x252a26);
      }
      for (const s of [-1,1]) {
        box(x,v+s*.117,width+.03,.025,.141,.159,0x757668,metal);
        box(x+s*(a+.002),v,.021,.206,.14,.156,0x5b554a,metal);
        const p = x+s*(a-.055);
        box(p,v+s*.113,.074,.027,.157,.162,rust);
        box(p,v+s*.113,.024,.024,.16,.169,0x343632,metal);
        box(x+s*width*.22,v-s*.138,.055+rand()*.12,.021,.136,.144,0x544637,'base',s*.08);
      }
    }

    // 固定在原柱前，排水管帶束環、轉折和落水口；電箱用獨立的細管和彎頭接地。
    function post(x, cabinet, cart) {
      const paint = row%3 === 0 ? 0x858e86 : 0xb2ada0;
      const pipe = rand()<.45 ? 0x929b94 : 0xc2bca9;
      const tube = (a,b,y,c,d,z,r,col) => rod(a,b,y,c,d,z,r,col,metal,r,8);
      tube(x,.609,.354,x,.609,2.51,.048,pipe);
      tube(x,.609,2.51,x,.505,2.634,.048,pipe);
      tube(x,.609,.354,x,.736,.24,.048,pipe);
      tube(x,.736,.24,x,.736,.178,.049,pipe);
      for (const y of [.354,2.51]) ball(x,.609,y,.052,.052,.052,pipe,metal);
      for (const y of [.49,1.08,2.33]) {
        box(x,.55,.115,.062,y-.035,y+.035,iron,metal);
        tube(x,.609,y-.025,x,.609,y+.025,.061,y<.5 ? 0x876044 : 0x74776e);
      }
      if (!cart) {
        // 管口下的方形落水孔，不超出柱寬。
        box(x,.739,.148,.18,.121,.132,0x786a55);
        box(x,.739,.131,.154,.129,.137,0x2d302b);
        for (let i=-2;i<=2;i++) box(x+i*.026,.739,.013,.151,.135,.144,iron,metal);
      }
      if (!cabinet) return;
      const m=x+.247, h=1.24+rand()*.21;
      box(x+.113,.566,.329,.066,h+.12,h+.46,iron,metal);
      tube(m,.595,.115,m,.595,h+.02,.021,0x555953);
      tube(m+.057,.595,.115,m+.057,.595,h+.02,.014,0x746d60);
      for (const y of [.32,.97]) box(m+.025,.597,.112,.059,y,y+.029,paint,metal);
      box(m+.029,.595,.141,.102,.118,.184,iron,metal);
      box(m,.653,.317,.166,h,h+.59,0x555950,metal);
      box(m,.737,.291,.026,h+.016,h+.574,paint,metal);
      box(m,.674,.351,.24,h+.584,h+.612,0x696f68,metal);
      box(m,.786,.35,.022,h+.549,h+.588,paint,metal);
      box(m,.755,.191,.021,h+.342,h+.467,0x353c39,metal);
      box(m,.769,.157,.014,h+.36,h+.45,0x526663,'glass');
      box(m-.079,.755,.073,.018,h+.207,h+.286,0xd7ad59);
      box(m+.117,.758,.022,.041,h+.204,h+.304,iron,metal);
      for (let j=0; j<4; j++) box(m,.754,.18,.012,h+.058+j*.03,h+.072+j*.03,iron);
      for (const s of [-1,1]) {
        box(m+s*.118,.751,.015,.008,h+.39-rand()*.12,h+.527,rust);
        box(m+s*.118,.759,.022,.015,h+.52,h+.542,0x76786b,metal);
      }
    }

    // 道路側的檢修蓋，交錯止滑紋、凹把手和四枚鉚釘。
    function hatch(x) {
      box(x,1.214,.598,.315,.118,.134,0x797569);
      box(x,1.214,.56,.29,.132,.14,0x2f3434);
      box(x,1.214,.538,.266,.138,.147,0x565d5a,metal);
      for (const s of [-1,1]) {
        box(x+s*.213,1.214,.038,.112,.145,.152,0x2c302d);
        for (const t of [-1,1])
          box(x+s*.235,1.214+t*.098,.023,.023,.146,.155,0xaaa893,metal);
      }
      for (let i=-2;i<=2;i++) for (let j=-1;j<=1;j++)
        box(x+i*.071,1.214+j*.074,.049,.017,.144,.153,0x74786d,metal,(i+j)%2 ? .71 : -.71);
    }

    // 外緣石板留伸縮縫。大廳導向條在入口改成點狀警示磚，店門只鋪局部警示磚。
    function border(start, width, kind) {
      const n = Math.max(3,Math.round(width/(office ? .43 : .53)));
      const w=width/n, v=(1.393+end)/2, d=end-1.393;
      for (let k=0; k<n; k++) {
        const x=start+(k+.5)*w, delta=Math.abs(x-start-width/2);
        const alert = delta<.52 && ['door','clinic','mart','lobby'].includes(kind);
        const guide = office && !alert;
        const color = alert || guide ? [201,164,84] : stone;
        box(x,v,w-.012,d-.012,.114,.129,jitter(color,1.01));
        if (alert) {
          for (let j=-2;j<=2;j++) for (let r=-1;r<=1;r++)
            box(x+j*w*.174,v+r*d*.26,.047,.051,.127,.14,0xe2bf6c);
        } else if (guide) {
          for (let r=-1;r<=1;r++) box(x,v+r*.082,w-.064,.04,.126,.141,0xd9b765);
        } else {
          box(x,v+d*.34,w-.036,.021,.127,.133,0x827f74);
        }
      }
    }

    let start=0;
    for (let i=0; i<bays.length; i++) {
      const [weight,kind] = bays[i];
      // 便利店旁的 107 巷與紅磚排屋末端的斜巷切過轉角，最後一戶往內收邊。
      const inset = i===bays.length-1 ? (row===11 ? .44 : row===4 ? .28 : 0) : 0;
      const width = office ? L : L*weight/total-inset;
      const x=start+width/2, span=width-.018;
      if (kind==='steps') {
        // 階梯已有三段踏面，沿最上兩段收邊，不蓋過左側花台。
        for (const [v,y] of [[1.32,.53],[1.72,.39]]) {
          const n=Math.round((width-.58)/.46), pitch=(width-.58)/n;
          for (let j=0;j<n;j++)
            box(x+(j+.5-n/2)*pitch,v-.17,pitch-.009,.326,y-.005,y+.012,jitter(stone,.87));
          for (const t of [.043,.092])
            box(x,v-t,width-.61,.023,y+.009,y+.018,0x474941,metal);
        }
        start+=width;
        continue;
      }

      // 依店面比例分磚。深色砂漿承托錯縫磚、窄鑲帶與外側石板。
      const warm = ['meal','wood','cart'].includes(kind);
      const tile = warm ? [167,127,100] : kind==='door' ? [118,123,117] :
        kind==='tea' ? [185,174,149] : office ? [164,164,157] : stone;
      const edge = warm ? 0x734c40 : cool ? 0x566261 : 0x746856;
      box(x,(.04+end)/2,span,end-.04,.103,.116,office ? 0x656867 : 0x60594f);
      const n=Math.max(4,Math.round(span/(office ? .68 : warm ? .308 : .384)));
      const w=span/n;
      for (let r=0; r<3; r++) {
        const stagger = r===1 && (warm || office);
        for (let j=0; j<n+(stagger?1:0); j++) {
          const first=j-(stagger ? .5 : 0);
          const left=Math.max(0,first), last=Math.min(n,first+1);
          const u=x-span/2+(left+last)*w/2;
          box(u,.203+r*.316,(last-left)*w-.009,.307,.112,.124,jitter(tile,.83+r*.065));
        }
      }
      box(x,1.019,span-.01,.052,.113,.128,edge);
      box(x,1.056,span-.01,.013,.114,.127,0xc6baa4);
      const slabs=Math.ceil(span/.71);
      for (let j=0; j<slabs; j++)
        box(x+((j+.5)/slabs-.5)*span,1.228,span/slabs-.011,.311,.111,.126,jitter(stone,.927));
      border(start+.009,span,kind);
      if (office) {
        for (const s of [-1,1]) {
          drain(x+s*2.78,1.228,.91);
          hatch(x+s*L*.306);
        }
        for (let k=1;k<6;k++) box(x, .22+k*.127,4.18,.039,.122,.132,iron,metal);
      } else {
        const cart=kind==='cart', wet=cart || kind==='tea' || warm;
        if (wet || kind==='shutter' || kind==='mart') {
          drain(start+.447,cart ? .852 : 1.228,.734);
        } else {
          box(x,.28,Math.min(width-.42,2.31),.182,.119,.135,edge,metal);
          for (const v of [.227,.282,.337])
            box(x,v,Math.min(width-.47,2.26),.018,.131,.14,0xbab8a9,metal);
        }
        if (f>1 && (i+row)%3!==1 && kind!=='door')
          post(start+.08,(i+row)%3===0,cart);
        if (['plain','salon','shutter','print'].includes(kind)) hatch(x+width*.18);
      }
      start+=width;
    }
  }
}
