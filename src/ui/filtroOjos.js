// Imagen final de lo que ve el jugador: resplandor, aberración, viñeta y grano.
const vertexShader = `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

// Se queda solo con lo que más brilla.
export const FiltroBrillo = {
  uniforms: { imagen: { value: null }, umbral: { value: 1 } },
  vertexShader,
  fragmentShader: `
    uniform sampler2D imagen; uniform float umbral; varying vec2 vUv;
    void main() {
      vec3 col = min(texture2D(imagen, vUv).rgb, vec3(3.0));
      float fuerza = max(col.r, max(col.g, col.b));
      gl_FragColor = vec4(col * smoothstep(umbral, umbral * 2.0, fuerza), 1.0);
    }`,
};

// Desenfoque en una dirección. Se pasa dos veces: a lo ancho y a lo alto.
export const FiltroDesenfoque = {
  uniforms: { imagen: { value: null }, paso: { value: null } },
  vertexShader,
  fragmentShader: `
    uniform sampler2D imagen; uniform vec2 paso; varying vec2 vUv;
    void main() {
      vec3 col = texture2D(imagen, vUv).rgb * 0.227;
      col += (texture2D(imagen, vUv + paso * 1.385).rgb + texture2D(imagen, vUv - paso * 1.385).rgb) * 0.316;
      col += (texture2D(imagen, vUv + paso * 3.231).rgb + texture2D(imagen, vUv - paso * 3.231).rgb) * 0.0703;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export const FiltroOjos = {
  uniforms: {
    imagen: { value: null }, resplandor: { value: null }, tiempo: { value: 0 },
    brillo: { value: 0 }, aberracion: { value: 0 }, vineta: { value: 0 }, grano: { value: 0 },
  },
  vertexShader,
  fragmentShader: `
    uniform sampler2D imagen; uniform sampler2D resplandor;
    uniform float tiempo; uniform float brillo; uniform float aberracion; uniform float vineta; uniform float grano;
    varying vec2 vUv;
    float azar(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      vec2 separa = c * aberracion * (0.4 + 2.4 * dot(c, c));
      vec3 col = vec3(texture2D(imagen, vUv + separa).r, texture2D(imagen, vUv).g, texture2D(imagen, vUv - separa).b);
      col += texture2D(resplandor, vUv).rgb * brillo;
      col *= 1.0 - vineta * smoothstep(0.12, 0.75, dot(c, c) * 1.6);
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      // El grano va al final, para que se note igual en lo claro que en lo oscuro.
      gl_FragColor.rgb += (azar(gl_FragCoord.xy * 0.71 + tiempo * 61.0) - 0.5) * grano;
    }`,
};
