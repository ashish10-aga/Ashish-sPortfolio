'use client';
import { useEffect, useRef } from 'react';

const FRAG = `precision highp float; uniform vec2 r; uniform float t; uniform vec2 m;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 uv=gl_FragCoord.xy/r; vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
  vec2 q=p*13.; vec2 d=min(fract(q),1.-fract(q)); float line=1.-smoothstep(0.,.035,min(d.x,d.y));
  float flow=n(p*2.2+vec2(t*.05,-t*.03)); float flow2=n(p*5.+vec2(-t*.04,t*.02));
  vec3 col=vec3(.022,.026,.04);
  col+=vec3(.14,.08,.30)*pow(flow,2.4)*.55;
  col+=vec3(.05,.10,.22)*pow(flow2,3.)*.5;
  col+=line*vec3(.35,.5,.95)*(.05+.10*flow);
  float md=length((uv-m)*vec2(r.x/r.y,1.)); col+=vec3(.25,.3,.7)*exp(-md*5.)*.22; col+=line*exp(-md*4.)*vec3(.5,.6,1.)*.25;
  float sc=sin(gl_FragCoord.y*1.6+t*40.)*.5+.5; col*=.97+.03*sc;
  col*=smoothstep(1.35,.25,length(uv-.5)*1.3);
  gl_FragColor=vec4(col,1.);
}`;

/** One full-screen fragment shader: slow aurora, hairline grid, light that follows the pointer. No libraries, one draw call. */
export function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return; const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) return;
    const mk = (t: number, s: string) => { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); return sh; };
    const pr = gl.createProgram()!; gl.attachShader(pr, mk(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = { r: gl.getUniformLocation(pr, 'r'), t: gl.getUniformLocation(pr, 't'), m: gl.getUniformLocation(pr, 'm') };
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 }; const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const size = () => { cv.width = Math.floor(innerWidth * dpr); cv.height = Math.floor(innerHeight * dpr); gl.viewport(0, 0, cv.width, cv.height); };
    size(); addEventListener('resize', size);
    const mv = (e: PointerEvent) => { mouse.tx = e.clientX / innerWidth; mouse.ty = 1 - e.clientY / innerHeight; }; addEventListener('pointermove', mv);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; let raf = 0, last = 0; const t0 = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame); if (document.hidden || now - last < 28) return; last = now; // about 35 fps is plenty for a slow field
      mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08;
      gl.uniform2f(U.r, cv.width, cv.height); gl.uniform1f(U.t, reduced ? 3 : (now - t0) / 1000); gl.uniform2f(U.m, mouse.x, mouse.y); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('pointermove', mv); };
  }, []);
  return <canvas ref={ref} className="sg-bg" aria-hidden="true" />;
}
