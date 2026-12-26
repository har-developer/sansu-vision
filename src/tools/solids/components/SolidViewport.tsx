import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  forwardRef,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  EdgeThickness,
  PaintTarget,
  SolidColorState,
  SolidDimensions,
  SolidType,
  UnitType,
  VertexSize,
  ViewMode,
  formatLength,
} from '../types/solid';
import {
  BuiltSolidResult,
  DimensionAnchor,
  applyFaceHoverHighlight,
  applyVisualEmphasis,
  buildSolid,
} from '../three/buildSolid';
import {
  ProceduralTextureSet,
  createProceduralTextureSet,
} from '../three/proceduralTextures';

export interface SolidViewportHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
  viewBackBottom: () => void;
  rotateBy: (deltaAzimuth: number, deltaPolar: number) => void;
}

interface SolidViewportProps {
  solidType: SolidType;
  dims: SolidDimensions;
  unit: UnitType;
  colors: SolidColorState;
  viewMode: ViewMode;
  paintTarget: PaintTarget;
  orientMode: boolean;
  darkMode: boolean;
  showDimensionLines: boolean;
  showFloor: boolean;
  showShadow: boolean;
  edgeThickness: EdgeThickness;
  vertexSize: VertexSize;
  webglErrorText: string;
  webglLostText: string;
  onPaintPart: (target: PaintTarget, index: number) => void;
  onOrientFace?: () => void;
}

const DIM_BADGE_LIGHT: Record<DimensionAnchor['axis'], string> = {
  x: 'bg-white/92 border-[#df8290] text-rose-700',
  y: 'bg-white/92 border-[#62b895] text-emerald-700',
  z: 'bg-white/92 border-[#6c97d6] text-blue-700',
  d: 'bg-white/92 border-[#6c97d6] text-blue-700',
};

const DIM_BADGE_DARK: Record<DimensionAnchor['axis'], string> = {
  x: 'bg-[#1a2636]/92 border-[#df8290] text-rose-200',
  y: 'bg-[#1a2636]/92 border-[#62b895] text-emerald-200',
  z: 'bg-[#1a2636]/92 border-[#6c97d6] text-blue-200',
  d: 'bg-[#1a2636]/92 border-[#6c97d6] text-blue-200',
};

// Pre-allocated math helpers (zero GC inside render loop)
const _camDir = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _camPosGoal = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _downVec = new THREE.Vector3(0, -1, 0);
const _xAxis = new THREE.Vector3(1, 0, 0);
const _worldNormal = new THREE.Vector3();
const _deltaQuat = new THREE.Quaternion();
const _orientQuatGoal = new THREE.Quaternion();
const _identityQuat = new THREE.Quaternion();
const _tmpVert = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _spherical = new THREE.Spherical();

function computeSeatedBounds(
  mesh: THREE.Mesh,
  quat: THREE.Quaternion,
): { offsetX: number; offsetY: number; offsetZ: number; sizeX: number; sizeY: number; sizeZ: number } {
  const posAttr = mesh.geometry.getAttribute('position');
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < posAttr.count; i++) {
    _tmpVert.fromBufferAttribute(posAttr, i).applyQuaternion(quat);
    if (_tmpVert.x < minX) minX = _tmpVert.x;
    if (_tmpVert.x > maxX) maxX = _tmpVert.x;
    if (_tmpVert.y < minY) minY = _tmpVert.y;
    if (_tmpVert.y > maxY) maxY = _tmpVert.y;
    if (_tmpVert.z < minZ) minZ = _tmpVert.z;
    if (_tmpVert.z > maxZ) maxZ = _tmpVert.z;
  }

  return {
    offsetX: -(minX + maxX) / 2,
    offsetY: -minY,
    offsetZ: -(minZ + maxZ) / 2,
    sizeX: Math.max(0.5, maxX - minX),
    sizeY: Math.max(0.5, maxY - minY),
    sizeZ: Math.max(0.5, maxZ - minZ),
  };
}

function detectSoftwareGl(): boolean {
  const probe = document.createElement('canvas');
  const gl = probe.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

function resolveLogicalFaceIndex(hit: THREE.Intersection<THREE.Object3D>): number {
  const mesh = hit.object as THREE.Mesh;
  const geo = mesh.geometry;
  if (!geo || geo.groups.length <= 1 || hit.faceIndex == null) {
    return 0;
  }
  const triOffset = hit.faceIndex * 3;
  for (let i = 0; i < geo.groups.length; i++) {
    const g = geo.groups[i];
    if (triOffset >= g.start && triOffset < g.start + g.count) {
      return g.materialIndex ?? i;
    }
  }
  return 0;
}

export const SolidViewport = forwardRef<SolidViewportHandle, SolidViewportProps>(
  function SolidViewport(
    {
      solidType,
      dims,
      unit,
      colors,
      viewMode,
      paintTarget,
      orientMode,
      darkMode,
      showDimensionLines,
      showFloor,
      showShadow,
      edgeThickness,
      vertexSize,
      webglErrorText,
      webglLostText,
      onPaintPart,
      onOrientFace,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const dimLabelElsRef = useRef<Partial<Record<DimensionAnchor['id'], HTMLSpanElement | null>>>({});
    const [webglError, setWebglError] = useState<string | null>(null);

    const dimLabels = useMemo<
      { id: DimensionAnchor['id']; axis: DimensionAnchor['axis']; text: string }[]
    >(() => {
      if (solidType === 'box' || solidType === 'prism') {
        return [
          { id: 'width', axis: 'x', text: formatLength(dims.width, unit) },
          { id: 'depth', axis: 'z', text: formatLength(dims.depth, unit) },
          { id: 'height', axis: 'y', text: formatLength(dims.height, unit) },
        ];
      }
      if (solidType === 'cylinder' || solidType === 'cone') {
        return [
          { id: 'diameter', axis: 'd', text: formatLength(dims.diameter, unit) },
          { id: 'height', axis: 'y', text: formatLength(dims.height, unit) },
        ];
      }
      return [{ id: 'diameter', axis: 'd', text: formatLength(dims.diameter, unit) }];
    }, [solidType, dims, unit]);

    const onPaintPartRef = useRef(onPaintPart);
    onPaintPartRef.current = onPaintPart;

    const onOrientFaceRef = useRef(onOrientFace);
    onOrientFaceRef.current = onOrientFace;

    const colorsRef = useRef(colors);
    colorsRef.current = colors;

    const viewModeRef = useRef(viewMode);
    viewModeRef.current = viewMode;

    const paintTargetRef = useRef(paintTarget);
    paintTargetRef.current = paintTarget;

    const orientModeRef = useRef(orientMode);
    orientModeRef.current = orientMode;

    const darkModeRef = useRef(darkMode);
    darkModeRef.current = darkMode;

    const showDimensionLinesRef = useRef(showDimensionLines);
    showDimensionLinesRef.current = showDimensionLines;

    const showFloorRef = useRef(showFloor);
    showFloorRef.current = showFloor;

    const showShadowRef = useRef(showShadow);
    showShadowRef.current = showShadow;

    const edgeThicknessRef = useRef(edgeThickness);
    edgeThicknessRef.current = edgeThickness;

    const vertexSizeRef = useRef(vertexSize);
    vertexSizeRef.current = vertexSize;

    const webglErrorTextRef = useRef(webglErrorText);
    webglErrorTextRef.current = webglErrorText;

    const webglLostTextRef = useRef(webglLostText);
    webglLostTextRef.current = webglLostText;

    const hoveredFaceRef = useRef<number | null>(null);

    const apiRef = useRef<{
      scene: THREE.Scene;
      camera: THREE.PerspectiveCamera;
      controls: OrbitControls;
      renderer: THREE.WebGLRenderer;
      textures: ProceduralTextureSet;
      hemiLight: THREE.HemisphereLight;
      keyLight: THREE.DirectionalLight;
      backRimLight: THREE.DirectionalLight;
      bottomFillLight: THREE.DirectionalLight;
      groundTintMesh: THREE.Mesh;
      groundTintMat: THREE.MeshBasicMaterial;
      groundRimLine: THREE.Line;
      groundRimMat: THREE.LineBasicMaterial;
      gridPlane: THREE.Mesh;
      gridMat: THREE.MeshBasicMaterial;
      shadowPlane: THREE.Mesh;
      shadowMat: THREE.MeshBasicMaterial;
      castShadowPlane: THREE.Mesh;
      castShadowMat: THREE.ShadowMaterial;
      solidRoot: THREE.Group;
      orientGroup: THREE.Group;
      isSoftwareGl: boolean;
      currentSolid: BuiltSolidResult | null;
      requestRender: () => void;
      startCameraTransition: (pos: THREE.Vector3, target: THREE.Vector3) => void;
      startOrientTransition: (goalQuat: THREE.Quaternion) => void;
      seatOrientGroup: (quat: THREE.Quaternion) => number;
      getFitDistance: () => number;
    } | null>(null);

    useEffect(() => {
      const mount = mountRef.current;
      if (!mount) return;

      const isSoftwareGl = detectSoftwareGl();

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
        });
      } catch {
        setWebglError(webglErrorTextRef.current);
        return;
      }

      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.NeutralToneMapping;
      renderer.toneMappingExposure = 0.98;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
      );
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      renderer.domElement.style.userSelect = 'none';
      mount.appendChild(renderer.domElement);

      const width = mount.clientWidth || window.innerWidth;
      const height = mount.clientHeight || window.innerHeight;
      renderer.setSize(width, height, false);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#e1e7ef');
      scene.fog = new THREE.Fog('#e1e7ef', 26, 76);

      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTexture;
      pmremGenerator.dispose();

      const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 180);
      camera.position.set(13.7, 11.3, 16.0);

      // Full 360-degree OrbitControls (including underside)
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.enableRotate = true;
      controls.enableZoom = true;
      controls.enablePan = true;
      controls.minDistance = 2.6;
      controls.maxDistance = 44;
      controls.minPolarAngle = 0;
      controls.maxPolarAngle = Math.PI;
      controls.target.set(0, 1.4, 0);
      controls.update();

      // Balanced studio lighting with a high slightly-angled key light so shading and cast shadows align naturally
      const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.78);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.38);
      keyLight.position.set(5, 16, 6);
      keyLight.castShadow = !isSoftwareGl;
      if (!isSoftwareGl) {
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 2;
        keyLight.shadow.camera.far = 38;
        const shadowExtent = 8.5;
        keyLight.shadow.camera.left = -shadowExtent;
        keyLight.shadow.camera.right = shadowExtent;
        keyLight.shadow.camera.top = shadowExtent;
        keyLight.shadow.camera.bottom = -shadowExtent;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.025;
        keyLight.shadow.radius = 4;
      }
      scene.add(keyLight);

      const backRimLight = new THREE.DirectionalLight(0xe6effc, 0.58);
      backRimLight.position.set(-6, 7, -8);
      scene.add(backRimLight);

      const bottomFillLight = new THREE.DirectionalLight(0xf1f5f9, 0.56);
      bottomFillLight.position.set(0, -12, 2);
      scene.add(bottomFillLight);

      const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
      const textures = createProceduralTextureSet(maxAnisotropy);

      // Full-expanse ground plane fading smoothly into the horizon fog
      const groundTintGeo = new THREE.PlaneGeometry(180, 180);
      const groundTintMat = new THREE.MeshBasicMaterial({
        color: 0xd6dee8,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const groundTintMesh = new THREE.Mesh(groundTintGeo, groundTintMat);
      groundTintMesh.rotation.x = -Math.PI / 2;
      groundTintMesh.position.y = -0.004;
      scene.add(groundTintMesh);

      const rimPts = [new THREE.Vector3(0, -100, 0), new THREE.Vector3(0, -100, 0)];
      const groundRimGeo = new THREE.BufferGeometry().setFromPoints(rimPts);
      const groundRimMat = new THREE.LineBasicMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0,
      });
      const groundRimLine = new THREE.Line(groundRimGeo, groundRimMat);
      groundRimLine.visible = false;
      scene.add(groundRimLine);

      const gridGeo = new THREE.PlaneGeometry(180, 180);
      const gridMat = new THREE.MeshBasicMaterial({
        map: textures.floorGrid,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const gridPlane = new THREE.Mesh(gridGeo, gridMat);
      gridPlane.rotation.x = -Math.PI / 2;
      gridPlane.position.y = 0.0;
      scene.add(gridPlane);

      // Real soft directional shadow matching keyLight angle and solid geometry
      const castShadowGeo = new THREE.PlaneGeometry(24, 24);
      const castShadowMat = new THREE.ShadowMaterial({
        color: 0x1e293b,
        opacity: 0.16,
        depthWrite: false,
        side: THREE.FrontSide,
      });
      const castShadowPlane = new THREE.Mesh(castShadowGeo, castShadowMat);
      castShadowPlane.rotation.x = -Math.PI / 2;
      castShadowPlane.position.y = 0.002;
      castShadowPlane.receiveShadow = true;
      scene.add(castShadowPlane);

      // Subtle contact AO directly under solid to ground the silhouette cleanly
      const shadowGeo = new THREE.PlaneGeometry(1, 1);
      const shadowMat = new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.FrontSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = 0.004;
      scene.add(shadowPlane);

      const solidRoot = new THREE.Group();
      scene.add(solidRoot);

      const orientGroup = new THREE.Group();
      solidRoot.add(orientGroup);

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      let frameId = 0;
      let disposed = false;
      let renderBusy = false;
      let renderDirty = false;
      let transitionActive = false;
      let orientAnimActive = false;
      let lastTime = performance.now();

      function afterDraw(cb: () => void) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      }

      function requestRender() {
        if (disposed) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame((now) => {
          if (disposed) return;
          const delta = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;
          renderDirty = false;

          let needsMore = false;

          if (transitionActive) {
            if (isSoftwareGl) {
              camera.position.copy(_camPosGoal);
              controls.target.copy(_targetGoal);
              transitionActive = false;
            } else {
              const lambda = 9;
              camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPosGoal.x, lambda, delta);
              camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPosGoal.y, lambda, delta);
              camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPosGoal.z, lambda, delta);
              controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, lambda, delta);
              controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, lambda, delta);
              controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, lambda, delta);

              if (
                camera.position.distanceToSquared(_camPosGoal) < 0.0004 &&
                controls.target.distanceToSquared(_targetGoal) < 0.0004
              ) {
                camera.position.copy(_camPosGoal);
                controls.target.copy(_targetGoal);
                transitionActive = false;
              } else {
                needsMore = true;
              }
            }
          }

          if (orientAnimActive) {
            const built = apiRef.current?.currentSolid;
            if (isSoftwareGl || !built) {
              orientGroup.quaternion.copy(_orientQuatGoal);
              orientAnimActive = false;
            } else {
              const t = 1 - Math.exp(-10 * delta);
              orientGroup.quaternion.slerp(_orientQuatGoal, t);
              const angle = orientGroup.quaternion.angleTo(_orientQuatGoal);
              if (angle < 0.0025) {
                orientGroup.quaternion.copy(_orientQuatGoal);
                orientAnimActive = false;
              } else {
                needsMore = true;
              }
            }
            if (built) {
              const centerY = seatOrientGroup(orientGroup.quaternion);
              if (!transitionActive) {
                controls.target.y = THREE.MathUtils.damp(
                  controls.target.y,
                  centerY,
                  isSoftwareGl ? 100 : 10,
                  delta,
                );
                if (!isSoftwareGl && Math.abs(controls.target.y - centerY) > 0.005) {
                  needsMore = true;
                }
              }
            }
          }

          controls.update();

          const belowFactor = THREE.MathUtils.clamp((camera.position.y + 0.1) / 1.2, 0, 1);
          const isOrient = orientModeRef.current;
          const isDark = darkModeRef.current;

          const floorVisible = showFloorRef.current;
          groundTintMesh.visible = floorVisible;
          groundRimLine.visible = false;
          gridPlane.visible = floorVisible;

          if (floorVisible) {
            if (isDark) {
              groundTintMat.color.setHex(isOrient ? 0x52422d : 0x26364b);
              gridMat.map = textures.floorGridDark;
            } else {
              groundTintMat.color.setHex(isOrient ? 0xf5e3c3 : 0xd6dee8);
              gridMat.map = textures.floorGrid;
            }
            groundTintMat.opacity = isOrient
              ? 0.26 + belowFactor * 0.34
              : isDark
                ? 0.20 + belowFactor * 0.28
                : 0.16 + belowFactor * 0.28;
            gridMat.opacity = 0.24 + belowFactor * 0.62;
          }

          const showAnyShadow =
            showShadowRef.current &&
            viewModeRef.current !== 'frame' &&
            camera.position.y > 0.03;
          castShadowPlane.visible = showAnyShadow && !isSoftwareGl;
          castShadowMat.color.setHex(isDark ? 0x050911 : 0x1e293b);
          castShadowMat.opacity = isDark ? 0.34 : 0.16;
          shadowPlane.visible = showAnyShadow;
          shadowMat.opacity = isSoftwareGl
            ? isDark
              ? 0.52
              : 0.38
            : isDark
              ? 0.30
              : 0.20;

          renderer.render(scene, camera);

          // Update projected numeric length labels right next to 3D dimension lines
          const anchors = apiRef.current?.currentSolid?.dimensionAnchors;
          const labelEls = dimLabelElsRef.current;
          const viewW = renderer.domElement.clientWidth;
          const viewH = renderer.domElement.clientHeight;
          if (showDimensionLinesRef.current && anchors && viewW > 0 && viewH > 0) {
            for (let i = 0; i < anchors.length; i++) {
              const anchor = anchors[i];
              const el = labelEls[anchor.id];
              if (!el) continue;
              _projVec
                .copy(anchor.localPos)
                .applyMatrix4(orientGroup.matrixWorld)
                .project(camera);
              if (_projVec.z < -1 || _projVec.z > 1) {
                el.style.opacity = '0';
                continue;
              }
              const sx = (_projVec.x * 0.5 + 0.5) * viewW;
              const sy = (-_projVec.y * 0.5 + 0.5) * viewH;
              el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
              el.style.opacity = '1';
            }
          } else {
            const ids: DimensionAnchor['id'][] = ['width', 'depth', 'height', 'diameter'];
            for (let i = 0; i < ids.length; i++) {
              const el = labelEls[ids[i]];
              if (el) el.style.opacity = '0';
            }
          }

          const done = () => {
            renderBusy = false;
            if (!disposed && (renderDirty || needsMore)) {
              requestRender();
            }
          };

          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      }

      function seatOrientGroup(quat: THREE.Quaternion): number {
        const built = apiRef.current?.currentSolid;
        if (!built) return 1.4;
        const b = computeSeatedBounds(built.solidMesh, quat);
        orientGroup.position.set(b.offsetX, b.offsetY, b.offsetZ);
        shadowPlane.scale.set(
          Math.max(2.0, b.sizeX * 1.5),
          Math.max(2.0, b.sizeZ * 1.5),
          1,
        );
        return b.sizeY / 2;
      }

      function startOrientTransition(goalQuat: THREE.Quaternion) {
        _orientQuatGoal.copy(goalQuat).normalize();
        orientAnimActive = true;
        requestRender();
      }

      function startCameraTransition(pos: THREE.Vector3, target: THREE.Vector3) {
        _camPosGoal.copy(pos);
        _targetGoal.copy(target);
        transitionActive = true;
        requestRender();
      }

      function getFitDistance(): number {
        const radius = apiRef.current?.currentSolid?.boundingRadius ?? 3;
        const vFov = THREE.MathUtils.degToRad(camera.fov);
        const aspect = camera.aspect || 1;
        const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
        const limitingFov = Math.min(vFov, hFov);
        return Math.max(8.4, (radius / Math.sin(limitingFov / 2)) * 2.02);
      }

      // Raycasting helper targeting faces, edges, or vertices based on active paintTarget
      function pickTarget(clientX: number, clientY: number): { target: PaintTarget; index: number } | null {
        const built = apiRef.current?.currentSolid;
        if (!built) return null;

        const rect = renderer.domElement.getBoundingClientRect();
        _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_pointerNdc, camera);

        const activeTarget = paintTargetRef.current;

        if (activeTarget === 'vertex') {
          if (viewModeRef.current === 'faces' || built.vertexHitMeshes.length === 0) return null;
          const hits = _raycaster.intersectObjects(built.vertexHitMeshes, false);
          if (hits.length > 0) {
            const idx = hits[0].object.userData.vertexIndex as number;
            return { target: 'vertex', index: idx };
          }
          return null;
        }

        if (activeTarget === 'edge') {
          if (viewModeRef.current === 'faces' || built.edgeHitMeshes.length === 0) return null;
          const hits = _raycaster.intersectObjects(built.edgeHitMeshes, false);
          if (hits.length > 0) {
            const idx = hits[0].object.userData.edgeIndex as number;
            return { target: 'edge', index: idx };
          }
          return null;
        }

        // 'face'
        if (viewModeRef.current === 'frame') return null;
        const hits = _raycaster.intersectObject(built.solidMesh, false);
        if (hits.length > 0) {
          return { target: 'face', index: resolveLogicalFaceIndex(hits[0]) };
        }
        return null;
      }

      function pickFaceHit(
        clientX: number,
        clientY: number,
      ): THREE.Intersection<THREE.Object3D> | null {
        const built = apiRef.current?.currentSolid;
        if (!built || viewModeRef.current === 'frame') return null;
        const rect = renderer.domElement.getBoundingClientRect();
        _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        _raycaster.setFromCamera(_pointerNdc, camera);
        const hits = _raycaster.intersectObject(built.solidMesh, false);
        return hits.length > 0 ? hits[0] : null;
      }

      function clearFaceHover() {
        if (hoveredFaceRef.current === null) return;
        hoveredFaceRef.current = null;
        const built = apiRef.current?.currentSolid;
        if (built) {
          applyFaceHoverHighlight(built, colorsRef.current, null);
          requestRender();
        }
      }

      const activePointers = new Set<number>();
      let downX = 0;
      let downY = 0;
      let pointerMoved = false;
      let wasMultiTouch = false;

      const onPointerDown = (e: PointerEvent) => {
        activePointers.add(e.pointerId);
        if (activePointers.size > 1) {
          wasMultiTouch = true;
          clearFaceHover();
          return;
        }
        downX = e.clientX;
        downY = e.clientY;
        pointerMoved = false;
        wasMultiTouch = false;
      };

      let lastHoverCheck = 0;
      const onPointerMove = (e: PointerEvent) => {
        const tapThreshold = e.pointerType === 'touch' ? 14 : 6;
        if (activePointers.size === 1 && Math.hypot(e.clientX - downX, e.clientY - downY) > tapThreshold) {
          pointerMoved = true;
        }
        // Skip hover highlight updates on touch screens to prevent sticky stripes
        if (e.pointerType === 'touch') return;

        const now = performance.now();
        if (now - lastHoverCheck < 45) return;
        lastHoverCheck = now;

        if (orientModeRef.current) {
          const hit = pickFaceHit(e.clientX, e.clientY);
          const nextHover = hit ? resolveLogicalFaceIndex(hit) : null;
          renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
          if (nextHover !== hoveredFaceRef.current) {
            hoveredFaceRef.current = nextHover;
            const built = apiRef.current?.currentSolid;
            if (built) {
              applyFaceHoverHighlight(built, colorsRef.current, nextHover);
              requestRender();
            }
          }
          return;
        }

        clearFaceHover();
        const picked = pickTarget(e.clientX, e.clientY);
        renderer.domElement.style.cursor = picked ? 'pointer' : 'grab';
      };

      const onPointerLeave = () => {
        clearFaceHover();
        renderer.domElement.style.cursor = 'grab';
      };

      const onPointerCancel = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          wasMultiTouch = false;
        }
        pointerMoved = true;
        clearFaceHover();
      };

      const onPointerUp = (e: PointerEvent) => {
        activePointers.delete(e.pointerId);
        const shouldIgnoreTap =
          pointerMoved ||
          wasMultiTouch ||
          activePointers.size > 0 ||
          (e.button !== 0 && e.pointerType === 'mouse');

        if (activePointers.size === 0) {
          wasMultiTouch = false;
        }
        if (shouldIgnoreTap) {
          if (e.pointerType === 'touch') clearFaceHover();
          return;
        }

        if (orientModeRef.current) {
          const hit = pickFaceHit(e.clientX, e.clientY);
          if (!hit || !hit.face) return;

          _worldNormal
            .copy(hit.face.normal)
            .applyQuaternion(orientGroup.quaternion)
            .normalize();

          const dot = _worldNormal.dot(_downVec);
          if (dot > 0.9995) {
            // Already facing straight down
            return;
          }
          if (dot < -0.9995) {
            // Facing straight up: flip cleanly 180 degrees around X axis
            _deltaQuat.setFromAxisAngle(_xAxis, Math.PI);
          } else {
            _deltaQuat.setFromUnitVectors(_worldNormal, _downVec);
          }

          _orientQuatGoal
            .copy(_deltaQuat)
            .multiply(orientGroup.quaternion)
            .normalize();

          clearFaceHover();
          startOrientTransition(_orientQuatGoal);
          onOrientFaceRef.current?.();
          return;
        }

        const picked = pickTarget(e.clientX, e.clientY);
        if (picked) {
          onPaintPartRef.current(picked.target, picked.index);
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointermove', onPointerMove);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointercancel', onPointerCancel);
      renderer.domElement.addEventListener('pointerleave', onPointerLeave);

      const handleControlsStart = () => {
        transitionActive = false;
      };
      const handleControlsChange = () => {
        requestRender();
      };
      controls.addEventListener('start', handleControlsStart);
      controls.addEventListener('change', handleControlsChange);

      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const nw = Math.max(1, entry.contentRect.width);
          const nh = Math.max(1, entry.contentRect.height);
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh, false);
          requestRender();
        }
      });
      resizeObserver.observe(mount);

      const handleContextLost = (event: Event) => {
        event.preventDefault();
        setWebglError(webglLostTextRef.current);
      };
      const handleContextRestored = () => {
        setWebglError(null);
        requestRender();
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

      apiRef.current = {
        scene,
        camera,
        controls,
        renderer,
        textures,
        hemiLight,
        keyLight,
        backRimLight,
        bottomFillLight,
        groundTintMesh,
        groundTintMat,
        groundRimLine,
        groundRimMat,
        gridPlane,
        gridMat,
        shadowPlane,
        shadowMat,
        castShadowPlane,
        castShadowMat,
        solidRoot,
        orientGroup,
        isSoftwareGl,
        currentSolid: null,
        requestRender,
        startCameraTransition,
        startOrientTransition,
        seatOrientGroup,
        getFitDistance,
      };

      requestRender();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('start', handleControlsStart);
        controls.removeEventListener('change', handleControlsChange);
        controls.dispose();
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
        renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
        renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);

        if (apiRef.current?.currentSolid) {
          apiRef.current.currentSolid.dispose();
          apiRef.current.currentSolid = null;
        }
        groundTintGeo.dispose();
        groundTintMat.dispose();
        groundRimGeo.dispose();
        groundRimMat.dispose();
        gridGeo.dispose();
        gridMat.dispose();
        shadowGeo.dispose();
        shadowMat.dispose();
        castShadowGeo.dispose();
        castShadowMat.dispose();
        envTexture.dispose();
        textures.dispose();
        renderer.dispose();
        if (renderer.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
        apiRef.current = null;
        hasInitialFitRef.current = false;
      };
    }, []);

    const prevSolidTypeRef = useRef<SolidType>(solidType);
    const hasInitialFitRef = useRef<boolean>(false);

    // Rebuild geometry only when shape or dimensions change
    useEffect(() => {
      const api = apiRef.current;
      if (!api) return;

      if (api.currentSolid) {
        api.orientGroup.remove(api.currentSolid.group);
        api.currentSolid.dispose();
        api.currentSolid = null;
      }

      const built = buildSolid({
        type: solidType,
        dims,
        colors: colorsRef.current,
        viewMode: viewModeRef.current,
        paintTarget: paintTargetRef.current,
        textures: api.textures,
        pixelRatio: api.renderer.getPixelRatio(),
        edgeThickness: edgeThicknessRef.current,
        vertexSize: vertexSizeRef.current,
      });

      api.currentSolid = built;
      built.dimensionGroup.visible = showDimensionLinesRef.current;
      api.orientGroup.add(built.group);

      if (prevSolidTypeRef.current !== solidType) {
        prevSolidTypeRef.current = solidType;
        api.orientGroup.quaternion.copy(_identityQuat);
        _orientQuatGoal.copy(_identityQuat);
      }

      hoveredFaceRef.current = null;
      const centerY = api.seatOrientGroup(api.orientGroup.quaternion);
      api.controls.target.y = centerY;

      if (!hasInitialFitRef.current) {
        hasInitialFitRef.current = true;
        const dist = api.getFitDistance();
        api.controls.target.set(0, centerY, 0);
        api.camera.position.set(dist * 0.72, centerY + dist * 0.52, dist * 0.84);
        api.controls.update();
      }

      api.requestRender();
    }, [solidType, dims]);

    // React to dark mode and display setting toggles smoothly
    useEffect(() => {
      const api = apiRef.current;
      if (!api) return;

      const bgHex = darkMode ? '#182230' : '#e1e7ef';
      if (api.scene.background instanceof THREE.Color) {
        api.scene.background.set(bgHex);
      }
      if (api.scene.fog instanceof THREE.Fog) {
        api.scene.fog.color.set(bgHex);
      }

      if (darkMode) {
        api.hemiLight.color.setHex(0x88a4c9);
        api.hemiLight.groundColor.setHex(0x283546);
        api.hemiLight.intensity = 0.70;
        api.keyLight.color.setHex(0xf3ece0);
        api.keyLight.intensity = 1.22;
        api.backRimLight.color.setHex(0x9bc0f0);
        api.backRimLight.intensity = 0.62;
        api.bottomFillLight.color.setHex(0x95aac4);
        api.bottomFillLight.intensity = 0.52;
        api.renderer.toneMappingExposure = 0.92;
      } else {
        api.hemiLight.color.setHex(0xffffff);
        api.hemiLight.groundColor.setHex(0xcbd5e1);
        api.hemiLight.intensity = 0.78;
        api.keyLight.color.setHex(0xffffff);
        api.keyLight.intensity = 1.38;
        api.backRimLight.color.setHex(0xe6effc);
        api.backRimLight.intensity = 0.58;
        api.bottomFillLight.color.setHex(0xf1f5f9);
        api.bottomFillLight.intensity = 0.56;
        api.renderer.toneMappingExposure = 0.98;
      }

      if (api.currentSolid) {
        api.currentSolid.dimensionGroup.visible = showDimensionLines;
      }
      api.requestRender();
    }, [darkMode, showDimensionLines, showFloor, showShadow, unit]);

    // Update colors, display mode, and active target emphasis in place
    useEffect(() => {
      const api = apiRef.current;
      const built = api?.currentSolid;
      if (!api || !built) return;
      applyVisualEmphasis(built, colors, viewMode, paintTarget, edgeThickness, vertexSize);
      if (orientMode && hoveredFaceRef.current !== null) {
        applyFaceHoverHighlight(built, colors, hoveredFaceRef.current);
      } else if (!orientMode) {
        hoveredFaceRef.current = null;
        applyFaceHoverHighlight(built, colors, null);
      }
      api.requestRender();
    }, [colors, viewMode, paintTarget, orientMode, edgeThickness, vertexSize]);

    useImperativeHandle(ref, () => ({
      zoomIn: () => {
        const api = apiRef.current;
        if (!api) return;
        _camDir.subVectors(api.camera.position, api.controls.target);
        const nextDist = Math.max(api.controls.minDistance, _camDir.length() * 0.78);
        _camDir.setLength(nextDist).add(api.controls.target);
        api.startCameraTransition(_camDir.clone(), api.controls.target.clone());
      },
      zoomOut: () => {
        const api = apiRef.current;
        if (!api) return;
        _camDir.subVectors(api.camera.position, api.controls.target);
        const nextDist = Math.min(api.controls.maxDistance, _camDir.length() * 1.28);
        _camDir.setLength(nextDist).add(api.controls.target);
        api.startCameraTransition(_camDir.clone(), api.controls.target.clone());
      },
      resetView: () => {
        const api = apiRef.current;
        if (!api) return;
        if (api.orientGroup.quaternion.angleTo(_identityQuat) > 0.002) {
          api.startOrientTransition(_identityQuat);
        }
        const centerY = api.currentSolid?.centerY ?? 1.4;
        const dist = api.getFitDistance();
        const target = new THREE.Vector3(0, centerY, 0);
        const pos = target.clone().add(new THREE.Vector3(dist * 0.72, dist * 0.52, dist * 0.84));
        api.startCameraTransition(pos, target);
      },
      viewBackBottom: () => {
        const api = apiRef.current;
        if (!api) return;
        const centerY = api.currentSolid
          ? computeSeatedBounds(api.currentSolid.solidMesh, api.orientGroup.quaternion).sizeY / 2
          : 1.4;
        const dist = api.getFitDistance();
        const target = new THREE.Vector3(0, centerY, 0);
        const pos = target.clone().add(new THREE.Vector3(-dist * 0.68, -dist * 0.52, -dist * 0.78));
        api.startCameraTransition(pos, target);
      },
      rotateBy: (deltaAzimuth: number, deltaPolar: number) => {
        const api = apiRef.current;
        if (!api) return;
        const target = api.controls.target.clone();
        _camDir.subVectors(api.camera.position, target);
        _spherical.setFromVector3(_camDir);
        _spherical.theta += deltaAzimuth;
        _spherical.phi = THREE.MathUtils.clamp(
          _spherical.phi + deltaPolar,
          0.08,
          Math.PI - 0.08,
        );
        const nextPos = new THREE.Vector3()
          .setFromSpherical(_spherical)
          .add(target);
        api.startCameraTransition(nextPos, target);
      },
    }));

    return (
      <div
        className={`relative w-full h-full overflow-hidden touch-none select-none transition-colors duration-200 ${
          darkMode ? 'bg-[#182230]' : 'bg-[#e1e7ef]'
        }`}
      >
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

        {/* Projected numeric length labels near the 3D dimension lines */}
        {showDimensionLines && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
            {dimLabels.map((item) => (
              <span
                key={item.id}
                ref={(el) => {
                  dimLabelElsRef.current[item.id] = el;
                }}
                style={{ opacity: 0, willChange: 'transform' }}
                className={`absolute top-0 left-0 px-2 py-0.5 rounded-full border-[1.5px] text-[11px] sm:text-xs font-extrabold leading-tight whitespace-nowrap tabular-nums shadow-xs ${
                  darkMode ? DIM_BADGE_DARK[item.axis] : DIM_BADGE_LIGHT[item.axis]
                }`}
              >
                {item.text}
              </span>
            ))}
          </div>
        )}

        {webglError && (
          <div
            className={`absolute inset-0 z-30 flex items-center justify-center p-6 ${
              darkMode ? 'bg-[#182230]' : 'bg-[#e1e7ef]'
            }`}
          >
            <div
              className={`max-w-sm rounded-3xl border-2 p-6 text-center shadow-md ${
                darkMode
                  ? 'border-slate-600 bg-[#1f2c3d] text-slate-100'
                  : 'border-sky-200 bg-[#f8fafc] text-slate-800'
              }`}
            >
              <p className="text-base font-bold">{webglError}</p>
            </div>
          </div>
        )}
      </div>
    );
  },
);
