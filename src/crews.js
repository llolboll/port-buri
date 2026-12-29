// Only appearance. Team colours and game roles are independent.
export const PIRATES=[
 {name:'Риф',title:'Красная Борода',tint:'#ff8669',hue:0xe7463c,skin:0xf7a260,hair:0xa73421},
 {name:'Искра',title:'Гроза контрабандистов',tint:'#55e4d3',hue:0x00b69f,skin:0xd98657,hair:0xc52c19},
 {name:'Клык',title:'Охотник на акул',tint:'#79c6ff',hue:0x3f8fce,skin:0x8e462e,hair:0x211c29},
 {name:'Веспа',title:'Королева приливов',tint:'#df9fff',hue:0x8d42b9,skin:0xa96346,hair:0xf0dcff},
 {name:'Брасс',title:'Мастер пороха',tint:'#ffbb4e',hue:0xe58a19,skin:0xffbc83,hair:0x5c291f},
 {name:'Морок',title:'Призрак глубин',tint:'#80ffbc',hue:0x089682,skin:0xb0fcca,hair:0x23575d}
]
export const SAILS=[
 {name:'Роза ветров',hue:0xfff1cf,flag:0xfff1cf},
 {name:'Чёрная метка',hue:0x232339,flag:0x232339},
 {name:'Контрабандист',hue:0xffefd2,flag:0xea5d38},
 {name:'Лунный прилив',hue:0x244373,flag:0x51e9db}
]
export const skinId=(id,seat=0)=>Number.isInteger(id)&&PIRATES[id]?id:[0,1,4][seat]??0
export const sailId=id=>Number.isInteger(id)&&SAILS[id]?id:0
export const outfit=(skin,sail,seat=0)=>({skin:skinId(skin,seat),sail:sailId(sail)})
export function readProfile(){
 let crew
 try{crew=JSON.parse(localStorage.getItem('buri.crew'))}catch{}
 return {...outfit(crew?.skin,crew?.sail),nick:cleanName(crew?.nick)}
}
export function keepProfile(profile){
 try{localStorage.setItem('buri.crew',JSON.stringify(profile))}catch{}
}
export const cleanName=str=>typeof str==='string'?str.replace(/[^\p{L}\p{N} _.-]/gu,'').replace(/\s+/g,' ').trim().slice(0,16):''
export function face(look,extra=''){
 const i=skinId(look.skin,look.id)
 return '<span class="bust portrait'+i+' '+extra+'" aria-hidden="true" style="--hue:'+PIRATES[i].tint+'"></span>'
}
