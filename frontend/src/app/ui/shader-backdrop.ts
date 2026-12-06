import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { prefersReducedMotion } from './motion';

// Fond de la page d'accueil : un shader plein écran (nébuleuse, étoiles, limbe de planète).
// Comme l'exemple « vGPU uniforms » de Motion, ses uniforms sont animés côté JS :
// la souris (suivie avec un ressort), le scroll et une « énergie » qui monte quand on bouge.
// WebGL plutôt que WebGPU pour marcher sur tous les navigateurs ; sans WebGL, un dégradé CSS.

const VERTEX = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

const FRAGMENT = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_scroll;
uniform float u_energy;

// Hash sans sin() (Dave Hoskins) : fract(sin(x)) perd en précision sur certains GPU et dessine des blocs
float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 rot = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = rot * p + 3.7; a *= 0.5; }
  return v;
}
float stars(vec2 uv, float scale) {
  vec2 g = uv * scale;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float h = hash(id);
  vec2 o = vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5;
  float d = length(f - o * 0.7);
  float tw = 0.6 + 0.4 * sin(u_time * (1.0 + h * 3.0) + h * 40.0);
  return step(0.93, h) * smoothstep(0.06, 0.0, d) * tw;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.y;
  vec2 m = (u_mouse - 0.5) * vec2(u_res.x / u_res.y, 1.0);
  float t = u_time * 0.05;

  // Parallaxe : la souris et le scroll décalent les couches à des vitesses différentes
  vec2 p = uv + m * 0.06 + vec2(0.0, u_scroll * 0.25);
  vec2 q = vec2(fbm(p * 1.6 + t), fbm(p * 1.6 - t + 4.0));
  float n = fbm(p * 1.8 + q * (1.4 + u_energy * 0.8) + vec2(t * 2.0, 0.0));

  vec3 deep = vec3(0.012, 0.016, 0.03);
  vec3 blue = vec3(0.16, 0.36, 0.72);
  vec3 cyan = vec3(0.45, 0.72, 1.0);
  vec3 col = deep;
  col = mix(col, blue * 0.55, smoothstep(0.45, 0.85, n) * 0.75);
  col += cyan * pow(smoothstep(0.62, 0.95, n), 3.0) * (0.35 + u_energy * 0.4);

  // Halo qui suit la souris
  float halo = exp(-length(uv - m) * 3.2);
  col += blue * halo * (0.10 + u_energy * 0.18);

  vec2 sp = uv + m * 0.02;
  col += vec3(stars(sp, 60.0)) * 0.9 + vec3(stars(sp + 5.0, 120.0)) * 0.5;

  // Limbe d'une planète en bas à droite, façon photo orbitale
  vec2 c = vec2(0.85, -1.32 + u_scroll * 0.4);
  float r = length(uv - c);
  float limb = smoothstep(1.02, 1.0, r);
  float rim = exp(-abs(r - 1.0) * 40.0);
  col = mix(col, vec3(0.0), limb * 0.92);
  col += cyan * rim * 0.9 + blue * exp(-abs(r - 1.0) * 9.0) * 0.35;

  // Vignettage
  col *= 1.0 - 0.45 * dot(uv * 0.8, uv * 0.8);
  gl_FragColor = vec4(col, 1.0);
}
`;

@Component({
  selector: 'app-shader-backdrop',
  template: `<canvas #canvas></canvas>`,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      position: absolute;
      inset: 0;
      display: block;
      overflow: hidden;
      background:
        radial-gradient(ellipse at 70% 110%, rgba(74, 138, 214, 0.35), transparent 55%),
        radial-gradient(ellipse at 30% 20%, rgba(40, 70, 130, 0.25), transparent 60%), #040508;
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
    }
  `,
})
export class ShaderBackdrop {
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const canvas = this.canvas().nativeElement;
      const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
      if (!gl) return; // le dégradé CSS du :host reste visible

      const program = buildProgram(gl);
      if (!program) return;
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      const u = {
        res: gl.getUniformLocation(program, 'u_res'),
        time: gl.getUniformLocation(program, 'u_time'),
        mouse: gl.getUniformLocation(program, 'u_mouse'),
        scroll: gl.getUniformLocation(program, 'u_scroll'),
        energy: gl.getUniformLocation(program, 'u_energy'),
      };

      // Valeurs animées : la cible bouge d'un coup, la valeur affichée la rejoint en ressort
      const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, vx: 0, vy: 0 };
      let energy = 0;
      let targetEnergy = 0;
      let scroll = 0;

      const resize = () => {
        const dpr = Math.min(devicePixelRatio || 1, 1.5);
        canvas.width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
        canvas.height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
      };
      const onMove = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect();
        mouse.tx = (e.clientX - r.left) / r.width;
        mouse.ty = 1 - (e.clientY - r.top) / r.height;
        targetEnergy = 1;
      };

      const reduced = prefersReducedMotion();
      let frame = 0;
      let visible = true;
      const start = performance.now();
      const draw = (now: number) => {
        // Ressort (raideur 120, amortissement 18) intégré à pas fixe
        const dt = 1 / 60;
        for (const axis of ['x', 'y'] as const) {
          const v = axis === 'x' ? 'vx' : 'vy';
          const t = axis === 'x' ? 'tx' : 'ty';
          const force = 120 * (mouse[t] - mouse[axis]) - 18 * mouse[v];
          mouse[v] += force * dt;
          mouse[axis] += mouse[v] * dt;
        }
        energy += (targetEnergy - energy) * 0.06;
        targetEnergy *= 0.96;
        scroll += (Math.min(scrollY / innerHeight, 1.5) - scroll) * 0.1;

        gl.uniform2f(u.res, canvas.width, canvas.height);
        gl.uniform1f(u.time, reduced ? 12 : (now - start) / 1000);
        gl.uniform2f(u.mouse, mouse.x, mouse.y);
        gl.uniform1f(u.scroll, scroll);
        gl.uniform1f(u.energy, energy);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!reduced && visible) frame = requestAnimationFrame(draw);
      };

      const observer = new ResizeObserver(resize);
      observer.observe(canvas);
      // Hors écran (on a scrollé plus bas), on arrête de dessiner
      const io = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        cancelAnimationFrame(frame);
        if (visible) frame = requestAnimationFrame(draw);
      });
      io.observe(canvas);
      addEventListener('pointermove', onMove, { passive: true });
      resize();
      frame = requestAnimationFrame(draw);

      destroyRef.onDestroy(() => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        io.disconnect();
        removeEventListener('pointermove', onMove);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      });
    });
  }
}

function buildProgram(gl: WebGLRenderingContext): WebGLProgram | null {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('Shader :', gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  };
  const vs = compile(gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vs || !fs) return null;
  const program = gl.createProgram()!;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  return program;
}
