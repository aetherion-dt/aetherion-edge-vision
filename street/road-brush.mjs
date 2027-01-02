// Display-space colour and linear eye depth are stored separately. Both
// styles of a comparison sample the same camera pass and the same instant.
export const artKeys=['clear','cel','garden','stars','print','ink','neon','points','glass']
export const plate=`
  uniform sampler2D sceneRGB;
  uniform sampler2D recorded;
  uniform vec2 crop;
  uniform vec2 opposite;
  uniform bool useImage;
  uniform vec3 ahead;
  uniform vec3 axisX;
  uniform vec3 axisY;
  uniform sampler2D zBuffer;
  uniform vec2 planes;
  varying vec2 st;
  void main(){
    vec4 color=texture2D(sceneRGB,st);
    float z=texture2D(zBuffer,st).x;
    float d=planes.x*planes.y/max(planes.y-z*(planes.y-planes.x),.0001);
    vec3 base=sRGBTransferOETF(color).rgb;
    if(useImage){
      // The film path keeps the recorded pixel colour and borrows depth
      // from the calibrated view. Geometry alone can miss a distant facade.
      base=texture2D(recorded,st*crop+opposite*(1.-crop)).rgb;
      vec3 ray=ahead+axisX*(st.x*2.-1.)+axisY*(st.y*2.-1.);
      float high=smoothstep(.016,.13,ray.y);
      float light=smoothstep(.80,.984,min(base.r,min(base.g,base.b)));
      float blue=smoothstep(.07,.20,base.b-base.r)*smoothstep(.63,.955,base.b);
      d=min(d,mix(21.,150.,high*max(light,blue)));
    }
    gl_FragColor=vec4(base,d/(d+18.));
  }`

export const brush=`
  varying vec2 st;
  uniform bool useImage;
  uniform int firstChoice;
  uniform int secondChoice;
  uniform float cut;
  uniform sampler2D photo;
  uniform sampler2D objectZ;
  uniform vec2 planes;
  uniform vec2 size;
  uniform vec2 falloff;
  uniform vec3 eye;
  uniform vec3 ahead;
  uniform vec3 axisX;
  uniform vec3 axisY;
  uniform vec3 car;
  uniform float grain;
  const float PI=3.14159265;
  const vec3 LUM=vec3(.243,.64,.117);

  float lightness(vec3 c){return dot(c,LUM);}
  float sat(float v){return clamp(v,0.,1.);}
  vec3 bound(vec3 c){return clamp(c,vec3(.0),vec3(1.));}
  float sq(float x){return x*x;}
  float rnd(vec2 v){
    vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  vec2 rnd2(vec2 v){
    vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.xx+a.yz)*a.zy);
  }
  float noise(vec2 p){
    vec2 i=floor(p),d=fract(p);d=d*d*(3.-2.*d);
    return mix(mix(rnd(i),rnd(i+vec2(1,0)),d.x),
               mix(rnd(i+vec2(0,1)),rnd(i+vec2(1,1)),d.x),d.y);
  }
  float fluff(vec2 p){
    mat2 m=mat2(1.8,1.08,-1.08,1.8);
    float f=.531*noise(p);
    p=m*p+7.17;f+=.261*noise(p);
    p=m*p+5.96;f+=.14*noise(p);
    return f+.068*noise(m*p);
  }
  vec2 unit(vec2 p){return p*inversesqrt(max(.000000001,dot(p,p)));}
  vec2 normal(vec2 p){return vec2(-p.y,p.x);}
  float depth(float a){return min(220.,18.*a/max(.01,1.-a));}
  vec4 readLevel(vec2 p,float level){return textureLod(photo,p,level);}
  float toneAt(vec2 p,float level){return lightness(readLevel(p,level).rgb);}
  float veil(vec4 tex){return smoothstep(falloff.x,falloff.y,depth(tex.a));}
  vec3 sight(vec2 p){return ahead+axisX*(p.x*2.-1.)+axisY*(p.y*2.-1.);}
  vec2 arc(vec3 ray){
    vec3 q=normalize(ray);
    return vec2(asin(clamp(q.x,-1.,1.)),asin(clamp(q.y,-1.,1.)));
  }
  // An ink boundary uses both a change of depth and an image gradient.
  // Suppress texture detail on surfaces with very high local contrast.
  float edge(vec2 p,vec2 r,float level){
    vec4 a=readLevel(p+vec2(r.x,0.),level),b=readLevel(p-vec2(r.x,0.),level);
    vec4 c=readLevel(p+vec2(0.,r.y),level),d=readLevel(p-vec2(0.,r.y),level);
    vec4 x=a-b,y=c-d;
    float dz=length(vec2(x.w,y.w));
    float dl=length(vec2(lightness(x.rgb),lightness(y.rgb)));
    return max(smoothstep(.014,.082,dz)*.88,smoothstep(.164,.59,dl)*.94);
  }
  vec2 gradient(vec2 uv,float span,float level){
    vec2 u=vec2(span/size.x,0),v=vec2(0,span/size.y);
    return vec2(toneAt(uv+u,level)-toneAt(uv-u,level),toneAt(uv+v,level)-toneAt(uv-v,level));
  }
  vec3 smoothField(vec2 p,vec4 center,float level,float span){
    vec3 value=center.rgb*1.8;
    float weight=1.8;
    for(int j=0;j<8;j++){
      float a=float(j)*PI*.25;
      vec4 q=readLevel(p+vec2(cos(a),sin(a))*span/size,level);
      float dv=lightness(q.rgb-center.rgb),dz=q.a-center.a;
      float k=1./(1.+22.*sq(dv)+920.*sq(dz));
      value+=q.rgb*k;weight+=k;
    }
    return value/weight;
  }
  float field(vec3 c){
    // Foliage varies from warm yellow to deep teal.
    return smoothstep(.008,.071,c.g-c.b+.018)*smoothstep(-.045,.04,c.g-c.r);
  }
  vec3 tri(float t,vec3 low,vec3 mid,vec3 hi){
    return mix(mix(low,mid,smoothstep(.05,.56,t)),hi,smoothstep(.52,.994,t));
  }
  vec3 sky(vec2 q,int style){
    float e=q.y;
    vec2 p=q*vec2(3.8,10.)+vec2(4.82,-6.11);
    float f=fluff(p+2.*fluff(p*.6));
    float cloud=smoothstep(.51,.61,f+.055*cos(q.x*11.+e*10.));
    float up=smoothstep(-.045,.31,e);
    float sun=distance(q,vec2(-.137,.094));
    if(style==3){
      vec3 bg=mix(vec3(.18,.46,.65),vec3(.035,.066,.26),up);
      bg+=mix(vec3(.025,.105,.18),vec3(-.04,-.06,-.06),f);
      bg+=vec3(.4,.63,.33)*exp(-sun*9.);
      return bg;
    }
    if(style==4){
      vec3 bg=mix(vec3(1.,.85,.61),vec3(.39,.69,.76),smoothstep(-.012,.23,e));
      bg=mix(bg,vec3(.96,.36,.215),1.-smoothstep(.078,.080,sun));
      float band=e-.066*f-.038*sin(q.x*8.+.8);
      if(band<.016)bg=vec3(.53,.70,.694);
      if(band<-.034)bg=vec3(.36,.58,.61);
      if(e>.086&&sin(250.*e+f*.7)>.73&&f>.44)bg=mix(bg,vec3(1.,.95,.76),.61);
      return bg;
    }
    if(style==5){
      float gas=fluff(p*.32)*.18;
      vec3 bg=vec3(.99,.97,.921)-gas;
      bg=mix(bg,vec3(.78,.135,.062),1.-smoothstep(.057,.06,sun));
      return bg;
    }
    if(style==6){
      vec3 bg=mix(vec3(.43,.076,.565),vec3(.019,.028,.17),up);
      bg=mix(bg,vec3(.97,.295,.54),.64*exp(-sun*7.));
      return mix(bg,vec3(1.,.59,.42),step(sun,.068)*step(-.71,sin(q.y*480.)));
    }
    vec3 base=mix(vec3(1.,.916,.732),vec3(.105,.57,.835),pow(up,.57));
    if(style==2)base=mix(vec3(1.,.824,.698),vec3(.421,.726,.862),up);
    vec3 c=mix(base,mix(vec3(.814,.812,.94),vec3(1.,.98,.917),smoothstep(.53,.71,f)),cloud);
    return c+vec3(1.,.75,.54)*.48*exp(-7.*sun);
  }
  vec3 cartoon(vec3 c,vec3 raw,vec2 uv,float line){
    float y=lightness(c);
    float a=.04+.17*smoothstep(.17,.205,y)+.27*smoothstep(.367,.41,y)+
            .15*smoothstep(.51,.562,y)+.21*smoothstep(.672,.696,y)+.21*smoothstep(.862,.927,y);
    float v=mix(a,y,.34);
    vec3 film=tri(v,vec3(.103,.137,.254),vec3(.588,.645,.762),vec3(1.,.981,.862));
    vec3 tint=c-y;
    film+=tint*(1.2+.27*y);
    vec3 leaf=tri(v,vec3(.041,.19,.191),vec3(.13,.55,.391),vec3(.86,.934,.377));
    film=mix(film,leaf,field(raw)*.92);
    float shade=lightness(readLevel(uv,4.).rgb);
    film+=vec3(.078,.05,.005)*smoothstep(.68,.9,shade);
    film=mix(film,vec3(.054,.102,.193),line*.89);
    return bound(film);
  }


  // Scatter overlapping strokes on an unchanging lattice. Each dab
  // inherits colour and a tangent from its centre. No frame-index noise.
  vec3 paintMarks(vec2 uv,vec3 under,vec2 flow,float cell,float tilt,float wet,vec3 cool){
    vec2 g=uv*size/cell;
    vec2 i=floor(g);
    vec3 acc=vec3(0.);
    float cover=.0;
    for(int m=-1;m<=1;m++){
      for(int n=-1;n<=1;n++){
        vec2 key=i+vec2(float(n),float(m));
        vec2 h=rnd2(key+cell*.72);
        vec2 center=key+.16+.68*h;
        vec2 delta=g-center;
        float phi=(h.y-.5)*tilt;
        vec2 axis=flow*cos(phi)+normal(flow)*sin(phi);
        float a=dot(delta,axis),b=dot(delta,normal(axis));
        b+=a*a*(h.x-.5)*.43;
        float thick=.255+.214*h.x;
        float longAxis=.74+.496*h.y;
        float along=abs(a)/longAxis,across=abs(b)/thick;
        float edgeDist=across*across+pow(along,3.);
        float bristle=sin((b*13.+h.x)*6.28)+.63*sin((b*6.+a*.13)*6.28);
        float dotFill=1.-smoothstep(.67,1.16,edgeDist+.086*bristle);
        float k=dotFill*(.48+h.y*.52);
        vec3 sampleColor=readLevel(center*cell/size,max(.3,log2(cell)-1.6)).rgb;
        float deltaTone=lightness(sampleColor-under);
        k*=1./(1.+4.*deltaTone*deltaTone);
        sampleColor+=.086*(h.x-.5)+cool*((h.y-.5)*.22);
        sampleColor+=.026*bristle+.032*smoothstep(.41,.84,-b/thick);
        acc+=k*sampleColor;
        cover+=k;
      }
    }
    return mix(under,acc/max(cover,.001),sat(cover*1.82)*wet);
  }
  vec3 dayPaint(vec3 c,vec2 uv,vec2 flow,float sc){
    vec3 broad=paintMarks(uv,c,flow,8.55*sc,.86,.93,vec3(.71,.23,-.95));
    vec3 dab=paintMarks(uv+vec2(.43)/size,broad,flow,4.25*sc,1.33,.61,vec3(1.1,-.52,-.91));
    vec3 col=mix(broad,dab,.87);
    float y=lightness(col);
    vec3 tone=tri(y,vec3(.134,.167,.327),vec3(.615,.663,.803),vec3(1.,.96,.77));
    tone+=(col-y)*1.28;
    vec3 sunlit=tri(y,vec3(.08,.238,.342),vec3(.298,.621,.508),vec3(.977,.932,.425));
    tone=mix(tone,sunlit,field(col)*.88);
    float az=fluff(uv*vec2(6.,8.));
    tone+=vec3(.141,.041,-.12)*(az-.3);
    tone+=vec3(.063,.05,.085)*sin(y*6.28);
    return bound(tone);
  }
  vec2 whirl(vec2 p,vec2 center,float r,float bend){
    vec2 offset=p-center;
    float a=2.*exp(-dot(offset,offset)/(r*r));
    return a*(normal(offset)+bend*offset)/r;
  }
  vec3 sparks(vec3 c,vec2 p){
    // Constellations lie at fixed bearings rather than moving with the car.
    float ring=0.;
    vec3 b=c;
    for(int i=0;i<12;i++){
      vec2 x=rnd2(vec2(float(i),12.471));
      vec2 center=vec2(float(i)*.128-.717+x.x*.074,x.y*.143+.039);
      float r=distance(p,center);
      float core=.006+.014*x.x;
      float alpha=exp(-r*26.)*(.72+.24*cos(436.*r));
      b=mix(b,vec3(1.,.81,.163),.87*alpha);
      ring+=.18*exp(-abs(r-core*1.74)*290.);
      b=mix(b,vec3(1.,.964,.59),1.-smoothstep(.35*core,core,r));
    }
    float moon=distance(p,vec2(-.137,.102));
    b+=ring*vec3(1.,.946,.525);
    b=mix(b,vec3(1.,.766,.156),.8*exp(-abs(moon-.041)*38.));
    b=mix(b,vec3(1.,.923,.388),1.-smoothstep(.037,.043,moon));
    b=mix(b,vec3(1.,1.,.824),.9*(1.-smoothstep(.03,.036,moon)));
    return b;
  }
  vec3 nightPaint(vec3 c,vec2 uv,vec2 q,vec2 dir,float far,float sc){
    vec2 swirl=whirl(q,vec2(.16,.075),.114,-.36)+whirl(q,vec2(-.61,.095),.175,.24)
             +whirl(q,vec2(-.137,.102),.112,-.155);
    vec2 wind=unit(vec2(.85,.38*sin(q.x*13.+q.y*32.))+swirl*1.92);
    vec2 flow=unit(mix(dir,wind,(.46+.45*far)));
    vec3 first=paintMarks(uv,c,flow,8.23*sc,.47,.91,vec3(.86,.43,-1.));
    vec3 oil=paintMarks(uv,first,flow,3.93*sc,.36,.72,vec3(.43,.38,-1.2));
    vec3 col=mix(first,oil,.73);
    float lum=lightness(col);
    float hue=clamp(1.72*(col.r-col.b+.042),-.58,.85);
    vec3 dusk=tri(lum,vec3(.026,.047,.115),vec3(.079,.244,.494),vec3(.394,.657,.788));
    dusk+=.63*(col-c)*vec3(.26,.63,.83);
    dusk=mix(dusk,vec3(.022,.147,.13)+lum*vec3(.05,.19,.083),field(col)*.92);
    float warm=smoothstep(.738,.985,lum+hue*.73)*smoothstep(.505,.863,lum+hue*.44);
    dusk=mix(dusk,tri(lum,vec3(.154,.058,.09),vec3(.87,.405,.06),vec3(1.,.908,.332)),warm*.86);
    float s=lightness(readLevel(uv,4.7).rgb);
    dusk+=vec3(.145,.108,.029)*smoothstep(.63,.978,s);
    vec2 wave=q+.083*swirl;
    float inter=fluff(wave*vec2(6.,34.2)+3.);
    float bands=noise(wave*vec2(11.,96.));
    vec2 coarse=wave*vec2(66.,219.);
    float strips=fluff(coarse+sin(coarse.y)*1.12);
    float lit=sin(44.*wave.y-7.6*wave.x+2.7*inter);
    vec3 cosmic=sky(q,3)*(.87+.23*lit);
    cosmic+=(inter-.52)*vec3(.42,.56,.45)+(bands-.5)*vec3(.19,.26,.149);
    cosmic+=(strips-.5)*vec3(.451,.452,.351);
    float moonStone=length(q-vec2(-.137,.102));
    cosmic+=vec3(.39,.34,.149)*exp(-abs(.086-moonStone)*36.)*strips;
    cosmic+=vec3(.18,.22,.09)*smoothstep(.4,.9,lit)*strips;
    cosmic=sparks(cosmic,q);
    cosmic=mix(vec3(.065,.129,.249),cosmic,smoothstep(-.08,.007,q.y));
    return bound(mix(dusk,cosmic,far));
  }
  vec3 woodcut(vec3 c,vec2 uv,float line,vec2 p){
    float y=lightness(c);
    vec3 deep=vec3(.039,.111,.192),blue=vec3(.075,.322,.515);
    vec3 paper=vec3(1.,.899,.7);
    vec3 body=mix(deep,blue,smoothstep(.24,.262,y));
    body=mix(body,vec3(.209,.552,.619),smoothstep(.39,.417,y));
    body=mix(body,vec3(.61,.73,.679),smoothstep(.573,.601,y));
    body=mix(body,paper,smoothstep(.712,.754,y));
    body=mix(body,vec3(.98,.939,.799),smoothstep(.86,.88,y));
    float red=smoothstep(.063,.203,c.r-min(c.g,c.b))*smoothstep(.23,.7,y);
    body=mix(body,mix(vec3(.58,.145,.1),vec3(1.,.562,.273),y),red);
    float marks=smoothstep(.7,.97,sin((p.y-p.x*.32)*1.7+noise(p*.026)*1.9));
    body*=1.-.114*marks*smoothstep(.1,.5,1.-y);
    return mix(body,deep*.66,line*.92);
  }
  vec3 wash(vec3 c,vec2 uv,float line,vec2 p){
    float y=lightness(c);
    float uneven=fluff(p*.018);
    float spot=fluff(p*.285);
    float large=toneAt(uv,3.37);
    float ink=1.-smoothstep(.075,.737,mix(y,large,.41)+.23*(uneven-.45));
    ink=clamp(pow(ink,1.6)+.82*line*(.56+.71*spot),0.,1.);
    ink*=.89+.19*noise(p*.76);
    vec3 shade=mix(vec3(.98,.962,.889),vec3(.028,.077,.124),ink);
    shade-=vec3(.22,.152,.054)*smoothstep(.47,.86,uneven)*.42;
    float vermilion=smoothstep(.091,.182,c.r-c.g)*smoothstep(.035,.28,c.r-c.b);
    return mix(shade,vec3(.848,.126,.085),vermilion);
  }
  vec3 neon(vec3 c,vec2 uv,float line,vec3 position){
    float y=lightness(c);
    float b=smoothstep(.13,.75,y);
    vec3 col=mix(vec3(.013,.025,.078),vec3(.157,.14,.37),b);
    vec3 cyan=vec3(.064,.946,1.),pink=vec3(1.,.178,.526);
    vec3 rgb=mix(cyan,pink,smoothstep(-.096,.092,c.r-c.g+position.x*.013));
    float glint=edge(uv,4./size,1.8);
    col+=rgb*(.76*line+.27*glint);
    col+=vec3(.145,.027,.233)*smoothstep(.42,.85,toneAt(uv,4.));
    vec2 g=position.xz;
    vec2 lines=abs(fract(g*.5+.5)-.5)/max(vec2(.0001),fwidth(g));
    float ground=min(lines.x,lines.y);
    col+=cyan*.33*(1.-smoothstep(.12,.53,ground))*(1.-smoothstep(.1,.35,abs(position.y)));
    return col+vec3(.23,.143,.44)*smoothstep(.798,.986,y);
  }


  // Pigment is placed on a regular offset lattice with deviations in
  // radius, centre and colour. Retain the silhouettes at a finer spacing.
  vec3 stipple(vec2 uv,vec3 base,float sc,vec2 q,float fog,float subject){
    float scale=mix(5.1,2.8,subject)*sc;
    vec2 p=uv*size/scale;
    vec3 sum=vec3(0.);
    float cover=.0;
    vec2 home=floor(p);
    for(int j=-1;j<=1;j++){
      for(int i=-1;i<=1;i++){
        vec2 key=home+vec2(float(i),float(j));
        vec2 seed=rnd2(key);
        vec2 center=key+.29+.405*seed+vec2(fract(.5*key.y)*.66,0.);
        vec2 delta=p-center;
        float thickness=.53+.16*seed.y;
        float dd=length(delta*vec2(1.,.87));
        float dotFill=(1.-smoothstep(thickness-.18,thickness,dd));
        vec3 src=readLevel(center*scale/size,max(log2(scale)-1.,0.)).rgb;
        src=mix(src,base,fog);
        vec3 d=seed.x<.28?vec3(-.137,.087,.183):
               seed.x<.59?vec3(.19,.035,-.226):seed.x<.77?vec3(.129,-.142,.1):vec3(-.14,.109,-.025);
        vec3 hue=src-lightness(src);
        vec3 value=tri(lightness(src),vec3(.11,.159,.343),vec3(.56,.622,.754),vec3(.99,.924,.715));
        value+=hue*1.38+d+.264*(seed.y-.5);
        sum+=value*dotFill;cover+=dotFill;
      }
    }
    vec3 paper=mix(vec3(.97,.879,.724),base*.856,.67);
    return mix(paper,sum/max(.001,cover),sat(cover));
  }
  // A jittered Voronoi tessellation creates irregular pieces of glass.
  // Each pane samples its own patch of the scene.
  vec3 glassPane(vec2 uv,float stepPx,vec3 backdrop,float fog){
    vec2 p=uv*size/stepPx;
    vec2 key=floor(p);
    float nearest=12.,next=15.;
    vec2 home=vec2(0.);
    for(int i=-1;i<=1;i++){
      for(int j=-1;j<=1;j++){
        vec2 cell=key+vec2(float(i),float(j));
        vec2 a=cell+.132+.736*rnd2(cell);
        float d=dot(p-a,p-a);
        if(d<nearest){next=nearest;nearest=d;home=a;}
        else if(d<next){next=d;}
      }
    }
    float grad=sqrt(next)-sqrt(nearest);
    float shine=.048*exp(-sq((grad-.12)/.076));
    vec3 src=readLevel((.83*home+.17*p)*stepPx/size,max(.25,log2(stepPx)-2.2)).rgb;
    src=mix(src,backdrop,fog);
    float t=lightness(src);
    vec3 tint=tri(t,vec3(.05,.032,.139),vec3(.234,.499,.697),vec3(1.,.875,.441));
    tint+=2.15*(src-t);
    tint=mix(tint,vec3(.07,.655,.43)*(.6+t),field(src));
    vec2 grainColor=rnd2(home);
    tint+=vec3(.34,.11,-.22)*(grainColor.x-.5)+.147*(grainColor.y-.5)-.13*(p.x-home.x);
    vec3 lead=vec3(.075,.047,.119);
    float limit=1.2/stepPx;
    return mix(lead,tint,smoothstep(.42*limit,1.17*limit,grad))+shine;
  }
  void main(){
    vec2 uv=st;
    int style=uv.x<cut?firstChoice:secondChoice;
    vec4 tex=readLevel(uv,0.);
    if(style==0){gl_FragColor=vec4(tex.rgb,1.);return;}
    float sc=clamp(size.y/810.,.77,2.);
    float lod=max(0.,log2(sc));
    vec2 px=gl_FragCoord.xy/sc;
    float seed=rnd(floor(px*1.47));
    if(style==4||style==5){
      uv+=(vec2(noise(px*.162),noise(px*.175+1.6))-.5)*(style==4?1.13:2.67)*sc/size;
      tex=readLevel(uv,lod);
    }
    vec3 ray=sight(uv);
    vec3 pos=eye+ray*depth(tex.a);
    vec2 q=arc(ray);
    float k=veil(tex);
    float maskZ=texture2D(objectZ,uv).x;
    float actorDepth=planes.x*planes.y/max(planes.y-maskZ*(planes.y-planes.x),.0001);
    float subject=(1.-step(.999965,maskZ))*(1.-smoothstep(.12,.35,actorDepth-depth(tex.a)));
    vec2 pivot=vec2(1.53)*sc/size;
    float facing=min(min(texture2D(objectZ,uv+vec2(pivot.x,0.)).x,
        texture2D(objectZ,uv-vec2(pivot.x,0.)).x),
        min(texture2D(objectZ,uv+vec2(0.,pivot.y)).x,texture2D(objectZ,uv-vec2(0.,pivot.y)).x));
    float outline=(1.-subject)*step(facing,.99986);
    outline*=step(planes.x*planes.y/(planes.y-facing*(planes.y-planes.x)),depth(tex.a)+.25);
    if(useImage){
      // The proxy can be wider than the person in the recording. Preserve
      // measured edges without drawing a second silhouette over the film.
      outline=0.;subject=0.;
    }
    vec3 c=smoothField(uv,tex,lod+.62,2.32*sc);
    float stroke=edge(uv,vec2(.875*sc)/size,lod);
    vec3 pigment=vec3(0.);
    if(style==1)pigment=cartoon(c,tex.rgb,uv,stroke);
    else if(style==2||style==3){
      vec2 grad=gradient(uv,4.2*sc,lod+2.7);
      vec2 flow=normal(grad);
      vec2 eddy=vec2(.77+cos(uv.y*21.+.6),sin(uv.x*27.+uv.y*6.)*.66);
      flow=unit(flow*sign(flow.x)+eddy*.085+vec2(.024,.008));
      if(style==2)pigment=dayPaint(c,uv,flow,sc);
      else pigment=nightPaint(c,uv,q,flow,k,sc);
    }else if(style==4)pigment=woodcut(c,uv,stroke,px);
    else if(style==5)pigment=wash(c,uv,stroke,px);
    else if(style==6)pigment=neon(c,uv,stroke,pos);
    if(style!=3&&style<7)pigment=mix(pigment,sky(q,style),k);
    if(style==7){
      vec3 base=mix(c,sky(q,2),k);
      pigment=stipple(uv,base,sc,q,k,subject);
    }
    if(style==8){
      float sizePx=mix(19.,9.,subject)*sc;
      vec3 bg=sky(q,4);
      pigment=glassPane(uv,sizePx,bg,k);
      vec3 detail=cartoon(c,tex.rgb,uv,stroke);
      pigment=mix(pigment,detail,.5*subject);
      pigment=mix(pigment,vec3(.065,.016,.119),.86*outline);
    }
    // Preserve the road users in dark washes and retain small features
    // like wheel rims instead of letting the surrounding brush swallow them.
    float value=lightness(c);
    float ember=smoothstep(.085,.33,c.r-max(c.g,c.b));
    if(style==3){
      vec3 ride=tri(value,vec3(.04,.06,.149),vec3(.243,.629,.824),vec3(1.,.928,.488));
      ride+=(c-value)*1.3;
      ride+=vec3(.24,.21,.115)*stroke;
      ride=mix(ride,vec3(1.,.42,.03),ember);
      pigment=mix(pigment,ride,.64*subject);
      pigment+=vec3(.27,.36,.29)*outline*.87;
    }
    if(style==2){
      vec3 ride=tri(value,vec3(.11,.152,.318),vec3(.562,.578,.783),vec3(1.,.944,.763))+(c-value)*1.41;
      pigment=mix(pigment,ride,.39*subject);
      pigment=mix(pigment,vec3(.24,.15,.38),.22*outline);
    }
    if(style==1||style==4||style==5)pigment=mix(pigment,vec3(.045,.079,.15),outline*(style==5?.3:.51));
    if(style==6)pigment+=subject*vec3(1.,.105,.173)*ember+outline*vec3(.116,.294,.26);
    vec2 away=st-.5;
    float corners=dot(away,away);
    float fibers=style==4||style==5?.038:.013;
    float thread=noise(px*vec2(.58,.18))-.5;
    float paper=(seed-.5)*fibers+thread*fibers*.6;
    pigment*=1.-.16*corners*corners;
    gl_FragColor=vec4(bound(pigment+paper*grain),1.);
  }
`
