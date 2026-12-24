// 超高畫質的車尾鈑件。車頭朝 +X，Y 向上，Z 是車寬；單位都是公尺。
// 用相對變形保留原始座標，讓漆面投影、車損、開門、一般畫質仍然用同一份車身。
import * as THREE from 'three';
import { rimMerge } from './parts.js';
export function sportDepth(geometry) {
  // 5 mm 網格，只取右半部（車身對稱）。用三角形內插，避免大燈轉角浮空。
  const W=228, H=214, data=new Float32Array(W*H*2);
  const p=geometry.attributes.position, I=geometry.index?.array;
  for(let i=0;i<(I?.length ?? p.count);i+=3) {
    const a=I?I[i]:i, b=I?I[i+1]:i+1, c=I?I[i+2]:i+2;
    const x=p.getX(a), dx=p.getX(b)-x, ex=p.getX(c)-x;
    if(Math.abs(x)<1.36) continue;
    const z=p.getZ(a)*200, y=p.getY(a)*200, zb=p.getZ(b)*200, yb=p.getY(b)*200, zc=p.getZ(c)*200, yc=p.getY(c)*200;
    const dz=zb-z, dy=yb-y, ez=zc-z, ey=yc-y, det=dz*ey-ez*dy;
    if (Math.abs(det)<1e-7) continue;
    const z0=Math.max(0,Math.ceil(Math.min(z,zb,zc))),z1=Math.min(W-1,Math.max(z,zb,zc));
    const y0=Math.max(0,Math.ceil(Math.min(y,yb,yc))),y1=Math.min(H-1,Math.max(y,yb,yc));
    for(let j=y0;j<=y1;j++) for(let k=z0;k<=z1;k++) {
      const u=((k-z)*ey-(j-y)*ez)/det, v=((j-y)*dz-(k-z)*dy)/det;
      if(u<-.00001||v<-.00001||u+v>1.00001) continue;
      const idx=(x<0?W*H:0)+j*W+k;
      data[idx]=Math.max(data[idx],Math.abs(x+u*dx+v*ex));
    }
  }
  return (end,z,y)=>{
    const u=Math.abs(z)*200, v=y*200, j=Math.floor(v),k=Math.floor(u);
    const i=(end<0?W*H:0)+j*W+k;
    const a=THREE.MathUtils.lerp(data[i],data[i+1],u-k);
    const b=THREE.MathUtils.lerp(data[i+W],data[i+W+1],u-k);
    return end*THREE.MathUtils.lerp(a,b,v-j);
  };
}

function rearProfile(key) {
  const ramp=(a,b,t)=>{
    const u=Math.min(1,Math.max(0,(t-a)/(b-a)));
    return u*u*(3-2*u);
  };
  const band=(t,a,b,c,d)=>ramp(a,b,t)*ramp(d,c,t);
  const square=t=>t*t;
  // 正值縮進車內，負值往車後凸。每台的縱剖面分開畫，沿著車寬收肩。
  function panel(z,y,shell) {
    switch(key) {
      case 'supra': {
        // 圓弧保桿最鼓處在牌照兩側，上面是跨過兩個燈座的鴨尾。
        const pod=band(z,.11,.195,.694,.81)*band(y,.658,.718,.807,.874);
        const bumper=band(y,.245,.43,.54,.673);
        const rim=band(y,.785,.887,.92,.985);
        const well=shell?ramp(.296,.212,z)*band(y,.385,.451,.625,.662):0;
        return (.115*square(z)-.076)*bumper + .031*pod - .048*rim*ramp(.86,.56,z)
          + .027*band(y,.574,.657,.67,.714)+.155*well;
      }
      case 'gc8': {
        // 上窄下寬的兩截保桿、後掠的角燈，以及行李廂蓋下緣的凹線。
        const well=ramp(.296,.194,z)*band(y,.238,.299,.501,.562);
        const bumper=band(y,.235,.351,.475,.585);
        return bumper*(.156*z*z-.055)+.094*well
          + .022*band(y,.475,.56,.581,.632)
          + .016*band(y,.561,.637,.772,.854)*ramp(.29,.455,z)
          - .027*band(y,.77,.851,.884,.948)*ramp(.767,.38,z);
      }
      case 'gtr': {
        // 行李廂立面後傾，四個圓燈座內縮，保桿在左右輪拱前收圓。
        const light=Math.min(Math.hypot(z-.636,y-.795)-.101,Math.hypot(z-.442,y-.779)-.079);
        // 牌照、倒車燈和後霧燈在同一片平板上。折角留在兩顆燈外側。
        const well=ramp(.458,.342,z)*band(y,.25,.347,.552,.613);
        const bumper=band(y,.23,.381,.52,.657)*(.129*z*z-.058);
        return bumper*(1-well)+(.017-z*z/14)*well
          +.014*band(y,.557,.611,.642,.716)
          +.018*ramp(.059,-.024,light)+.033*band(y,.649,.744,.82,.978)*ramp(.24,.8,z)
          -.034*band(y,.831,.938,.966,1.008)*ramp(.85,.57,z);
      }
      case 'aventador':
        // 六角形散熱口向內斜切，燈眉向外探。中央三出尾管留在原位。
        return .083*band(z,.245,.382,.645,.81)*band(y,.374,.5,.649,.779)
          +.028*band(y,.416,.56,.683,.784)
          -.046*band(y,.713,.793,.818,.953)*ramp(.91,.56,z)
          +.051*band(y,.78,.824,.866,.906)*ramp(.235,.37,z)
          -.046*band(y,.31,.414,.45,.56)*ramp(.23,.48,z);
      case 'chiron':
        // 尾帶下整塊中空，兩邊由後葉子板捲回中央，頂面有一道中央脊。
        return .105*band(y,.24,.376,.48,.558)*ramp(.85,.66,z)
          +.058*z*z*band(y,.44,.6,.77,.945)
          -.048*band(y,.46,.532,.57,.716)
          -.034*band(y,.599,.823,.864,.965)*ramp(.262,0,z);
      case 'jesko':
        // 飛翼下的中央排氣座突出，兩邊散熱孔深陷，尾端向上收尖。
        return band(y,.255,.433,.56,.682)*(.12*ramp(.084,.36,z)*ramp(.823,.673,z)+.018)
          -.049*band(y,.56,.669,.704,.846)*ramp(.945,.59,z)
          +.032*band(y,.676,.73,.778,.845)*ramp(.35,.58,z);
      case 'sp3':
        // 百葉依高度逐片後掠，兩側向內繞。下半部挖出兩條擴散器通道。
        return .109*band(y,.224,.379,.493,.566)*band(z,.084,.28,.546,.747)
          +.112*z*z*band(y,.437,.657,.877,.964)
          -.073*band(y,.676,.884,.904,.978)*ramp(.86,.43,z)
          +.042*band(y,.507,.561,.59,.647);
    }
  }
  const arch={supra:.046,gtr:.037,gc8:.031,aventador:.047,chiron:.043,jesko:.046,sp3:.056}[key];
  const end={supra:2.115,gtr:2.2,gc8:1.913,aventador:2.11,chiron:2.12,jesko:2.072,sp3:2.09}[key];
  return (x,y,z,shell,out)=>{
    const w=Math.abs(z), u=-x;
    // 只加寬後輪上方的肩線，輪胎、車底和車門前緣不動。
    const swell=arch*band(u,.81,1.37,1.66,end+.09)*band(y,.39,.684,.764,1.022)*ramp(.65,.872,w);
    // 左側尾管保留圓形出口，不能隨保桿的下緣往上捲。
    const pipe=!shell && ((key==='gc8' && z<-.34 && z>-.46 && y<.315) ||
      (key==='gtr' && z<-.345 && z>-.529 && y<.28) ||
      (key==='supra' && z<-.49 && z>-.65 && y<.34));
    const depth=pipe?0:ramp(end-.36,end,u)*panel(w,y,shell);
    return out.set(depth,0,Math.sign(z)*swell);
  };
}

// 依局部變形的反轉置矩陣修正法線，保留原廠倒角與硬邊，斜看也有連續的高光。
function rearTarget(g,offset,shell) {
  const {position:p,normal:n}=g.attributes;
  const pos=new Float32Array(3*p.count), nor=new Float32Array(3*p.count);
  const v=new THREE.Vector3(), a=v.clone(), b=v.clone(), c=v.clone(), normal=v.clone();
  const J=new THREE.Matrix3(), h=.001;
  let moved=false;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    if(x>-.81 || y>1.023 || y<.22) continue;
    offset(x,y,z,shell,v);
    if(v.lengthSq()<1e-14) continue;
    moved=true;
    v.toArray(pos,3*i);
    offset(x+h,y,z,shell,a).sub(v).multiplyScalar(1/h);
    offset(x,y+h,z,shell,b).sub(v).multiplyScalar(1/h);
    offset(x,y,z+h,shell,c).sub(v).multiplyScalar(1/h);
    J.set(1+a.x,b.x,c.x,0,1,0,a.z,b.z,1+c.z).invert().transpose();
    normal.fromBufferAttribute(n,i);
    a.copy(normal).applyMatrix3(J).normalize().sub(normal).toArray(nor,3*i);
  }
  if(!moved) return false;
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[new THREE.BufferAttribute(pos,3)];
  g.morphAttributes.normal=[new THREE.BufferAttribute(nor,3)];
  return true;
}

export function sculptRear(car,key) {
  const {body}=car, offset=rearProfile(key), shell=body.getObjectByName('paint').geometry;
  const root=body.getObjectByName((key==='aventador'?'av12':key)+'-ultra');
  const targets=new Map(), changed=[];
  const skip=new Set([...Object.values(car.wings),car.cabin]);
  function visit(o) {
    if(skip.has(o) || o.name==='interior' || o.name==='door-rig' || o.userData.seated) return;
    if(o.isMesh && !o.isInstancedMesh && o.geometry.attributes.normal) {
      const g=o.geometry;
      // 只處理車身座標系的模型。輪子、鉸鏈及獨立的排氣管有自己的軸心。
      const local=o.position.lengthSq()===0 && o.quaternion.w===1 && o.scale.x===1 && o.scale.y===1 && o.scale.z===1;
      if(local) {
        if(!targets.has(g)) {
          if(!g.boundingBox) g.computeBoundingBox();
          targets.set(g,g.boundingBox.min.x<-.81 && g.boundingBox.max.y>.22 && !g.morphAttributes.position && rearTarget(g,offset,g===shell));
        }
        if(targets.get(g)) {
          o.updateMorphTargets();
          o.morphTargetInfluences[0]=1;
          changed.push(o);
        }
      }
    }
    for(const child of o.children) visit(child);
  }
  visit(body);
  rearTrim(car,key,root,offset,shell);
  return ()=>{
    for(const [g,active] of targets) if(active) {
      // 釋放顯示卡上的變形貼圖，下次繪製使用原始頂點。
      g.dispose();
      delete g.morphAttributes.position;
      delete g.morphAttributes.normal;
      g.morphTargetsRelative=false;
    }
    for(const o of changed) {
      o.morphTargetInfluences=undefined;
      o.morphTargetDictionary=undefined;
    }
  };
}

// 先算出變形後的剖面，再把包邊、導風口內壁與燈罩放在同一片曲面上。
function rearTrim(car,key,root,offset,shell) {
  const pos=shell.attributes.position.clone(), d=shell.morphAttributes.position[0];
  for(let i=0;i<pos.array.length;i++) pos.array[i]+=d.array[i];
  const profile=sportDepth({attributes:{position:pos},index:shell.index});
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const skin=(z,y,h=0)=>V(profile(-1,Math.max(.005,Math.abs(z)),y)-h,y,z);
  const trim=[],satin=[],clear=[],body=[],chrome=[],red=[];
  function grid(list,fn,n=48,m=3) {
    const g=new THREE.PlaneGeometry(1,1,n,m), p=g.attributes.position;
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++) {
      const v=fn(i/n,j/m);
      p.setXYZ(j*(n+1)+i,v.x,v.y,v.z);
    }
    g.computeVertexNormals();
    list.push(g);
  }
  const line=(list,fn,r=.004,n=64)=>{
    const path=new THREE.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>fn(i/n)));
    list.push(new THREE.TubeGeometry(path,n,r,6));
  };
  const curve=(points,closed=true)=>new THREE.CatmullRomCurve3(points.map(([z,y])=>V(z,y,0)),closed);
  // 車牌下沉；外沿接鈑金，四面都能從側邊看到槽壁。
  const plates={
    supra:[-2.216,.536,.206,.086,.057,.027],
    gc8:[-2.087,.395,.194,.095,.081,.048],
    aventador:[-2.308,.611,.255,.082,.075,.049],
    chiron:[-2.173,.406,.26,.077,.044,.032],
    jesko:[-2.237,.49,.178,.055,.03,.016]
  };
  if(plates[key]) {
    const [x,y,w,h,dw,dh]=plates[key];
    const tag=root.children.find(o=>o.isMesh && o.material.map && o.position.x<-1.8);
    if(tag) {
      tag.position.x=x-.007;
      trim.push(new THREE.BoxGeometry(.041,h*2,w*2).translate(x+.02,y,0));
      for(const s of [-1,1]) {
        chrome.push(new THREE.BoxGeometry(.011,.007,.026).translate(x-.006,y+h-.008,s*w*.59));
      }
    }
    if(key==='supra' || key==='gc8' || key==='aventador') {
      const frame=(t,v)=>{
        const a=2*Math.PI*t,c=Math.cos(a),s=Math.sin(a);
        const norm=(c**10+s**10)**(-.1);
        const z=(w+v*dw)*c*norm,Y=y+(h+v*dh)*s*norm;
        const p=skin(z,Y,.004);
        p.x=Math.min(p.x,THREE.MathUtils.lerp(x,p.x,v));
        return p;
      };
      grid(satin,frame,96,9);
      line(trim,t=>frame(t,0),.006,96);
      line(body,t=>frame(t,1),.005,96);
    }
  }
  if(key==='gtr') {
    // 橢圓鈦尾管的實體筒身一直伸回消音器。
    chrome.push(new THREE.CylinderGeometry(.047,.047,.169,40,1,true).rotateZ(Math.PI/2)
      .scale(1,.92,1.6).translate(-2.249,.215,-.437));
    trim.push(new THREE.CircleGeometry(.047,40).rotateY(-Math.PI/2)
      .scale(1,.92,1.6).translate(-2.308,.215,-.437));
  }
  for(const side of [-1,1]) {
    const face=(z,y,h)=>skin(side*z,y,h);
    if(key==='supra'||key==='gc8'||key==='gtr') {
      const [w,Y,b,lip]=key==='supra'?[.827,.663,.327,.868]:
        key==='gc8'?[.756,.578,.281,.843]:[.826,.64,.313,.933];
      // 連續的膠條及其下方翻邊，外側往前繞，與保桿同弧度。
      const seam=(t,v)=>face(w*t,Y+.009*t*t-.014*v,.003+.009*v);
      line(trim,t=>seam(t,0),.004);
      grid(body,seam,64,3);
      grid(body,(t,v)=>face((w-.053)*t,b+.015*t*t-.031*v,.004+.013*Math.sin(v*Math.PI)),56,4);
      // 行李廂蓋下緣的折線和把手。
      const width=key==='gtr'?.297:key==='gc8'?.391:.162;
      line(trim,t=>face(width*t,Y+.042+.004*t*t,.004),.0035);
      grid(satin,(t,v)=>face(.096*t,Y+.062+.01*v,.007+.015*v),16,2);
      // 靠近尾翼根部的鈑件上折，在視線高度形成一條清楚的邊。
      grid(body,(t,v)=>face((w-.19)*t,lip-.012*t*t+.025*v,.002+.016*Math.sin(v*Math.PI)*(1-t*t)),48,6);
    }
    if(key==='gtr') {
      for(const [z,y,r] of [[.636,.795,.101],[.442,.779,.079]]) {
        // 黑色燈筒、內縮的鋁環和一片向外拱的透明圓罩。
        const ring=(t,f,h)=>{
          const a=2*Math.PI*t,u=z+r*f*Math.cos(a),Y=y+r*f*Math.sin(a);
          const x=-2.27+u*u/14;
          return offset(x,Y,side*u,false,V()).add(V(x-h,Y,side*u));
        };
        grid(trim,(t,v)=>ring(t,1.001+.103*v,.013+.008*Math.sin(Math.PI*v)),64,6);
        line(satin,t=>ring(t,1.015,.021),.003);
        grid(clear,(t,v)=>ring(t,v,.014+.018*(1-v*v)),64,9);
      }
    } else if(key==='gc8') {
      const lamp=car.body.getObjectByName('bk:body:tail').geometry;
      const rear=sportDepth(lamp);
      const pane=(t,v)=>{
        const z=.439+.288*t,y=.654+v*.128, x=rear(-1,z,y);
        return offset(x,y,side*z,false,V()).add(V(x-.008-.011*Math.sin(Math.PI*v),y,side*z));
      };
      grid(clear,pane,40,9);
      line(chrome,t=>pane(t,.367),.0024);
    } else if(key==='aventador') {
      // 六邊形後進風口。外框、內斜面與裡層蜂巢網分成三個深度。
      const rim=curve([[.328,.519],[.407,.456],[.425,.45],[.643,.466],[.663,.477],[.726,.535],
        [.741,.664],[.735,.685],[.664,.73],[.644,.733],[.351,.722],[.333,.704],[.322,.548]]);
      const funnel=(t,v)=>{
        const q=rim.getPoint(t);
        const z=.53+(q.x-.53)*(1-.14*v),y=.596+(q.y-.596)*(1-.18*v);
        return face(z,y,.018+.05*(1-v));
      };
      grid(trim,funnel,72,6);
      line(satin,t=>funnel(t,0),.006);
      line(body,t=>funnel(t,1),.005);
      // 尾燈上方的刀鋒沿著引擎蓋末端向車側收尖。
      grid(body,(t,v)=>face(.286+.547*t,.883+.019*v-.014*t,.012+.029*(1-v)*(1-t*t)),54,4);
      // 燈具從新曲面向外依序是三個燈腔、Y 形燈芯及煙色燈罩。
      grid(trim,(t,v)=>face(.319+.525*t,.794+.006*t+.092*v,.012),72,14);
      for(const z of [.426,.593,.76]) {
        for(const sign of [-1,1]) line(red,t=>face(z-.071*t,.842+sign*.029*t,.034),.007,14);
        line(red,t=>face(z+.074*t,.842,.034),.007,14);
      }
      for(const z of [.51,.677]) line(satin,t=>face(z+.014*t,.804+.077*t,.022),.003,12);
      line(chrome,t=>face(.333+.497*t,.887,.025),.0025);
      grid(clear,(t,v)=>face(.322+.519*t,.801+.081*v,.046+.012*Math.sin(Math.PI*v)),72,12);
    } else if(key==='chiron'||key==='jesko') {
      // 中央深色排熱槽。側壁向內收，直柵的深度沿左右車角漸退。
      const c16=key==='chiron', za=c16?.293:.227, zb=c16?.724:.673;
      const slot=(u,v,h)=>{
        const z=za+(zb-za)*u;
        return face(z,(c16?.339:.417)+v*(c16?.143:.208)+u*u*.02,h);
      };
      grid(trim,(u,v)=>slot(u,v,.009),42,10);
      for(let i=0;i<14;i++) {
        const f=(i+.5)/14;
        grid(satin,(t,v)=>slot(f+.009*v,t,.013+.03*v),10,1);
      }
      for(const edge of [0,1]) {
        grid(trim,(t,v)=>slot(t,edge,.01+.067*v),36,3);
        grid(trim,(t,v)=>slot(edge,t,.01+.067*v),16,3);
        line(satin,t=>slot(t,edge,.077),.004);
      }
      if(c16) {
        grid(body,(t,v)=>face(.75*t,.738+.071*v-.04*t*t,.004+.028*Math.sin(v*Math.PI)*(1-t)),52,7);
        line(trim,t=>face(.733*t,.739-.04*t*t,.006),.003);
      } else {
        grid(clear,(t,v)=>face(.509+.391*t,.707+.068*t**1.4+.044*v,.031+.013*Math.sin(Math.PI*v)),56,6);
      }
    } else if(key==='sp3') {
      // 百葉下方左右兩條弧形通道，縱肋由外向內收斂。
      for(let j=0;j<4;j++) {
        const z=.15+.146*j;
        grid(trim,(t,v)=>face(z*(.91+.09*t),.314+.212*t,.009+v*.099*t),22,4);
      }
      grid(satin,(t,v)=>face(.686*t,.526-.019*t*t-.025*v,.029*(1-v)+.006),48,4);
    }
  }
  // 零件依材質合批。漆色共用同一個 Color，換漆和降畫質時由原本的車款模組一起處理。
  for(const [parts,color,metalness,roughness] of [[trim,0x090c10,.24,.56],[satin,0x39414c,.58,.34],
    [red,0x9c0613,.12,.23],[body,0xffffff,.34,.21],[chrome,0xadb4bd,.87,.19],[clear,0x725e65,.27,.09]]) {
    if(!parts.length) continue;
    const mat=new THREE.MeshStandardMaterial({color,metalness,roughness,side:THREE.DoubleSide,envMap:car.paint.envMap});
    if(parts===body) mat.color=car.paint.color;
    if(parts===red) mat.emissive.setRGB(1.28,.001,.006);
    if(parts===clear) Object.assign(mat,{transparent:true,opacity:.18,depthWrite:false,forceSinglePass:true});
    const mesh=new THREE.Mesh(rimMerge(parts),mat);
    mesh.name='rear-trim';
    if(parts===clear) mesh.renderOrder=3;
    root.add(mesh);
  }
}
