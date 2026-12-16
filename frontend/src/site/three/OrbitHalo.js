import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import SceneCanvas from './SceneCanvas';
import { PALETTE } from './palette';

/*
 * A tilted ring of light motes orbiting the round sidebar photo.
 * The canvas sits above the photo; motes on the far side of the ring are hidden where they
 * pass behind the photo, so the ring reads as going *around* it. A few brighter "comets"
 * lead the swarm. Hovering the photo speeds the orbit up, widens it and warms the colour.
 */

const SWARM = 420;
const TRACK = 360; // evenly spaced dim dots that draw the orbit path
const COUNT = SWARM + TRACK;
const PHOTO_RADIUS = 66; // photo (64px) plus a hair, in canvas pixels

const vertexShader = /* glsl */ `
  uniform float uPhase;
  uniform float uSpread;
  uniform float uPixelRatio;
  uniform mat3 uTilt;
  attribute float aAngle;
  attribute float aRadius;
  attribute float aLift;
  attribute float aSpeed;
  attribute float aSize;
  attribute float aSeed;
  varying float vDepth;
  varying vec2 vScreen;
  varying float vTwinkle;
  varying float vTrack;

  void main() {
    vTrack = aSeed < 0.0 ? 1.0 : 0.0;
    float a = aAngle + uPhase * aSpeed;
    float r = aRadius * uSpread;
    vec3 p = uTilt * vec3(cos(a) * r, sin(a) * r, aLift);
    vDepth = p.z;
    vScreen = p.xy;
    vTwinkle = 0.65 + 0.35 * sin(uPhase * 3.0 + aSeed * 40.0);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    // motes on the near side are a little larger
    gl_PointSize = aSize * uPixelRatio * (1.0 + clamp(p.z / 120.0, -0.35, 0.35));
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uCold;
  uniform vec3 uWarm;
  uniform float uHover;
  uniform float uPhotoRadius;
  varying float vDepth;
  varying vec2 vScreen;
  varying float vTwinkle;
  varying float vTrack;

  void main() {
    // far side of the ring: hidden behind the photo, dimmer elsewhere
    if (vDepth < 0.0 && length(vScreen) < uPhotoRadius) discard;
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    if (d > 0.5) discard;
    float core = smoothstep(0.5, 0.0, d);
    float depthFade = vDepth < 0.0 ? 0.4 : 1.0;
    vec3 col = mix(uCold, uWarm, uHover * 0.8);
    float alpha = vTrack > 0.5 ? 0.32 * core : core * vTwinkle;
    gl_FragColor = vec4(col + core * 0.45, alpha * depthFade);
  }
`;

function Ring({ hoverRef }) {
  const material = useRef(null);
  const hover = useRef(0);
  const phase = useRef(0);
  const gl = useThree((state) => state.gl);

  const geometry = useMemo(() => {
    const angle = new Float32Array(COUNT);
    const radius = new Float32Array(COUNT);
    const lift = new Float32Array(COUNT);
    const speed = new Float32Array(COUNT);
    const size = new Float32Array(COUNT);
    const seed = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i += 1) {
      if (i >= SWARM) {
        const k = i - SWARM;
        angle[i] = (k / TRACK) * Math.PI * 2;
        radius[i] = 104;
        lift[i] = 0;
        speed[i] = 1;
        size[i] = 1.6;
        seed[i] = -1; // marks a track dot
        continue;
      }
      const comet = i < 4;
      angle[i] = comet ? (i / 4) * Math.PI * 2 : Math.random() * Math.PI * 2;
      // gaussian-ish band around the ring
      const band = (Math.random() + Math.random() + Math.random() - 1.5) * 7;
      radius[i] = 104 + (comet ? 0 : band);
      lift[i] = (Math.random() - 0.5) * (comet ? 0 : 6);
      speed[i] = comet ? 1.15 : 0.85 + Math.random() * 0.3;
      size[i] = comet ? 7 : 1.8 + Math.random() * 2.4;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(COUNT * 3), 3));
    g.setAttribute('aAngle', new THREE.BufferAttribute(angle, 1));
    g.setAttribute('aRadius', new THREE.BufferAttribute(radius, 1));
    g.setAttribute('aLift', new THREE.BufferAttribute(lift, 1));
    g.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    return g;
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  const uniforms = useMemo(() => {
    const tilt = new THREE.Matrix4()
      .makeRotationZ(-0.32)
      .multiply(new THREE.Matrix4().makeRotationX(-1.2));
    return {
      uPhase: { value: 0 },
      uSpread: { value: 1 },
      uPixelRatio: { value: 1 },
      uTilt: { value: new THREE.Matrix3().setFromMatrix4(tilt) },
      uCold: { value: new THREE.Color(PALETTE.accentSoft) },
      uWarm: { value: new THREE.Color(PALETTE.warm) },
      uHover: { value: 0 },
      uPhotoRadius: { value: PHOTO_RADIUS },
    };
  }, []);

  useFrame((_, delta) => {
    const u = material.current?.uniforms;
    if (!u) return;
    const dt = Math.min(delta, 0.05);
    hover.current += ((hoverRef.current ? 1 : 0) - hover.current) * (1 - Math.exp(-dt * 5));
    phase.current += dt * (0.35 + hover.current * 0.9);
    u.uPhase.value = phase.current;
    u.uHover.value = hover.current;
    u.uSpread.value = 1 + hover.current * 0.06;
    u.uPixelRatio.value = gl.getPixelRatio();
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

export default function OrbitHalo({ className, hoverRef }) {
  return (
    <SceneCanvas className={className} orthographic camera={{ position: [0, 0, 200], zoom: 1, near: 0.1, far: 1000 }}>
      <Ring hoverRef={hoverRef} />
    </SceneCanvas>
  );
}
