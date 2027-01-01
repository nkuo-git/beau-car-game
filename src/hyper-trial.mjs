// node src/compact-trial-bake.mjs <原檔資料夾> chiron（或 jesko、sp3）
// 以四輪中心為基準轉成遊戲公尺。只取外殼、燈具和動力室，替換原車輪、內裝與標誌。
import {Matrix4} from 'three';

export const hypercars={
  chiron:{
    file:'Chiron-Sport',hash:'149dea6a1ce0663bff03a04c752ca07c9d5a4f20737925641e6bd4f09681df05',
    fit:new Matrix4().makeScale(.99,.963,.975).setPosition(.027,-.009,0),
    parts:{0:'dark',1:'housing',7:'paint',12:'carbon',13:'chrome',14:'glass',16:'lens',
      17:'grille',27:'reflector',28:'smoke',29:'redTail',34:'metal'},
    slot(i,{x,y,z},name,panel) {
      if(panel) return 'paint';
      if(i===14 && x>1.74) return 'projector';
      if(i===13 && Math.abs(z)>1) return z<0?'mirrorL':'mirrorR';
      if(i===13 && x<-1.78) return 'redTail';
      if(i===1 && x<-2 && y<.34) return 'pipe';
      if(i===17 && x>1.5 && y>.53) return 'housing';
      return name;
    }
  },
  jesko:{
    file:'Jesko-Absolut',hash:'a926ca564f6812bc30519821dc4c1214d4d94800044ab67085ace4ea46b4bfd2',
    fit:new Matrix4().set(0,0,1.017,-.005, 0,1.015,0,0, -1,0,0,0, 0,0,0,1),
    parts:{0:'grille',1:'grille',2:'grille',3:'grille',5:'dark',6:'carbon',7:'housing',8:'engine',
      9:'grille',10:'grille',11:'grille',14:'reflector',15:'glass',18:'metal',31:'paint'},
    slot(i,{x,y,z},name) {
      if(i===14 && x<0) return 'redTail';
      if(i===15 && (x>1.49||x<-1.8)) return 'lens';
      if(i===15 && Math.abs(z)>.98) return z<0?'mirrorL':'mirrorR';
      if(i===8 && x<-2 && y<.58) return 'pipe';
      return name;
    }
  },
  sp3:{
    file:'Daytona-SP3',hash:'873863ff1ef2c03a2774d2377db77c2efa74f6db854725cc7ce7d667f5a4ffb2',
    fit:new Matrix4().set(0,0,.38268,2.355, 0,.381,0,-.006, -.383,0,0,1.19, 0,0,0,1),
    parts:{10:'dark',11:'dark',16:'housing',19:'housing',21:'housing',22:'housing',23:'housing',
      24:'carbon',25:'carbon',26:'chrome',27:'chrome',30:'paint',31:'paint',32:'paint',33:'paint',34:'paint',
      35:'daylight',36:'glass',44:'mirrorR',45:'mirrorL',46:'carbon',55:'trim',56:'trim',62:'trim',81:'carbon',86:'carbon',99:'metal',
      100:'engine',101:'lens',102:'grille',103:'grille',105:'redTail',106:'redTail',107:'engine',109:'redTail'},
    slot(i,{x,y,z},name) {
      if(i===35) return x<-1.4?'redTail':x>1.45?'reflector':'housing';
      if(i===45 && Math.abs(z)<.8) return;
      if((i===26||i===27) && x<-2.1) return 'pipe';
      return name;
    }
  }
};
