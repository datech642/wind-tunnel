import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { FlowMode } from "./App";

type Props = {
  model: THREE.Object3D | null;
  speed: number;
  yaw: number;
  particleCount: number;
  paused: boolean;
  mode: FlowMode;
  onReady?: () => void;
};

const TUNNEL = { length: 16, width: 6, height: 4 };

export default function FlowScene({ model, speed, yaw, particleCount, paused, mode, onReady }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const state = useRef({ speed, yaw, particleCount, paused, mode, model });

  useEffect(() => {
    state.current = { speed, yaw, particleCount, paused, mode, model };
  }, [speed, yaw, particleCount, paused, mode, model]);

  useEffect(() => {
    if (!host.current) return;
    const container = host.current;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0a111a");

    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(9, 6.5, 10);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 1.1, 0);
    controls.minDistance = 5;
    controls.maxDistance = 28;

    scene.add(new THREE.HemisphereLight(0xb8d9ff, 0x18202b, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(4, 9, 5);
    key.castShadow = true;
    scene.add(key);

    // Tunnel frame
    const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(TUNNEL.length, TUNNEL.height, TUNNEL.width));
    const frame = new THREE.LineSegments(frameGeo, new THREE.LineBasicMaterial({ color: 0x52687a }));
    frame.position.y = TUNNEL.height / 2;
    scene.add(frame);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(TUNNEL.length, TUNNEL.width),
      new THREE.MeshStandardMaterial({ color: 0x111b26, roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(TUNNEL.length, 32, 0x30485b, 0x1c2c3a);
    grid.scale.z = TUNNEL.width / TUNNEL.length;
    grid.position.y = 0.008;
    scene.add(grid);

    const inlet = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(TUNNEL.width, TUNNEL.height)),
      new THREE.LineBasicMaterial({ color: 0x28bde9 })
    );
    inlet.position.set(-TUNNEL.length / 2, TUNNEL.height / 2, 0);
    inlet.rotation.y = Math.PI / 2;
    scene.add(inlet);

    const outlet = inlet.clone();
    outlet.position.x = TUNNEL.length / 2;
    (outlet.material as THREE.LineBasicMaterial).color.setHex(0xe9a64b);
    scene.add(outlet);

    const label = (text: string, color: string, x: number) => {
      const canvas = document.createElement("canvas");
      canvas.width = 256; canvas.height = 64;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = color;
      ctx.font = "bold 26px monospace";
      ctx.textAlign = "center";
      ctx.fillText(text, 128, 42);
      const texture = new THREE.CanvasTexture(canvas);
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true }));
      sprite.position.set(x, 4.35, 0);
      sprite.scale.set(2.1, 0.52, 1);
      scene.add(sprite);
    };
    label("INLET", "#48d7ff", -7.9);
    label("OUTLET", "#ffbd65", 7.9);

    // Particle field
    const max = 7000;
    const positions = new Float32Array(max * 3);
    const colors = new Float32Array(max * 3);
    for (let i = 0; i < max; i++) {
      positions[i * 3] = -8 + Math.random() * 16;
      positions[i * 3 + 1] = 0.08 + Math.random() * 3.7;
      positions[i * 3 + 2] = -2.9 + Math.random() * 5.8;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const points = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({ size: 0.045, vertexColors: true, transparent: true, opacity: 0.86, depthWrite: false })
    );
    scene.add(points);

    const resize = () => {
      if (!container.clientWidth || !container.clientHeight) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const s = state.current;
      controls.update();

      const activeModel = s.model;
      if (activeModel) {
        activeModel.rotation.y = THREE.MathUtils.degToRad(s.yaw);
        activeModel.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (mesh.isMesh && mesh.material instanceof THREE.MeshStandardMaterial) {
            mesh.material.wireframe = s.mode === "wireframe";
          }
        });
      }

      if (!s.paused) {
        const visible = Math.max(100, Math.min(max, s.particleCount));
        points.geometry.setDrawRange(0, visible);
        const modelBox = activeModel ? new THREE.Box3().setFromObject(activeModel) : null;
        const center = modelBox?.getCenter(new THREE.Vector3()) ?? new THREE.Vector3(0, 0.8, 0);
        const size = modelBox?.getSize(new THREE.Vector3()) ?? new THREE.Vector3(4.2, 1.2, 1.8);
        const rx = Math.max(0.7, size.x * 0.62);
        const ry = Math.max(0.45, size.y * 0.72);
        const rz = Math.max(0.65, size.z * 0.7);
        const angle = THREE.MathUtils.degToRad(s.yaw);
        const ca = Math.cos(angle), sa = Math.sin(angle);
        const velocity = 0.7 + s.speed / 12;

        for (let i = 0; i < visible; i++) {
          const j = i * 3;
          let x = positions[j]!;
          let y = positions[j + 1]!;
          let z = positions[j + 2]!;

          const dx = x - center.x, dz = z - center.z;
          const localX = ca * dx - sa * dz;
          const localZ = sa * dx + ca * dz;
          const normalized = (localX * localX) / (rx * rx) + ((y - center.y) ** 2) / (ry * ry) + (localZ * localZ) / (rz * rz);

          // Particles split around the model and form a soft, illustrative wake.
          let sidePush = 0;
          if (normalized < 2.5 && Math.abs(localX) < rx * 1.8) {
            const side = Math.sign(y - center.y) || (i % 2 ? 1 : -1);
            sidePush = side * Math.exp(-Math.abs(localX) / (rx * 1.4)) * 1.8;
          }
          const wake = x > center.x + rx ? Math.exp(-(x - center.x - rx) / 3.2) : 0;
          x += velocity * dt * (1 - wake * 0.35);
          y += sidePush * dt;
          z += Math.sin(localX * 1.5 + i * 0.13) * 0.025 * dt * velocity;

          if (x > 8 || y > 3.9 || y < 0.04 || z < -3 || z > 3) {
            x = -8 + Math.random() * 0.25;
            y = 0.08 + Math.random() * 3.7;
            z = -2.9 + Math.random() * 5.8;
          }
          positions[j] = x; positions[j + 1] = y; positions[j + 2] = z;

          const intensity = Math.min(1, Math.max(0, Math.abs(sidePush) / 2));
          colors[j] = 0.12 + intensity * 0.8;
          colors[j + 1] = 0.65 + (1 - intensity) * 0.25;
          colors[j + 2] = 0.95 - intensity * 0.65;
        }
        particleGeo.attributes.position!.needsUpdate = true;
        particleGeo.attributes.color!.needsUpdate = true;
      }
      renderer.render(scene, camera);
    };
    animate();
    onReady?.();

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      controls.dispose();
      renderer.dispose();
      particleGeo.dispose();
      (points.material as THREE.Material).dispose();
      frameGeo.dispose();
      floor.geometry.dispose();
      (floor.material as THREE.Material).dispose();
      container.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    const parent = host.current;
    if (!parent) return;
    // Model object is attached to the scene in its own lifecycle below.
  }, [model]);

  return <div className="scene-host" ref={host} />;
}
