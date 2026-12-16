import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import SceneCanvas from './SceneCanvas';
import { PALETTE, makeLabelTexture } from './palette';
import { projectUsesSkill } from '../skillMatch';

/*
 * Skill map for the Skills tab.
 * The ring holds project *categories* (a small, fixed set), not individual projects, so the
 * map stays readable however many projects are added: a category hub just grows a little and
 * its count goes up. The active lane's skills sit in the middle, sized by how many projects
 * use them. A line joins a skill to each category it has been used in; its brightness is the
 * number of projects behind that link. The side panel next to the canvas lists the projects.
 */

const RING_X = 3.0;
const RING_Y = 1.45;

function useLayout(skills, projects, categories) {
  // keep the ring (and its labels) inside narrow canvases
  const viewportWidth = useThree((state) => state.viewport.width);
  const ringX = Math.max(1.5, Math.min(RING_X, viewportWidth / 2 - 1.3));

  return useMemo(() => {
    const present = categories.filter((cat) => projects.some((p) => p.category === cat.id));
    const hubs = present.map((cat, i) => {
      const a = (i / present.length) * Math.PI * 2 + Math.PI / 2;
      const count = projects.filter((p) => p.category === cat.id).length;
      return {
        id: cat.id,
        label: `${cat.label} · ${count}`,
        count,
        position: new THREE.Vector3(Math.cos(a) * ringX, Math.sin(a) * RING_Y, 0),
      };
    });
    const maxCount = Math.max(1, ...hubs.map((h) => h.count));

    const usage = skills.map((skill) => projects.filter((p) => projectUsesSkill(p, skill)));
    const maxUse = Math.max(1, ...usage.map((u) => u.length));
    const dots = skills.map((skill, i) => {
      // golden-angle spiral: even spacing for any number of skills
      const r = 0.95 * Math.sqrt((i + 0.5) / Math.max(skills.length, 1));
      const a = i * 2.39996;
      return {
        skill,
        uses: usage[i].length,
        size: 0.05 + 0.07 * Math.sqrt(usage[i].length / maxUse),
        position: new THREE.Vector3(Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.85, 0.2),
      };
    });

    const links = [];
    dots.forEach((dot, di) =>
      hubs.forEach((hub, hi) => {
        const weight = usage[di].filter((p) => p.category === hub.id).length;
        if (weight) links.push({ di, hi, weight });
      })
    );
    const maxWeight = Math.max(1, ...links.map((l) => l.weight));
    return { hubs, dots, links, maxCount, maxWeight };
  }, [skills, projects, categories, ringX]);
}

const SEGMENTS = 18;

/* Curved links: a quadratic bezier per link, bowed slightly toward the viewer. */
function Links({ layout, focusSkill, focusCategory }) {
  const geometry = useMemo(() => {
    const per = SEGMENTS * 2 * 3;
    const positions = new Float32Array(layout.links.length * per);
    const curve = new THREE.QuadraticBezierCurve3();
    layout.links.forEach((link, i) => {
      const a = layout.dots[link.di].position;
      const b = layout.hubs[link.hi].position;
      const mid = a.clone().add(b).multiplyScalar(0.5 * 0.72);
      mid.z = 0.6;
      curve.v0.copy(a);
      curve.v1.copy(mid);
      curve.v2.copy(b);
      const pts = curve.getPoints(SEGMENTS);
      for (let s = 0; s < SEGMENTS; s += 1) {
        positions.set([pts[s].x, pts[s].y, pts[s].z, pts[s + 1].x, pts[s + 1].y, pts[s + 1].z], i * per + s * 6);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(positions.length), 3));
    return g;
  }, [layout]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useEffect(() => {
    const colors = geometry.getAttribute('color');
    const hot = new THREE.Color(PALETTE.warm);
    const base = new THREE.Color(PALETTE.accent);
    const per = SEGMENTS * 2;
    const c = new THREE.Color();
    layout.links.forEach((link, i) => {
      const strength = 0.35 + 0.65 * (link.weight / layout.maxWeight);
      const skill = layout.dots[link.di].skill;
      const hub = layout.hubs[link.hi].id;
      if (focusCategory) {
        if (hub === focusCategory) c.copy(hot).multiplyScalar(0.55 + 0.45 * strength);
        else c.copy(base).multiplyScalar(0.05);
      } else if (focusSkill) {
        if (skill === focusSkill) c.copy(hot).multiplyScalar(0.55 + 0.45 * strength);
        else c.copy(base).multiplyScalar(0.07);
      } else {
        c.copy(base).multiplyScalar(0.18 * strength);
      }
      for (let v = 0; v < per; v += 1) colors.setXYZ(i * per + v, c.r, c.g, c.b);
    });
    colors.needsUpdate = true;
  }, [geometry, layout, focusSkill, focusCategory]);

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial vertexColors transparent opacity={0.95} depthWrite={false} blending={THREE.AdditiveBlending} />
    </lineSegments>
  );
}

function Label({ text, position, color, height = 0.22, opacity = 1 }) {
  const label = useMemo(() => makeLabelTexture(THREE, text, { color, size: 40 }), [text, color]);
  useEffect(() => () => label.texture.dispose(), [label]);
  return (
    <sprite position={position} scale={[height * label.aspect, height, 1]} renderOrder={2}>
      <spriteMaterial map={label.texture} transparent opacity={opacity} depthTest={false} toneMapped={false} />
    </sprite>
  );
}

function setCursor(on) {
  document.body.style.cursor = on ? 'pointer' : '';
}

function CategoryHub({ hub, maxCount, state, onHover }) {
  const ring = useRef(null);
  const radius = 0.13 + 0.1 * Math.sqrt(hub.count / maxCount);
  useFrame((_, delta) => {
    if (ring.current) ring.current.rotation.z += delta * (state === 'lit' ? 0.9 : 0.25);
  });
  const color = state === 'lit' ? PALETTE.warm : state === 'dim' ? PALETTE.dim : PALETTE.accentSoft;
  const below = hub.position.y < -0.2;
  return (
    <group position={hub.position}>
      <mesh
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(hub.id);
          setCursor(true);
        }}
        onPointerOut={() => {
          onHover(null);
          setCursor(false);
        }}
      >
        <circleGeometry args={[radius + 0.12, 32]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh>
        <circleGeometry args={[radius, 40]} />
        <meshBasicMaterial color={PALETTE.ink} toneMapped={false} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[radius, radius + 0.025, 40, 1, 0, Math.PI * 1.6]} />
        <meshBasicMaterial color={color} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh>
        <circleGeometry args={[radius * 0.32, 24]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <Label
        text={hub.label}
        position={[0, below ? -(radius + 0.22) : radius + 0.22, 0]}
        color={state === 'lit' ? PALETTE.warm : PALETTE.accentSoft}
        opacity={state === 'dim' ? 0.35 : 1}
        height={0.27}
      />
    </group>
  );
}

function SkillDot({ dot, state, onHover, onSelect }) {
  const ref = useRef(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.scale.setScalar(state === 'lit' ? 1.3 + Math.sin(clock.elapsedTime * 4) * 0.08 : 1);
  });
  return (
    <group position={dot.position}>
      <mesh
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(dot.skill);
          setCursor(true);
        }}
        onPointerOut={() => {
          onHover(null);
          setCursor(false);
        }}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(dot.skill);
        }}
      >
        <circleGeometry args={[0.16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={ref}>
        <sphereGeometry args={[dot.size, 18, 18]} />
        <meshBasicMaterial
          color={state === 'lit' ? PALETTE.warm : PALETTE.accentSoft}
          toneMapped={false}
          transparent
          wireframe={dot.uses === 0}
          opacity={state === 'dim' ? 0.3 : 1}
        />
      </mesh>
      {state === 'lit' ? (
        <Label text={dot.skill} position={[0, dot.size + 0.2, 0.1]} color={PALETTE.accentSoft} height={0.2} />
      ) : null}
    </group>
  );
}

function SkillCategoryMap({
  skills,
  projects,
  categories,
  focusSkill,
  focusCategory,
  onHoverSkill,
  onSelectSkill,
  onHoverCategory,
}) {
  const layout = useLayout(skills, projects, categories);
  const rig = useRef(null);

  const categorySkills = useMemo(() => {
    if (!focusCategory) return null;
    const inCategory = projects.filter((p) => p.category === focusCategory);
    return new Set(skills.filter((skill) => inCategory.some((p) => projectUsesSkill(p, skill))));
  }, [focusCategory, projects, skills]);

  const skillCategories = useMemo(() => {
    if (!focusSkill) return null;
    return new Set(projects.filter((p) => projectUsesSkill(p, focusSkill)).map((p) => p.category));
  }, [focusSkill, projects]);

  useFrame(({ clock }, delta) => {
    if (!rig.current) return;
    const t = clock.elapsedTime;
    const ease = 1 - Math.exp(-delta * 2);
    rig.current.rotation.y += (Math.sin(t * 0.16) * 0.16 - rig.current.rotation.y) * ease;
    rig.current.rotation.x += (Math.sin(t * 0.12) * 0.08 - rig.current.rotation.x) * ease;
  });

  useEffect(() => () => setCursor(false), []);

  return (
    <group ref={rig}>
      <Links layout={layout} focusSkill={focusSkill} focusCategory={focusCategory} />
      {layout.hubs.map((hub) => {
        let state = 'idle';
        if (focusCategory) state = hub.id === focusCategory ? 'lit' : 'dim';
        else if (skillCategories) state = skillCategories.has(hub.id) ? 'lit' : 'dim';
        return (
          <CategoryHub key={hub.id} hub={hub} maxCount={layout.maxCount} state={state} onHover={onHoverCategory} />
        );
      })}
      {layout.dots.map((dot) => {
        let state = 'idle';
        if (categorySkills) state = categorySkills.has(dot.skill) ? 'lit' : 'dim';
        else if (focusSkill) state = dot.skill === focusSkill ? 'lit' : 'dim';
        return <SkillDot key={dot.skill} dot={dot} state={state} onHover={onHoverSkill} onSelect={onSelectSkill} />;
      })}
    </group>
  );
}

export default function SkillGraph({ className, ...props }) {
  return (
    <SceneCanvas className={className} camera={{ position: [0, 0, 6], fov: 46 }}>
      <SkillCategoryMap {...props} />
    </SceneCanvas>
  );
}
