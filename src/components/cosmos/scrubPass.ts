import { ShaderMaterial } from "three";
import { ShaderPass } from "postprocessing";

/**
 * Runs right after the scene is drawn, before bloom. Any pixel that came out as
 * NaN or infinity (an undefined math result on some phone GPUs) is replaced:
 * otherwise the bloom blur spreads that one pixel over the entire screen and the
 * whole view flashes black.
 */
export function createScrubPass() {
  const material = new ShaderMaterial({
    name: "NanScrub",
    uniforms: { inputBuffer: { value: null } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){
        vUv = position.xy * 0.5 + 0.5;
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D inputBuffer;
      varying vec2 vUv;
      // Comparisons with NaN are false, so NaN and -inf become 0 and +inf is capped.
      float safe(float x){ return x >= 0.0 ? min(x, 60000.0) : 0.0; }
      void main(){
        vec4 c = texture2D(inputBuffer, vUv);
        gl_FragColor = vec4(safe(c.r), safe(c.g), safe(c.b), safe(c.a));
      }`,
    depthTest: false,
    depthWrite: false,
  });
  return new ShaderPass(material, "inputBuffer");
}
