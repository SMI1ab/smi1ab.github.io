// Synthetic point clouds for SMI Lab. All geometry is generated locally.
function drawArt(name, pointOutput = false) {
  // A worker emits point data for WebGL. The artwork page can also render
  // the exact same scene to a 2D canvas for browsers without GPU support.
  const points3d = pointOutput ? new Float32Array(9 * 260000) : null;
  const palette = new Map();
  let depth=0,part=0,offset=0;
  const can=pointOutput ? {} : document.createElement("canvas");
  const g=pointOutput ? {globalAlpha:1} : can.getContext("2d");
  const W=1000, H=625, SCALE=['geometry','clusters','chair'].includes(name)?1:1.6;
  can.width=W*SCALE;can.height=H*SCALE;if(!pointOutput)g.scale(SCALE,SCALE);
  let seed=927684;
  const {PI, sin,cos,pow,abs,max,min,sqrt,exp,atan2,floor}=Math;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const normal=()=>rand()+rand()+rand()+rand()-2;
  function dot(x,y,r,fill) {
    if (!pointOutput) {
      g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill();
      return;
    }
    if (x < -8 || x > W + 8 || g.globalAlpha < .018) return;
    let col=palette.get(fill);
    if (!col) {
      col=fill.startsWith("#") ? fill.slice(1).match(/../g).map(v=>parseInt(v,16)/255) : fill.match(/\d+/g).map(v=>+v/255);
      palette.set(fill,col);
    }
    points3d[offset++]=x;
    points3d[offset++]=y;
    points3d[offset++]=depth;
    points3d[offset++]=r;
    points3d[offset++]=col[0];
    points3d[offset++]=col[1];
    points3d[offset++]=col[2];
    points3d[offset++]=g.globalAlpha;
    points3d[offset++]=part;
  }
  const line=(x1,y1,x2,y2,c,w=1)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()};
  const lerp=(a,b,t)=>a*(1-t)+b*t,clamp=x=>min(1,max(0,x));
  const smooth=t=>t*t*(3-2*t), step=(a,b,t)=>smooth(clamp((t-a)/(b-a)));
  const hash=(i,j)=>{let a=Math.imul(i,656119621)^Math.imul(j,35645947);a=Math.imul(a^(a>>>16),2246822519);a=Math.imul(a^(a>>>13),3266489917);return ((a^(a>>>16))>>>0)/4294967296};
  function noise(x,y){
    let i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j);
    return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),v);
  }
  const rgb=(a,b,f)=>'rgb('+a.map((v,i)=>Math.round(lerp(v,b[i],clamp(f)))).join(',')+')';
  function terrain() {
    // Ridged multifractal elevation over a diagonal massif. The projected
    // contours and scan lines use the same height samples as the point cloud.
    const peaks=[[570,461,310,182,294],[473,435,233,100,243],[673,424,170,167,243],[819,341,174,161,196],[975,410,144,110,228],[357,303,189,115,128],[352,630,161,143,121],[722,163,300,114,150],[525,115,186,106,103],[249,530,237,133,83],[126,148,136,64,44],[970,106,151,73,63],[831,594,188,128,159]];
    function field(x,z){
      let a=x+26*(noise(x/123+9,z/113)-.5), b=z+32*(noise(x/131,z/133+5)-.5);
      let h=0;
      for(const [u,v,w,d,r] of peaks){
        const inc = r*exp(-pow(((a-u-(b-v)*.68)/w)**2+((b-v+(u-a)*.12)/d)**2,.66)*1.25);h=max(h,inc)+max(0,26-abs(h-inc))**2/104;
      }
      let value=0,m=1,q=0;
      a/=145;b/=145;
      for(let j=0;j<7;j++){
        const ridge=1-abs(noise(a+3.7,b+2.5)*2-1);
        value+=ridge*ridge*m;q+=m;m*=.48;
        const t=a*1.72-b*1.06;b=b*1.72+a*1.06;a=t;
      }
      return h*(.77+value/q*.63)+10*value;
    }
    const colors=Array.from({length:201},(_,n)=>n<105?rgb([157,203,254],[36,109,237],n/105):rgb([36,109,237],[8,36,139],(n-105)/95));
    const grid=1.93,N=557,M=434, heights=[];
    for(let j=0;j<=M;j++){
      let row=[];for(let i=0;i<=N;i++)row.push(field(i*grid-40,j*grid));heights.push(row);
    }
    const skyline=Array(N).fill(Infinity),rows=[];
    for(let j=1;j<M;j++){
      const z=j*grid;
      const row=[];
      for(let i=1;i<N;i++){
        const h=heights[j][i],x=i*grid-40,y=602-z*.395-h;
        const visible=y<=skyline[i]+1.7;
        skyline[i]=min(y,skyline[i]);
        let nx=(heights[j][i-1]-heights[j][i+1])/(grid*2),nz=(heights[j-1][i]-heights[j+1][i])/(grid*2);
        let light=(-nx*1.01+.27+nz*.41)/sqrt(1+nx*nx+nz*nz);
        const strength=clamp(.56-light*.69+(1-z/800)*.12+normal()*.025);
        const opacity=step(42,367,x)*step(592,432,y)*step(800,448,z)*step(-5,74,z)*step(0,30,y);
        row.push({x,y,z,h,visible,strength,opacity});
      }
      rows.push(row);
    }
    
    for(let j=rows.length-1;j>=0;j--){
      const row=rows[j];
      for(let i=0;i<row.length;i++){
        let {x,y,z,h,visible,strength,opacity}=row[i];
        if(!visible||opacity<=0)continue;
        depth=430-z;
        if(!pointOutput&&i&&row[i-1].visible&&j%3===0){
          g.globalAlpha=opacity*(.27+.32*strength);
          line(row[i-1].x,row[i-1].y,x,y,colors[floor(strength*200)],.55);
        }
        g.globalAlpha=clamp(opacity*(.58+rand()*.4)*(.72+strength*.48));
        dot(x+normal()*.52,y+normal()*.65,(.52+rand()*.58)*(.92+strength*.32),colors[floor(strength*200)]);
        if(rand()<.21){g.globalAlpha*=.6;dot(x+normal()*3,y+normal()*3,.4+rand()*.62,colors[floor(strength*200)]);}
        if(rand()<.038){g.globalAlpha*=.65;dot(x+normal()*9,y-rand()*23,.4+rand()*.85,colors[floor(strength*200)]);}
      }
    }
    g.globalAlpha=1;
  }
  if(name==='terrain')terrain();
  // Regular {7,3} tiling of the Poincaré disk. Reflect a seed polygon across
  // circles orthogonal to the disk boundary. All cells use the same metric.
  function disk(){
    const sides=7, a=PI/sides, b=PI/3;
    const radius=sqrt(cos(a+b)/cos(a-b));
    const corner=i=>[radius*cos(2*a*i-PI/2),radius*sin(2*a*i-PI/2)];
    const project=([x,y])=>[500+256*x,310+256*y];
    const center=(p,q)=>{
      const f=(1+p[0]**2+p[1]**2)/2, e=(1+q[0]**2+q[1]**2)/2;
      const det=p[0]*q[1]-p[1]*q[0];
      if (abs(det)<1e-7) return null;
      return [(f*q[1]-e*p[1])/det,(e*p[0]-f*q[0])/det];
    };
    const invert=([x,y],c)=>{
      const scale=(c[0]**2+c[1]**2-1)/((x-c[0])**2+(y-c[1])**2);
      return [c[0]+scale*(x-c[0]),c[1]+scale*(y-c[1])];
    };
    const key=p=>Math.round(p[0]*1e5)+':'+Math.round(p[1]*1e5);
    const seen=new Set(),edges=new Set(),verts=new Set();
    const todo=[{mid:[0,0],poly:Array.from({length:sides},(_,i)=>corner(i))}];
    seen.add('0:0');
    for(let h=0;h<todo.length && h<2200;h++){
      const {mid,poly}=todo[h];
      for(let i=0;i<sides;i++){
        const p=poly[i],q=poly[(i+1)%sides],c=center(p,q),k=[key(p),key(q)].sort().join('/');
        if(edges.has(k))continue;
        edges.add(k);
        // A diameter has no finite circle center. Reflect across its line.
        const phi=atan2(p[1],p[0])*2;
        const mirror=c?v=>invert(v,c):([x,y])=>[cos(phi)*x+sin(phi)*y,sin(phi)*x-cos(phi)*y];
        const next=mirror(mid);
        if(!seen.has(key(next)) && Math.hypot(...next)<.985){
          seen.add(key(next));todo.push({mid:next,poly:poly.map(mirror)});
        }
        const r=c?sqrt(c[0]*c[0]+c[1]*c[1]-1):1, t0=c?atan2(p[1]-c[1],p[0]-c[0]):0;
        let dt=c?atan2(q[1]-c[1],q[0]-c[0])-t0:Math.hypot(p[0]-q[0],p[1]-q[1]);
        if(dt>PI)dt-=2*PI;
        if(dt<-PI)dt+=2*PI;
        const N=Math.ceil(abs(dt*r)*256*2.3),fac=sqrt(1-Math.hypot(...mid));
        const shade=rgb([24,81,216],[8,41,127],fac);
        for(let j=0;j<N;j++){
          const t=t0+dt*(j+rand())/N;
          const [x,y]=project(c?[c[0]+r*cos(t),c[1]+r*sin(t)]:[lerp(p[0],q[0],j/N),lerp(p[1],q[1],j/N)]);
          g.globalAlpha=.48+rand()*.44;
          depth=normal()*.9;
          dot(x+normal()*.43,y+normal()*.43,.51+fac*1.22,shade);
          if(rand()<.17+fac*.6){
            depth=normal()*9;
            g.globalAlpha=.23+rand()*.5;
            dot(x+normal()*7,y+normal()*7,.36+rand()*.98,'#2380FA');
          }
        }
        for(const v of [p,q]){
          if(verts.has(key(v))) continue;
          verts.add(key(v));
          const [x,y]=project(v);
          for(let j=0;j<fac*fac*100+2;j++){
            depth=normal()*6*fac;g.globalAlpha=.6+rand()*.4;
            dot(x+normal()*5*fac,y+normal()*5*fac,1.12+rand()*.82,rand()>.5?'#0e3aa7':'#16b4d8');
          }
        }
      }
    }
    for(let i=0;i<6600;i++){
      const phi=rand()*2*PI, d=258+abs(normal())*13;
      depth=normal()*7;g.globalAlpha=rand()*.58;
      dot(500+cos(phi)*d,310+sin(phi)*d,.52+rand()*.78,'#3988EE');
    }
    g.globalAlpha=1;
  }
  if(name==='disk')disk();
  function tree(){
    const paths=[],tips=[];
    function branch(p, a, tilt, len, radius, n){
      const q=[p[0]+cos(a)*sin(tilt)*len,p[1]+cos(tilt)*len,p[2]+sin(a)*sin(tilt)*len];
      paths.push([p,q,radius]);
      if(n===0){tips.push(q);return;}
      const num=n===5?6:n===4?4:3;
      const phase=rand()*6;
      for(let k=0;k<num;k++){
        const dir=a+(k?phase+k*2*PI/(num-1):normal()*.1),t=k?tilt*.41+.32+rand()*.85:tilt*.85+rand()*.14;
        branch(q,dir,t,len*(.66+rand()*.18),radius*(k?.49:.74),n-1);
      }
    }
    branch([0,0,0],3,.09,124,12,5);
    const emit=(a,b,c,r,k)=>{
      const x=580+1.28*a,y=543-b*.945+c*.08;
      depth=c;
      dot(x,y,r, k);
    };
    const bark=['#162977','#11358e','#104ec8','#2864c5'];
    const leaf=['#102584','#1242c4','#1661e8','#2c81f9','#5899ff','#75baff','#50a1f8','#56bddb'];
    for (const [p,q,r] of paths){
      const num=12+r*52;
      for(let i=0;i<num;i++){
        let t=rand(),a=rand()*PI*2;
        g.globalAlpha=.55+rand()*.44;
        const v=r*(1-t*.44)*(.95+normal()*.15);
        emit(lerp(p[0],q[0],t)+cos(a)*v,lerp(p[1],q[1],t),lerp(p[2],q[2],t)+sin(a)*v,.52+rand()*.84,bark[floor(rand()*4)]);
      }
    }
    tips.sort((a,b)=>a[2]-b[2]);
    for(const [x,y,z] of tips){
      const id=rand()*3+1.2+(y-352)/100;
      for(let k=0;k<68;k++){
        const u=normal(),v=normal(),w=normal();
        g.globalAlpha=.36+.6*rand();
        emit(x+u*23,y+v*17,z+w*21,.5+rand()*1.12,leaf[min(7,max(0,floor(id+v*1.2+rand()-.5)))]);
      }
    }
    depth=0; part=-1;
    for(let i=0;i<2600;i++){
      const x=normal()*118, y=normal()*13;
      g.globalAlpha=rand()*.4;
      dot(580+x,544+y,.5+rand()*.66,leaf[floor(rand()*6)]);
    }
    g.globalAlpha=1;
  }
  function chair(thumb){
    // Project a set of rounded superellipsoids and ruled, tapered supports.
    const points=[];
    const tones=[[[22,60,174],[56,137,254]],[[13,92,140],[53,215,215]],[[22,31,102],[74,107,228]],[[41,72,185],[124,179,255]]];
    const project=(x,y,z,c,f)=>{
      const u=x*.822+z*.57,v=-y*.951-x*.174+z*.251;
      points.push([u,v,-x*.57+z*.822+.31*y,c,clamp(f+normal()*.093)]);
    };
    
    function box(cx,cy,cz,w,h,d,alpha,beta,n,c){
      for(let i=0;i<n;i++){
        let ex=.33;
        let x=rand()*2-1,y=rand()*2-1,z=rand()*2-1;
        let face=i%6;
        if (face<2) x=face===0?-1:1;
        else if (face<4) y=face===2?-1:1;
        else z=face===4?-1:1;
        let p=pow(pow(abs(x),2/ex)+pow(abs(y),2/ex)+pow(abs(z),2/ex),-ex/2);
        x*=p;y*=p;z*=p;
        let f=clamp(.48+.36*y-.18*x+.036*z);
        let X=x*w, Y=y*h,Z=z*d;
        project(cx+X+beta*Y,cy+Y*cos(alpha)-Z*sin(alpha),cz+Z*cos(alpha)+Y*sin(alpha),c,f);
      }
    }
    function support(a,b,r,s,col,n){
      for (let i=0;i<n;i++){
        let v=rand(),t=rand()*PI*2;
        let p=lerp(r,s,v);
        project(lerp(a[0],b[0],v)+cos(t)*p,lerp(a[1],b[1],v),lerp(a[2],b[2],v)+sin(t)*p,col,.46-cos(t)*.39+v*.16);
      }
    }
    box(0,6,0,151,26,139,-.03,0,21400,0);
    box(0,141,-123,157,111,28,-.165,0,23300,3);
    box(0,-23,0,159,12,138,0,0,6000,2);
    for(let i of [-1,1]){
      for(let j of [-1,1])support([i*159,-209,j*138],[i*130,-24,j*106],8,14,2,2660);
      box(i*159,98,1,18,15,135,.018,0,4200,1);
      for(let j of [-1,1])support([i*150,-25,j*99],[i*159,96,j*100],9,9,1,1420);
    }
    points.sort((a,b)=>a[2]-b[2]);
    const scale=thumb?.99:.895;
    const ct=thumb?500:577;
    depth=0; part=-1;
    for(let i=0;i<2800;i++){
      g.globalAlpha=rand()*.28;
      dot(ct+normal()*135,532+normal()*24,.6+rand()*.47,'#558edf');
    }
    for(let [x,y,z,c,f] of points){
      depth=z*scale;part=c;
      g.globalAlpha=.45+rand()*.52;
      dot(ct+x*scale,323+y*scale,.75+rand()*.94,rgb(...tones[c],f));
    }
    g.globalAlpha=1;
  }
  function saddle(){
    const pos=(x,y)=>[500+(x-y)*206,324+(x+y)*71+136*(y*y-x*x)];
    function curve(f,n,col,lw){
      g.strokeStyle=col; g.lineWidth=lw;g.beginPath();
      for(let k=0;k<=n;k++){const [a,b]=f(k/n);if(k)g.lineTo(a,b);else g.moveTo(a,b)}
      g.stroke();
    }
    for(let i=0;i<=40;i++){
      const t=i/20-1;
      curve(u=>pos(t,2*u-1),64,i%4?'#75b3f2':'#1655d4',i%4?1.28:2.2);
      curve(u=>pos(2*u-1,t),64,i%4?'#6598fc':'#193ba7',i%4?1.28:2.2);
    }
    const focus=[[-.65,-.65],[-.31,.13],[.19,.74],[.54,.83],[.25,-.63],[.81,.16]];
    for(let [a,b] of [[0,1],[1,2],[1,3],[0,4],[4,5]]){
      const [x,y]=focus[a],[z,w]=focus[b];
      curve(u=>pos(lerp(x,z,u),lerp(y,w,u)),60,'#1635a3',6);
    }
    for(const [x,y] of focus){let [a,b]=pos(x,y);dot(a,b,16,'#fff');dot(a,b,12,'#154bc3')}
  }
  function cluster(){
    const origin=[495,305], groups=[[271,167,67],[290,438,71],[671,155,54],[692,407,80]];
    for(let [x,y,r] of groups){
      line(...origin,x,y,'#3067de',2.8);
      for(let i=0;i<3;i++){
        const a=atan2(y-origin[1],x-origin[0])+(i-1)*1.13;
        const cx=x+cos(a)*(r+72),cy=y+sin(a)*(r+26);
        line(x,y,cx,cy,'#699aed',1.9);
        for(let k=0;k<147;k++)dot(cx+normal()*25,cy+normal()*20,rand()*2.2+.62,k%2?'#158ad8':'#75aff9');
      }
    }
    for(let [x,y,r] of [...groups,[...origin,56]]){
      for(let k=0;k<2240;k++){
        const a=rand()*6.283,v=2*rand()-1,d=r*sqrt(1-v*v)*(.88+.25*normal());
        const l=cos(a)*d,m=sin(a)*d;
        g.globalAlpha=.55+rand()*.45;
        dot(x+l,y+m*.86,.75+rand()*2,rgb([11,48,159],[90,184,255],.45-(l+m)*.42/r+v*.2));
      }
      g.globalAlpha=1;
    }
  }
  if(name==='tree')tree();
  if(name==='object'||name==='chair')chair(name==='chair');
  if(name==='geometry')saddle();
  if(name==='clusters')cluster();
  return pointOutput ? points3d.slice(0,offset) : can;
}
