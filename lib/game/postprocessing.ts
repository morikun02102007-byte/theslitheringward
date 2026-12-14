import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GraphicsQuality } from './types';

const CinemaFoundFootageShader = {
  uniforms: {
    tDiffuse: { value: null },
    tLensDirt: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uTime: { value: 0 },
    uGrain: { value: 0.045 },
    uChromatic: { value: 0.0028 },
    uVignette: { value: 0.68 },
    uEdgeBlur: { value: 0.0 },
    uLensGlare: { value: 0.55 },
    uDangerPulse: { value: 0.0 },
    uBarrel: { value: 0.075 },
    uFastMode: { value: 0.0 },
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
    uniform sampler2D tLensDirt;
    uniform vec2 uResolution;
    uniform float uTime;
    uniform float uGrain;
    uniform float uChromatic;
    uniform float uVignette;
    uniform float uEdgeBlur;
    uniform float uLensGlare;
    uniform float uDangerPulse;
    uniform float uBarrel;
    uniform float uFastMode;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    vec3 sampleGraded(vec2 uv) {
      return texture2D(tDiffuse, clamp(uv, 0.001, 0.999)).rgb;
    }

    void main() {
      // 1. Subtle Bodycam / Anamorphic Barrel Lens Distortion
      vec2 rawCentered = vUv - 0.5;
      float r2 = dot(rawCentered, rawCentered);
      vec2 barrelUv = rawCentered * (1.0 + uBarrel * r2) * 0.968 + 0.5;
      vec2 centered = barrelUv - 0.5;
      float radial = length(centered);
      vec2 dir = radial > 0.0001 ? centered / radial : vec2(0.0);

      // 2. Radial Chromatic Aberration + Optional Peripheral DOF Blur (skipped on mobile fast path)
      float caOffset = uChromatic * (0.35 + radial * 1.75);
      vec2 uvR = barrelUv + dir * caOffset;
      vec2 uvG = barrelUv;
      vec2 uvB = barrelUv - dir * caOffset;

      float edgeMask = smoothstep(0.24, 0.78, radial);
      float blurAmt = (0.0007 + uEdgeBlur * 0.0042) * edgeMask;

      vec3 col;
      if (uFastMode < 0.5 && blurAmt > 0.0009) {
        vec2 texel = vec2(blurAmt, blurAmt * (uResolution.x / max(1.0, uResolution.y)));
        vec3 accR = sampleGraded(uvR) * 0.4;
        vec3 accG = sampleGraded(uvG) * 0.4;
        vec3 accB = sampleGraded(uvB) * 0.4;

        accR += (sampleGraded(uvR + vec2(texel.x, texel.y))
              +  sampleGraded(uvR + vec2(-texel.x, texel.y))
              +  sampleGraded(uvR + vec2(texel.x, -texel.y))
              +  sampleGraded(uvR + vec2(-texel.x, -texel.y))) * 0.15;
        accG += (sampleGraded(uvG + vec2(texel.x, texel.y))
              +  sampleGraded(uvG + vec2(-texel.x, texel.y))
              +  sampleGraded(uvG + vec2(texel.x, -texel.y))
              +  sampleGraded(uvG + vec2(-texel.x, -texel.y))) * 0.15;
        accB += (sampleGraded(uvB + vec2(texel.x, texel.y))
              +  sampleGraded(uvB + vec2(-texel.x, texel.y))
              +  sampleGraded(uvB + vec2(texel.x, -texel.y))
              +  sampleGraded(uvB + vec2(-texel.x, -texel.y))) * 0.15;

        col = vec3(accR.r, accG.g, accB.b);
      } else {
        col = vec3(
          sampleGraded(uvR).r,
          sampleGraded(uvG).g,
          sampleGraded(uvB).b
        );
      }

      // 3. Lens Dirt / Dust Glare reacting to bright highlights
      vec3 glowSample = col;
      if (uFastMode < 0.5) {
        vec2 texelStep = 18.0 / max(uResolution, vec2(1.0));
        glowSample = (
            sampleGraded(barrelUv + vec2(texelStep.x, 0.0))
          + sampleGraded(barrelUv - vec2(texelStep.x, 0.0))
          + sampleGraded(barrelUv + vec2(0.0, texelStep.y))
          + sampleGraded(barrelUv - vec2(0.0, texelStep.y))
          + col
        ) * 0.2;
      }
      float glareLuma = smoothstep(0.42, 1.05, dot(glowSample, vec3(0.299, 0.587, 0.114)));
      float dirt = texture2D(tLensDirt, barrelUv).r;
      col += glowSample * dirt * glareLuma * uLensGlare;

      // 4. Cold Teal-and-Amber Cinematic Grading + Deep Crushed Blacks
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, 0.8);

      vec3 shadowTint = vec3(0.018, 0.064, 0.074);
      vec3 highlightTint = vec3(1.05, 0.94, 0.79);
      float shadowMask = 1.0 - smoothstep(0.03, 0.42, luma);
      float highlightMask = smoothstep(0.45, 0.95, luma);
      col = mix(col, col + shadowTint, shadowMask * 0.65);
      col *= mix(vec3(1.0), highlightTint, highlightMask * 0.36);

      // Filmic crushed-black toe contrast
      col = max(vec3(0.0), (col - 0.016) / 0.984);
      col = pow(col, vec3(1.04));

      // 5. 35mm Silver-Halide Film Grain
      float grainNoise = hash12(vUv * uResolution + fract(uTime * 37.0) * 997.0) - 0.5;
      float shadowGrainWeight = mix(1.25, 0.55, smoothstep(0.0, 0.7, luma));
      col += grainNoise * uGrain * shadowGrainWeight;

      // 6. Dynamic Vignette & Danger Pulse
      float vig = smoothstep(0.88 - uVignette * 0.36, 0.18, radial);
      col *= mix(0.14, 1.0, vig);

      if (uDangerPulse > 0.01) {
        float edgeRed = smoothstep(0.28, 0.75, radial) * uDangerPulse;
        col.r += edgeRed * 0.24;
        col.gb *= (1.0 - edgeRed * 0.32);
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export interface CinemaPostConfig {
  grain: number;
  chromatic: number;
  vignette: number;
  edgeBlur: number;
  lensGlare: number;
  dangerPulse: number;
}

export class CinemaPostProcessor {
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;
  private cinemaPass: ShaderPass;
  private renderTarget: THREE.WebGLRenderTarget;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.Camera,
    lensDirtMap: THREE.Texture,
    width: number,
    height: number,
    isMobile: boolean
  ) {
    const pixelRatio = renderer.getPixelRatio();
    const rtWidth = Math.max(1, Math.floor(width * pixelRatio));
    const rtHeight = Math.max(1, Math.floor(height * pixelRatio));
    const isWebGL2 = renderer.capabilities.isWebGL2;
    const gl = renderer.getContext();
    const canHalfFloatBuffer = isWebGL2
      ? Boolean(
          gl.getExtension('EXT_color_buffer_float') ||
            gl.getExtension('EXT_color_buffer_half_float')
        )
      : Boolean(
          gl.getExtension('OES_texture_half_float') &&
            gl.getExtension('EXT_color_buffer_half_float')
        );

    const targetType = canHalfFloatBuffer ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const targetSamples = isWebGL2 && !isMobile ? 2 : 0;

    this.renderTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      type: targetType,
      samples: targetSamples,
    });

    try {
      this.composer = new EffectComposer(renderer, this.renderTarget);
      this.composer.setPixelRatio(pixelRatio);
      this.composer.setSize(width, height);

      const renderPass = new RenderPass(scene, camera);
      this.composer.addPass(renderPass);

      // UnrealBloomPass tuned per UE5 spec: threshold 0.85, soft radius 0.6, subtle halation
      const bloomRes = new THREE.Vector2(
        Math.max(1, Math.floor(width * (isMobile ? 0.45 : 0.65))),
        Math.max(1, Math.floor(height * (isMobile ? 0.45 : 0.65)))
      );
      this.bloomPass = new UnrealBloomPass(bloomRes, 0.38, 0.6, 0.85);
      this.composer.addPass(this.bloomPass);

      const outputPass = new OutputPass();
      this.composer.addPass(outputPass);

      this.cinemaPass = new ShaderPass(CinemaFoundFootageShader);
      this.cinemaPass.uniforms.tLensDirt.value = lensDirtMap;
      this.cinemaPass.uniforms.uResolution.value.set(width * pixelRatio, height * pixelRatio);
      this.cinemaPass.uniforms.uFastMode.value = isMobile ? 1.0 : 0.0;
      this.cinemaPass.uniforms.uBarrel.value = 0.075;
      this.composer.addPass(this.cinemaPass);
    } catch (err) {
      this.renderTarget.dispose();
      throw err;
    }
  }

  public update(time: number, cfg: CinemaPostConfig): void {
    const u = this.cinemaPass.uniforms;
    u.uTime.value = time;
    u.uGrain.value = cfg.grain;
    u.uChromatic.value = cfg.chromatic;
    u.uVignette.value = cfg.vignette;
    u.uEdgeBlur.value = cfg.edgeBlur;
    u.uLensGlare.value = cfg.lensGlare;
    u.uDangerPulse.value = cfg.dangerPulse;
  }

  public render(): void {
    this.composer.render();
  }

  public setQualityMode(
    quality: GraphicsQuality,
    width: number,
    height: number,
    pixelRatio: number
  ): void {
    const fast = quality !== 'ultra';
    this.bloomPass.enabled = quality !== 'performance';
    this.bloomPass.strength = quality === 'ultra' ? 0.38 : 0.28;
    this.cinemaPass.uniforms.uFastMode.value = fast ? 1.0 : 0.0;
    this.resize(width, height, pixelRatio, fast);
  }

  public setRayTracing(enabled: boolean): void {
    if (enabled) {
      this.bloomPass.strength = 0.54;
      this.bloomPass.radius = 0.72;
      this.cinemaPass.uniforms.uLensGlare.value = 0.75;
    } else {
      this.bloomPass.strength = 0.38;
      this.bloomPass.radius = 0.6;
      this.cinemaPass.uniforms.uLensGlare.value = 0.55;
    }
  }

  public resize(width: number, height: number, pixelRatio: number, isMobile: boolean): void {
    this.composer.setPixelRatio(pixelRatio);
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(
      Math.max(1, Math.floor(width * (isMobile ? 0.45 : 0.65))),
      Math.max(1, Math.floor(height * (isMobile ? 0.45 : 0.65)))
    );
    this.cinemaPass.uniforms.uResolution.value.set(width * pixelRatio, height * pixelRatio);
    this.cinemaPass.uniforms.uFastMode.value = isMobile ? 1.0 : 0.0;
  }

  public dispose(): void {
    this.composer.dispose();
    this.renderTarget.dispose();
  }
}
