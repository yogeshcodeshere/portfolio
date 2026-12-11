import { useEffect } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {
  particleVertexShader,
  particleFragmentShader,
  GrainShader,
} from './shaders';
import {
  SHAPE_ASSETS,
  loadCorsImage,
  imagePositions,
  shufflePositionTriplets,
} from './particleSampler';

const VERTEX_PALETTE = [
  '#d9b892',
  '#c47a52',
  '#e8cfae',
  '#a86848',
  '#f4ece2',
  '#c99a6e',
].map((hex) => new THREE.Color(hex));

function getGrainSize(width) {
  if (width < 540) return 40;
  if (width < 768) return 80;
  if (width < 1020) return 120;
  if (width < 1400) return 200;
  return 300;
}

function buildRandomAttributes(count, maxScale = 1) {
  const normals = new Float32Array(count * 3);
  const opacities = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const scales = new Float32Array(count);

  const palLen = VERTEX_PALETTE.length;

  for (let i = 0; i < count; i++) {
    // Random unit vector
    const theta = Math.random() * Math.PI * 2;
    const u = Math.random() * 2 - 1;
    const r = Math.sqrt(Math.max(0, 1 - u * u));
    const i3 = i * 3;
    normals[i3] = r * Math.cos(theta);
    normals[i3 + 1] = r * Math.sin(theta);
    normals[i3 + 2] = u;

    opacities[i] = 1;
    scales[i] = Math.random() * maxScale;

    const c = VERTEX_PALETTE[i % palLen];
    colors[i3] = c.r;
    colors[i3 + 1] = c.g;
    colors[i3 + 2] = c.b;
  }

  return { normals, opacities, colors, scales };
}

export default function LithoCanvas({
  cursorRef,
  prefersReducedMotion,
  onSceneReady,
  onProgress,
}) {
  useEffect(() => {
    let disposed = false;
    const isMobile = window.innerWidth <= 768;
    const isDesktopPointer =
      window.innerWidth >= 1024 &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const maxDpr =
      isMobile && (navigator.hardwareConcurrency || 8) <= 4 ? 1.5 : 2;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const particleCount = isMobile ? 25000 : 60000;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: (window.devicePixelRatio || 1) < 2,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 1);
    renderer.domElement.className = 'litho-canvas';
    document.body.appendChild(renderer.domElement);

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.set(0, 0, prefersReducedMotion ? 12 : 60);

    // Post-processing
    const composer = new EffectComposer(renderer);
    composer.setPixelRatio(dpr);
    composer.setSize(window.innerWidth, window.innerHeight);

    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    const grainPass = new ShaderPass(GrainShader);
    grainPass.uniforms.uResolution.value = new THREE.Vector2(
      window.innerWidth,
      window.innerHeight
    );
    grainPass.uniforms.uSize.value = getGrainSize(window.innerWidth);
    grainPass.uniforms.dpr.value = dpr;
    grainPass.uniforms.uIntro.value = prefersReducedMotion ? 1 : 0;
    grainPass.uniforms.uTime.value = 0;
    grainPass.uniforms.uBg.value = new THREE.Color('#120f0b');
    composer.addPass(grainPass);

    // Shared shader uniforms
    const sharedUniforms = {
      uOpacity: { value: isMobile ? 0.5 : 1.0 },
      uProgress: { value: 0 },
      uIntro: { value: prefersReducedMotion ? 1 : 0 },
      uTime: { value: 0 },
      uCursor: { value: new THREE.Vector2(0, 0) },
      uColorA: { value: new THREE.Color('#d9b892') },
      uColorD: { value: new THREE.Color('#c47a52') },
    };

    // Raycast plane at z = 1
    const rayPlaneGeo = new THREE.PlaneGeometry(200, 200);
    const rayPlaneMat = new THREE.MeshBasicMaterial({ visible: false });
    const rayPlane = new THREE.Mesh(rayPlaneGeo, rayPlaneMat);
    rayPlane.position.set(0, 0, 1);
    scene.add(rayPlane);

    // Background dust (700 points in 20-unit cube)
    const dustCount = 700;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount * 3; i++) {
      dustPositions[i] = (Math.random() - 0.5) * 20;
    }
    const dustAttrs = buildRandomAttributes(dustCount, 2);
    const dustGeo = new THREE.BufferGeometry();
    const dustPosAttr = new THREE.BufferAttribute(dustPositions, 3);
    dustGeo.setAttribute('position', dustPosAttr);
    dustGeo.setAttribute('position2', dustPosAttr);
    dustGeo.setAttribute('position3', dustPosAttr);
    dustGeo.setAttribute('normal', new THREE.BufferAttribute(dustAttrs.normals, 3));
    dustGeo.setAttribute('opacity', new THREE.BufferAttribute(dustAttrs.opacities, 1));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dustAttrs.colors, 3));
    dustGeo.setAttribute('scale', new THREE.BufferAttribute(dustAttrs.scales, 1));

    const dustUniforms = {
      ...sharedUniforms,
      uProgress: { value: 0 },
    };

    const dustMat = new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      uniforms: dustUniforms,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
      transparent: true,
    });
    // Share live uniform references (ShaderMaterial constructor clones uniforms)
    dustMat.uniforms = dustUniforms;
    const dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    scene.add(dust);

    // Main morphing particle cloud (populated once images are sampled)
    let cloudGeo = null;
    let cloudMat = null;
    const cloud = new THREE.Group();
    const stopScale = isMobile ? 0.5 : 1;
    cloud.position.set(0, 2.85 * stopScale, 0);

    const updateCloudFitScale = () => {
      const aspect = window.innerWidth / window.innerHeight;
      const fit = Math.min(1, aspect / 1.25, window.innerHeight / 720);
      cloud.scale.setScalar(fit);
    };
    updateCloudFitScale();
    scene.add(cloud);

    // Pointer & cursor tracking state (minimal dot, no hover expansion)
    const pointerNorm = new THREE.Vector2(-0.85, -0.45);
    const raycaster = new THREE.Raycaster();

    const handleMouseMove = (e) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      pointerNorm.x = (2 * e.clientX) / w - 1;
      pointerNorm.y = -(2 * e.clientY) / h + 1;

      if (cursorRef?.current && isDesktopPointer) {
        cursorRef.current.style.left = `${e.clientX}px`;
        cursorRef.current.style.top = `${e.clientY}px`;
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    // Resize handling (debounced for heavy composer resize)
    let resizeRaf = 0;
    const handleResize = () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => {
        if (disposed) return;
        const w = window.innerWidth;
        const h = window.innerHeight;
        const mobileNow = w <= 768;
        const nextMaxDpr =
          mobileNow && (navigator.hardwareConcurrency || 8) <= 4 ? 1.5 : 2;
        const nextDpr = Math.min(window.devicePixelRatio || 1, nextMaxDpr);

        camera.aspect = w / h;
        camera.updateProjectionMatrix();

        renderer.setPixelRatio(nextDpr);
        renderer.setSize(w, h);
        composer.setPixelRatio(nextDpr);
        composer.setSize(w, h);

        grainPass.uniforms.uResolution.value.set(w, h);
        grainPass.uniforms.uSize.value = getGrainSize(w);
        grainPass.uniforms.dpr.value = nextDpr;

        sharedUniforms.uOpacity.value = w <= 768 ? 0.5 : 1.0;
        updateCloudFitScale();
      });
    };
    window.addEventListener('resize', handleResize, { passive: true });

    // Animation loop with visibility pause
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now) => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      sharedUniforms.uTime.value = elapsed;
      grainPass.uniforms.uTime.value = elapsed;

      const camStep = Math.min(dt * 4, 1);
      camera.position.x += (pointerNorm.x * 4 - camera.position.x) * camStep;
      camera.position.y += (pointerNorm.y * 4 - camera.position.y) * camStep;
      camera.lookAt(0, 0, 0);

      composer.render();

      raycaster.setFromCamera(pointerNorm, camera);
      const hits = raycaster.intersectObject(rayPlane);
      if (hits.length > 0) {
        const hit = hits[0].point;
        const curStep = Math.min(dt * 4, 1);
        sharedUniforms.uCursor.value.x +=
          (hit.x - sharedUniforms.uCursor.value.x) * curStep;
        sharedUniforms.uCursor.value.y +=
          (hit.y - sharedUniforms.uCursor.value.y) * curStep;
      }

      cloud.rotation.y = Math.sin(elapsed * 0.5) * 0.15;
      cloud.rotation.z = Math.sin(-elapsed * 0.5) * 0.15;
    };

    rafId = requestAnimationFrame(animate);

    // Expose scene API immediately for GSAP / scroll controller
    onSceneReady?.({
      camera,
      cloud,
      dust,
      sharedUniforms,
      grainUniforms: grainPass.uniforms,
    });

    // Load and sample the 3 object images
    const loadAndSampleShapes = async () => {
      await document.fonts.ready;
      if (disposed) return;
      onProgress?.(25);

      const imagePromises = SHAPE_ASSETS.map((asset) =>
        loadCorsImage(asset.url).catch(() => null)
      );

      const sampled = [];
      const progressStops = [50, 75, 100];

      for (let idx = 0; idx < SHAPE_ASSETS.length; idx++) {
        const img = await imagePromises[idx];
        if (disposed) return;

        const positions = img
          ? imagePositions(img, SHAPE_ASSETS[idx], particleCount)
          : imagePositions({}, SHAPE_ASSETS[idx], particleCount);

        if (idx === 0) {
          shufflePositionTriplets(positions, particleCount);
        }
        sampled.push(positions);

        if (idx < SHAPE_ASSETS.length - 1) {
          onProgress?.(progressStops[idx]);
          // Yield a frame so the loader counter animates smoothly
          await new Promise((r) => requestAnimationFrame(r));
          if (disposed) return;
        }
      }

      const attrs = buildRandomAttributes(particleCount, 1);
      cloudGeo = new THREE.BufferGeometry();
      cloudGeo.setAttribute('position', new THREE.BufferAttribute(sampled[0], 3));
      cloudGeo.setAttribute('position2', new THREE.BufferAttribute(sampled[1], 3));
      cloudGeo.setAttribute('position3', new THREE.BufferAttribute(sampled[2], 3));
      cloudGeo.setAttribute('normal', new THREE.BufferAttribute(attrs.normals, 3));
      cloudGeo.setAttribute('opacity', new THREE.BufferAttribute(attrs.opacities, 1));
      cloudGeo.setAttribute('color', new THREE.BufferAttribute(attrs.colors, 3));
      cloudGeo.setAttribute('scale', new THREE.BufferAttribute(attrs.scales, 1));

      cloudMat = new THREE.ShaderMaterial({
        vertexShader: particleVertexShader,
        fragmentShader: particleFragmentShader,
        uniforms: sharedUniforms,
        vertexColors: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        transparent: true,
      });
      // Share live uniform references (ShaderMaterial constructor clones uniforms)
      cloudMat.uniforms = sharedUniforms;

      const points = new THREE.Points(cloudGeo, cloudMat);
      points.frustumCulled = false;
      cloud.add(points);

      onProgress?.(100);
    };

    loadAndSampleShapes();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (resizeRaf) cancelAnimationFrame(resizeRaf);

      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);

      rayPlaneGeo.dispose();
      rayPlaneMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      if (cloudGeo) cloudGeo.dispose();
      if (cloudMat) cloudMat.dispose();
      composer.dispose();
      renderer.dispose();

      if (renderer.domElement.parentNode) {
        renderer.domElement.parentNode.removeChild(renderer.domElement);
      }
    };
  }, [cursorRef, prefersReducedMotion, onProgress, onSceneReady]);

  return null;
}
