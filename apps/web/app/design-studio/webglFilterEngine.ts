"use client";

// ============================================================================
// WEBGL2 GPU FILTER & LIQUIFY ENGINE (GIAI ĐOẠN 4 — 0Đ · 0 DEPENDENCY)
// Tăng tốc phần cứng GPU cho ảnh độ phân giải lớn (>2000px – 4096px):
// - 2-pass Separable Gaussian Blur (O(R) thay vì O(R²))
// - 1-pass Color Adjust (Brightness, Contrast, Gamma/Levels, RGB Balance, Hue/Sat)
// - 1-pass Distort (Wave, Twirl, Spherize, Pixelate, Vignette, 3D Anaglyph)
// - 1-pass Convolution 3×3 (Sharpen, Emboss, Find Edges) & Tone Effects
// - Ping-Pong FBO Liquify GPU 60 FPS (Forward Warp, Bloat, Pucker, Twirl CW/CCW)
// Tự động fallback về CPU 2D nếu thiết bị không có WebGL2 hoặc mất context.
// ============================================================================

export interface WebGl2GpuInfo {
  supported: boolean;
  renderer: string;
  maxTextureSize: number;
}

export interface GpuColorAdjustParams {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  hue: number; // -180..180
  redShift: number; // -60..60
  greenShift: number; // -60..60
  blueShift: number; // -60..60
  gamma: number; // 0.4..2.4
}

export type GpuFilterName =
  | "gaussian-blur"
  | "sharpen"
  | "emboss"
  | "find-edges"
  | "invert"
  | "desaturate"
  | "posterize"
  | "threshold"
  | "solarize"
  | "vignette"
  | "pixelate"
  | "wave"
  | "twirl"
  | "spherize"
  | "3d-anaglyph";

export type LiquifyBrushMode =
  | "push"
  | "bloat"
  | "pucker"
  | "twirl-cw"
  | "twirl-ccw";

const FULLSCREEN_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[4](
  vec2(-1.0, -1.0),
  vec2( 1.0, -1.0),
  vec2(-1.0,  1.0),
  vec2( 1.0,  1.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const COLOR_ADJUST_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform float uBrightness;
uniform float uContrastFactor;
uniform float uSaturation;
uniform float uHueRad;
uniform vec3 uRgbShift;
uniform float uInvGamma;
out vec4 fragColor;

vec3 rgb2hsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  float e = 1.0e-10;
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

void main() {
  vec4 px = texture(uTex, vUv);
  if (px.a <= 0.001) {
    fragColor = px;
    return;
  }
  vec3 col = px.rgb;

  // Hue / Saturation
  if (abs(uHueRad) > 0.0001 || abs(uSaturation - 1.0) > 0.0001) {
    vec3 hsv = rgb2hsv(col);
    hsv.x = fract(hsv.x + uHueRad / 6.2831853);
    hsv.y = clamp(hsv.y * uSaturation, 0.0, 1.0);
    col = hsv2rgb(hsv);
  }

  // Brightness + RGB Color Balance
  col = col + vec3(uBrightness) + uRgbShift;

  // Contrast
  col = (col - 0.5) * uContrastFactor + 0.5;
  col = clamp(col, 0.0, 1.0);

  // Gamma (Levels Midtones)
  if (abs(uInvGamma - 1.0) > 0.0001) {
    col = pow(col, vec3(uInvGamma));
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), px.a);
}`;

const GAUSSIAN_BLUR_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uDir;
uniform float uRadius;
out vec4 fragColor;

void main() {
  // 13-tap separable Gaussian kernel (mượt cả khi bán kính lớn)
  const float weights[7] = float[7](
    0.19648255, 0.17571363, 0.12098536, 0.06475880,
    0.02699548, 0.00876415, 0.00221592
  );
  vec4 acc = texture(uTex, vUv) * weights[0];
  float wSum = weights[0];
  float stepMul = max(0.35, uRadius / 4.5);
  for (int i = 1; i < 7; i++) {
    vec2 off = uDir * (float(i) * stepMul);
    float w = weights[i];
    acc += texture(uTex, clamp(vUv + off, 0.0, 1.0)) * w;
    acc += texture(uTex, clamp(vUv - off, 0.0, 1.0)) * w;
    wSum += 2.0 * w;
  }
  fragColor = acc / wSum;
}`;

const CONVOLVE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uTexel;
uniform float uKernel[9];
uniform float uBias;
out vec4 fragColor;

void main() {
  vec4 center = texture(uTex, vUv);
  if (center.a <= 0.001) {
    fragColor = center;
    return;
  }
  vec3 acc = vec3(0.0);
  int ki = 0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 uv = clamp(vUv + vec2(float(x), float(y)) * uTexel, 0.0, 1.0);
      acc += texture(uTex, uv).rgb * uKernel[ki];
      ki++;
    }
  }
  fragColor = vec4(clamp(acc + vec3(uBias), 0.0, 1.0), center.a);
}`;

const FX_FILTER_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform int uMode;
out vec4 fragColor;

// uMode:
// 1=invert, 2=desaturate, 3=posterize, 4=threshold, 5=solarize,
// 6=vignette, 7=pixelate, 8=wave, 9=twirl, 10=spherize, 11=3d-anaglyph
void main() {
  vec2 uv = vUv;
  if (uMode == 7) {
    float block = max(6.0, floor(min(uSize.x, uSize.y) / 48.0));
    vec2 grid = max(vec2(1.0), floor(uSize / block));
    uv = (floor(uv * grid) + 0.5) / grid;
    fragColor = texture(uTex, uv);
    return;
  }

  if (uMode == 8) {
    vec2 px = uv * uSize;
    px.x += sin(px.y * 0.045) * 10.0;
    px.y += cos(px.x * 0.045) * 6.0;
    fragColor = texture(uTex, clamp(px / uSize, 0.0, 1.0));
    return;
  }

  if (uMode == 9 || uMode == 10) {
    vec2 px = uv * uSize;
    vec2 c = uSize * 0.5;
    float maxR = min(uSize.x, uSize.y) * 0.48;
    vec2 d = px - c;
    float dist = length(d);
    if (dist < maxR && dist > 0.001) {
      float frac = 1.0 - dist / maxR;
      if (uMode == 9) {
        float ang = atan(d.y, d.x) + frac * frac * 1.9;
        px = c + vec2(cos(ang), sin(ang)) * dist;
      } else {
        float nr = pow(dist / maxR, 0.72) * maxR;
        px = c + (d / dist) * nr;
      }
    }
    fragColor = texture(uTex, clamp(px / uSize, 0.0, 1.0));
    return;
  }

  if (uMode == 11) {
    float shift = max(4.0, floor(uSize.x * 0.008)) / max(1.0, uSize.x);
    float r = texture(uTex, vec2(max(0.0, uv.x - shift), uv.y)).r;
    vec4 gA = texture(uTex, uv);
    float b = texture(uTex, vec2(min(1.0, uv.x + shift), uv.y)).b;
    fragColor = vec4(r, gA.g, b, gA.a);
    return;
  }

  vec4 px = texture(uTex, uv);
  if (px.a <= 0.001 && uMode != 6) {
    fragColor = px;
    return;
  }
  vec3 col = px.rgb;

  if (uMode == 1) {
    col = 1.0 - col;
  } else if (uMode == 2) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = vec3(lum);
  } else if (uMode == 3) {
    col = floor(col * 4.0 + 0.5) / 4.0;
  } else if (uMode == 4) {
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = vec3(lum >= 0.5 ? 1.0 : 0.0);
  } else if (uMode == 5) {
    col = vec3(
      col.r > 0.5 ? 1.0 - col.r : col.r,
      col.g > 0.5 ? 1.0 - col.g : col.g,
      col.b > 0.5 ? 1.0 - col.b : col.b
    );
  } else if (uMode == 6) {
    vec2 p = (uv - 0.5) * vec2(uSize.x / max(1.0, min(uSize.x, uSize.y)), uSize.y / max(1.0, min(uSize.x, uSize.y)));
    float dist = length(p);
    float vig = smoothstep(0.25, 0.78, dist) * 0.68;
    col = mix(col, vec3(0.0), vig);
    fragColor = vec4(col, max(px.a, vig));
    return;
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), px.a);
}`;

const LIQUIFY_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uSize;
uniform vec2 uCenter;   // pixel coords (origin top-left)
uniform vec2 uDelta;    // drag delta in pixel coords
uniform float uRadius;  // pixel radius
uniform float uStrength; // 0.05..1.0
uniform int uMode;      // 0=push, 1=bloat, 2=pucker, 3=twirl-cw, 4=twirl-ccw
out vec4 fragColor;

void main() {
  // vUv.y = 0 ở đáy, 1 ở đỉnh khi đọc từ FBO, khớp với tọa độ ảnh đã flipY
  vec2 px = vec2(vUv.x * uSize.x, (1.0 - vUv.y) * uSize.y);
  vec2 d = px - uCenter;
  float dist = length(d);

  if (dist >= uRadius || uRadius <= 1.0) {
    fragColor = texture(uTex, vUv);
    return;
  }

  float norm = dist / uRadius;
  // Đường cong suy giảm mượt chuẩn Photoshop Liquify (Gaussian-like smoothstep)
  float falloff = pow(1.0 - norm * norm, 2.0);
  vec2 srcPx = px;

  if (uMode == 0) {
    // Forward Warp (Đẩy ảnh theo hướng kéo chuột)
    srcPx = px - uDelta * falloff * uStrength;
  } else if (uMode == 1) {
    // Bloat (Phồng to ra ngoài)
    srcPx = uCenter + d * (1.0 - 0.22 * falloff * uStrength);
  } else if (uMode == 2) {
    // Pucker (Thu nhỏ vào tâm)
    srcPx = uCenter + d * (1.0 + 0.28 * falloff * uStrength);
  } else {
    // Twirl CW / CCW
    float dir = uMode == 3 ? -1.0 : 1.0;
    float angle = dir * falloff * 0.45 * uStrength;
    float s = sin(angle);
    float c = cos(angle);
    srcPx = uCenter + vec2(d.x * c - d.y * s, d.x * s + d.y * c);
  }

  vec2 srcUv = clamp(vec2(srcPx.x / uSize.x, 1.0 - srcPx.y / uSize.y), 0.0, 1.0);
  fragColor = texture(uTex, srcUv);
}`;

class WebGl2FilterRuntime {
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private programs = new Map<string, WebGLProgram>();
  private vao: WebGLVertexArrayObject | null = null;
  private info: WebGl2GpuInfo | null = null;
  private lost = false;

  public getGpuInfo(): WebGl2GpuInfo {
    if (this.info) return this.info;
    const gl = this.ensureGl();
    if (!gl) {
      this.info = { supported: false, renderer: "CPU 2D Fallback", maxTextureSize: 0 };
      return this.info;
    }
    let renderer = "WebGL2 GPU";
    try {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      if (ext) {
        const raw = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
        if (typeof raw === "string" && raw.trim()) {
          renderer = raw.trim();
        }
      }
    } catch {
      // bỏ qua trên trình duyệt ẩn thông tin GPU
    }
    const maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;
    this.info = { supported: true, renderer, maxTextureSize };
    return this.info;
  }

  public ensureGl(): WebGL2RenderingContext | null {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return null;
    }
    if (this.gl && !this.lost && !this.gl.isContextLost()) {
      return this.gl;
    }
    try {
      const canvas = document.createElement("canvas");
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        this.lost = true;
        this.programs.clear();
        this.vao = null;
      });
      canvas.addEventListener("webglcontextrestored", () => {
        this.lost = false;
      });
      const gl = canvas.getContext("webgl2", {
        alpha: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
      });
      if (!gl) return null;
      this.canvas = canvas;
      this.gl = gl;
      this.lost = false;
      this.programs.clear();
      this.vao = gl.createVertexArray();
      return gl;
    } catch {
      return null;
    }
  }

  public getCanvas(): HTMLCanvasElement | null {
    return this.canvas;
  }

  public getProgram(key: string, fsSource: string): WebGLProgram | null {
    const gl = this.ensureGl();
    if (!gl) return null;
    const cached = this.programs.get(key);
    if (cached) return cached;

    const vs = this.compileShader(gl, gl.VERTEX_SHADER, FULLSCREEN_VS);
    const fs = this.compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return null;

    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    this.programs.set(key, prog);
    return prog;
  }

  private compileShader(
    gl: WebGL2RenderingContext,
    type: number,
    src: string
  ): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  public createTextureFromCanvas(
    gl: WebGL2RenderingContext,
    src: HTMLCanvasElement
  ): WebGLTexture | null {
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    return tex;
  }

  public createEmptyTexture(
    gl: WebGL2RenderingContext,
    w: number,
    h: number
  ): WebGLTexture | null {
    const tex = gl.createTexture();
    if (!tex) return null;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      w,
      h,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null
    );
    return tex;
  }

  public drawQuad(gl: WebGL2RenderingContext): void {
    if (this.vao) gl.bindVertexArray(this.vao);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

const runtime = new WebGl2FilterRuntime();

export function getWebGl2GpuInfo(): WebGl2GpuInfo {
  return runtime.getGpuInfo();
}

/** Chạy bộ chỉnh màu toàn cục (Brightness/Contrast/Gamma/RGB/Hue/Sat) trong 1 pass GPU WebGL2 */
export function runGpuColorAdjust(
  sourceCanvas: HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  params: GpuColorAdjustParams
): boolean {
  const gl = runtime.ensureGl();
  const glCanvas = runtime.getCanvas();
  if (!gl || !glCanvas) return false;

  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const maxTex = runtime.getGpuInfo().maxTextureSize;
  if (w <= 0 || h <= 0 || w > maxTex || h > maxTex) return false;

  const prog = runtime.getProgram("color-adjust", COLOR_ADJUST_FS);
  if (!prog) return false;

  if (glCanvas.width !== w || glCanvas.height !== h) {
    glCanvas.width = w;
    glCanvas.height = h;
  }

  const tex = runtime.createTextureFromCanvas(gl, sourceCanvas);
  if (!tex) return false;

  try {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);

    const cFactor =
      (259 * (params.contrast * 2.55 + 255)) /
      (255 * Math.max(1, 259 - params.contrast * 2.55));

    gl.uniform1f(
      gl.getUniformLocation(prog, "uBrightness"),
      (params.brightness * 2.1) / 255
    );
    gl.uniform1f(gl.getUniformLocation(prog, "uContrastFactor"), cFactor);
    gl.uniform1f(
      gl.getUniformLocation(prog, "uSaturation"),
      Math.max(0, (100 + params.saturation) / 100)
    );
    gl.uniform1f(
      gl.getUniformLocation(prog, "uHueRad"),
      (params.hue * Math.PI) / 180
    );
    gl.uniform3f(
      gl.getUniformLocation(prog, "uRgbShift"),
      params.redShift / 255,
      params.greenShift / 255,
      params.blueShift / 255
    );
    gl.uniform1f(
      gl.getUniformLocation(prog, "uInvGamma"),
      1 / Math.max(0.25, params.gamma)
    );

    runtime.drawQuad(gl);

    const ctx2d = targetCanvas.getContext("2d");
    if (!ctx2d) return false;
    ctx2d.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx2d.drawImage(glCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
    return true;
  } catch {
    return false;
  } finally {
    gl.deleteTexture(tex);
  }
}

/** Chạy bộ lọc ảnh (Gaussian Blur 2-pass, Sharpen, Emboss, Find Edges, Distort, Tone) trên GPU WebGL2 */
export function runGpuPixelFilter(
  sourceCanvas: HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  filterId: GpuFilterName,
  blurRadius = 4.5
): boolean {
  const gl = runtime.ensureGl();
  const glCanvas = runtime.getCanvas();
  if (!gl || !glCanvas) return false;

  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const maxTex = runtime.getGpuInfo().maxTextureSize;
  if (w <= 0 || h <= 0 || w > maxTex || h > maxTex) return false;

  if (glCanvas.width !== w || glCanvas.height !== h) {
    glCanvas.width = w;
    glCanvas.height = h;
  }

  const srcTex = runtime.createTextureFromCanvas(gl, sourceCanvas);
  if (!srcTex) return false;

  let midTex: WebGLTexture | null = null;
  let fbo: WebGLFramebuffer | null = null;

  try {
    if (filterId === "gaussian-blur") {
      const prog = runtime.getProgram("gaussian-blur", GAUSSIAN_BLUR_FS);
      if (!prog) return false;
      midTex = runtime.createEmptyTexture(gl, w, h);
      fbo = gl.createFramebuffer();
      if (!midTex || !fbo) return false;

      // Pass 1: Horizontal -> FBO
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(
        gl.FRAMEBUFFER,
        gl.COLOR_ATTACHMENT0,
        gl.TEXTURE_2D,
        midTex,
        0
      );
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
      gl.uniform2f(gl.getUniformLocation(prog, "uDir"), 1 / w, 0);
      gl.uniform1f(gl.getUniformLocation(prog, "uRadius"), blurRadius);
      runtime.drawQuad(gl);

      // Pass 2: Vertical -> Screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.bindTexture(gl.TEXTURE_2D, midTex);
      gl.uniform2f(gl.getUniformLocation(prog, "uDir"), 0, 1 / h);
      runtime.drawQuad(gl);
    } else if (
      filterId === "sharpen" ||
      filterId === "emboss" ||
      filterId === "find-edges"
    ) {
      const prog = runtime.getProgram("convolve3x3", CONVOLVE_FS);
      if (!prog) return false;
      const kernel =
        filterId === "sharpen"
          ? [0, -0.7, 0, -0.7, 3.8, -0.7, 0, -0.7, 0]
          : filterId === "find-edges"
            ? [-1, -1, -1, -1, 8, -1, -1, -1, -1]
            : [-2, -1, 0, -1, 1, 1, 0, 1, 2];
      const bias = filterId === "emboss" ? 0.5 : 0.0;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
      gl.uniform2f(gl.getUniformLocation(prog, "uTexel"), 1 / w, 1 / h);
      gl.uniform1fv(gl.getUniformLocation(prog, "uKernel"), kernel);
      gl.uniform1f(gl.getUniformLocation(prog, "uBias"), bias);
      runtime.drawQuad(gl);
    } else {
      const modeMap: Record<
        Exclude<GpuFilterName, "gaussian-blur" | "sharpen" | "emboss" | "find-edges">,
        number
      > = {
        invert: 1,
        desaturate: 2,
        posterize: 3,
        threshold: 4,
        solarize: 5,
        vignette: 6,
        pixelate: 7,
        wave: 8,
        twirl: 9,
        spherize: 10,
        "3d-anaglyph": 11,
      };
      const prog = runtime.getProgram("fx-filter", FX_FILTER_FS);
      if (!prog) return false;

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, w, h);
      gl.useProgram(prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, srcTex);
      gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
      gl.uniform2f(gl.getUniformLocation(prog, "uSize"), w, h);
      gl.uniform1i(gl.getUniformLocation(prog, "uMode"), modeMap[filterId]);
      runtime.drawQuad(gl);
    }

    const ctx2d = targetCanvas.getContext("2d");
    if (!ctx2d) return false;
    ctx2d.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx2d.drawImage(glCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
    return true;
  } catch {
    return false;
  } finally {
    gl.deleteTexture(srcTex);
    if (midTex) gl.deleteTexture(midTex);
    if (fbo) gl.deleteFramebuffer(fbo);
  }
}

/**
 * Phiên Liquify GPU WebGL2 (Ping-Pong FBO):
 * Vẽ hàng trăm nét đẩy/phồng/xoáy ở 60 FPS mà không gọi getImageData mỗi khung hình!
 */
export class GpuLiquifySession {
  private gl: WebGL2RenderingContext | null = null;
  private glCanvas: HTMLCanvasElement | null = null;
  private prog: WebGLProgram | null = null;
  private texA: WebGLTexture | null = null;
  private texB: WebGLTexture | null = null;
  private fboA: WebGLFramebuffer | null = null;
  private fboB: WebGLFramebuffer | null = null;
  private readFromA = true;
  private width = 0;
  private height = 0;
  public readonly isGpu: boolean;

  constructor(sourceCanvas: HTMLCanvasElement) {
    this.width = sourceCanvas.width;
    this.height = sourceCanvas.height;
    const gl = runtime.ensureGl();
    const glCanvas = runtime.getCanvas();
    const prog = gl ? runtime.getProgram("liquify", LIQUIFY_FS) : null;
    const maxTex = runtime.getGpuInfo().maxTextureSize;

    if (
      !gl ||
      !glCanvas ||
      !prog ||
      this.width <= 0 ||
      this.height <= 0 ||
      this.width > maxTex ||
      this.height > maxTex
    ) {
      this.isGpu = false;
      return;
    }

    this.gl = gl;
    this.glCanvas = glCanvas;
    this.prog = prog;
    if (glCanvas.width !== this.width || glCanvas.height !== this.height) {
      glCanvas.width = this.width;
      glCanvas.height = this.height;
    }

    this.texA = runtime.createTextureFromCanvas(gl, sourceCanvas);
    this.texB = runtime.createEmptyTexture(gl, this.width, this.height);
    this.fboA = gl.createFramebuffer();
    this.fboB = gl.createFramebuffer();

    if (!this.texA || !this.texB || !this.fboA || !this.fboB) {
      this.dispose();
      this.isGpu = false;
      return;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboA);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      this.texA,
      0
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fboB);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      this.texB,
      0
    );
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.isGpu = true;
  }

  public resetFromCanvas(sourceCanvas: HTMLCanvasElement): void {
    const gl = this.gl;
    if (!gl || !this.texA) return;
    gl.bindTexture(gl.TEXTURE_2D, this.texA);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
    this.readFromA = true;
  }

  public applyDab(
    cx: number,
    cy: number,
    dx: number,
    dy: number,
    radius: number,
    strength: number,
    mode: LiquifyBrushMode
  ): boolean {
    const gl = this.gl;
    const prog = this.prog;
    if (!gl || !prog || !this.texA || !this.texB || !this.fboA || !this.fboB) {
      return false;
    }

    const srcTex = this.readFromA ? this.texA : this.texB;
    const dstFbo = this.readFromA ? this.fboB : this.fboA;

    const modeInt =
      mode === "push"
        ? 0
        : mode === "bloat"
          ? 1
          : mode === "pucker"
            ? 2
            : mode === "twirl-cw"
              ? 3
              : 4;

    gl.bindFramebuffer(gl.FRAMEBUFFER, dstFbo);
    gl.viewport(0, 0, this.width, this.height);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, srcTex);
    gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
    gl.uniform2f(gl.getUniformLocation(prog, "uSize"), this.width, this.height);
    gl.uniform2f(gl.getUniformLocation(prog, "uCenter"), cx, cy);
    gl.uniform2f(gl.getUniformLocation(prog, "uDelta"), dx, dy);
    gl.uniform1f(gl.getUniformLocation(prog, "uRadius"), radius);
    gl.uniform1f(gl.getUniformLocation(prog, "uStrength"), strength);
    gl.uniform1i(gl.getUniformLocation(prog, "uMode"), modeInt);
    runtime.drawQuad(gl);

    this.readFromA = !this.readFromA;
    return true;
  }

  public renderToCanvas(targetCanvas: HTMLCanvasElement): void {
    const gl = this.gl;
    const glCanvas = this.glCanvas;
    const prog = this.prog;
    if (!gl || !glCanvas || !prog) return;
    const currentTex = this.readFromA ? this.texA : this.texB;
    if (!currentTex) return;

    // Copy texture hiện tại ra màn hình glCanvas (radius = 0 -> passthrough)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.width, this.height);
    gl.useProgram(prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, currentTex);
    gl.uniform1i(gl.getUniformLocation(prog, "uTex"), 0);
    gl.uniform2f(gl.getUniformLocation(prog, "uSize"), this.width, this.height);
    gl.uniform2f(gl.getUniformLocation(prog, "uCenter"), 0, 0);
    gl.uniform2f(gl.getUniformLocation(prog, "uDelta"), 0, 0);
    gl.uniform1f(gl.getUniformLocation(prog, "uRadius"), 0);
    gl.uniform1f(gl.getUniformLocation(prog, "uStrength"), 0);
    gl.uniform1i(gl.getUniformLocation(prog, "uMode"), 0);
    runtime.drawQuad(gl);

    const ctx = targetCanvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
    ctx.drawImage(glCanvas, 0, 0, targetCanvas.width, targetCanvas.height);
  }

  public dispose(): void {
    const gl = this.gl;
    if (!gl) return;
    if (this.texA) gl.deleteTexture(this.texA);
    if (this.texB) gl.deleteTexture(this.texB);
    if (this.fboA) gl.deleteFramebuffer(this.fboA);
    if (this.fboB) gl.deleteFramebuffer(this.fboB);
    this.texA = null;
    this.texB = null;
    this.fboA = null;
    this.fboB = null;
  }
}
