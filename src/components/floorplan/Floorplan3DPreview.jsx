import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import * as THREE from "three";
import { getRalColor } from "@/components/configurator/ralColors";
import { getWindowType, getDoorType } from "@/components/configurator/windowDoorTypes";
import { getModuleDef, getBoundingBox } from "@/hooks/useModuleLayout";

const GRID_UNIT = 0.5; // m per grid cell
const H = 2.59;        // container height m
const T = 0.08;        // wall thickness m

// ── Material factories ────────────────────────────────────────────────────────

function makeWallMat(config, hexColor) {
  if (config.wall_material === "sandwich_panel")
    return new THREE.MeshStandardMaterial({ color: new THREE.Color("#cbd5e1"), metalness: 0.55, roughness: 0.55 });
  if (config.wall_material === "holzverkleidung")
    return new THREE.MeshStandardMaterial({ color: new THREE.Color("#78350f"), metalness: 0, roughness: 0.85 });
  if (config.wall_material === "gipskarton")
    return new THREE.MeshStandardMaterial({ color: new THREE.Color("#e2e8f0"), metalness: 0, roughness: 0.92 });
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(hexColor || "#475569"), metalness: 0.82, roughness: 0.28 });
}

function makeFloorMat(key) {
  const c = { standard_sperrholz: "#a16207", vinyl: "#334155", epoxidharz: "#064e3b", fliesen: "#1e293b" };
  const r = { standard_sperrholz: 0.85, vinyl: 0.45, epoxidharz: 0.25, fliesen: 0.35 };
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(c[key] || "#334155"), roughness: r[key] ?? 0.6, metalness: 0.05 });
}

function makeRoofMat(roofType, hexColor) {
  if (roofType === "begruenung")
    return new THREE.MeshStandardMaterial({ color: new THREE.Color("#365314"), roughness: 0.98, metalness: 0 });
  return new THREE.MeshStandardMaterial({ color: new THREE.Color(hexColor || "#334155"), metalness: 0.7, roughness: 0.4 });
}

function makeSeamMat() {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color("#1e293b"), metalness: 0.9, roughness: 0.15 });
}

function makeStrMat() {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color("#0f172a"), metalness: 0.95, roughness: 0.1 });
}

function makeWindowGlassMat() {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color("#7dd3fc"), metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.45 });
}
function makeWindowFrameMat() {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color("#94a3b8"), metalness: 0.6, roughness: 0.4 });
}
function makeDoorMat() {
  return new THREE.MeshStandardMaterial({ color: new THREE.Color("#f59e0b"), metalness: 0.3, roughness: 0.55 });
}

// ── Geometry helpers ──────────────────────────────────────────────────────────

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// ── Build one module as a group ───────────────────────────────────────────────
// cx, cz = world-space centre of this module's floor footprint
function buildModule(scene, ml, mw, cx, cz, config, elements, wallMat, floorMat, strMat, seamMat, isFirst) {
  const grp = new THREE.Group();
  grp.position.set(cx, 0, cz);

  // Floor slab
  grp.add(box(ml, T, mw, floorMat, 0, T / 2, 0));

  // 4 walls — full length on this module
  // Front (−z)
  grp.add(box(ml, H, T, wallMat, 0, H / 2, -mw / 2));
  // Back (+z)
  grp.add(box(ml, H, T, wallMat, 0, H / 2, mw / 2));
  // Left (−x)
  grp.add(box(T, H, mw, wallMat, -ml / 2, H / 2, 0));
  // Right (+x) — use seam material to visually mark module joins
  grp.add(box(T, H, mw, seamMat, ml / 2, H / 2, 0));

  // Corner posts
  const postW = 0.1;
  [[-ml / 2, -mw / 2], [ml / 2, -mw / 2], [-ml / 2, mw / 2], [ml / 2, mw / 2]].forEach(([px, pz]) => {
    grp.add(box(postW, H + T, postW, strMat, px, H / 2, pz));
  });

  // Openings — map elements to this module's walls based on position
  // We pass all elements; walls "bottom/top" map to front/back, "left/right" to module ends
  const wallEls = elements || [];

  function addOpening(el, wx, wz, rotY) {
    const def = el.kind === "window" ? getWindowType(el.type) : getDoorType(el.type);
    const elW = (el.width_mm ?? def.width_mm) / 1000;
    const elH = (el.height_mm ?? def.height_mm) / 1000;
    const posAlong = el.pos - (rotY === 0 || Math.abs(rotY) === Math.PI ? ml : mw) / 2;
    const floorOff = el.kind === "door" ? elH / 2 : 1.1;
    const ogx = rotY === 0 || Math.abs(rotY) === Math.PI ? posAlong : 0;
    const ogz = rotY === 0 || Math.abs(rotY) === Math.PI ? 0 : posAlong;

    if (el.kind === "window") {
      const fg = new THREE.Group();
      const frameMat = makeWindowFrameMat(), glassMat = makeWindowGlassMat();
      fg.add(
        box(elW + 0.06, 0.05, T + 0.01, frameMat, 0,  elH / 2 + 0.025, 0),
        box(elW + 0.06, 0.05, T + 0.01, frameMat, 0, -elH / 2 - 0.025, 0),
        box(0.05, elH, T + 0.01, frameMat, -elW / 2 - 0.025, 0, 0),
        box(0.05, elH, T + 0.01, frameMat,  elW / 2 + 0.025, 0, 0),
        box(elW - 0.02, elH - 0.02, 0.006, glassMat, 0, 0, 0),
      );
      fg.position.set(wx + (rotY === 0 ? posAlong : 0), floorOff, wz + (rotY !== 0 ? posAlong : 0));
      if (rotY) fg.rotation.y = rotY;
      grp.add(fg);
    } else {
      const dg = new THREE.Group();
      const frameMat = makeWindowFrameMat(), doorMat = makeDoorMat();
      const handleMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.15 });
      const leaf = new THREE.Group();
      const leafMesh = box(elW - 0.04, elH - 0.02, 0.04, doorMat, (elW - 0.04) / 2, 0, 0);
      const handle = box(0.04, 0.14, 0.03, handleMat, 0, 0, 0.06);
      leaf.add(leafMesh, handle);
      leaf.position.set(-(elW / 2), 0, 0);
      leaf.rotation.y = el.hinge_side === "right" ? 0.2 : -0.2;
      leaf.position.x = el.hinge_side === "right" ? elW / 2 : -elW / 2;
      dg.add(
        box(elW + 0.08, 0.06, T + 0.01, frameMat, 0, elH / 2 + 0.03, 0),
        box(0.06, elH + 0.06, T + 0.01, frameMat, -elW / 2 - 0.03, 0, 0),
        box(0.06, elH + 0.06, T + 0.01, frameMat,  elW / 2 + 0.03, 0, 0),
        leaf,
      );
      dg.position.set(wx + (rotY === 0 ? posAlong : 0), elH / 2, wz + (rotY !== 0 ? posAlong : 0));
      if (rotY) dg.rotation.y = rotY;
      grp.add(dg);
    }
  }

  // Front wall (−z) ↔ "bottom" wall elements
  wallEls.filter(e => e.wall === "bottom").forEach(el =>
    addOpening(el, 0, -mw / 2, 0)
  );
  // Back wall (+z) ↔ "top"
  wallEls.filter(e => e.wall === "top").forEach(el =>
    addOpening(el, 0, mw / 2, Math.PI)
  );
  // Left (−x) ↔ "left"
  wallEls.filter(e => e.wall === "left").forEach(el =>
    addOpening(el, -ml / 2, 0, Math.PI / 2)
  );
  // Right (+x) ↔ "right"
  wallEls.filter(e => e.wall === "right").forEach(el =>
    addOpening(el, ml / 2, 0, -Math.PI / 2)
  );

  scene.add(grp);
  return grp;
}

// ── Roof over entire building bounding box ────────────────────────────────────
function buildRoof(scene, totalL, totalW, cx, cz, config, roofMat) {
  const ridge =
    config.roof_type === "pultdach"   ? 0.3 :
    config.roof_type === "satteldach" ? 0.6 : 0.0;

  if (config.roof_type === "satteldach") {
    const roofW = totalW / 2 + 0.3;
    const pitch = Math.atan2(ridge, roofW);
    [-1, 1].forEach((side) => {
      const half = new THREE.Mesh(new THREE.BoxGeometry(totalL + T * 2, T * 1.5, roofW * 1.02), roofMat);
      half.rotation.z = side * pitch;
      half.position.set(cx, H + ridge / 2, cz + side * (totalW / 4));
      scene.add(half);
    });
  } else if (config.roof_type === "pultdach") {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(totalL + T * 2, T * 1.5, totalW + T * 2), roofMat);
    slope.rotation.z = 0.07;
    slope.position.set(cx, H + T * 0.75, cz);
    scene.add(slope);
  } else {
    // Flat (incl. begruenung)
    scene.add(box(totalL + T * 2, T * 1.5, totalW + T * 2, roofMat, cx, H + T * 0.75, cz));
    if (config.roof_type === "begruenung") {
      const grassMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.95 });
      for (let i = 0; i < 14; i++) {
        const r = 0.15 + Math.random() * 0.22;
        const blob = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 5), grassMat);
        blob.position.set(
          cx + (Math.random() - 0.5) * totalL * 0.82,
          H + T * 1.5 + r * 0.5,
          cz + (Math.random() - 0.5) * totalW * 0.75,
        );
        scene.add(blob);
      }
    }
  }
}

// ── Solar panels ──────────────────────────────────────────────────────────────
function buildSolar(scene, totalL, totalW, cx, cz) {
  const mat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, metalness: 0.5, roughness: 0.3 });
  scene.add(box(totalL * 0.8, 0.03, totalW * 0.7, mat, cx, H + T + 0.06, cz));
}

// ── Main scene builder ────────────────────────────────────────────────────────
function buildScene(scene, config, elements, modules) {
  // Dispose previous
  while (scene.children.length) {
    const obj = scene.children[0];
    scene.remove(obj);
    obj.traverse(c => { if (c.geometry) c.geometry.dispose(); });
  }

  const ralColor = getRalColor(config.exterior_color);
  const hexColor = ralColor?.hex || "#475569";

  const wallMat  = makeWallMat(config, hexColor);
  const floorMat = makeFloorMat(config.floor_material);
  const roofMat  = makeRoofMat(config.roof_type, hexColor);
  const strMat   = makeStrMat();
  const seamMat  = makeSeamMat();

  const bbox = getBoundingBox(modules);
  const totalL = bbox.maxX - bbox.minX;
  const totalW = bbox.maxY - bbox.minY;

  // World-space centre of the whole building
  const bldCx = 0;
  const bldCz = 0;

  // Ground plane
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(totalL * 4 + 10, totalW * 4 + 10),
    new THREE.MeshStandardMaterial({ color: 0x0a0f1a, roughness: 0.95 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Build each module separately
  modules.forEach((m, idx) => {
    const def = getModuleDef(m);
    const ml = def.length;
    const mw = def.width;

    // Module world position: centre X/Z relative to building centre
    const mWorldX = (m.gx * GRID_UNIT - bbox.minX + ml / 2) - totalL / 2;
    const mWorldZ = (m.gy * GRID_UNIT - bbox.minY + mw / 2) - totalW / 2;

    buildModule(scene, ml, mw, mWorldX, mWorldZ, config, elements, wallMat, floorMat, strMat, seamMat, idx === 0);
  });

  // Inner walls (across full building, evenly spaced)
  const innerCount = Math.min(config.inner_walls_count || 0, 6);
  if (innerCount > 0) {
    const innerMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.9, metalness: 0 });
    const spacing = totalL / (innerCount + 1);
    for (let i = 0; i < innerCount; i++) {
      const px = -totalL / 2 + spacing * (i + 1);
      scene.add(box(T, H, totalW - T * 2, innerMat, px, H / 2, 0));
    }
  }

  // Roof over entire building footprint
  buildRoof(scene, totalL, totalW, bldCx, bldCz, config, roofMat);

  // Solar panels
  if (config.has_solar) buildSolar(scene, totalL, totalW, bldCx, bldCz);

  // Lighting
  const ambient = new THREE.AmbientLight(0xffffff, 0.5);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xfff5e0, 2.2);
  sun.position.set(totalL * 1.5, H * 3, totalW * 2);
  sun.castShadow = true;
  sun.shadow.mapSize.width = sun.shadow.mapSize.height = 2048;
  sun.shadow.camera.left = -30; sun.shadow.camera.right = 30;
  sun.shadow.camera.top  =  30; sun.shadow.camera.bottom = -30;
  sun.shadow.camera.near = 0.1; sun.shadow.camera.far = 80;
  scene.add(sun);

  const fill = new THREE.DirectionalLight(0xc7d9f5, 0.8);
  fill.position.set(-totalL, H * 1.5, -totalW);
  scene.add(fill);

  scene.add(new THREE.PointLight(0xffffff, 0.3, 30).position.set(0, -1, 0) && (() => {
    const pl = new THREE.PointLight(0xffffff, 0.3, 30);
    pl.position.set(0, -1, 0);
    return pl;
  })());
}

// ── Camera presets ────────────────────────────────────────────────────────────
const CAMERA_PRESETS = [
  { label: "Perspektive", icon: "⬡", phi: 35, theta: -40 },
  { label: "Vorne",       icon: "↑", phi: 10, theta: 0   },
  { label: "Seite",       icon: "→", phi: 10, theta: 90  },
  { label: "Oben",        icon: "↓", phi: 82, theta: -40 },
];

// ── Component ─────────────────────────────────────────────────────────────────
export default function Floorplan3DPreview({ config, elements, modules }) {
  const canvasRef = useRef(null);
  const sceneRef  = useRef(null);
  const rendRef   = useRef(null);
  const camRef    = useRef(null);
  const animRef   = useRef(null);
  const orbitRef  = useRef({ phi: 35, theta: -40, dragging: false, lastX: 0, lastY: 0 });
  const [activePreset, setActivePreset] = useState(0);
  const [showWireframe, setShowWireframe] = useState(false);

  // Determine building size for camera
  const { totalL, totalW } = useMemo(() => {
    const bbox = getBoundingBox(modules || []);
    return { totalL: bbox.maxX - bbox.minX, totalW: bbox.maxY - bbox.minY };
  }, [modules]);

  // Init renderer + scene once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setClearColor(0x0a0f1a, 1);
    rendRef.current = renderer;

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a0f1a, 40, 100);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(48, canvas.clientWidth / canvas.clientHeight || 1.6, 0.1, 200);
    camRef.current = camera;

    return () => { renderer.dispose(); cancelAnimationFrame(animRef.current); };
  }, []);

  // Rebuild scene when config / elements / modules change
  useEffect(() => {
    if (!sceneRef.current || !modules?.length) return;
    buildScene(sceneRef.current, config, elements || [], modules);
  }, [config, elements, modules]);

  // Wireframe toggle
  useEffect(() => {
    if (!sceneRef.current) return;
    sceneRef.current.traverse(obj => {
      if (obj.isMesh && obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => (m.wireframe = showWireframe));
        else obj.material.wireframe = showWireframe;
      }
    });
  }, [showWireframe]);

  const getRadius = useCallback(() => Math.max(totalL, totalW) * 1.7 + 5, [totalL, totalW]);

  // Render loop
  useEffect(() => {
    const renderer = rendRef.current, camera = camRef.current;
    if (!renderer || !camera) return;
    function loop() {
      animRef.current = requestAnimationFrame(loop);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const W = canvas.clientWidth, H2 = canvas.clientHeight;
      if (renderer.domElement.width !== W || renderer.domElement.height !== H2) {
        renderer.setSize(W, H2, false);
        camera.aspect = W / H2 || 1;
        camera.updateProjectionMatrix();
      }
      const o = orbitRef.current;
      const r = getRadius();
      const phiRad = THREE.MathUtils.degToRad(o.phi);
      const thetaRad = THREE.MathUtils.degToRad(o.theta);
      camera.position.set(
        r * Math.sin(thetaRad) * Math.cos(phiRad),
        r * Math.sin(phiRad),
        r * Math.cos(thetaRad) * Math.cos(phiRad),
      );
      camera.lookAt(0, H * 0.5, 0);
      if (sceneRef.current) renderer.render(sceneRef.current, camera);
    }
    loop();
    return () => cancelAnimationFrame(animRef.current);
  }, [getRadius]);

  const onMouseDown = useCallback((e) => {
    orbitRef.current.dragging = true;
    orbitRef.current.lastX = e.clientX; orbitRef.current.lastY = e.clientY;
  }, []);
  const onMouseMove = useCallback((e) => {
    if (!orbitRef.current.dragging) return;
    orbitRef.current.theta -= (e.clientX - orbitRef.current.lastX) * 0.4;
    orbitRef.current.phi = Math.max(5, Math.min(85, orbitRef.current.phi + (e.clientY - orbitRef.current.lastY) * 0.3));
    orbitRef.current.lastX = e.clientX; orbitRef.current.lastY = e.clientY;
  }, []);
  const onMouseUp = useCallback(() => { orbitRef.current.dragging = false; }, []);
  const onTouchStart = useCallback((e) => {
    if (e.touches.length !== 1) return;
    orbitRef.current.dragging = true;
    orbitRef.current.lastX = e.touches[0].clientX; orbitRef.current.lastY = e.touches[0].clientY;
  }, []);
  const onTouchMove = useCallback((e) => {
    if (!orbitRef.current.dragging || e.touches.length !== 1) return;
    orbitRef.current.theta -= (e.touches[0].clientX - orbitRef.current.lastX) * 0.4;
    orbitRef.current.phi = Math.max(5, Math.min(85, orbitRef.current.phi + (e.touches[0].clientY - orbitRef.current.lastY) * 0.3));
    orbitRef.current.lastX = e.touches[0].clientX; orbitRef.current.lastY = e.touches[0].clientY;
  }, []);

  const applyPreset = useCallback((idx) => {
    setActivePreset(idx);
    orbitRef.current.phi   = CAMERA_PRESETS[idx].phi;
    orbitRef.current.theta = CAMERA_PRESETS[idx].theta;
  }, []);

  const matLabel = { standard_stahl: "Stahl", sandwich_panel: "Sandwich-Panel", holzverkleidung: "Holz", gipskarton: "Gipskarton" };

  return (
    <div className="space-y-2">
      {/* Toolbar */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1">
          {CAMERA_PRESETS.map((p, i) => (
            <button key={i} onClick={() => applyPreset(i)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all ${
                activePreset === i
                  ? "bg-amber-400/15 text-amber-300 border-amber-500/40"
                  : "text-slate-400 border-slate-700/40 hover:text-slate-200 hover:border-slate-600"
              }`}>
              <span className="mr-1 opacity-70">{p.icon}</span>{p.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-slate-500">
            {matLabel[config.wall_material] || config.wall_material} · {(modules || []).length} Module
          </span>
          <button onClick={() => setShowWireframe(v => !v)}
            className={`text-[10px] px-2 py-0.5 rounded border transition-colors font-medium ${
              showWireframe ? "bg-slate-600/40 text-slate-200 border-slate-500" : "text-slate-500 border-slate-700 hover:text-slate-300"
            }`}>
            Wireframe
          </button>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative rounded-xl overflow-hidden" style={{ height: 420 }}>
        <canvas ref={canvasRef} className="w-full h-full block"
          onMouseDown={onMouseDown} onMouseMove={onMouseMove}
          onMouseUp={onMouseUp} onMouseLeave={onMouseUp}
          onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onMouseUp}
          style={{ cursor: "grab", touchAction: "none" }} />

        <div className="absolute bottom-2 left-2 flex flex-col gap-1 pointer-events-none">
          {[{ color: "#38bdf8", label: "Fenster" }, { color: "#f59e0b", label: "Türen" }, { color: "#1e293b", label: "Modulgrenze" }]
            .map(item => (
              <div key={item.label} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: item.color, opacity: 0.85 }} />
                <span className="text-[10px] text-slate-400">{item.label}</span>
              </div>
            ))}
        </div>

        <div className="absolute top-2 right-2 text-[9px] text-slate-600 pointer-events-none font-mono">
          Ziehen zum Drehen
        </div>
      </div>

      {/* Info strip */}
      <div className="flex flex-wrap gap-3 text-[10px] text-slate-500 px-1">
        <span><span className="text-slate-400">Gesamt:</span> {totalL.toFixed(2)} × {totalW.toFixed(2)} × {H} m</span>
        <span><span className="text-slate-400">Module:</span> {(modules || []).length}</span>
        <span><span className="text-slate-400">Fenster:</span> {(elements || []).filter(e => e.kind === "window").length}</span>
        <span><span className="text-slate-400">Türen:</span> {(elements || []).filter(e => e.kind === "door").length}</span>
        {config.has_solar && <span className="text-amber-500/70">☀ Solar</span>}
        {config.roof_type === "begruenung" && <span className="text-green-500/70">🌿 Dachbegrünung</span>}
      </div>
    </div>
  );
}