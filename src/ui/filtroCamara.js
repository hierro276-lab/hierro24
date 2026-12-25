// Filtro de cámara de seguridad. Se usa con ShaderPass de Three.js.
export const FiltroCamara = {
  uniforms: {
    tDiffuse: { value: null },
    tiempo: { value: 0 },
    interferencia: { value: 0 }, // de 0 a 1
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float tiempo; uniform float interferencia;
    varying vec2 vUv;
    float azar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      vec2 uv = 0.5 + c * (1.0 + 0.16 * dot(c, c));
      uv = (floor(uv * vec2(800.0, 450.0)) + 0.5) / vec2(800.0, 450.0);
      float fila = floor(uv.y * 90.0);
      uv.x += (azar(vec2(fila, floor(tiempo * 14.0))) - 0.5) * (0.0015 + 0.16 * interferencia * interferencia);
      vec3 col = vec3(texture2D(tDiffuse, uv + vec2(0.0016, 0.0)).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - vec2(0.0016, 0.0)).b);
      float gris = dot(col, vec3(0.35, 0.5, 0.15));
      gris = pow(gris, 0.78) * 1.25;
      col = mix(col, gris * vec3(0.72, 1.0, 0.84), 0.85);
      col += (azar(uv + fract(tiempo)) - 0.5) * (0.022 + 0.22 * interferencia);
      col *= 0.86 + 0.14 * sin(vUv.y * 1130.0);
      col *= 1.0 - 1.35 * dot(c, c);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
};
