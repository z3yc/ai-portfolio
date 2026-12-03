/** Original CPU-rendered 3D mesh. No downloaded model, portrait, or runtime dependency. */
type Vec3 = [number, number, number];
type Material = 'shell' | 'visor' | 'seam' | 'metal' | 'vent';
type Face = { points: Vec3[]; normal: Vec3; material: Material };
const normalize = (v: Vec3): Vec3 => { const n = Math.hypot(...v) || 1; return [v[0]/n,v[1]/n,v[2]/n]; };
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];

export function initHeroScene(canvas: HTMLCanvasElement, reducedMotion: MediaQueryList) {
  if (reducedMotion.matches) return () => {};
  const context = canvas.getContext('2d', { alpha: true });
  const container = canvas.parentElement;
  if (!context || !container) return () => {};
  const ctx = context;
  const faces: Face[] = [];
  const wires: Vec3[][] = [];
  function surface(rows: number, cols: number, point: (u:number,v:number)=>Vec3, material:(u:number,v:number)=>Material) {
    const grid: Vec3[][] = [];
    for(let i=0;i<=rows;i++) {grid[i]=[]; for(let j=0;j<=cols;j++) grid[i][j]=point(i/rows,j/cols);}
    for(let i=0;i<rows;i++) for(let j=0;j<cols;j++) {
      const a=grid[i][j],b=grid[i][j+1],c=grid[i+1][j],d=grid[i+1][j+1];
      const add=(points:Vec3[])=>{const n=normalize(cross([points[1][0]-points[0][0],points[1][1]-points[0][1],points[1][2]-points[0][2]],[points[2][0]-points[0][0],points[2][1]-points[0][1],points[2][2]-points[0][2]]));faces.push({points,normal:n,material:material((i+.5)/rows,(j+.5)/cols)});};
      add([a,b,c]); add([b,d,c]);
    }
    return grid;
  }
  // A shaped crown, inset wraparound visor and flared jaw create a head, not a sphere.
  const headPoint=(u:number,v:number):Vec3=>{
    const t=.045+u*2.68, p=v*Math.PI*2;
    const y=-Math.cos(t)*1.52;
    let radius=Math.sin(t);
    if(y>.42) radius*=1.03+(y-.42)*.1;
    const front=Math.max(0,Math.cos(p));
    let z=radius*Math.cos(p)*.94;
    if(y>-.33&&y<.38) z+=front*.09;
    if(y>.4) z+=front*(.17+Math.sin((y-.4)*2)*.07);
    return [radius*Math.sin(p)*1.08,y,z];
  };
  const material=(u:number,v:number):Material=>{
    const t=.045+u*2.68,p=v*Math.PI*2,y=-Math.cos(t)*1.52,front=Math.cos(p);
    if((y>-.43&&y<-.36&&front>-.08)||(y>.32&&y<.39&&front>.05)) return 'seam';
    if(y>-.36&&y<.33&&front>.12) return 'visor';
    if(y<-.74&&Math.abs(Math.sin(p+.18))<.065&&front>.1) return 'vent';
    if(y>.56&&y<.98&&front>.75&&Math.floor((y-.56)*28)%3!==0) return 'vent';
    if(y>1.1) return 'metal';
    return 'shell';
  };
  const headGrid=surface(72,96,headPoint,material);
  for(let j=0;j<96;j+=12){const line:Vec3[]=[];for(let i=1;i<=34;i++)line.push(headGrid[i][j]);wires.push(line);}
  for(let i=5;i<34;i+=6)wires.push(headGrid[i]);
  // Reflective side assemblies have separate geometry and real parallax.
  for(const side of [-1,1]) {
    surface(16,48,(u,v)=>{const a=u*Math.PI*2,b=v*Math.PI*2,r=.36+.085*Math.cos(a);return [side*(1.025+.085*Math.sin(a)),.04+r*Math.sin(b)*1.13,-.08+r*Math.cos(b)];},()=> 'metal');
    surface(16,48,(u,v)=>{const a=u*Math.PI,b=v*Math.PI*2;return [side*(1.06+Math.cos(a)*.065),.04+Math.sin(a)*Math.sin(b)*.34,-.08+Math.sin(a)*Math.cos(b)*.3];},(u)=>u<.38?'vent':'shell');
  }
  surface(8,44,(u,v)=>{const y=1.12+u*.48,p=v*Math.PI*2,r=.54-.035*Math.cos(u*Math.PI);return [r*Math.sin(p),y,-.06+r*Math.cos(p)*.85];},(u)=>Math.floor(u*16)%2===0?'seam':'metal');
  let width=0,height=0,dpr=1,raf=0,visible=true,lastFrame=0;
  let targetX=0,targetY=0,rotationX=0,rotationY=0;
  const rotate=(v:Vec3,yaw:number,pitch:number):Vec3=>{const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);const x=v[0]*cy+v[2]*sy,z=-v[0]*sy+v[2]*cy;return [x,v[1]*cx-z*sx,v[1]*sx+z*cx];};
  const project=(v:Vec3):[number,number]=>{const f=5.8/(5.8-v[2]);const s=Math.min(width/3.15,height/3.8);return [width*.5+v[0]*s*f,height*.48+v[1]*s*f];};
  const bases:Record<Material,Vec3>={shell:[186,218,12],visor:[28,43,32],seam:[22,31,19],metal:[123,137,98],vent:[40,54,24]};
  const light=normalize([-.65,-.85,1.4]);
  function draw(time:number) {
    raf=0;if(!visible||document.hidden||reducedMotion.matches)return;
    if(time-lastFrame<40){raf=requestAnimationFrame(draw);return;}lastFrame=time;
    rotationX+=(targetX-rotationX)*.065;rotationY+=(targetY-rotationY)*.065;
    const yaw=.66+rotationX*.24+Math.sin(time*.00018)*.035,pitch=-.07+rotationY*.12;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    const transformed=faces.map(face=>{const points=face.points.map(p=>rotate(p,yaw,pitch));return {points,normal:rotate(face.normal,yaw,pitch),material:face.material,z:(points[0][2]+points[1][2]+points[2][2])/3};}).filter(f=>f.normal[2]>-.15).sort((a,b)=>a.z-b.z);
    for(const face of transformed){
      const n=face.normal;const diffuse=Math.max(0,n[0]*light[0]+n[1]*light[1]+n[2]*light[2]);
      const spec=Math.pow(Math.max(0,n[0]*-.28+n[1]*-.35+n[2]*.89),face.material==='visor'?46:32);
      const base=bases[face.material];const strength=.38+diffuse*.7;
      let reflection=0;if(face.material==='visor'||face.material==='metal')reflection=Math.pow(Math.max(0,1-Math.abs(n[1]+.29)*6),5)*.4;
      const color=base.map((c,i)=>Math.min(255,Math.round(c*strength+spec*(i===2?125:100)+reflection*(i===2?130:160))));
      const fill=`rgb(${color.join(',')})`;
      const p=face.points.map(project);ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);ctx.lineTo(p[1][0],p[1][1]);ctx.lineTo(p[2][0],p[2][1]);ctx.closePath();ctx.fillStyle=fill;ctx.strokeStyle=fill;ctx.lineWidth=.6;ctx.fill();ctx.stroke();
    }
    ctx.strokeStyle='rgba(45,64,22,.23)';ctx.lineWidth=.65;
    for(const line of wires){ctx.beginPath();let drawing=false;for(const point of line){const p=rotate(point,yaw,pitch);if(p[2]<.12){drawing=false;continue;}const [x,y]=project(p);if(!drawing){ctx.moveTo(x,y);drawing=true;}else ctx.lineTo(x,y);}ctx.stroke();}
    container!.classList.add('canvas-ready');raf=requestAnimationFrame(draw);
  }
  const schedule=()=>{if(!raf&&visible&&!document.hidden&&!reducedMotion.matches)raf=requestAnimationFrame(draw);};
  const resize=()=>{const rect=container.getBoundingClientRect();width=rect.width;height=rect.height;dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);schedule();};
  const pointer=(event:PointerEvent)=>{targetX=(event.clientX/window.innerWidth-.5)*2;targetY=(event.clientY/window.innerHeight-.5)*2;schedule();};
  const reset=()=>{targetX=targetY=0;};
  const visibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;}else schedule();};
  const motion=()=>{if(reducedMotion.matches){cancelAnimationFrame(raf);raf=0;container.classList.remove('canvas-ready');}else schedule();};
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)schedule();else{cancelAnimationFrame(raf);raf=0;}},{rootMargin:'150px'});observer.observe(container);
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(container);
  window.addEventListener('pointermove',pointer,{passive:true});document.documentElement.addEventListener('pointerleave',reset);document.addEventListener('visibilitychange',visibility);reducedMotion.addEventListener('change',motion);resize();
  return ()=>{cancelAnimationFrame(raf);observer.disconnect();resizeObserver.disconnect();window.removeEventListener('pointermove',pointer);document.documentElement.removeEventListener('pointerleave',reset);document.removeEventListener('visibilitychange',visibility);reducedMotion.removeEventListener('change',motion);};
}
