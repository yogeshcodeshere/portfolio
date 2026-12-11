export const particleVertexShader = /* glsl */ `
  attribute vec3 position2;
  attribute vec3 position3;
  attribute float opacity;
  attribute float scale;

  uniform float uProgress;
  uniform float uTime;
  uniform vec2 uCursor;

  varying float vOpacity;
  varying float vScale;
  varying vec3 vPos;
  varying vec3 vColor;
  varying float vVawe;

  void main() {
    float progress = uProgress * 1.999;
    float f = fract(progress);

    vec3 posA = mix(position, position2, step(1.0, progress));
    vec3 posB = mix(position2, position3, step(1.0, progress));
    vec3 mixed = mix(posA, posB, smoothstep(0.01, 0.99, f));

    float vawe = sin(smoothstep(0.1, 0.95, f) * 3.14);
    vawe = vawe * vawe * vawe;

    vec3 pos = mixed * (1.0 + vawe * 5.0);
    vec4 world = modelMatrix * vec4(pos, 1.0);
    world.xyz += normalize(normal) * vawe * 6.0 * scale;

    float sf = scale * 2.0 - 1.0;
    float off = scale * 10.0;
    float intensity = (0.05 + vawe * 0.2) * sf;
    world.x += sin(uTime * scale + off) * intensity;
    world.y += cos(uTime * scale + off) * intensity;

    vec2 diff = world.xy - uCursor;
    float near = 1.0 - smoothstep(0.0, 4.0, length(diff));
    world.xyz += normalize(vec3(diff, 1.0)) * near * (0.5 + vawe);

    float size = clamp(6.0 * scale, 2.0, 6.0);
    gl_PointSize =
      1.45 *
        (size +
          (sin(uTime * 5.0 + off) * 0.5 + 0.5) * 1.9 * sf -
          1.5 * vawe * sf) +
      near * 12.0;

    vOpacity = opacity;
    vScale = scale;
    vPos = world.xyz;
    vColor = color;
    vVawe = vawe;

    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

export const particleFragmentShader = /* glsl */ `
  uniform float uIntro;
  uniform float uTime;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorD;

  varying float vOpacity;
  varying float vScale;
  varying vec3 vPos;
  varying vec3 vColor;
  varying float vVawe;

  vec4 mod289(vec4 x) {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
  }

  vec4 perm(vec4 x) {
    return mod289(((x * 34.0) + 1.0) * x);
  }

  float noise3D(vec3 p) {
    vec3 a = floor(p);
    vec3 d = p - a;
    d = d * d * (3.0 - 2.0 * d);

    vec4 b = a.xxyy + vec4(0.0, 1.0, 0.0, 1.0);
    vec4 k1 = perm(b.xyxy);
    vec4 k2 = perm(k1.xyxy + b.zzww);

    vec4 c = k2 + a.zzzz;
    vec4 k3 = perm(c);
    vec4 k4 = perm(c + 1.0);

    vec4 o1 = fract(k3 * (1.0 / 41.0));
    vec4 o2 = fract(k4 * (1.0 / 41.0));

    vec4 o3 = o2 * d.z + o1 * (1.0 - d.z);
    vec2 o4 = o3.yw * d.x + o3.xz * (1.0 - d.x);

    return o4.y * d.y + o4.x * (1.0 - d.y);
  }

  void main() {
    float strength = smoothstep(0.7, 0.8, 1.0 - 2.0 * distance(gl_PointCoord, vec2(0.5)));
    if (strength <= 0.001) discard;

    float pct = noise3D((vPos + uTime * 0.5) * 0.5) * 2.0 - 0.5;
    vec3 col = mix(uColorD, uColorA, pct);

    vec3 rgb = strength * col;
    float a = vScale * vOpacity * uIntro;
    a *= (1.0 - smoothstep(1.0, -3.0, vPos.z) * 0.8) * (1.0 - vVawe * 0.3);
    a *= uOpacity;

    gl_FragColor = vec4(rgb, a);
  }
`;

export const GrainShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: null },
    uSize: { value: 300 },
    dpr: { value: 1 },
    uIntro: { value: 0 },
    uTime: { value: 0 },
    uBg: { value: null },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uSize;
    uniform float dpr;
    uniform float uIntro;
    uniform float uTime;
    uniform vec3 uBg;

    varying vec2 vUv;

    float random(vec2 st) {
      return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
    }

    void main() {
      vec4 scene = texture2D(tDiffuse, vUv);

      vec2 st = gl_FragCoord.xy / uResolution;
      float aspect = uResolution.y / uResolution.x;
      st.y *= aspect;

      vec2 grid = st * uSize;
      vec2 ipos = floor(grid);
      float dotMask = 1.0 - smoothstep(0.1, 0.3, length(ipos + 0.5 - grid));
      float dprSq = dpr * dpr;
      float dotVal = (dotMask / dprSq) * random(ipos * (uTime + 0.001));

      float tcp = max(scene.r, max(scene.g, scene.b));
      vec2 center = vec2(0.5, 0.5 * aspect) * dpr;

      vec3 darkCol = uBg + vec3(dotVal * 0.15 * max(0.0, dprSq - length(center - st)) * uIntro);
      vec3 litCol = uBg + scene.rgb;

      vec3 outCol = mix(litCol, darkCol, 1.0 - smoothstep(0.0, 0.2, tcp));
      gl_FragColor = vec4(outCol, 1.0);
    }
  `,
};
