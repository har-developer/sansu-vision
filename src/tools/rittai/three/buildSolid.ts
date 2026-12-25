import * as THREE from 'three';
import {
  DEFAULT_EDGE_HEX,
  DEFAULT_FACE_HEX,
  DEFAULT_VERTEX_HEX,
  EdgeThickness,
  PaintTarget,
  SolidColorState,
  SolidDimensions,
  SolidType,
  VertexSize,
  ViewMode,
  WHITE_PAINT_HEX,
  computeVisualScale,
} from '../types/solid';
import { ProceduralTextureSet } from './proceduralTextures';

export interface SolidBuildOptions {
  type: SolidType;
  dims: SolidDimensions;
  colors: SolidColorState;
  viewMode: ViewMode;
  paintTarget: PaintTarget;
  textures: ProceduralTextureSet;
  pixelRatio?: number;
  edgeThickness?: EdgeThickness;
  vertexSize?: VertexSize;
}

export interface DimensionAnchor {
  id: 'width' | 'height' | 'depth' | 'diameter';
  axis: 'x' | 'y' | 'z' | 'd';
  localPos: THREE.Vector3;
}

export interface BuiltSolidResult {
  group: THREE.Group;
  solidMesh: THREE.Mesh;
  hoverOverlayMesh: THREE.Mesh;
  faceMaterials: THREE.MeshStandardMaterial[];
  edgeMaterials: THREE.MeshStandardMaterial[];
  vertexMaterials: THREE.MeshStandardMaterial[];
  edgeMeshes: THREE.Mesh[];
  vertexMeshes: THREE.Mesh[];
  edgeHitMeshes: THREE.Mesh[];
  vertexHitMeshes: THREE.Mesh[];
  edgeGroup: THREE.Group;
  vertexGroup: THREE.Group;
  dimensionGroup: THREE.Group;
  dimensionAnchors: DimensionAnchor[];
  boundingRadius: number;
  centerY: number;
  footprintX: number;
  footprintZ: number;
  dispose: () => void;
}

const AXIS_HEX = {
  x: 0xdf8290, // soft rose — はば / ていへん
  y: 0x62b895, // soft mint — たかさ
  z: 0x6c97d6, // soft sky — おくゆき
  d: 0x6c97d6, // soft sky — ちょっけい
};

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();
const _mid = new THREE.Vector3();

function pushSegment(
  buffer: number[],
  a: [number, number, number],
  b: [number, number, number],
) {
  buffer.push(a[0], a[1], a[2], b[0], b[1], b[2]);
}

function addTick(
  buffer: number[],
  pos: [number, number, number],
  dir: [number, number, number],
  size: number,
) {
  const half = size / 2;
  pushSegment(
    buffer,
    [pos[0] - dir[0] * half, pos[1] - dir[1] * half, pos[2] - dir[2] * half],
    [pos[0] + dir[0] * half, pos[1] + dir[1] * half, pos[2] + dir[2] * half],
  );
}

/**
 * Builds crisp, slightly thicker dimension lines using thin cylinders so
 * colored width / height / depth guides are unmistakably readable on every GPU.
 */
function createDimensionTubeGroup(
  segments: { a: [number, number, number]; b: [number, number, number] }[],
  color: number,
  radius: number,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] },
): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color });
  const baseCyl = new THREE.CylinderGeometry(radius, radius, 1, 8);
  disposables.materials.push(mat);
  disposables.geometries.push(baseCyl);

  for (const seg of segments) {
    const va = new THREE.Vector3(seg.a[0], seg.a[1], seg.a[2]);
    const vb = new THREE.Vector3(seg.b[0], seg.b[1], seg.b[2]);
    const len = va.distanceTo(vb);
    if (len < 0.001) continue;
    _mid.addVectors(va, vb).multiplyScalar(0.5);
    _dir.subVectors(vb, va).normalize();
    const mesh = new THREE.Mesh(baseCyl, mat);
    mesh.position.copy(_mid);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(_up, _dir);
    group.add(mesh);
  }
  return group;
}

function createGuideLineObject(
  positions: number[],
  color: number,
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] },
  opacity = 0.55,
): THREE.LineSegments {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
  });
  disposables.geometries.push(geo);
  disposables.materials.push(mat);
  return new THREE.LineSegments(geo, mat);
}

/**
 * Builds an isosceles triangular prism with 5 distinct logical material groups.
 */
function createGroupedTriangularPrism(w: number, h: number, d: number): THREE.BufferGeometry {
  const hw = w / 2;
  const hd = d / 2;

  const pFL: [number, number, number] = [-hw, 0, hd];
  const pFR: [number, number, number] = [hw, 0, hd];
  const pFT: [number, number, number] = [0, h, hd];

  const pBL: [number, number, number] = [-hw, 0, -hd];
  const pBR: [number, number, number] = [hw, 0, -hd];
  const pBT: [number, number, number] = [0, h, -hd];

  const positions: number[] = [];
  const geo = new THREE.BufferGeometry();

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
  ) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  let start = 0;
  pushTri(pFL, pFR, pFT);
  geo.addGroup(start, 3, 0);
  start += 3;

  pushTri(pBR, pBL, pBT);
  geo.addGroup(start, 3, 1);
  start += 3;

  pushTri(pBL, pBR, pFR);
  pushTri(pBL, pFR, pFL);
  geo.addGroup(start, 6, 2);
  start += 6;

  pushTri(pFR, pBR, pBT);
  pushTri(pFR, pBT, pFT);
  geo.addGroup(start, 6, 3);
  start += 6;

  pushTri(pBL, pFL, pFT);
  pushTri(pBL, pFT, pBT);
  geo.addGroup(start, 6, 4);

  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function normalizeGeometryGroups(geo: THREE.BufferGeometry): number {
  if (geo.groups.length === 0) {
    const count = geo.index ? geo.index.count : geo.attributes.position.count;
    geo.addGroup(0, count, 0);
    return 1;
  }
  geo.groups.forEach((group, idx) => {
    group.materialIndex = idx;
  });
  return geo.groups.length;
}

function createFaceMaterial(hex: string, textures: ProceduralTextureSet): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: 0.48,
    metalness: 0.0,
    envMapIntensity: 0.18,
    bumpMap: textures.matteBump,
    bumpScale: 0.004,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

function createPartMaterial(hex: string): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: 0.32,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
}

function applyPaintedMaterialColor(
  mat: THREE.MeshStandardMaterial,
  paintedHex: string | undefined,
  fallbackHex: string,
) {
  const hex = paintedHex ?? fallbackHex;
  mat.color.set(hex);
  if (paintedHex === WHITE_PAINT_HEX) {
    mat.emissive.set(WHITE_PAINT_HEX);
    mat.emissiveIntensity = 0.09;
  } else if (!paintedHex && fallbackHex === DEFAULT_FACE_HEX) {
    mat.emissive.set(DEFAULT_FACE_HEX);
    mat.emissiveIntensity = 0.05;
  } else {
    mat.emissive.setHex(0x000000);
    mat.emissiveIntensity = 0;
  }
}

const EDGE_THICKNESS_MULT: Record<EdgeThickness, number> = {
  thin: 0.72,
  normal: 1.0,
  thick: 1.32,
};

const VERTEX_SIZE_MULT: Record<VertexSize, number> = {
  small: 0.8,
  normal: 1.0,
  large: 1.32,
};

export function applyVisualEmphasis(
  built: BuiltSolidResult,
  colors: SolidColorState,
  viewMode: ViewMode,
  paintTarget: PaintTarget,
  edgeThickness: EdgeThickness = 'normal',
  vertexSize: VertexSize = 'normal',
) {
  const isFrame = viewMode === 'frame';
  const isFacesOnly = viewMode === 'faces';
  built.solidMesh.visible = !isFrame;
  if (isFrame) built.hoverOverlayMesh.visible = false;
  built.edgeGroup.visible = !isFacesOnly;
  built.vertexGroup.visible = !isFacesOnly;

  const edgeMult = EDGE_THICKNESS_MULT[edgeThickness];
  const vertexMult = VERTEX_SIZE_MULT[vertexSize];

  const EDGE_OUTSET = 0.032;
  const edgeBaseRadius =
    (isFrame ? 0.072 : paintTarget === 'edge' ? 0.056 : 0.05) * edgeMult;
  built.edgeMeshes.forEach((mesh, idx) => {
    const isPainted = Boolean(colors.edges[idx]);
    const scaleFactor = isPainted ? 1.15 : 1.0;
    const isRing = mesh.userData.isRing === true;
    const r = edgeBaseRadius * scaleFactor;
    const outset = isFrame ? 0 : EDGE_OUTSET;

    if (isRing) {
      const baseRingR = mesh.userData.ringRadius as number;
      const baseY = mesh.userData.baseY as number;
      const ySign = mesh.userData.ySign as number;
      const xyScale = (baseRingR + outset) / baseRingR;
      mesh.scale.set(xyScale, xyScale, r / 0.04);
      mesh.position.y = baseY + ySign * outset * 0.45;
      const hitMesh = built.edgeHitMeshes[idx];
      if (hitMesh) {
        hitMesh.scale.set(xyScale, xyScale, 1);
        hitMesh.position.y = mesh.position.y;
      }
    } else {
      const len = mesh.userData.length as number;
      const basePos = mesh.userData.basePos as THREE.Vector3;
      const outward = mesh.userData.outward as THREE.Vector3;
      mesh.position.copy(basePos).addScaledVector(outward, outset);
      mesh.scale.set(r, len + (isFrame ? 0 : outset * 1.15), r);
      const hitMesh = built.edgeHitMeshes[idx];
      if (hitMesh) {
        hitMesh.position.copy(mesh.position);
      }
    }
    applyPaintedMaterialColor(built.edgeMaterials[idx], colors.edges[idx], DEFAULT_EDGE_HEX);
  });

  const vertexBaseRadius =
    (isFrame ? 0.145 : paintTarget === 'vertex' ? 0.14 : 0.1) * vertexMult;
  built.vertexMeshes.forEach((mesh, idx) => {
    const isPainted = Boolean(colors.vertices[idx]);
    const r = isPainted
      ? Math.max(vertexBaseRadius * 1.24, 0.175 * vertexMult)
      : vertexBaseRadius;
    mesh.scale.setScalar(r);
    applyPaintedMaterialColor(built.vertexMaterials[idx], colors.vertices[idx], DEFAULT_VERTEX_HEX);
  });

  built.faceMaterials.forEach((mat, idx) => {
    applyPaintedMaterialColor(mat, colors.faces[idx], DEFAULT_FACE_HEX);
  });
}

function createDiagonalHatchMaterial(pixelRatio: number): THREE.ShaderMaterial {
  const spacing = 36.0 * Math.max(1, pixelRatio);
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
    uniforms: {
      uSpacing: { value: spacing },
      uHalfWidth: { value: 0.075 },
      uStripeOpacity: { value: 0.42 },
      uWashOpacity: { value: 0.06 },
    },
    vertexShader: /* glsl */ `
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uSpacing;
      uniform float uHalfWidth;
      uniform float uStripeOpacity;
      uniform float uWashOpacity;
      out vec4 fragColor;

      void main() {
        float diag = (gl_FragCoord.x + gl_FragCoord.y) / uSpacing;
        float f = fract(diag);
        float dist = min(f, 1.0 - f);
        float aa = max(1.5 / uSpacing, 0.02);
        float stripe = 1.0 - smoothstep(uHalfWidth - aa, uHalfWidth + aa, dist);
        float alpha = mix(uWashOpacity, uStripeOpacity, stripe);
        fragColor = vec4(0.24, 0.29, 0.36, alpha);
      }
    `,
  });
}

export function applyFaceHoverHighlight(
  built: BuiltSolidResult,
  _colors: SolidColorState,
  hoveredFaceIndex: number | null,
) {
  if (hoveredFaceIndex === null) {
    built.hoverOverlayMesh.visible = false;
    return;
  }
  const group = built.solidMesh.geometry.groups[hoveredFaceIndex];
  if (!group) {
    built.hoverOverlayMesh.visible = false;
    return;
  }
  built.hoverOverlayMesh.geometry.setDrawRange(group.start, group.count);
  built.hoverOverlayMesh.visible = true;
}

export function buildSolid(options: SolidBuildOptions): BuiltSolidResult {
  const {
    type,
    dims,
    colors,
    viewMode,
    paintTarget,
    textures,
    pixelRatio = 1,
    edgeThickness = 'normal',
    vertexSize = 'normal',
  } = options;

  const scale = computeVisualScale(type, dims);
  const group = new THREE.Group();
  const dimensionGroup = new THREE.Group();

  const disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  } = {
    geometries: [],
    materials: [],
  };

  let geometry: THREE.BufferGeometry;
  let w = dims.width * scale;
  let h = dims.height * scale;
  let d = dims.depth * scale;
  const radius = (dims.diameter * scale) / 2;

  switch (type) {
    case 'box': {
      geometry = new THREE.BoxGeometry(w, h, d);
      geometry.translate(0, h / 2, 0);
      break;
    }
    case 'cylinder': {
      geometry = new THREE.CylinderGeometry(radius, radius, h, 56, 1, false);
      geometry.translate(0, h / 2, 0);
      w = radius * 2;
      d = radius * 2;
      break;
    }
    case 'prism': {
      geometry = createGroupedTriangularPrism(w, h, d);
      break;
    }
    case 'cone': {
      geometry = new THREE.ConeGeometry(radius, h, 56, 1, false);
      geometry.translate(0, h / 2, 0);
      w = radius * 2;
      d = radius * 2;
      break;
    }
    case 'sphere': {
      geometry = new THREE.SphereGeometry(radius, 48, 36);
      geometry.translate(0, radius, 0);
      w = radius * 2;
      h = radius * 2;
      d = radius * 2;
      break;
    }
  }

  const faceCount = normalizeGeometryGroups(geometry);
  disposables.geometries.push(geometry);

  const faceMaterials: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < faceCount; i++) {
    const mat = createFaceMaterial(colors.faces[i] ?? DEFAULT_FACE_HEX, textures);
    faceMaterials.push(mat);
    disposables.materials.push(mat);
  }

  const solidMesh = new THREE.Mesh(
    geometry,
    faceMaterials.length === 1 ? faceMaterials[0] : faceMaterials,
  );
  solidMesh.castShadow = true;
  solidMesh.userData.isPaintableSolid = true;
  group.add(solidMesh);

  // Diagonal black stripe overlay shown on hovered face during orient mode
  const overlayGeo = new THREE.BufferGeometry();
  overlayGeo.setAttribute('position', geometry.getAttribute('position'));
  if (geometry.index) {
    overlayGeo.setIndex(geometry.index);
  }
  overlayGeo.setDrawRange(0, 0);
  const overlayMat = createDiagonalHatchMaterial(pixelRatio);
  disposables.geometries.push(overlayGeo);
  disposables.materials.push(overlayMat);

  const hoverOverlayMesh = new THREE.Mesh(overlayGeo, overlayMat);
  hoverOverlayMesh.visible = false;
  hoverOverlayMesh.renderOrder = 1;
  hoverOverlayMesh.raycast = () => {};
  group.add(hoverOverlayMesh);

  // Shared unit geometries for paintable edges & vertices
  const edgeCylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  const edgeHitCylGeo = new THREE.CylinderGeometry(0.16, 0.16, 1, 8);
  const vertexSphereGeo = new THREE.SphereGeometry(1, 20, 16);
  const vertexHitSphereGeo = new THREE.SphereGeometry(0.32, 10, 8);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.geometries.push(edgeCylGeo, edgeHitCylGeo, vertexSphereGeo, vertexHitSphereGeo);
  disposables.materials.push(hitMat);

  const edgeMeshes: THREE.Mesh[] = [];
  const edgeMaterials: THREE.MeshStandardMaterial[] = [];
  const edgeHitMeshes: THREE.Mesh[] = [];

  const vertexMeshes: THREE.Mesh[] = [];
  const vertexMaterials: THREE.MeshStandardMaterial[] = [];
  const vertexHitMeshes: THREE.Mesh[] = [];

  const edgeGroup = new THREE.Group();
  const vertexGroup = new THREE.Group();

  const edgeCenterRef = new THREE.Vector3(0, type === 'prism' ? h / 3 : h / 2, 0);

  const addStraightEdge = (a: [number, number, number], b: [number, number, number]) => {
    const idx = edgeMeshes.length;
    const va = new THREE.Vector3(a[0], a[1], a[2]);
    const vb = new THREE.Vector3(b[0], b[1], b[2]);
    const len = va.distanceTo(vb);
    const basePos = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
    _dir.subVectors(vb, va).normalize();

    // Outward normal perpendicular to the edge direction
    const outward = new THREE.Vector3().subVectors(basePos, edgeCenterRef);
    outward.addScaledVector(_dir, -outward.dot(_dir));
    if (outward.lengthSq() > 0.0001) {
      outward.normalize();
    } else {
      outward.set(0, 1, 0);
    }

    const mat = createPartMaterial(colors.edges[idx] ?? DEFAULT_EDGE_HEX);
    disposables.materials.push(mat);

    const mesh = new THREE.Mesh(edgeCylGeo, mat);
    mesh.position.copy(basePos);
    mesh.quaternion.setFromUnitVectors(_up, _dir);
    mesh.renderOrder = 2;
    mesh.userData.length = len;
    mesh.userData.basePos = basePos;
    mesh.userData.outward = outward;
    mesh.userData.edgeIndex = idx;
    mesh.userData.isRing = false;
    edgeGroup.add(mesh);

    const hitMesh = new THREE.Mesh(edgeHitCylGeo, hitMat);
    hitMesh.position.copy(basePos);
    hitMesh.quaternion.setFromUnitVectors(_up, _dir);
    hitMesh.scale.set(1, len, 1);
    hitMesh.userData.edgeIndex = idx;
    edgeGroup.add(hitMesh);

    edgeMeshes.push(mesh);
    edgeMaterials.push(mat);
    edgeHitMeshes.push(hitMesh);
  };

  const addRingEdge = (yPos: number, ringRadius: number, ySign: number) => {
    const idx = edgeMeshes.length;
    const ringGeo = new THREE.TorusGeometry(ringRadius, 0.04, 12, 64);
    const hitRingGeo = new THREE.TorusGeometry(ringRadius, 0.16, 8, 48);
    disposables.geometries.push(ringGeo, hitRingGeo);

    const mat = createPartMaterial(colors.edges[idx] ?? DEFAULT_EDGE_HEX);
    disposables.materials.push(mat);

    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = yPos;
    mesh.renderOrder = 2;
    mesh.userData.edgeIndex = idx;
    mesh.userData.isRing = true;
    mesh.userData.ringRadius = ringRadius;
    mesh.userData.baseY = yPos;
    mesh.userData.ySign = ySign;
    edgeGroup.add(mesh);

    const hitMesh = new THREE.Mesh(hitRingGeo, hitMat);
    hitMesh.rotation.x = Math.PI / 2;
    hitMesh.position.y = yPos;
    hitMesh.userData.edgeIndex = idx;
    edgeGroup.add(hitMesh);

    edgeMeshes.push(mesh);
    edgeMaterials.push(mat);
    edgeHitMeshes.push(hitMesh);
  };

  const addVertex = (pos: [number, number, number]) => {
    const idx = vertexMeshes.length;
    const mat = createPartMaterial(colors.vertices[idx] ?? DEFAULT_VERTEX_HEX);
    disposables.materials.push(mat);

    const mesh = new THREE.Mesh(vertexSphereGeo, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.renderOrder = 3;
    mesh.userData.vertexIndex = idx;
    vertexGroup.add(mesh);

    const hitMesh = new THREE.Mesh(vertexHitSphereGeo, hitMat);
    hitMesh.position.set(pos[0], pos[1], pos[2]);
    hitMesh.userData.vertexIndex = idx;
    vertexGroup.add(hitMesh);

    vertexMeshes.push(mesh);
    vertexMaterials.push(mat);
    vertexHitMeshes.push(hitMesh);
  };

  // Populate logical edges & vertices per solid type
  if (type === 'box') {
    const hw = w / 2;
    const hd = d / 2;
    const corners: [number, number, number][] = [
      [-hw, 0, hd],
      [hw, 0, hd],
      [hw, 0, -hd],
      [-hw, 0, -hd],
      [-hw, h, hd],
      [hw, h, hd],
      [hw, h, -hd],
      [-hw, h, -hd],
    ];
    corners.forEach(addVertex);
    const pairs: [number, number][] = [
      [0, 1], [1, 2], [2, 3], [3, 0], // bottom
      [4, 5], [5, 6], [6, 7], [7, 4], // top
      [0, 4], [1, 5], [2, 6], [3, 7], // vertical
    ];
    pairs.forEach(([i, j]) => addStraightEdge(corners[i], corners[j]));
  } else if (type === 'prism') {
    const hw = w / 2;
    const hd = d / 2;
    const corners: [number, number, number][] = [
      [-hw, 0, hd],
      [hw, 0, hd],
      [0, h, hd],
      [-hw, 0, -hd],
      [hw, 0, -hd],
      [0, h, -hd],
    ];
    corners.forEach(addVertex);
    const pairs: [number, number][] = [
      [0, 1], [1, 2], [2, 0], // front triangle
      [3, 4], [4, 5], [5, 3], // back triangle
      [0, 3], [1, 4], [2, 5], // connectors
    ];
    pairs.forEach(([i, j]) => addStraightEdge(corners[i], corners[j]));
  } else if (type === 'cylinder') {
    addRingEdge(0, radius, -1);
    addRingEdge(h, radius, 1);
  } else if (type === 'cone') {
    addRingEdge(0, radius, -1);
    addVertex([0, h, 0]);
  } else if (type === 'sphere') {
    addRingEdge(radius, radius, 0);
  }

  group.add(edgeGroup);
  group.add(vertexGroup);

  // Colored dimension lines with 3D anchor points for floating numeric labels
  const dimensionAnchors: DimensionAnchor[] = [];
  const gap = 0.22;
  const ext = 0.56;
  const labelOut = 0.34;
  const tickSize = 0.22;
  const yFloor = 0.015;
  const dimRadius = 0.026;

  if (type === 'box' || type === 'prism') {
    // Width (X — rose)
    const zPos = d / 2 + ext;
    const xGuides: number[] = [];
    pushSegment(xGuides, [-w / 2, yFloor, d / 2 + gap * 0.45], [-w / 2, yFloor, zPos + 0.14]);
    pushSegment(xGuides, [w / 2, yFloor, d / 2 + gap * 0.45], [w / 2, yFloor, zPos + 0.14]);
    addTick(xGuides, [-w / 2, yFloor, zPos], [0, 0, 1], tickSize);
    addTick(xGuides, [w / 2, yFloor, zPos], [0, 0, 1], tickSize);
    dimensionGroup.add(createGuideLineObject(xGuides, AXIS_HEX.x, disposables));
    dimensionGroup.add(
      createDimensionTubeGroup(
        [{ a: [-w / 2, yFloor, zPos], b: [w / 2, yFloor, zPos] }],
        AXIS_HEX.x,
        dimRadius,
        disposables,
      ),
    );
    dimensionAnchors.push({
      id: 'width',
      axis: 'x',
      localPos: new THREE.Vector3(0, yFloor, zPos + labelOut),
    });

    // Depth (Z — blue)
    const xPos = w / 2 + ext;
    const zGuides: number[] = [];
    pushSegment(zGuides, [w / 2 + gap * 0.45, yFloor, -d / 2], [xPos + 0.14, yFloor, -d / 2]);
    pushSegment(zGuides, [w / 2 + gap * 0.45, yFloor, d / 2], [xPos + 0.14, yFloor, d / 2]);
    addTick(zGuides, [xPos, yFloor, -d / 2], [1, 0, 0], tickSize);
    addTick(zGuides, [xPos, yFloor, d / 2], [1, 0, 0], tickSize);
    dimensionGroup.add(createGuideLineObject(zGuides, AXIS_HEX.z, disposables));
    dimensionGroup.add(
      createDimensionTubeGroup(
        [{ a: [xPos, yFloor, -d / 2], b: [xPos, yFloor, d / 2] }],
        AXIS_HEX.z,
        dimRadius,
        disposables,
      ),
    );
    dimensionAnchors.push({
      id: 'depth',
      axis: 'z',
      localPos: new THREE.Vector3(xPos + labelOut, yFloor, 0),
    });

    // Height (Y — emerald)
    const hx = w / 2 + ext;
    const hz = -d / 2;
    const topOriginX = type === 'prism' ? 0 : w / 2 + gap * 0.45;
    const yGuides: number[] = [];
    pushSegment(yGuides, [topOriginX, h, hz], [hx + 0.14, h, hz]);
    pushSegment(yGuides, [w / 2 + gap * 0.45, yFloor, hz], [hx + 0.14, yFloor, hz]);
    addTick(yGuides, [hx, yFloor, hz], [1, 0, 0], tickSize);
    addTick(yGuides, [hx, h, hz], [1, 0, 0], tickSize);
    dimensionGroup.add(createGuideLineObject(yGuides, AXIS_HEX.y, disposables));
    dimensionGroup.add(
      createDimensionTubeGroup(
        [{ a: [hx, yFloor, hz], b: [hx, h, hz] }],
        AXIS_HEX.y,
        dimRadius,
        disposables,
      ),
    );
    dimensionAnchors.push({
      id: 'height',
      axis: 'y',
      localPos: new THREE.Vector3(hx + labelOut, h / 2, hz),
    });
  } else if (type === 'cylinder' || type === 'cone') {
    const zPos = radius + ext;
    const dGuides: number[] = [];
    pushSegment(dGuides, [-radius, yFloor, 0], [-radius, yFloor, zPos + 0.14]);
    pushSegment(dGuides, [radius, yFloor, 0], [radius, yFloor, zPos + 0.14]);
    addTick(dGuides, [-radius, yFloor, zPos], [0, 0, 1], tickSize);
    addTick(dGuides, [radius, yFloor, zPos], [0, 0, 1], tickSize);
    dimensionGroup.add(createGuideLineObject(dGuides, AXIS_HEX.d, disposables));
    dimensionGroup.add(
      createDimensionTubeGroup(
        [{ a: [-radius, yFloor, zPos], b: [radius, yFloor, zPos] }],
        AXIS_HEX.d,
        dimRadius,
        disposables,
      ),
    );
    dimensionAnchors.push({
      id: 'diameter',
      axis: 'd',
      localPos: new THREE.Vector3(0, yFloor, zPos + labelOut),
    });

    const hx = radius + ext;
    const topOriginX = type === 'cone' ? 0 : radius + gap * 0.45;
    const yGuides: number[] = [];
    pushSegment(yGuides, [topOriginX, h, 0], [hx + 0.14, h, 0]);
    pushSegment(yGuides, [radius + gap * 0.45, yFloor, 0], [hx + 0.14, yFloor, 0]);
    addTick(yGuides, [hx, yFloor, 0], [1, 0, 0], tickSize);
    addTick(yGuides, [hx, h, 0], [1, 0, 0], tickSize);
    dimensionGroup.add(createGuideLineObject(yGuides, AXIS_HEX.y, disposables));
    dimensionGroup.add(
      createDimensionTubeGroup(
        [{ a: [hx, yFloor, 0], b: [hx, h, 0] }],
        AXIS_HEX.y,
        dimRadius,
        disposables,
      ),
    );
    dimensionAnchors.push({
      id: 'height',
      axis: 'y',
      localPos: new THREE.Vector3(hx + labelOut, h / 2, 0),
    });
  } else if (type === 'sphere') {
    const zPos = radius + ext;
    const dGuides: number[] = [];
    pushSegment(dGuides, [-radius, yFloor, 0], [-radius, yFloor, zPos + 0.14]);
    pushSegment(dGuides, [radius, yFloor, 0], [radius, yFloor, zPos + 0.14]);
    addTick(dGuides, [-radius, yFloor, zPos], [0, 0, 1], tickSize);
    addTick(dGuides, [radius, yFloor, zPos], [0, 0, 1], tickSize);
    dimensionGroup.add(createGuideLineObject(dGuides, AXIS_HEX.d, disposables));
    dimensionGroup.add(
      createDimensionTubeGroup(
        [{ a: [-radius, yFloor, zPos], b: [radius, yFloor, zPos] }],
        AXIS_HEX.d,
        dimRadius,
        disposables,
      ),
    );
    dimensionAnchors.push({
      id: 'diameter',
      axis: 'd',
      localPos: new THREE.Vector3(0, yFloor, zPos + labelOut),
    });
  }

  group.add(dimensionGroup);

  const bbox = new THREE.Box3().setFromObject(solidMesh);
  const sphere = new THREE.Sphere();
  bbox.getBoundingSphere(sphere);

  const built: BuiltSolidResult = {
    group,
    solidMesh,
    hoverOverlayMesh,
    faceMaterials,
    edgeMaterials,
    vertexMaterials,
    edgeMeshes,
    vertexMeshes,
    edgeHitMeshes,
    vertexHitMeshes,
    edgeGroup,
    vertexGroup,
    dimensionGroup,
    dimensionAnchors,
    boundingRadius: Math.max(sphere.radius, 1.2),
    centerY: h / 2,
    footprintX: w,
    footprintZ: d,
    dispose: () => {
      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
    },
  };

  applyVisualEmphasis(built, colors, viewMode, paintTarget, edgeThickness, vertexSize);
  return built;
}
