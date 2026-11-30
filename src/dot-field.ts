/**
 * Dot Field
 *
 * Turns an image into a field of square dots on a tilted grid. Dots gather on
 * the image's lines and edges, a share of them sheds downwind, and the render
 * loop stops whenever nothing is moving. Honours prefers-reduced-motion by
 * never advancing the clock.
 *
 * Plain WebGL 1, no dependencies. Tune a look in the Studio (index.html) and
 * paste its "Settings only" output into createDotField() or <DotField />.
 */

export type DotFieldImage = string | HTMLImageElement | HTMLCanvasElement | null;

export interface DotFieldOptions {
  /** Light subject on a dark background. Must be same-origin (it is read pixel by pixel). */
  image?: DotFieldImage;
  fit?: "cover" | "contain";
  imageScale?: number;
  /** Shift the image, as a fraction of the canvas (-0.5 to 0.5). */
  offsetX?: number;
  offsetY?: number;
  invert?: boolean;
  blackPoint?: number;
  gamma?: number;
  /** Number of particles. */
  count?: number;
  /**
   * Canvas area in CSS px² that `count` was tuned for. When set, the particle
   * count shrinks with the canvas on smaller screens, so a wide band does not
   * turn solid on a phone. 0 = always use `count`.
   */
  areaRef?: number;
  /** Long side of the brightness map in px. Raise it for wide canvases with fine shapes such as lettering. */
  detail?: number;
  /** 0 = follow brightness, 1 = gather on lines and edges. */
  edge?: number;
  /** Dot pitch in CSS px. */
  cell?: number;
  gridAngle?: number;
  dash?: number;
  /** Wind direction in degrees, 0 = right, 90 = up. */
  wind?: number;
  shed?: number;
  speed?: number;
  flutter?: number;
  /** Updates per second; 60 or more = smooth. */
  fps?: number;
  push?: number;
  /** hover = moves while hovered; always = never stops; pause = always moving, stops while hovered; frozen = still. */
  play?: "hover" | "always" | "pause" | "frozen";
  /** Shadow, mid, light, hot. */
  colors?: [string, string, string, string];
  shading?: number;
  light?: number;
  /** Called once the first frame with dots has been drawn. */
  onReady?: () => void;
  /** Element whose hover, press or focus wakes the field. Defaults to the canvas itself. */
  trigger?: HTMLElement | null;
}

export interface DotFieldHandle {
  update: (next: DotFieldOptions) => void;
  render: () => void;
  destroy: () => void;
}

type Settings = Required<Omit<DotFieldOptions, "onReady" | "trigger">>;

const DEFAULTS: Settings = {
  image: null,
  fit: "cover",
  imageScale: 1,
  offsetX: 0,
  offsetY: 0,
  invert: false,
  blackPoint: 0.04,
  gamma: 1,
  count: 9000,
  areaRef: 0,
  detail: 480,
  edge: 0.75,
  cell: 3,
  gridAngle: 60,
  dash: 0.2,
  wind: 155,
  shed: 0.22,
  speed: 1,
  flutter: 0.02,
  fps: 20,
  push: 0.035,
  play: "hover",
  colors: ["#4f7a12", "#27c552", "#7ff0c4", "#f2fff9"],
  shading: 0.8,
  light: 45,
};

const RESAMPLE: ReadonlyArray<keyof Settings> = [
  "fit",
  "imageScale",
  "offsetX",
  "offsetY",
  "invert",
  "blackPoint",
  "gamma",
  "count",
  "areaRef",
  "detail",
  "edge",
];

const UNIFORMS = [
  "uRes",
  "uMouse",
  "uDir",
  "uRot",
  "uLight",
  "uCell",
  "uTime",
  "uHover",
  "uShed",
  "uSpeed",
  "uSway",
  "uShade",
  "uDash",
  "uPush",
  "uC0",
  "uC1",
  "uC2",
  "uC3",
] as const;

const VERT = [
  "precision highp float;",
  "attribute vec2 aHome;attribute vec4 aRnd;",
  "uniform vec2 uRes,uMouse,uDir,uRot,uLight;",
  "uniform float uCell,uTime,uHover,uShed,uSpeed,uSway,uShade,uDash,uPush;",
  "uniform vec3 uC0,uC1,uC2,uC3;",
  "varying vec4 vCol;",
  "float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}",
  "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
  " return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}",
  "void main(){",
  " float lum=aRnd.x,r1=aRnd.y,r2=aRnd.z,r3=aRnd.w;",
  " vec2 p=aHome;",
  " vec2 dir=vec2(uDir.x,-uDir.y);",
  // flutter: the whole shape bends on a slow noise field
  " vec2 nz=vec2(noise(aHome*3.+vec2(uTime*.35,1.3)),noise(aHome*3.+vec2(6.3,uTime*.3)))-.5;",
  " p+=nz*uSway*(.4+r3);",
  // shedding: a share of the particles leaves home, streams downwind, then respawns
  " float loose=step(1.-uShed,r1);",
  " float life=fract(r2+uTime*(.22+.38*r3)*uSpeed);",
  " float travel=life*life*(.22+.55*r3);",
  " vec2 perp=vec2(-dir.y,dir.x);",
  " vec2 px=p*uRes;",
  " px+=loose*(dir*travel+perp*(noise(vec2(r2*40.,life*3.))-.5)*.10*life)*uRes.x;",
  " float fade=mix(1.,smoothstep(0.,.06,life)*(1.-smoothstep(.4,1.,life)),loose);",
  // dots lean away from the cursor
  " vec2 d=px-uMouse;",
  " px+=normalize(d+1e-4)*uHover*smoothstep(.22,0.,length(d)/uRes.x)*uRes.x*uPush;",
  // snap to a tilted grid; a share sits half a step along the row so pairs merge into dashes
  " vec2 ctr=uRes*.5;vec2 q=px-ctr;",
  " q=vec2(q.x*uRot.x+q.y*uRot.y,-q.x*uRot.y+q.y*uRot.x);",
  " q=(floor(q/uCell)+.5)*uCell;",
  " q.x+=step(1.-uDash,r3)*floor(uCell*.5);",
  " px=floor(ctr+vec2(q.x*uRot.x-q.y*uRot.y,q.x*uRot.y+q.y*uRot.x))+.5;",
  " gl_Position=vec4(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.,0.,1.);",
  " gl_PointSize=max(1.,uCell-max(1.,floor(uCell*.22)));",
  // shading: image brightness, a directional light, and per-dot variation
  " float grad=clamp(dot(aHome-.5,vec2(uLight.x,-uLight.y))*1.06+.5,0.,1.);",
  " float s=clamp(mix(lum,lum*.5+grad*.55,uShade)+(r3-.5)*.30,0.,1.);",
  " vec3 col=mix(uC0,uC1,smoothstep(0.,.38,s));",
  " col=mix(col,uC2,smoothstep(.38,.72,s));",
  " col=mix(col,uC3,smoothstep(.76,1.,s));",
  " float tw=.7+.6*hash(vec2(r2*91.7,floor(uTime*5.+r1*5.)+r3*7.));",
  " float a=clamp((.22+.78*smoothstep(0.,.65,lum))*mix(.55,1.,s)*tw*fade*(.85+.25*uHover),0.,1.);",
  " vCol=vec4(col*a,a);",
  "}",
].join("\n");

const FRAG = "precision mediump float;varying vec4 vCol;void main(){gl_FragColor=vCol;}";

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16) || 0;
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function createDotField(canvas: HTMLCanvasElement, options: DotFieldOptions = {}): DotFieldHandle | null {
  const { onReady, trigger, ...rest } = options;
  const o: Settings = { ...DEFAULTS };
  Object.assign(o, Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)));

  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
  if (!gl) return null;

  const compile = (type: number, src: string): WebGLShader | null => {
    const s = gl.createShader(type);
    if (!s) return null;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  const prog = gl.createProgram();
  if (!vs || !fs || !prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(prog));
    return null;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  const aHome = gl.getAttribLocation(prog, "aHome");
  const aRnd = gl.getAttribLocation(prog, "aRnd");
  gl.enableVertexAttribArray(aHome);
  gl.vertexAttribPointer(aHome, 2, gl.FLOAT, false, 24, 0);
  gl.enableVertexAttribArray(aRnd);
  gl.vertexAttribPointer(aRnd, 4, gl.FLOAT, false, 24, 8);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const U = {} as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
  for (const name of UNIFORMS) U[name] = gl.getUniformLocation(prog, name);

  let source: HTMLImageElement | HTMLCanvasElement | null = null;
  let count = 0;
  let raf = 0;
  let last = 0;
  let clock = 3.7;
  let hover = 0;
  let target = 0;
  let mx = -9999;
  let my = -9999;
  let visible = true;
  let dead = false;
  let aspect = 0;
  let builtArea = 0;
  let dpr = 1;
  let announced = false;
  const reduced =
    typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /** Turn the image into a brightness map, then scatter particles over it. */
  function rebuild(): void {
    count = 0;
    if (!source) return;
    const cw = canvas.clientWidth || 400;
    const ch = canvas.clientHeight || 500;
    const side = Math.max(120, Math.min(2000, Math.round(o.detail)));
    const mw = cw >= ch ? side : Math.max(8, Math.round((side * cw) / ch));
    const mh = cw >= ch ? Math.max(8, Math.round((side * ch) / cw)) : side;
    const map = document.createElement("canvas");
    map.width = mw;
    map.height = mh;
    const ctx = map.getContext("2d");
    const sw = source instanceof HTMLImageElement ? source.naturalWidth : source.width;
    const sh = source instanceof HTMLImageElement ? source.naturalHeight : source.height;
    if (!ctx || !sw || !sh) return;
    const scale = (o.fit === "contain" ? Math.min(mw / sw, mh / sh) : Math.max(mw / sw, mh / sh)) * o.imageScale;
    ctx.drawImage(
      source,
      (mw - sw * scale) / 2 + o.offsetX * mw,
      (mh - sh * scale) / 2 + o.offsetY * mh,
      sw * scale,
      sh * scale
    );
    let px: Uint8ClampedArray;
    try {
      px = ctx.getImageData(0, 0, mw, mh).data;
    } catch {
      console.warn("Dot field: the browser blocked reading this image. Serve it from the same site.");
      return;
    }
    const lum = new Float32Array(mw * mh);
    const bp = Math.min(0.95, o.blackPoint);
    for (let i = 0; i < lum.length; i++) {
      const j = i * 4;
      let l = (0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2]) / 255;
      if (o.invert) l = 1 - l;
      l = (l * (px[j + 3] / 255) - bp) / (1 - bp);
      lum[i] = l > 0 ? Math.pow(l, o.gamma) : 0;
    }

    // Find the lines: outlines, veins, creases. Dots gather there as `edge` rises.
    const raw = new Float32Array(mw * mh);
    const edge = new Float32Array(mw * mh);
    let top = 0;
    for (let y = 1; y < mh - 1; y++) {
      for (let x = 1; x < mw - 1; x++) {
        const q = y * mw + x;
        const gx =
          lum[q - mw + 1] + 2 * lum[q + 1] + lum[q + mw + 1] - lum[q - mw - 1] - 2 * lum[q - 1] - lum[q + mw - 1];
        const gy =
          lum[q + mw - 1] + 2 * lum[q + mw] + lum[q + mw + 1] - lum[q - mw - 1] - 2 * lum[q - mw] - lum[q - mw + 1];
        raw[q] = Math.sqrt(gx * gx + gy * gy);
      }
    }
    for (let y = 1; y < mh - 1; y++) {
      for (let x = 1; x < mw - 1; x++) {
        const q = y * mw + x;
        edge[q] = (raw[q] * 2 + raw[q - 1] + raw[q + 1] + raw[q - mw] + raw[q + mw]) / 6;
        if (edge[q] > top) top = edge[q];
      }
    }
    const norm = top > 0 ? 1 / (top * 0.45) : 0;
    const f = Math.max(0, Math.min(1, o.edge));
    // Sub-linear, so small canvases keep enough dots for the shape to stay legible.
    const fill = o.areaRef > 0 ? Math.min(1, Math.pow((cw * ch) / o.areaRef, 0.7)) : 1;
    const want = Math.max(100, Math.min(60000, Math.round(o.count * fill)));
    const data = new Float32Array(want * 6);
    const cap = want * 200;
    let n = 0;
    let tries = 0;
    while (n < want && tries < cap) {
      tries++;
      const x = Math.random();
      const y = Math.random();
      const q = ((y * mh) | 0) * mw + ((x * mw) | 0);
      let v = lum[q];
      const e = Math.min(1, edge[q] * norm);
      if (v <= 0 && e < 0.05) continue;
      if (Math.random() > (1 - f) * Math.pow(v, 0.7) + f * e * e) continue;
      v = Math.min(1, v + e * f * 0.55);
      const k = n * 6;
      data[k] = x;
      data[k + 1] = y;
      data[k + 2] = v;
      data[k + 3] = Math.random();
      data[k + 4] = Math.random();
      data[k + 5] = Math.random();
      n++;
    }
    count = n;
    gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
    gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
  }

  function setImage(img: DotFieldImage): void {
    if (!img) {
      source = null;
      rebuild();
      kick();
      return;
    }
    if (typeof img === "string") {
      const im = new Image();
      im.onload = () => {
        if (dead) return;
        source = im;
        rebuild();
        kick();
      };
      im.onerror = () => console.warn("Dot field: could not load " + img.slice(0, 80));
      im.src = img;
    } else {
      source = img;
      rebuild();
      kick();
    }
  }

  function resize(): boolean {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!cw || !ch) return false;
    const w = Math.round(cw * dpr);
    const h = Math.round(ch * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const a = cw / ch;
    const area = cw * ch;
    const resized = o.areaRef > 0 && builtArea > 0 && Math.abs(area - builtArea) / builtArea > 0.2;
    if (Math.abs(a - aspect) > 0.01 || resized) {
      aspect = a;
      builtArea = area;
      rebuild();
    }
    return true;
  }

  function draw(t: number): void {
    const g = gl!;
    const a = (o.wind * Math.PI) / 180;
    const ga = (-o.gridAngle * Math.PI) / 180;
    const li = (o.light * Math.PI) / 180;
    g.viewport(0, 0, canvas.width, canvas.height);
    g.clearColor(0, 0, 0, 0);
    g.clear(g.COLOR_BUFFER_BIT);
    if (!count) return;
    g.uniform2f(U.uRes, canvas.width, canvas.height);
    g.uniform2f(U.uMouse, mx * dpr, my * dpr);
    g.uniform2f(U.uDir, Math.cos(a), Math.sin(a));
    g.uniform2f(U.uRot, Math.cos(ga), Math.sin(ga));
    g.uniform2f(U.uLight, Math.cos(li), Math.sin(li));
    g.uniform1f(U.uCell, Math.max(2, Math.round(o.cell * dpr)));
    g.uniform1f(U.uTime, t);
    g.uniform1f(U.uHover, hover);
    g.uniform1f(U.uShed, o.shed);
    g.uniform1f(U.uSpeed, o.speed);
    g.uniform1f(U.uSway, o.flutter);
    g.uniform1f(U.uShade, o.shading);
    g.uniform1f(U.uDash, o.dash);
    g.uniform1f(U.uPush, o.push);
    g.uniform3fv(U.uC0, rgb(o.colors[0]));
    g.uniform3fv(U.uC1, rgb(o.colors[1]));
    g.uniform3fv(U.uC2, rgb(o.colors[2]));
    g.uniform3fv(U.uC3, rgb(o.colors[3]));
    g.drawArrays(g.POINTS, 0, count);
    if (!announced) {
      announced = true;
      onReady?.();
    }
  }

  const stepped = (): number => (o.fps >= 60 ? clock : Math.floor(clock * o.fps) / o.fps);

  /** The loop only runs while something is moving; at rest it costs nothing. */
  function frame(now: number): void {
    raf = 0;
    if (dead) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const tau = target > hover ? 0.22 : 0.7; // quick in, slow out
    hover += (target - hover) * (1 - Math.exp(-dt / tau));
    const rate =
      reduced || o.play === "frozen" ? 0 : o.play === "always" ? 1 : o.play === "pause" ? 1 - hover : hover;
    clock += dt * rate;
    if (resize()) draw(stepped());
    if (visible && (rate > 0.003 || Math.abs(target - hover) > 0.003)) raf = requestAnimationFrame(frame);
  }
  function kick(): void {
    if (!raf && !dead) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function move(e: PointerEvent): void {
    const r = canvas.getBoundingClientRect();
    const k = r.width ? canvas.clientWidth / r.width : 1;
    mx = (e.clientX - r.left) * k;
    my = (e.clientY - r.top) * k;
  }
  const onEnter = (e: PointerEvent): void => {
    target = 1;
    move(e);
    kick();
  };
  const onMove = (e: PointerEvent): void => move(e);
  const onLeave = (): void => {
    target = 0;
    mx = my = -9999;
    kick();
  };
  const onFocus = (): void => {
    target = 1;
    kick();
  };
  // The wake zone is the canvas, or a wider element such as the card around it.
  const zone: HTMLElement = trigger ?? canvas;
  zone.addEventListener("pointerenter", onEnter);
  zone.addEventListener("pointerdown", onEnter);
  zone.addEventListener("pointermove", onMove);
  zone.addEventListener("pointerleave", onLeave);
  zone.addEventListener("pointercancel", onLeave);
  zone.addEventListener("focusin", onFocus);
  zone.addEventListener("focusout", onLeave);

  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(kick) : null;
  ro?.observe(canvas);
  const io =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => {
          visible = entries[0]?.isIntersecting ?? true;
          if (visible) kick();
        })
      : null;
  io?.observe(canvas);

  setImage(o.image);
  kick();

  return {
    update(next) {
      let again = false;
      let img = false;
      for (const [key, value] of Object.entries(next) as [keyof DotFieldOptions, unknown][]) {
        if (value === undefined || key === "onReady" || key === "trigger" || !(key in DEFAULTS)) continue;
        const k = key as keyof Settings;
        if (k === "image") {
          if (value !== o.image) img = true;
        } else if (RESAMPLE.includes(k) && value !== o[k]) {
          again = true;
        }
        (o as Record<string, unknown>)[k] = value;
      }
      if (img) setImage(o.image);
      else if (again) rebuild();
      kick();
    },
    render() {
      if (resize()) draw(stepped());
    },
    destroy() {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      io?.disconnect();
      zone.removeEventListener("pointerenter", onEnter);
      zone.removeEventListener("pointerdown", onEnter);
      zone.removeEventListener("pointermove", onMove);
      zone.removeEventListener("pointerleave", onLeave);
      zone.removeEventListener("pointercancel", onLeave);
      zone.removeEventListener("focusin", onFocus);
      zone.removeEventListener("focusout", onLeave);
    },
  };
}
