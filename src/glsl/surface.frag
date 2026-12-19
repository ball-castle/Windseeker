varying vec3 wPos;
varying vec3 wNormal;
varying vec3 pigment;
varying vec2 texCoord;
varying float kind;
uniform float avatarFade;
uniform sampler2D paintings;
uniform sampler2D reliefs;
uniform vec4 roomOrigin;
uniform vec4 roomSpan;
uniform vec2 roomRotation;
uniform vec2 roomTile;
uniform sampler2D roomShadow;
uniform sampler2D shelter;
uniform sampler2D graniteField;

vec3 roomLocal(vec3 pos){
  vec3 p=pos-roomOrigin.xyz;
  p.xz=mat2(roomRotation.x,roomRotation.y,-roomRotation.y,roomRotation.x)*p.xz;
  return p;
}
float roomMask(vec3 p){
  vec3 dist=vec3(abs(p.x),p.y,abs(p.z))-roomSpan.xyz;
  float m=max(max(dist.x,dist.z),max(-p.y-.18,dist.y));
  return roomOrigin.w*(1.-smoothstep(-.13,.42,m));
}
vec3 bouncedLight(vec3 P,vec3 N,vec3 base,vec3 lit,float shine){
  vec3 p=roomLocal(P);
  float amount=roomMask(p);
  if(amount<.003)return lit;
  vec3 ext=roomSpan.xyz;
  vec2 border=ext.xz-abs(p.xz);
  float edge=min(border.x,border.y);
  vec3 lampDelta=vec3(sign(p.x)*(border.x-.96),1.47-p.y,sign(p.z)*(border.y-1.28));
  lampDelta.xz=mat2(roomRotation.x,-roomRotation.y,roomRotation.y,roomRotation.x)*lampDelta.xz;
  vec3 R=reflect(normalize(P-cameraPosition),N);
  vec3 lumDir=normalize(lampDelta);
  float lamp=(.32+sat(dot(N,lumDir)))/(1.+.46*dot(lampDelta,lampDelta));
  float glint=pow(sat(dot(R,lumDir)),31.)/(1.+.18*dot(lampDelta,lampDelta));
  float sill=1.-smoothstep(.12,2.35,edge);
  float floorLight=sat((2.-p.y)*.65)*sat(N.y*1.3);
  float door=(1.-smoothstep(roomSpan.w-.25,roomSpan.w+.88,abs(p.x-.19*(ext.z-p.z))))*(1.-smoothstep(.6,6.5,ext.z-p.z));
  // Project the pattern of the paper lattice across the timber floor.
  float height=ext.z-p.z;
  vec2 v=vec2(p.x-height*.24,height)*vec2(3.39,2.21);
  vec2 lines=smoothstep(vec2(.02),vec2(.19),abs(fract(v+.5)-.5));
  float patches=lines.x*lines.y*smoothstep(.72,1.84,height)*(1.-smoothstep(3.7,5.5,height))*
    (1.-smoothstep(.0,.59,abs(p.x)-ext.x+.4))*smoothstep(roomSpan.w,roomSpan.w+.62,abs(p.x));
  float day=1.-night*.88;
  vec3 lampColor=vec3(1.,.532,.197);
  vec3 warm=lampColor*(.105+.084*day+1.76*lamp+.154*sill);
  vec3 source=vec3(1.44,1.048,.674)*(patches*1.45+.755*door)*floorLight*day;
  vec3 light=base*(warm+source)+.014*warm+lampColor*shine*(glint*2.46+.014+.018*sill);
  float corner=smoothstep(.0,.79,edge)*smoothstep(.0,.88,min(p.y,ext.y-p.y));
  float ao=.71+.29*corner;
  if(p.y<.57){
    vec2 q=.5+.47*p.xz/ext.xz;
    float shadow=texture2D(roomShadow,(roomTile+clamp(q,.002,.998))*.125).r;
    float baseboard=.59+.41*smoothstep(.192,.94,edge);
    ao=mix(shadow*baseboard,ao,smoothstep(.043,.539,p.y));
  }
  vec3 room=(lit*(.488+.445*door)+light)*ao;
  return mix(lit,room,amount);
}

// Surface-gradient bump mapping uses screen derivatives, so stone, wood and
// curved roof sections need no separate tangent stream.
vec3 relief(vec3 P,vec3 N,float h,float gain){
  vec3 a=dFdx(P),b=dFdy(P);
  vec3 r=cross(b,N),s=cross(N,a);
  float det=dot(a,r);
  vec3 grad=r*dFdx(h)+s*dFdy(h);
  return normalize(N-grad*sign(det)*gain/max(.0000002,abs(det)));
}

vec4 triTexture(vec3 p,vec3 n) {
  vec3 w=n*n; w*=w;
  w/=max(.001,w.x+w.y+w.z);
  return texture2D(fields,p.zy)*w.x + texture2D(fields,p.xz)*w.y + texture2D(fields,p.xy)*w.z;
}
vec4 stoneJoint(vec3 p,vec3 n) {
  vec3 w=n*n;w*=w;w*=w;
  w/=max(.0001,w.x+w.y+w.z);
  return texture2D(graniteField,p.zy)*w.x+texture2D(graniteField,p.xz)*w.y+texture2D(graniteField,p.xy)*w.z;
}

void main(){
  #ifdef AVATAR
    float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    if(threshold>avatarFade)discard;
  #endif
  if(mirror>.5 && wPos.y<waterLevel-.08)discard;
  vec3 eye=cameraPosition-wPos;
  float d=length(eye);
  vec3 V=eye/max(.001,d);
  vec3 N=normalize(wNormal);
  vec3 col=pigment;
  int mat=int(kind+.5);
  if(mat==20)col*=texture2D(paintings,texCoord).rgb;
  if(mat==19){
    float t=texCoord.x,v=abs(texCoord.y);
    float edge=smoothstep(.79,1.,v);
    float vein=pow(abs(cos(21.*v+t*4.)),27.)*.075;
    vec3 petal=mix(vec3(.018,.273,.377),vec3(.38,1.24,1.36),smoothstep(.14,1.,t));
    petal=mix(petal,vec3(1.43,.896,.53),.76*smoothstep(.87,1.,t)+.29*edge);
    petal*=.59+.37*sat(N.y)+.42*sq(1.-abs(dot(N,V)));
    petal+=vec3(.07,.31,.32)*(edge+vein);
    gl_FragColor=vec4(aerial(petal,wPos),1.);
    return;
  }
  if(mat==16){
    float r=texture2D(fields,wPos.xz*.0024).r;
    float stripe=texture2D(fields,wPos.xz*.015+vec2(wPos.y*.0007,wPos.y*.00093)).r;
    float snow=smoothstep(277.,457.,wPos.y+93.*(r-.47)+stripe*47.);
    snow*=smoothstep(.21,.78,N.y+stripe*.21);
    float sun=sat(dot(N,sunDir));
    vec3 mountain=mix(vec3(.104,.166,.217),vec3(.381,.443,.514),r*.63+stripe*.37);
    mountain=mix(mountain*pigment*2.6,vec3(.764,.839,.918),snow);
    vec3 sky=mix(vec3(.475,.653,.827),vec3(.435,.304,.45),dusk)*(1.-night*.86);
    mountain*=sky*.55+sunColor*(.22+sun*1.49);
    float fog=1.-exp(-d*(.00135+.00097*(1.-smoothstep(56.,398.,wPos.y))));
    gl_FragColor=vec4(mix(mountain,airLight(-V),fog),1.);
    return;
  }
  float basin=basinLight(wPos);
  vec3 L=keyDirection(basin);
  vec3 radiance=keyColor(basin);
  if(mirror>.5){
    float diffuse=sat(dot(N,L));
    vec3 skylight=mix(vec3(.28,.27,.23),vec3(.49,.59,.73),.5+.5*N.y)*(1.-.75*night);
    vec3 value=col*(skylight+radiance*1.59*diffuse);
    if(mat==2)value*=mix(vec3(.14,.15,.166),vec3(.128,.216,.051),smoothstep(.52,.8,N.y));
    if(mat==9||mat==21)value=col*2.6;
    gl_FragColor=vec4(aerial(value,wPos),1.);
    return;
  }
  float trans=0.,shine=0.,metal=0.,gloss=20.,unlit=0.;
  vec3 specColor=vec3(1.);
  float occ=1.;
  float detail=1.-smoothstep(30.,155.,d);
  if(mat==1||mat==2) {
    vec3 pt=wPos*vec3(.039,.017,.039);
    vec4 stone=triTexture(pt,N);
    vec4 rock=triTexture(pt*vec3(4.1,4.9,4.1),N);
    float crack=smoothstep(.035,.153,stone.b+.1*rock.g);
    float streak=stone.r*.68+rock.r*.32;
    vec3 granite=mix(vec3(.062,.074,.089),vec3(.31,.303,.255),smoothstep(.18,.8,streak));
    granite*=.58+.43*crack+.78*(rock.g-.5);
    vec3 fold=vec3(stone.r-.5,stone.b-.24,stone.g-.5)+.309*(rock.rgb-vec3(.5,.5,.29));
    vec3 ridge=wPos*vec3(.0181,.0058,.0181)+fold*.045;
    ridge.xz+=vec2(.15,-.28)*ridge.y;
    vec4 plates=stoneJoint(ridge,N);
    vec4 faults=stoneJoint(wPos*vec3(.0131,.0371,.0131)+fold*.122-ridge.zxy*.13,N);
    float vertical=1.-smoothstep(.46,.854,N.y);
    float cut=smoothstep(.012,.193,plates.r+.039*(rock.r-.5));
    float crust=smoothstep(.016,.155,faults.r);
    float belt=smoothstep(.161,.732,stone.r+.22*rock.g);
    float seam=mix(.47,1.,cut)*mix(1.,.54+.46*crust,belt);
    float ledge=(.32*plates.g+.61*plates.r+.15*cut)+(.32*faults.r+.38*faults.g)*belt;
    float stria=sin(wPos.y*3.14+stone.r*24.+rock.g*6.+wPos.z*.593);
    granite*=.768+.29*plates.g+.291*faults.g+.249*(plates.r-.5)+.137*stria*stone.b;
    granite=mix(granite,granite*vec3(.735,.826,.892),smoothstep(.326,.81,plates.g)*vertical);
    granite*=seam;
    vec3 mineralNormal=relief(wPos,N,ledge+.028*stria,.315*vertical);
    vec2 grainMap=texture2D(fields,vec2(wPos.x+wPos.z*.673,wPos.y)*.796+.083*rock.g).ga;
    granite*=.61+.492*grainMap.x+.291*grainMap.y;
    float moisture=(1.-smoothstep(18.,102.,wPos.y))*smoothstep(86.,162.,wPos.x)*smoothstep(-6.,54.,wPos.z);
    float moss=smoothstep(.34,.8,N.y+stone.r*.26+rock.r*.24-.3);
    if(mat==2) {
      float slope=smoothstep(.47,.77,N.y+.23*(rock.r-.5));
      vec3 grass=mix(vec3(.052,.12,.049),vec3(.28,.33,.107),smoothstep(.15,.81,stone.r));
      float shore=1.-smoothstep(4.4,7.8,wPos.y+rock.r*1.2);
      grass=mix(grass,vec3(.46,.38,.24),shore);
      grass=mix(grass,vec3(.29,.217,.134),smoothstep(.31,.9,texCoord.x+(rock.r-.5)*.52));
      float fleck=texture2D(fields,wPos.xz*.325).g;
      grass*=.414+rock.g*.712+fleck*.501;
      grass=mix(grass,grass*vec3(.541,.69,.564),smoothstep(.57,.815,rock.r+stone.b*.433));
      col=mix(granite,grass,slope)*pigment;
      occ*=.79+.28*texCoord.y;
    } else {
      col*=.189+granite*4.12;
      col*=.69+.31*seam;
      col=mix(col,col*vec3(.63,1.21,.54),moss*.71);
    }
    if(moisture>.001){
      float cracks=smoothstep(.39,.67,stone.r*.79+rock.r*.54+.13*max(0.,N.y));
      float lichen=cracks*moisture*(1.-smoothstep(.38,.79,N.y));
      vec3 green=mix(vec3(.041,.082,.042),vec3(.167,.213,.071),rock.r);
      col=mix(col,green*(.53+.71*rock.g+.28*crust),lichen*.638);
      col*=1.+(rock.g-.48)*.3*moisture;
    }
    float growth=vertical*moisture*smoothstep(.497,.886,stone.b+rock.r*.41+plates.r*.123);
    col=mix(col,vec3(.046,.098,.026)*(.48+1.32*grainMap.r),growth*.84);
    float wet=1.-smoothstep(4.,5.4,wPos.y+rock.r*.47);
    col*=1.-.35*wet;
    shine=.024+wet*.44;
    gloss=52.;
    N=normalize(mix(N,mineralNormal,.72*vertical)+detail*(vec3(rock.g,rock.b,rock.a)-vec3(.5,.21,.5))*.239);
  }else if(mat==3||mat==11||mat==12){
    vec4 alb=triTexture(wPos*.109,N);
    vec4 mineral=triTexture(wPos*.473+.011*alb.g,N);
    float thread=1.-smoothstep(.0,.017,abs(alb.r+alb.b*.15+.09*mineral.r-.514));
    float age=smoothstep(.39,.75,alb.b+.26*mineral.r);
    float deco=.847+(alb.r-.5)*.224+(alb.g-.5)*.236-.138*thread;
    deco*=.95+.2*mineral.g-.184*age;
    col=mix(col,col*vec3(.757,.863,.85),age*.63);
    float pin=texture2D(fields,wPos.xz*.897+wPos.y*.39).a;
    deco*=1.+.29*(pin-.5);
    N=relief(wPos,N,mineral.g-.15*thread+.1*pin,detail*.006);
    if(mat==11){
      vec2 t=wPos.xz / vec2(1.84,1.28);
      t.x+=.5*mod(floor(t.y),2.);
      vec2 g=abs(fract(t)-.5);
      vec2 ae=vec2(.5)-g;
      vec2 bs=max(fwidth(t),vec2(.002));
      vec2 joint=smoothstep(vec2(.006)-bs,vec2(.012)+bs,ae);
      float crack=mix(1.,min(joint.x,joint.y),1.-smoothstep(.04,.41,max(bs.x,bs.y)));
      float rand=texture2D(fields,(floor(t)+.5)/512.).a;
      deco*=.843+.268*rand;
      deco*=.44+.56*crack;
      N.xz+=.198*(1.-joint)*sign(fract(t)-.5)*detail;
      N=normalize(N);
    }
    col*=deco;
    shine=mat==12?.38:mat==11?.158+.13*alb.r:.095;
    gloss=80.;
  }else if(mat==20){
    col*=.97+.063*texture2D(fields,texCoord*11.).g;
    shine=.043;gloss=29.;
    unlit=.095;
  }else if(mat==21){
    vec2 uv=texCoord;
    vec2 box=abs(uv-.5);
    vec2 q=uv*vec2(5.,9.);
    vec2 band=abs(fract(q+.5)-.5);
    vec2 aa=clamp(fwidth(q)*.51,.01,.47);
    vec2 grid=smoothstep(.042-aa,.076+aa,band);
    float line=grid.x*grid.y;
    float diamond=abs(length(vec2((box.x+.59*box.y)*1.56,0.))-.48);
    float paper=line*smoothstep(.014,.028,diamond);
    paper*=1.-smoothstep(.46,.492,max(box.x,box.y));
    vec2 pulp=wPos.xy*.156+wPos.z*.17;
    float lightThrough=.28+.71*texture2D(fields,pulp).r+.34*uv.y;
    lightThrough*=.42+.58*smoothstep(.0,.151,.5-max(box.x,box.y));
    lightThrough*=.72+.51*texture2D(fields,pulp*5.41).g;
    vec3 ricePaper=col*vec3(1.,.935,.898)*lightThrough*(.44+night*1.34+.46*dusk);
    col=mix(vec3(.046,.023,.015),ricePaper,paper);
    unlit=.49+.27*night;
  }else if(mat==22){
    vec2 p=wPos.xz;
    if(roomOrigin.w>.0)p=roomLocal(wPos).xz;
    vec2 board=p/vec2(2.67,.307);
    board.x+=.631*floor(board.y);
    vec2 local=fract(board);
    float rnd=textureLod(fields,(floor(board)+.5)/512.,0.).a;
    vec2 gap=min(local,1.-local)*vec2(2.67,.307);
    float seam=smoothstep(.001,.012,min(gap.x,gap.y));
    vec4 rough=texture2D(fields,vec2(p.x*.041,board.y*.068));
    float vein=sin((local.y+rough.r*.73)*93.+p.x*.71);
    float coat=.465+.413*rnd+.257*rough.r+.089*vein;
    coat*=mix(1.,.43+.57*seam,detail);
    col*=coat;
    shine=.18+.092*rough.g;gloss=97.;
    N=normalize(N+vec3(.023*(rough.r-.5),0.,.012*vein*detail));
  }else if(mat==23){
    col*=.87+.26*texture2D(fields,wPos.xz*.9+wPos.y*.32).g;
    shine=.228;gloss=27.;trans=.07;
  }else if(mat==24){
    col*=.98+.042*texture2D(fields,wPos.xy*1.13+wPos.z*.29).r;
    shine=.39;gloss=112.;
  }else if(mat==25){
    if(dot(N,V)<.0)N=-N;
    float bead=texture2D(reliefs,texCoord).r;
    vec4 chalk=triTexture(wPos*.259,N);
    float rough=bead+.038*chalk.g;
    N=relief(wPos,N,rough,.079*(1.-smoothstep(21.,92.,d)));
    float worn=smoothstep(.43,.856,bead);
    col*=.393+.732*bead+.35*chalk.r;
    col=mix(col,vec3(.57,.339,.129),worn*.34);
    metal=.562*worn;
    shine=.076+worn*.487;
    gloss=68.;specColor=vec3(.995,.819,.573);
  }else if(mat==4 || mat==10){
    vec3 q=wPos*mix(vec3(.239,.026,.234),vec3(.036,.28,.181),step(.65,abs(N.y)));
    vec4 grain=triTexture(q,N);
    float k=sin((grain.r+grain.g*.168)*59.+wPos.y*.68);
    float w=texture2D(fields,vec2(wPos.x+wPos.z,wPos.y*.046)*.674).g;
    float ridges=smoothstep(.37,.46,grain.b+.181*w);
    float bleach=smoothstep(.58,.761,grain.r+.167*grain.b);
    col=mix(col,vec3(lum(col))*vec3(1.16,.94,.84),mat==10?.174:.305);
    col*=.456+.52*grain.r+.31*grain.g+(k*.072+.216*(w-.5)-.154*ridges)*detail;
    col+=vec3(.022,.013,.006)*bleach;
    N=relief(wPos,N,grain.g+.127*k-.315*ridges,(mat==10?.025:.005)*detail);
    shine=mat==10?.021:.107+.121*grain.r;
    gloss=mat==10?26.:76.;
  }else if(mat==5 || mat==14){
    vec4 alloy=triTexture(wPos*.187,N);
    float grain=texture2D(fields,wPos.xy*.784+wPos.z*.423).g;
    float patina=smoothstep(.45,.824,alloy.b+.28*grain);
    col=mix(col,col*vec3(.24,.645,.698),patina*(mat==5?.514:.956));
    col*=.627+.426*grain+.289*alloy.r;
    metal=mat==5?.91:.721;
    gloss=mat==5?94.:49.;
    shine=mat==5?1.14:.898;
    N=relief(wPos,N,grain+.26*alloy.b,.00327*detail);
    specColor=mat==5?vec3(1.,.77,.436):vec3(.867,.682,.421);
  }else if(mat==6){
    vec2 coords=texCoord;
    vec2 lanes=coords*vec2(3.125,4.28);
    vec2 aa=fwidth(lanes);
    float cap=cos(lanes.x*6.28318);
    float ridge=smoothstep(-.1,.91,cap);
    float row=fract(lanes.y+.061*ridge);
    float overlap=smoothstep(.0,.143,row)*(1.-smoothstep(.925,1.,row));
    float farFade=1.-smoothstep(.124,.605,max(aa.x,aa.y));
    vec2 id=floor(lanes+vec2(.5,0.));
    float chip=textureLod(fields,(id+.5)/512.,0.).a;
    vec4 kiln=texture2D(fields,wPos.xz*.091);
    float reliefHeight=.023*ridge-.004*cap+.008*(overlap-row*.72);
    N=relief(wPos,N,reliefHeight,farFade*.889);
    col*=mix(.862,.489+.38*ridge+.28*overlap+.34*chip,farFade);
    col*=.61+.67*kiln.r+.23*kiln.g;
    col=mix(col,col.g*vec3(.71,1.04,.691),smoothstep(.37,.72,kiln.b)*.433);
    shine=.168+(.061+.181*ridge)*farFade+.094*kiln.g;
    gloss=64.;
  }else if(mat==27){
    if(dot(N,V)<0.)N=-N;
    vec2 edge=min(texCoord,1.-texCoord);
    vec2 t=texCoord*vec2(6.,19.);
    float angle=atan(fract(t).y-.5,fract(t).x-.5);
    float motif=abs(length(fract(t)-.5)-.28-.085*cos(angle*6.));
    float thread=1.-smoothstep(.014,.048,motif);
    float border=1.-smoothstep(.005,.012,abs(edge.x-.044));
    border=max(border,1.-smoothstep(.002,.006,abs(edge.y-.023)));
    border=max(border,1.-smoothstep(.007,.013,edge.y));
    float braid=smoothstep(.88,.995,cos(t.y*9.42))*step(edge.x,.039);
    col*=.79+.317*texture2D(fields,t*.381).g;
    col=mix(col,vec3(.72,.422,.112),max(max(braid,border),thread*.111));
    trans=.282;shine=.23+.67*border;gloss=37.;
  }else if(mat==26){
    if(dot(N,V)<.0)N=-N;
    float thread=abs(texCoord.x-.5);
    float vein=smoothstep(.89,.999,cos(57.*thread-3.13*texCoord.y));
    col*=.874+.235*(1.-smoothstep(.0,.082,thread))+.079*vein;
    trans=.535;
    shine=.095;
    gloss=38.;
  }else if(mat==7||mat==8||mat==15){
    trans=mat==8?.61:.41;
    shine=.047;
    if(mat==15)col*=.55+.72*texCoord.y;
  }else if(mat==9){
    unlit=1.;
    col*=1.73+night*2.31;
  }else if(mat==17){
    vec2 v=(texCoord-vec2(.5,.317))*vec2(1.,3.51);
    float rad=length(v),a=atan(v.y,v.x);
    float dia=abs(v.x)+abs(v.y);
    float edge=min(abs(rad-.289),abs(rad-.244));
    edge=min(edge,abs(dia-.256));
    edge=min(edge,abs(rad-(.124+.06*cos(a*8.))));
    edge=min(edge,abs(rad-.059));
    float line=1.-smoothstep(.007,.011+min(.015,d*.00019),edge);
    col=mix(col,vec3(.98,.57,.143),line);
    col*=.93+texture2D(fields,texCoord*vec2(.58,2.3)).g*.16;
    trans=.28;shine=.14+.61*line;gloss=27.;
  }else if(mat==13){
    col*=.96+texture2D(fields,texCoord*vec2(.68,4.1)).g*.1;
    shine=.18;gloss=22.;
  }
  vec3 H=normalize(L+V);
  float facing=dot(N,L);
  float sky=clamp(N.y*.5+.5,0.,1.);
  vec3 bounces=mix(vec3(.36,.275,.213),vec3(.44,.6,.81),sky);
  bounces=mix(bounces,vec3(.37,.24,.31)+sky*vec3(.04,.12,.19),dusk*.71);
  bounces=mix(bounces,vec3(.071,.102,.207)*(.53+sky*.69),night);
  float lit=shadowAt(wPos,N);
  float grazing=pow(sat(1.-dot(N,V)),4.);
  float normalLight=sat(facing*.91+.09);
  float translucency=trans*(.22+.78*max(0.,-facing));
  float cloud=texture2D(fields,wPos.xz*.0021+vec2(.54-time*.00057,.31)).r;
  float diffuseShadow=lit*(.74+.26*smoothstep(.21,.57,cloud));
  vec3 light=bounces*occ*(.572+.354*lit);
  light+=radiance*((normalLight+translucency)*diffuseShadow*2.21+.052);
  vec3 indirect=vec3(.0);
  if(shine>0.){
    vec3 R=reflect(-V,N);
    float intensity=pow(sat(dot(N,H)),gloss)*(.16+1.25*sat(facing));
    vec3 refl=mix(vec3(.145,.118,.097),vec3(.55,.69,.92),sat(R.y*.65+.35));
    refl=mix(refl,airLight(R),.5);
    if(metal>.0){
      float horizon=smoothstep(-.061,.168,R.y);
      vec3 valleyColor=mix(vec3(.031,.027,.026),vec3(.133,.098,.065),sat(-R.y));
      float strip=.24+.76*smoothstep(.27,.53,texture2D(fields,R.xz*.26+R.y*.213).r);
      vec3 skyBand=refl*(.553+.447*strip)+vec3(.611,.446,.235)*exp(-sq(R.y-.108)*244.);
      refl=mix(valleyColor,skyBand,horizon);
      refl+=radiance*(1.12*pow(sat(dot(R,L)),11.)+3.1*pow(sat(dot(R,L)),71.))*lit;
      light*=1.-.695*metal;
    }
    indirect=shine*specColor*(radiance*intensity*lit*1.88+refl*(.062+grazing*.72+metal*.526)*mix(1.,.174,night));
  }
  vec3 outColor=col*light+indirect;
  if(wPos.y>79.&&wPos.y<237.){
    vec2 st=(wPos.xz+vec2(210.,236.))/384.;
    if(min(st.x,st.y)>0.&&max(st.x,st.y)<1.){
      vec4 vault=texture2D(shelter,st);
      float height=wPos.y-vault.b*255.;
      float roof=vault.a*255.-wPos.y;
      float covered=smoothstep(-1.8,.68,roof)*smoothstep(-2.76,-.62,height);
      float ambient=mix(1.,vault.g,covered*(1.-.8*lit));
      float soft=mix(vault.r,1.,smoothstep(.13,1.22,abs(height)));
      float head=1.-.38*covered*(1.-smoothstep(.0,3.36,abs(roof)));
      outColor*=mix(vec3(1.),vec3(.932,1.,1.102),1.-ambient)*soft*head*ambient;
    }
  }
  if(wPos.y<54. && abs(wPos.x)<44.)outColor+=poolLight(wPos)*(col+.026+shine*.031);
  if(d<167.)outColor+=lanternLight(wPos+N*.29)*(col+.014+shine*.021)*(1.-smoothstep(120.,167.,d));
  vec3 interior=(wPos-vec3(0.,142.24,-104.))/1.7;
  if(abs(interior.x)<18. && abs(interior.z)<11. && abs(interior.y)<9.){
    float inside=1.-smoothstep(5.,10.5,abs(interior.z));
    vec3 q=vec3(10.-abs(interior.x),-4.4-interior.y,-interior.z*.51);
    vec3 r=vec3(4.87-abs(interior.x),-5.16-interior.y,3.48-abs(interior.z));
    float flame=4./(1.+dot(q,q))+3.2/(1.+dot(r,r));
    float moon=47./(1.5+dot(interior,interior));
    float gleam=max(0.,dot(N,normalize(-interior)));
    vec3 lamp=flame*vec3(1.,.52,.19)+vec3(.13,.71,1.)*moon*(.39+.61*gleam);
    outColor=mix(outColor,outColor*(.47+.31*lit)+lamp*(col+.023+shine*.021),inside*(1.-smoothstep(13.,18.,abs(interior.x))));
  }
  float rim=sq(sat(1.-abs(dot(V,N))))*sq(sat(dot(-V,L)));
  outColor+=radiance*rim*(.07+trans*.62+metal*.34)*(.27+.73*lit);
  if(roomOrigin.w>.001&&d<55.)outColor=bouncedLight(wPos,N,col,outColor,shine);
  outColor=mix(outColor,col,unlit);
  #ifndef AVATAR
    outColor*=footShadow(wPos);
  #endif
  gl_FragColor=vec4(aerial(outColor,wPos),1.);
}
