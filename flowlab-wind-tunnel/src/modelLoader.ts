import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OBJLoader } from "three/examples/jsm/loaders/OBJLoader.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";

const steel = () => new THREE.MeshStandardMaterial({
  color: 0xb9c8d8, metalness: 0.55, roughness: 0.32
});

export async function loadModel(file: File): Promise<THREE.Object3D> {
  const ext = file.name.split(".").pop()?.toLowerCase();
  const buffer = await file.arrayBuffer();
  let object: THREE.Object3D;

  if (ext === "glb" || ext === "gltf") {
    const input = ext === "gltf" ? new TextDecoder().decode(buffer) : buffer;
    const result = await new GLTFLoader().parseAsync(input, "");
    object = result.scene;
  } else if (ext === "obj") {
    object = new OBJLoader().parse(new TextDecoder().decode(buffer));
    object.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.material = steel();
        if (!mesh.geometry.getAttribute("normal")) mesh.geometry.computeVertexNormals();
      }
    });
  } else if (ext === "stl") {
    const geometry = new STLLoader().parse(buffer);
    geometry.computeVertexNormals();
    object = new THREE.Mesh(geometry, steel());
  } else {
    throw new Error("Use a .glb, .gltf, .obj, or .stl file.");
  }

  let meshes = 0;
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      meshes++;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
  if (!meshes) throw new Error("This file does not contain any 3D mesh geometry.");
  return object;
}

export function fitObject(object: THREE.Object3D): { length: number; width: number; height: number } {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  object.position.sub(center);

  const longest = Math.max(size.x, size.y, size.z) || 1;
  const scale = 4.2 / longest;
  object.scale.multiplyScalar(scale);
  object.position.multiplyScalar(scale);

  // Recalculate bounds after centering/scaling, then sit the model on the tunnel floor.
  object.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(object);
  const fittedSize = fitted.getSize(new THREE.Vector3());
  object.position.y -= fitted.min.y - 0.05;

  return {
    length: fittedSize.x,
    width: fittedSize.z,
    height: fittedSize.y
  };
}

export function makeDemoCar(): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x9eb8cf, metalness: 0.7, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x142332, metalness: 0.25, roughness: 0.12 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x11151a, roughness: 0.9 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.65, 1.8), bodyMat);
  body.position.y = 0.62;
  car.add(body);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 1.42), glassMat);
  cabin.position.set(0.15, 1.25, 0);
  car.add(cabin);

  const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.24, 32);
  wheelGeo.rotateX(Math.PI / 2);
  for (const x of [-1.35, 1.35]) {
    for (const z of [-0.91, 0.91]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(x, 0.4, z);
      car.add(wheel);
    }
  }
  return car;
}
