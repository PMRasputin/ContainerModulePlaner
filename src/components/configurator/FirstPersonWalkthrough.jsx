import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Info } from "lucide-react";

export default function FirstPersonWalkthrough({ config, elements }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const [isMoving, setIsMoving] = useState({});
  const [info, setInfo] = useState("");
  const keysPressed = useRef({});

  useEffect(() => {
    if (!containerRef.current || !config) return;

    // ── Scene Setup ────────────────────────────────────────────
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1a1f2e);
    sceneRef.current = scene;

    // ── Lighting ───────────────────────────────────────────────
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 8, 5);
    scene.add(directionalLight);

    // ── Camera Setup ───────────────────────────────────────────
    const camera = new THREE.PerspectiveCamera(
      75,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      100
    );
    camera.position.set(1, 1.6, 1); // Eye height: 1.6m
    cameraRef.current = camera;

    // ── Renderer ───────────────────────────────────────────────
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // ── Build Container Geometry ───────────────────────────────
    const dims = getDimensions(config);
    const { length, width, height, wallThickness } = dims;
    const innerLength = length - wallThickness * 2;
    const innerWidth = width - wallThickness * 2;

    // Floor
    const floorGeom = new THREE.BoxGeometry(length, 0.1, width);
    const floorMat = new THREE.MeshStandardMaterial({ color: getFloorColor(config.floor_material) });
    const floor = new THREE.Mesh(floorGeom, floorMat);
    floor.position.y = -0.05;
    floor.receiveShadow = true;
    scene.add(floor);

    // Walls
    const wallMat = new THREE.MeshStandardMaterial({ color: getWallColor(config.exterior_color) });
    
    // Front wall
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(length, height, wallThickness), wallMat);
    frontWall.position.z = -width / 2;
    frontWall.position.y = height / 2;
    frontWall.castShadow = true;
    scene.add(frontWall);

    // Back wall
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(length, height, wallThickness), wallMat);
    backWall.position.z = width / 2;
    backWall.position.y = height / 2;
    backWall.castShadow = true;
    scene.add(backWall);

    // Left wall
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, height, width), wallMat);
    leftWall.position.x = -length / 2;
    leftWall.position.y = height / 2;
    leftWall.castShadow = true;
    scene.add(leftWall);

    // Right wall
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, height, width), wallMat);
    rightWall.position.x = length / 2;
    rightWall.position.y = height / 2;
    rightWall.castShadow = true;
    scene.add(rightWall);

    // Ceiling
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(length, 0.1, width), wallMat);
    ceiling.position.y = height - 0.05;
    ceiling.castShadow = true;
    scene.add(ceiling);

    // ── Interior Walls ─────────────────────────────────────────
    if (config.inner_walls_count && config.inner_walls_count > 0) {
      const spacing = innerLength / (config.inner_walls_count + 1);
      const startX = -length / 2 + wallThickness;
      
      for (let i = 0; i < config.inner_walls_count; i++) {
        const x = startX + spacing * (i + 1);
        const wall = new THREE.Mesh(
          new THREE.BoxGeometry(wallThickness * 0.8, height, width - wallThickness * 2),
          new THREE.MeshStandardMaterial({ color: 0x7f7f7f })
        );
        wall.position.x = x;
        wall.position.y = height / 2;
        wall.castShadow = true;
        scene.add(wall);
      }
    }

    // ── Windows & Doors ───────────────────────────────────────
    if (elements && elements.length > 0) {
      elements.forEach((el) => {
        if (el.kind === "window") {
          addWindowToScene(scene, el, config, camera, setInfo);
        } else if (el.kind === "door") {
          addDoorToScene(scene, el, config, camera, setInfo);
        }
      });
    }

    // ── Navigation ─────────────────────────────────────────────
    const speed = 0.05;
    const rotSpeed = 0.003;
    let euler = new THREE.Euler(0, 0, 0, "YXZ");
    let quat = new THREE.Quaternion();

    const handleKeyDown = (e) => {
      keysPressed.current[e.key.toLowerCase()] = true;
      setIsMoving({ ...keysPressed.current });
    };

    const handleKeyUp = (e) => {
      keysPressed.current[e.key.toLowerCase()] = false;
      setIsMoving({ ...keysPressed.current });
    };

    const handleMouseMove = (e) => {
      if (!document.pointerLockElement) return;
      const movementX = e.movementX || 0;
      const movementY = e.movementY || 0;
      euler.setFromQuaternion(camera.quaternion);
      euler.y -= movementX * rotSpeed;
      euler.x -= movementY * rotSpeed;
      euler.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, euler.x));
      camera.quaternion.setFromEuler(euler);
    };

    const handleClick = () => {
      containerRef.current?.requestPointerLock?.();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("mousemove", handleMouseMove);
    containerRef.current.addEventListener("click", handleClick);

    // ── Animation Loop ────────────────────────────────────────
    const animate = () => {
      requestAnimationFrame(animate);

      // Movement
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      const right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      const moveDir = new THREE.Vector3();

      if (keysPressed.current["w"] || keysPressed.current["arrowup"])
        moveDir.addScaledVector(forward, speed);
      if (keysPressed.current["s"] || keysPressed.current["arrowdown"])
        moveDir.addScaledVector(forward, -speed);
      if (keysPressed.current["a"] || keysPressed.current["arrowleft"])
        moveDir.addScaledVector(right, -speed);
      if (keysPressed.current["d"] || keysPressed.current["arrowright"])
        moveDir.addScaledVector(right, speed);

      // Collision detection
      const nextPos = camera.position.clone().add(moveDir);
      const margin = 0.3;
      if (
        Math.abs(nextPos.x) < length / 2 - margin &&
        Math.abs(nextPos.z) < width / 2 - margin &&
        nextPos.y < height - 0.3
      ) {
        camera.position.add(moveDir);
      }

      renderer.render(scene, camera);
    };

    animate();

    // ── Cleanup ────────────────────────────────────────────────
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("mousemove", handleMouseMove);
      containerRef.current?.removeEventListener("click", handleClick);
      renderer.dispose();
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, [config, elements]);

  // ── Handle window resize ────────────────────────────────────
  useEffect(() => {
    const handleResize = () => {
      if (!containerRef.current || !cameraRef.current || !rendererRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between bg-slate-900/70 border border-slate-700/50 rounded-xl p-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-amber-400" />
          <span className="text-xs text-slate-300">
            {info || "Klick zum Aktivieren • WASD/Pfeile bewegen • Maus schauen"}
          </span>
        </div>
      </div>

      <div className="bg-slate-900/70 border border-slate-700/50 rounded-2xl overflow-hidden" style={{ height: "600px" }}>
        <div ref={containerRef} className="w-full h-full relative">
          <div className="absolute bottom-4 left-4 text-[11px] text-slate-500 pointer-events-none space-y-1">
            <div className="flex items-center gap-2">
              <ChevronUp className="w-3 h-3" /> <span>W / Oben</span>
            </div>
            <div className="flex items-center gap-2">
              <ChevronDown className="w-3 h-3" /> <span>S / Unten</span>
            </div>
            <div className="flex items-center gap-2">
              <ChevronLeft className="w-3 h-3" /> <span>A / Links</span>
            </div>
            <div className="flex items-center gap-2">
              <ChevronRight className="w-3 h-3" /> <span>D / Rechts</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getDimensions(config) {
  const MAP = {
    "10ft": { l: 2.99, w: 2.44 },
    "20ft": { l: 6.06, w: 2.44 },
    "40ft": { l: 12.19, w: 2.44 },
  };
  const dims = config.container_size === "sonder" ? 
    { l: Number(config.custom_length) || 6, w: Number(config.custom_width) || 2.5 } :
    MAP[config.container_size] || MAP["20ft"];
  
  return {
    length: dims.l,
    width: dims.w,
    height: 2.6,
    wallThickness: 0.1,
  };
}

function getFloorColor(material) {
  const colors = {
    standard_sperrholz: 0x3d2817,
    vinyl: 0x1a1a3d,
    epoxidharz: 0x0d2d1f,
    fliesen: 0x2a2a3a,
  };
  return colors[material] || 0x4a4a4a;
}

function getWallColor(ralCode) {
  const colors = {
    "RAL 7001": 0x7f8c8d,
    "RAL 7002": 0x8b8680,
    "RAL 7005": 0x56595a,
    "RAL 7015": 0x3d3e40,
  };
  return colors[ralCode] || 0x757575;
}

function addWindowToScene(scene, el, config, camera, setInfo) {
  const dims = getDimensions(config);
  const windowGeom = new THREE.BoxGeometry(0.8, 0.6, 0.05);
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0x87ceeb,
    metalness: 0.2,
    roughness: 0.3,
  });

  const windowMesh = new THREE.Mesh(windowGeom, windowMat);
  
  // Position on wall
  const pos = getElementPosition(el, dims);
  windowMesh.position.copy(pos);
  windowMesh.rotation.copy(getElementRotation(el));
  windowMesh.castShadow = true;

  windowMesh.userData = {
    type: "window",
    label: `Fenster (${el.type || "Standard"})`,
  };

  windowMesh.addEventListener = function(event, callback) {
    if (event === "hover") this._hoverCallback = callback;
  };

  scene.add(windowMesh);
}

function addDoorToScene(scene, el, config, camera, setInfo) {
  const dims = getDimensions(config);
  const doorGeom = new THREE.BoxGeometry(0.8, 2.0, 0.05);
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x8b4513,
    metalness: 0.1,
    roughness: 0.6,
  });

  const doorMesh = new THREE.Mesh(doorGeom, doorMat);
  
  const pos = getElementPosition(el, dims);
  doorMesh.position.copy(pos);
  doorMesh.rotation.copy(getElementRotation(el));
  doorMesh.castShadow = true;

  doorMesh.userData = {
    type: "door",
    label: `Tür (${el.type || "Standard"})`,
  };

  scene.add(doorMesh);
}

function getElementPosition(el, dims) {
  const { length, width, wallThickness } = dims;
  const innerLength = length - wallThickness * 2;
  
  const posAlongWall = (el.pos / 6) * innerLength; // Normalize from 0-6m to container length
  
  switch (el.wall) {
    case "top":
      return new THREE.Vector3(posAlongWall - length / 2 + wallThickness, 1.2, -width / 2 + 0.08);
    case "bottom":
      return new THREE.Vector3(posAlongWall - length / 2 + wallThickness, 1.2, width / 2 - 0.08);
    case "left":
      return new THREE.Vector3(-length / 2 + 0.08, 1.2, posAlongWall - width / 2 + wallThickness);
    case "right":
      return new THREE.Vector3(length / 2 - 0.08, 1.2, posAlongWall - width / 2 + wallThickness);
    default:
      return new THREE.Vector3(0, 1.2, 0);
  }
}

function getElementRotation(el) {
  const euler = new THREE.Euler();
  switch (el.wall) {
    case "top":
      euler.y = 0;
      break;
    case "bottom":
      euler.y = Math.PI;
      break;
    case "left":
      euler.y = Math.PI / 2;
      break;
    case "right":
      euler.y = -Math.PI / 2;
      break;
  }
  return euler;
}