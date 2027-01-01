// 依前後軸中心對齊遊戲輪組，保留原模型分件的燈具、玻璃及進氣道。
// 來源、授權及改作說明見 docs/try/<車名>-credits.txt。
import {Matrix4} from 'three';

export const exotics={
  laferrari:{
    file:'laferrari',hash:'274ebd00218c5bce5bc5aeedbfba0306df99539a9a3b63d75bc0d0545c8816ea',
    fit:new Matrix4().makeScale(1.008,1,1.01).setPosition(.022,-.006,0),
    parts:{0:'dark',1:'carbon',2:'paint',3:'metal',4:'smoke',7:'redTail',8:'dark',9:'chrome',
      10:'chrome',11:'carbon',12:'dark',13:'lens',14:'redTail',15:'carbon',16:'trim',17:'housing',
      18:'chrome',19:'pipe',20:'pipe',22:'glass',23:'glass',24:'reflector',25:'redTail',26:'stop',
      27:'redTail',28:'grille',29:'grille',30:'trim',31:'dark',32:'dark',33:'housing',34:'projector',
      35:'housing',36:'daylight',37:'dark',42:'mirrorR'},
    slot(i,{z},name){return i===42 && z<0 ? 'mirrorL' : name;}
  },
  huayra:{
    file:'huayra',hash:'bf5414a176eb9c7e11a7f8b8921a1db99b633cddadc08c597ee806c8ea1ca985',dense:true,
    fit:new Matrix4().makeScale(1.025,1.025,1.02).setPosition(-.016,0,0),
    parts:{1:'metal',2:'dark',3:'engine',4:'paint',5:'pipe',17:'glass',18:'carbon',19:'glass',
      22:'daylight',23:'lens',24:'chrome',25:'projector',43:'mirrorR',44:'redTail',45:'engine'},
    slot(i,{x,y,z},name){
      if(i===43 && z<0) return 'mirrorL';
      if(x< -1.59 && y>.866) return i===4 ? 'wing' : 'wingEnd';
      return name;
    }
  },
  p918:{
    // 量產版的排氣口在引擎蓋上，前輪心在原檔 +Z。
    file:'p918b',hash:'97465e5200dd5042fcae3f12f8dc88b39395a5196bcb2166b1ba304e89e4276f',
    fit:new Matrix4().set(0,0,.999,.038, 0,1,0,-.003, -1,0,0,0, 0,0,0,1),
    parts:{9:'paint',13:'chrome',15:'metal',18:'trim',20:'dark',22:'dark',25:'glass',
      30:'pipe',31:'carbon',32:'trim',34:'housing',35:'lens',38:'grille',39:'mirrorR',51:'redTail',52:'housing'},
    slot(i,{x,y,z},name){
      if(i===39) return y>.98?'chrome':z<0?'mirrorL':'mirrorR';
      if(i===25 && x>1.5) return 'lens';
      if(i===13 && x>1.62 && y>.49) return 'reflector';
      return name;
    }
  },
  senna:{
    file:'senna',hash:'4f95aa8fb3f90ee412ae52e2f31fac700929cb3572f0d0e02b5ce82949432006',dense:true,
    fit:new Matrix4().makeScale(1.008,.978,1).setPosition(-.243,-.003,0),
    parts:{0:'carbon',1:'lens',2:'metal',3:'lens',4:'paint',5:'paint',6:'dark',7:'glass',
      8:'projector',9:'trim',10:'daylight',11:'redTail',18:'carbon',19:'engine'},
    slot(i,{x,y,z},name){
      if(i===3 && Math.abs(z)>1) return z<0?'mirrorL':'mirrorR';
      if(i===18 || x< -1.685 && (y>.81 || i===0 && Math.abs(Math.abs(z)-.42)<.042 && y>.55)) return name==='paint'?'wing':'wingEnd';
      return name;
    }
  }
};
