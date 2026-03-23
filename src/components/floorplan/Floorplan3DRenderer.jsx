import React, { useEffect, useRef, useMemo } from 'react';
import * as THREE from 'three';
import { floorplanTo3DGeometry } from '@/utils/floorplanRenderer';

export default function Floorplan3DRenderer({ floorplan, modules = [], config = {} }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const rendererRef = useRef(null);
  const geometryRef = useRef(null);

  const geometry = useMemo(() => {
    return floorplanTo3DGeometry(floorplan, modules);
  }, [floorplan, modules]);

  // Material-Farben basierend auf Config
  const getMaterialColor = (material) => {
    const colors = {
      standard_stahl: 0x36454F,
      sandwich_panel: 0x5C6E7F,
      holzverkleidung: 0xA0826D,
      gipskarton: 0xF5F5F5,
    };
    return colors[config.wall_material] || 0x36454F;
  };

  const getFloorColor = (material) => {
    const colors = {
      standard_sperrholz: 0x8B7355,
      vinyl: 0x8B8B8B,
      epoxidharz: 0x4A4A4A,
      fliesen: 0xD3D3D3,
    };
    return colors[config.floor_material] || 0x8B7355;
  };

  const getFacadeColor = (exterior) => {
    const colors = {
      ral_7035: 0xD3D3D3,
      ral_7016: 0x404040,
      ral_3003: 0xA71930,
      ral_6005: 0x2F5233,
      ral_1018: 0xD4AF37,
      ral_5015: 0x4A90E2,
    };
    return colors[config.exterior_color] || 0xD3D3D3;
  };

  useEffect(() => {
    if (!containerRef.current || !geometry) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      75,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(5, 4, 5);
    camera.lookAt(3, 1.2, 1.25);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.shadowMap.enabled = true;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 8, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    // Render walls
    geometry.walls.forEach((wall) => {
      const dx = wall.end.x - wall.start.x;
      const dz = wall.end.z - wall.start.z;
      const length = Math.sqrt(dx * dx + dz * dz);

      if (length < 0.1) return;

      const wallGeom = new THREE.BoxGeometry(length, wall.height, 0.2);
      const wallColor = wall.type === 'outer' ? getFacadeColor(config.exterior_color) : getMaterialColor(config.wall_material);
      const wallMat = new THREE.MeshStandardMaterial({
        color: wallColor,
        roughness: 0.7,
      });
      const wallMesh = new THREE.Mesh(wallGeom, wallMat);

      const midX = (wall.start.x + wall.end.x) / 2;
      const midZ = (wall.start.z + wall.end.z) / 2;
      wallMesh.position.set(midX, wall.height / 2, midZ);

      const angle = Math.atan2(dz, dx);
      wallMesh.rotation.y = angle;
      wallMesh.castShadow = true;
      wallMesh.receiveShadow = true;

      scene.add(wallMesh);
    });

    // Render room boxes (light transparent)
    geometry.rooms.forEach((room) => {
      const roomGeom = new THREE.BoxGeometry(room.dimensions.width, 0.05, room.dimensions.depth);
      const roomMat = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        opacity: 0.2,
        transparent: true,
      });
      const roomMesh = new THREE.Mesh(roomGeom, roomMat);
      roomMesh.position.set(room.position.x, room.position.y, room.position.z);
      roomMesh.receiveShadow = true;
      scene.add(roomMesh);
    });

    // Render modules
    geometry.modules.forEach((mod) => {
      const modGeom = new THREE.BoxGeometry(mod.dimensions.width, mod.dimensions.height, mod.dimensions.depth);
      const modMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.5,
      });
      const modMesh = new THREE.Mesh(modGeom, modMat);
      modMesh.position.set(mod.position.x, mod.position.y, mod.position.z);
      modMesh.rotation.y = (mod.rotation * Math.PI) / 180;
      modMesh.castShadow = true;
      modMesh.receiveShadow = true;
      scene.add(modMesh);
    });

    // Ground plane (Bodenbelag)
    const groundGeom = new THREE.PlaneGeometry(10, 10);
    const floorColor = getFloorColor(config.floor_material);
    const groundMat = new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.6 });
    const groundMesh = new THREE.Mesh(groundGeom, groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.y = -0.1;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Animation loop
    const animate = () => {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };
    animate();

    // Handle resize
    const handleResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      containerRef.current?.removeChild(renderer.domElement);
    };
  }, [geometry, config.wall_material, config.floor_material, config.exterior_color]);

  return (
    <div
      ref={containerRef}
      className="w-full rounded-lg overflow-hidden border border-slate-700/50"
      style={{ height: '500px' }}
    />
  );
}