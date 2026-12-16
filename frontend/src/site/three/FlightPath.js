import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import SceneCanvas from './SceneCanvas';
import { PALETTE, makeLabelTexture } from './palette';

/*
 * Experience flight path: roles become waypoints on a glowing route over a grid floor,
 * oldest first, with a dashed leg out to the "next" marker (the site status).
 * The camera flies the route once on open, then holds on the selected waypoint. Selection
 * comes from the stepper under the canvas or from clicking a waypoint in the scene.
 */

const STEP = 7;

function shortCompany(company = '') {
  const cleaned = company.replace(/\(.*?\)/g, '').trim();
  // long names ("RVCE Centre of Excellence") read better as their first word
  return cleaned.length > 18 ? cleaned.split(/\s+/)[0] : cleaned;
}

function startYear(dates = '') {
  const match = /(\d{4})/.exec(dates);
  return match ? match[1] : '';
}

function useWaypoints(roles, nextLabel) {
  return useMemo(() => {
    const points = roles.map((role, i) => ({
      label: `${startYear(role.dates)} · ${shortCompany(role.company)}`,
      position: new THREE.Vector3(i % 2 === 0 ? -1.4 : 1.4, 0.6 + (i % 3) * 0.25, -i * STEP),
      future: false,
    }));
    points.push({
      label: nextLabel,
      position: new THREE.Vector3(0, 1.1, -roles.length * STEP),
      future: true,
    });
    return points;
  }, [roles, nextLabel]);
}

function Label({ text, position, color }) {
  const label = useMemo(
    () => makeLabelTexture(THREE, text, { color, size: 40, backing: 'rgba(14, 8, 22, 0.82)' }),
    [text, color]
  );
  useEffect(() => () => label.texture.dispose(), [label]);
  const height = 0.42;
  return (
    <sprite position={position} scale={[height * label.aspect, height, 1]} renderOrder={10}>
      <spriteMaterial map={label.texture} transparent depthTest={false} depthWrite={false} toneMapped={false} />
    </sprite>
  );
}

function setCursor(on) {
  document.body.style.cursor = on ? 'pointer' : '';
}

function Waypoint({ point, active, onPick }) {
  const ring = useRef(null);
  useFrame(({ clock }, delta) => {
    if (!ring.current) return;
    ring.current.rotation.z += delta * (point.future ? 1.6 : 0.6);
    const s = point.future ? 1 + Math.sin(clock.elapsedTime * 3) * 0.12 : active ? 1.15 : 1;
    ring.current.scale.lerp(new THREE.Vector3(s, s, s), 0.15);
  });
  const color = point.future ? PALETTE.cyan : PALETTE.warm;
  return (
    <group position={point.position}>
      {/* generous invisible hit area so waypoints are easy to click */}
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onPick?.();
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          setCursor(true);
        }}
        onPointerOut={() => setCursor(false)}
      >
        <sphereGeometry args={[0.75, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[active ? 0.17 : 0.13, 20, 20]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <torusGeometry args={[0.42, 0.018, 8, 64, Math.PI * 1.6]} />
        <meshBasicMaterial color={color} toneMapped={false} transparent opacity={active || point.future ? 1 : 0.6} />
      </mesh>
      {/* beacon down to the grid */}
      <mesh position={[0, -point.position.y / 2 - 0.4, 0]}>
        <cylinderGeometry args={[0.006, 0.006, point.position.y + 0.8, 6]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} toneMapped={false} />
      </mesh>
      <Label text={point.label} position={[0, 0.75, 0]} color={point.future ? PALETTE.cyan : PALETTE.accentSoft} />
    </group>
  );
}

function Route({ curve, futureFrom }) {
  const { solid, dashed } = useMemo(() => {
    const all = curve.getSpacedPoints(240);
    const cut = Math.round(futureFrom * 240);
    const solidGeom = new THREE.BufferGeometry().setFromPoints(all.slice(0, cut + 1));
    const dashedGeom = new THREE.BufferGeometry().setFromPoints(all.slice(cut));
    return { solid: solidGeom, dashed: dashedGeom };
  }, [curve, futureFrom]);
  const dashedRef = useRef(null);
  useEffect(() => {
    dashedRef.current?.computeLineDistances();
  }, [dashed]);
  return (
    <>
      <line geometry={solid}>
        <lineBasicMaterial color={PALETTE.accent} toneMapped={false} />
      </line>
      <line ref={dashedRef} geometry={dashed}>
        <lineDashedMaterial color={PALETTE.cyan} dashSize={0.25} gapSize={0.18} toneMapped={false} />
      </line>
    </>
  );
}

function Tracer({ curve }) {
  const ref = useRef(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.elapsedTime * 0.06) % 1;
    ref.current.position.copy(curve.getPointAt(t));
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.07, 12, 12]} />
      <meshBasicMaterial color={PALETTE.accentSoft} toneMapped={false} />
    </mesh>
  );
}

function Dust() {
  const geometry = useMemo(() => {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 22;
      positions[i * 3 + 1] = Math.random() * 6 - 0.5;
      positions[i * 3 + 2] = 6 - Math.random() * 36;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, []);
  return (
    <points geometry={geometry}>
      <pointsMaterial color={PALETTE.accent} size={0.04} transparent opacity={0.6} depthWrite={false} />
    </points>
  );
}

function Flight({ roles, nextLabel, focusIndex, onPick }) {
  const waypoints = useWaypoints(roles, nextLabel);
  const curve = useMemo(() => {
    const pts = [new THREE.Vector3(0, 0.9, STEP * 0.9), ...waypoints.map((p) => p.position)];
    return new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4);
  }, [waypoints]);
  const futureFrom = useMemo(() => {
    // fraction of the curve where the last real role sits
    const lastReal = waypoints.length - 2;
    if (lastReal < 0) return 0;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i <= 200; i += 1) {
      const d = curve.getPointAt(i / 200).distanceTo(waypoints[lastReal].position);
      if (d < bestDist) {
        bestDist = d;
        best = i / 200;
      }
    }
    return best;
  }, [curve, waypoints]);

  const { camera } = useThree();
  useEffect(() => () => setCursor(false), []);
  const intro = useRef(0);
  const look = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    intro.current = Math.min(1, intro.current + delta / 4.2);
    const eased = 1 - (1 - intro.current) ** 3;
    // intro sweep along the whole route, then hold on the selected waypoint
    const held = waypoints[focusIndex] || waypoints[Math.max(0, waypoints.length - 2)];
    const anchor = intro.current < 1 ? curve.getPointAt(Math.min(0.999, eased)) : held.position;
    const t = state.clock.elapsedTime;
    const want = new THREE.Vector3(anchor.x * 0.55 + Math.sin(t * 0.3) * 0.12, anchor.y + 1.3, anchor.z + 5.2);
    camera.position.lerp(want, 1 - Math.exp(-delta * 2.2));
    look.current.lerp(new THREE.Vector3(anchor.x * 0.6, anchor.y * 0.6, anchor.z - 2.5), 1 - Math.exp(-delta * 2.6));
    camera.lookAt(look.current);
  });

  return (
    <>
      <gridHelper args={[60, 60, PALETTE.deep, '#2a1838']} position={[0, -0.2, -12]} />
      <Dust />
      <Route curve={curve} futureFrom={futureFrom} />
      <Tracer curve={curve} />
      {waypoints.map((point, i) => (
        <Waypoint key={point.label} point={point} active={focusIndex === i} onPick={() => onPick?.(i)} />
      ))}
    </>
  );
}

/**
 * roles: experience entries in route order (oldest first).
 * focusIndex: selected waypoint in route order; roles.length is the "next" marker.
 */
export default function FlightPath({ className, roles, nextLabel, focusIndex, onPick }) {
  return (
    <SceneCanvas className={className} camera={{ position: [0, 2.2, 12], fov: 50, near: 0.1, far: 60 }}>
      <fog attach="fog" args={[PALETTE.ink, 7, 26]} />
      <Flight roles={roles} nextLabel={nextLabel} focusIndex={focusIndex} onPick={onPick} />
    </SceneCanvas>
  );
}
