import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function Building3DViewer({ modules, config }) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const controlsRef = useRef(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!containerRef.current || modules.length === 0) return;

    try {
      initScene();
      setIsLoading(false);
    } catch (error) {
      console.error("3D-Fehler:", error);
      toast.error("3D-Ansicht konnte nicht geladen werden");
    }

    return () => {
      if (rendererRef.current && containerRef.current) {
        containerRef.current.removeChild(rendererRef.current.domElement);
      }
    };
  }, [modules, config]);

  const initScene = () => {
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.Fog(0x0f172a, 100, 200);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.set(30, 20, 30);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(50, 50, 30);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    directionalLight.shadow.camera.far = 200;
    directionalLight.shadow.camera.left = -100;
    directionalLight.shadow.camera.right = 100;
    directionalLight.shadow.camera.top = 100;
    directionalLight.shadow.camera.bottom = -100;
    scene.add(directionalLight);

    // Ground
    const groundGeometry = new THREE.PlaneGeometry(200, 200);
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.3,
      roughness: 0.8,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Gebäude rendern
    renderBuilding(scene, modules, config);

    // Controls
    setupControls(camera, renderer);

    // Animation Loop
    const animate = () => {
      requestAnimationFrame(animate);
      if (controlsRef.current) {
        controlsRef.current.update();
      }
      renderer.render(scene, camera);
    };
    animate();

    // Handle Resize
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  };

  const renderBuilding = (scene, modules, config) => {
    const MODULE_DIMS = {
      "3m": { length: 3, width: 2.44, height: 2.59 },
      "6m": { length: 6, width: 2.44, height: 2.59 },
      "12m": { length: 12, width: 2.44, height: 2.59 },
    };

    const getExteriorColor = () => {
      // Einfache RAL-Farb-Simulation
      const colors = {
        "7001": 0x8c8c8c, // Silber-Grau
        "7016": 0x383838, // Anthrazit
        "7035": 0xb0b0b0, // Hell-Grau
        "5010": 0x003d7a, // Enzianblau
        "3020": 0xcc0605, // Verkehrsrot
      };
      return colors[config.exterior_color] || 0x64748b;
    };

    const wallColor = getExteriorColor();
    const doorWindowColor = 0x38bdf8; // Cyan für Fenster/Türen

    modules.forEach((module, idx) => {
      const dims = MODULE_DIMS[module.module_type];
      if (!dims) return;

      const level = module.level || 0;
      const baseZ = level * dims.height;

      // Container Box
      const containerGeometry = new THREE.BoxGeometry(
        dims.length,
        dims.height,
        dims.width
      );
      const containerMaterial = new THREE.MeshStandardMaterial({
        color: wallColor,
        metalness: 0.2,
        roughness: 0.7,
      });
      const container = new THREE.Mesh(containerGeometry, containerMaterial);
      container.position.set(
        module.position_x + dims.length / 2,
        baseZ + dims.height / 2,
        module.position_y + dims.width / 2
      );
      container.castShadow = true;
      container.receiveShadow = true;
      container.userData = {
        moduleId: module.id,
        moduleType: module.module_type,
      };
      sceneRef.current.add(container);

      // Fenster (auf Langseiten)
      renderWindowsOnWall(
        container,
        dims,
        "front",
        doorWindowColor,
        config.windows_count
      );
      renderWindowsOnWall(
        container,
        dims,
        "back",
        doorWindowColor,
        config.windows_count
      );

      // Tür (auf kurzer Seite)
      renderDoor(container, dims, doorWindowColor, config.doors_count);

      // Label
      addModuleLabel(container, module, dims);
    });

    // Achsen-Hilfe
    const axesHelper = new THREE.AxesHelper(10);
    scene.add(axesHelper);
  };

  const renderWindowsOnWall = (
    container,
    dims,
    wall,
    color,
    windowCount
  ) => {
    const windowSize = 0.4;
    const windowHeight = 0.6;
    const spacing = dims.length / (Math.min(windowCount, 4) + 1);

    for (let i = 0; i < Math.min(windowCount, 4); i++) {
      const x = (i + 1) * spacing - dims.length / 2;
      const y = dims.height * 0.6;
      const z = wall === "front" ? dims.width / 2 : -dims.width / 2;

      const windowGeometry = new THREE.PlaneGeometry(windowSize, windowHeight);
      const windowMaterial = new THREE.MeshStandardMaterial({
        color: color,
        metalness: 0.8,
        roughness: 0.1,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.2,
      });

      const windowMesh = new THREE.Mesh(windowGeometry, windowMaterial);
      windowMesh.position.set(x, y, z);

      if (wall === "back") {
        windowMesh.rotation.y = Math.PI;
      }

      container.add(windowMesh);
    }
  };

  const renderDoor = (container, dims, color, doorCount) => {
    if (doorCount === 0) return;

    const doorWidth = 0.9;
    const doorHeight = 2.0;
    const z = dims.width / 2;

    const doorGeometry = new THREE.PlaneGeometry(doorWidth, doorHeight);
    const doorMaterial = new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // Orange für Tür
      metalness: 0.6,
      roughness: 0.4,
    });

    const doorMesh = new THREE.Mesh(doorGeometry, doorMaterial);
    doorMesh.position.set(0, doorHeight / 2, z);
    container.add(doorMesh);
  };

  const addModuleLabel = (container, module, dims) => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 32px Arial";
    ctx.textAlign = "center";
    ctx.fillText(module.module_type, canvas.width / 2, 50);
    ctx.font = "16px Arial";
    ctx.fillText(`Pos: (${module.position_x}, ${module.position_y})`, canvas.width / 2, 90);

    const texture = new THREE.CanvasTexture(canvas);
    const labelGeometry = new THREE.PlaneGeometry(
      dims.length * 0.9,
      dims.length * 0.3
    );
    const labelMaterial = new THREE.MeshBasicMaterial({ map: texture });
    const labelMesh = new THREE.Mesh(labelGeometry, labelMaterial);
    labelMesh.position.set(0, dims.height * 0.85, 0);
    labelMesh.userData.isLabel = true;
    container.add(labelMesh);
  };

  const setupControls = (camera, renderer) => {
    const controls = {
      isDragging: false,
      previousMousePosition: { x: 0, y: 0 },
      targetRotation: { x: 0, y: 0 },
      targetZoom: 1,

      update() {
        // Smooth Rotation
        const container = sceneRef.current;
        if (container) {
          container.rotation.y += (this.targetRotation.y - container.rotation.y) * 0.1;
          container.rotation.x += (this.targetRotation.x - container.rotation.x) * 0.1;
        }

        // Smooth Zoom
        const currentDistance = camera.position.length();
        const targetDistance = 50 / this.targetZoom;
        const newDistance =
          currentDistance + (targetDistance - currentDistance) * 0.1;
        const direction = camera.position.clone().normalize();
        camera.position.copy(direction.multiplyScalar(newDistance));
      },
    };

    const onMouseMove = (e) => {
      if (!controls.isDragging) return;

      const deltaX = e.clientX - controls.previousMousePosition.x;
      const deltaY = e.clientY - controls.previousMousePosition.y;

      controls.targetRotation.y += deltaX * 0.005;
      controls.targetRotation.x += deltaY * 0.005;

      controls.targetRotation.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, controls.targetRotation.x));

      controls.previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const onMouseDown = (e) => {
      if (e.button === 0) {
        controls.isDragging = true;
        controls.previousMousePosition = { x: e.clientX, y: e.clientY };
      }
    };

    const onMouseUp = () => {
      controls.isDragging = false;
    };

    const onWheel = (e) => {
      e.preventDefault();
      controls.targetZoom *= e.deltaY < 0 ? 1.1 : 0.9;
      controls.targetZoom = Math.max(0.5, Math.min(3, controls.targetZoom));
    };

    renderer.domElement.addEventListener("mousemove", onMouseMove);
    renderer.domElement.addEventListener("mousedown", onMouseDown);
    renderer.domElement.addEventListener("mouseup", onMouseUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });

    controlsRef.current = controls;

    return () => {
      renderer.domElement.removeEventListener("mousemove", onMouseMove);
      renderer.domElement.removeEventListener("mousedown", onMouseDown);
      renderer.domElement.removeEventListener("mouseup", onMouseUp);
      renderer.domElement.removeEventListener("wheel", onWheel);
    };
  };

  const resetView = () => {
    if (cameraRef.current && sceneRef.current) {
      cameraRef.current.position.set(30, 20, 30);
      cameraRef.current.lookAt(0, 0, 0);
      if (controlsRef.current) {
        controlsRef.current.targetRotation = { x: 0, y: 0 };
        controlsRef.current.targetZoom = 1;
      }
    }
  };

  const zoomIn = () => {
    if (controlsRef.current) {
      controlsRef.current.targetZoom *= 1.2;
    }
  };

  const zoomOut = () => {
    if (controlsRef.current) {
      controlsRef.current.targetZoom *= 0.8;
    }
  };

  return (
    <div className="w-full h-full relative bg-slate-950 rounded-lg overflow-hidden">
      {/* Canvas */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Loading */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50">
          <div className="text-white text-center">
            <div className="inline-block w-8 h-8 border-4 border-slate-600 border-t-amber-400 rounded-full animate-spin mb-3" />
            <p className="text-sm">3D-Szene wird geladen...</p>
          </div>
        </div>
      )}

      {/* Controls */}
      {!isLoading && (
        <div className="absolute bottom-4 right-4 flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={zoomIn}
            className="border-slate-600 text-slate-300 hover:bg-slate-800"
            title="Hineinzoomen"
          >
            <ZoomIn className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={zoomOut}
            className="border-slate-600 text-slate-300 hover:bg-slate-800"
            title="Herauszoomen"
          >
            <ZoomOut className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={resetView}
            className="border-slate-600 text-slate-300 hover:bg-slate-800"
            title="Ansicht zurücksetzen"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Instructions */}
      {!isLoading && (
        <div className="absolute top-4 left-4 text-xs text-slate-400 bg-black/40 px-3 py-2 rounded-lg">
          <p>🖱️ Drag zum Drehen</p>
          <p>🔍 Scroll zum Zoomen</p>
        </div>
      )}
    </div>
  );
}