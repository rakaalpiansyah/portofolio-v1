import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';

gsap.registerPlugin(ScrollTrigger);

/**
 * EngineeringManifesto (Chapter 05 - Monolithic Tensor Core 3D Sculpture)
 *
 * - Viewport-lazy Three.js PBR hardware sculpture built with RoomEnvironment softbox IBL,
 *   7 chamfered RoundedBoxGeometry wafer slabs, precision vermilion/titanium edge inlays,
 *   a central refractive ruby optical glass prism housing a mirror-titanium compute die,
 *   and 2 counter-precessing calibration arcs.
 * - ScrollTrigger pins and expands the viewfinder while exploding and twisting the 7 slabs
 *   to reveal the core prism. Dragging orbits 360 degrees; holding compresses layers cleanly.
 */
export default function EngineeringManifesto({ onNavigate }) {
  const sectionRef = useRef(null);
  const frameRef = useRef(null);
  const canvasRef = useRef(null);
  const leftWordRef = useRef(null);
  const rightWordRef = useRef(null);

  const [isDragging, setIsDragging] = useState(false);
  const { t } = useLanguage();

  // 1. Viewport-Lazy Three.js Monolithic Tensor Core with Studio Softbox IBL
  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;

    let isDisposed = false;
    let isVisible = false;
    let hasInitialized = false;
    let cleanupThree = null;

    const initThreeScene = async () => {
      if (hasInitialized || isDisposed) return;
      hasInitialized = true;

      try {
        const [THREE, { RoomEnvironment }, { RoundedBoxGeometry }] = await Promise.all([
          import('three'),
          import('three/examples/jsm/environments/RoomEnvironment.js'),
          import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
        ]);

        if (isDisposed || !sectionRef.current || !canvasRef.current) return;

        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
          38,
          section.clientWidth / Math.max(1, section.clientHeight),
          0.1,
          100
        );
        camera.position.set(0, 0.35, 8.6);

        const renderer = new THREE.WebGLRenderer({
          canvas,
          alpha: true,
          antialias: window.innerWidth >= 768,
          powerPreference: 'high-performance',
        });
        renderer.setSize(section.clientWidth, section.clientHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.28;

        // Real studio softbox reflections via RoomEnvironment + PMREMGenerator
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new RoomEnvironment();
        const envRT = pmrem.fromScene(envScene, 0.04);
        scene.environment = envRT.texture;
        envScene.dispose();
        pmrem.dispose();

        // Warm rim accent & pointer-steered studio key light
        const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
        keyLight.position.set(5, 7, 6);
        const rimLight = new THREE.DirectionalLight(0xff5b4d, 3.0);
        rimLight.position.set(-4, -5, -5);
        const pointerLight = new THREE.PointLight(0xff5b4d, 4.5, 14);
        pointerLight.position.set(2, 1.5, 4.5);
        scene.add(keyLight, rimLight, pointerLight);

        const masterGroup = new THREE.Group();
        scene.add(masterGroup);

        // Materials
        const obsidianCeramicMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(0x0d1019),
          metalness: 0.88,
          roughness: 0.24,
          clearcoat: 0.95,
          clearcoatRoughness: 0.14,
          envMapIntensity: 1.5,
        });

        const darkTitaniumMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(0x1b2135),
          metalness: 0.96,
          roughness: 0.17,
          clearcoat: 0.85,
          clearcoatRoughness: 0.1,
          envMapIntensity: 1.7,
        });

        const silverInlayMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(0x8d96b2),
          metalness: 0.96,
          roughness: 0.2,
          envMapIntensity: 1.4,
        });

        const vermilionInlayMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(0xc92a1d),
          emissive: new THREE.Color(0x9e1f14),
          emissiveIntensity: 0.45,
          metalness: 0.42,
          roughness: 0.28,
          clearcoat: 0.9,
        });

        const rubyGlassMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(0xff4b3e),
          emissive: new THREE.Color(0x9e1f14),
          emissiveIntensity: 0.35,
          metalness: 0.05,
          roughness: 0.06,
          transmission: 0.82,
          thickness: 1.6,
          ior: 1.54,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          attenuationColor: new THREE.Color(0xc92a1d),
          attenuationDistance: 1.2,
          envMapIntensity: 2.2,
        });

        const innerDieMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(0xdbe2f4),
          metalness: 1.0,
          roughness: 0.05,
          clearcoat: 1.0,
          envMapIntensity: 2.4,
        });

        const calibrationArcMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(0x6b7594),
          metalness: 0.94,
          roughness: 0.18,
          envMapIntensity: 1.5,
        });

        // 1. Central Refractive Ruby Optical Glass Prism + Inner Mirror-Titanium Compute Die
        const prismGeo = new RoundedBoxGeometry(1.06, 1.38, 1.06, 6, 0.14);
        const prismMesh = new THREE.Mesh(prismGeo, rubyGlassMat);

        const dieGeo = new RoundedBoxGeometry(0.42, 0.42, 0.42, 4, 0.06);
        const dieMesh = new THREE.Mesh(dieGeo, innerDieMat);
        dieMesh.rotation.set(Math.PI / 5, Math.PI / 4, 0);
        masterGroup.add(prismMesh, dieMesh);

        // 2. Seven Stepped Machined Wafer Slabs with Precision Edge Datum Trim
        const slabWidthScale = [0.86, 0.94, 1.0, 1.04, 1.0, 0.94, 0.86];
        const slabs = [];
        const disposableGeos = [prismGeo, dieGeo];

        slabWidthScale.forEach((factor, idx) => {
          const width = factor * 3.15;
          const slabGeo = new RoundedBoxGeometry(width, 0.17, 2.2, 5, 0.045);
          const trimGeo = new RoundedBoxGeometry(width * 0.52, 0.036, 0.028, 2, 0.008);
          disposableGeos.push(slabGeo, trimGeo);

          const slabGroup = new THREE.Group();
          const slabMesh = new THREE.Mesh(
            slabGeo,
            idx % 2 === 0 ? obsidianCeramicMat : darkTitaniumMat
          );
          const frontTrim = new THREE.Mesh(
            trimGeo,
            idx === 3 ? vermilionInlayMat : silverInlayMat
          );
          frontTrim.position.set(0, 0, 1.095);

          const backTrim = new THREE.Mesh(
            trimGeo,
            idx === 3 ? vermilionInlayMat : silverInlayMat
          );
          backTrim.position.set(0, 0, -1.095);

          slabGroup.add(slabMesh, frontTrim, backTrim);
          masterGroup.add(slabGroup);
          slabs.push({ group: slabGroup, index: idx });
        });

        // 3. Two Precision Machined Titanium Calibration Arcs
        const arcGeo = new THREE.TorusGeometry(2.55, 0.016, 16, 120, Math.PI * 1.45);
        disposableGeos.push(arcGeo);

        const arcOne = new THREE.Mesh(arcGeo, calibrationArcMat);
        arcOne.rotation.set(Math.PI / 2.6, 0.25, 0.35);

        const arcTwo = new THREE.Mesh(arcGeo, calibrationArcMat);
        arcTwo.rotation.set(-Math.PI / 2.8, -0.35, -0.45);
        masterGroup.add(arcOne, arcTwo);

        // Interaction & physics state
        const pointer = {
          ndcX: 0,
          ndcY: 0,
          tiltX: 0,
          tiltY: 0,
          isDown: false,
          holdLevel: 0,
          prevX: 0,
          prevY: 0,
          orbitY: -0.42,
          orbitX: 0.28,
          velY: 0,
          velX: 0,
        };

        const handlePointerMove = (e) => {
          if (!isVisible) return;
          const rect = section.getBoundingClientRect();
          const lx = e.clientX - rect.left;
          const ly = e.clientY - rect.top;
          pointer.ndcX = (lx / Math.max(1, rect.width)) * 2 - 1;
          pointer.ndcY = -(ly / Math.max(1, rect.height)) * 2 + 1;

          pointerLight.position.x = pointer.ndcX * 4.2;
          pointerLight.position.y = pointer.ndcY * 3.0;
          keyLight.position.x = 4 + pointer.ndcX * 3.0;

          if (pointer.isDown) {
            const dx = e.clientX - pointer.prevX;
            const dy = e.clientY - pointer.prevY;
            pointer.velY = dx * 0.0068;
            pointer.velX = dy * 0.0048;
            pointer.orbitY += pointer.velY;
            pointer.orbitX = Math.max(-0.78, Math.min(0.88, pointer.orbitX + pointer.velX));
            pointer.prevX = e.clientX;
            pointer.prevY = e.clientY;
          }
        };

        const handlePointerDown = (e) => {
          pointer.isDown = true;
          pointer.prevX = e.clientX;
          pointer.prevY = e.clientY;
          setIsDragging(true);
        };

        const endPointerHold = () => {
          if (!pointer.isDown) return;
          pointer.isDown = false;
          setIsDragging(false);
        };

        canvas.addEventListener('pointerdown', handlePointerDown, { passive: true });
        canvas.addEventListener('pointerleave', endPointerHold, { passive: true });
        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        window.addEventListener('pointerup', endPointerHold, { passive: true });
        window.addEventListener('pointercancel', endPointerHold, { passive: true });
        window.addEventListener('blur', endPointerHold);

        const handleResize = () => {
          if (!section || !renderer || !camera) return;
          const width = section.clientWidth;
          const height = Math.max(1, section.clientHeight);
          camera.aspect = width / height;
          camera.position.z = width < 768 ? 10.6 : 8.6;
          camera.updateProjectionMatrix();
          renderer.setSize(width, height);
        };
        window.addEventListener('resize', handleResize);
        handleResize();

        const renderSculpture = (delta) => {
          const scrollProgress = section._scrollProgress || 0;

          // Hold smoothly compresses wafer slabs inward and intensifies core ruby emission
          const targetHold = pointer.isDown ? 1 : 0;
          pointer.holdLevel += (targetHold - pointer.holdLevel) * (1 - Math.pow(0.002, delta));

          const baseSpacing = 0.275 + scrollProgress * 0.285;
          const spacing = baseSpacing * (1 - pointer.holdLevel * 0.28);

          slabs.forEach(({ group, index }) => {
            const offsetIdx = index - 3;
            group.position.y = offsetIdx * spacing;
            group.rotation.y = offsetIdx * scrollProgress * 0.16;
          });

          rubyGlassMat.emissiveIntensity = 0.35 + pointer.holdLevel * 0.48 + scrollProgress * 0.22;
          vermilionInlayMat.emissiveIntensity = 0.45 + pointer.holdLevel * 0.4;

          if (!prefersReducedMotion) {
            if (!pointer.isDown) {
              pointer.velY *= 0.93;
              pointer.velX *= 0.93;
              pointer.orbitY += pointer.velY + delta * 0.14;
              pointer.orbitX = Math.max(-0.78, Math.min(0.88, pointer.orbitX + pointer.velX));
            }

            // Smooth weighted pointer parallax tilt
            pointer.tiltY += (pointer.ndcX * 0.12 - pointer.tiltY) * 0.06;
            pointer.tiltX += (-pointer.ndcY * 0.08 - pointer.tiltX) * 0.06;

            masterGroup.rotation.y = pointer.orbitY + pointer.tiltY + scrollProgress * 0.65;
            masterGroup.rotation.x = pointer.orbitX + pointer.tiltX + scrollProgress * 0.14;

            dieMesh.rotation.y += delta * (0.45 + pointer.holdLevel * 1.1);
            dieMesh.rotation.x += delta * 0.22;
            arcOne.rotation.z += delta * 0.16;
            arcTwo.rotation.z -= delta * 0.13;
          } else {
            masterGroup.rotation.y = pointer.orbitY + scrollProgress * 0.65;
            masterGroup.rotation.x = pointer.orbitX;
          }

          renderer.render(scene, camera);
        };

        let animId = null;
        const clock = new THREE.Clock();

        const animate = () => {
          animId = requestAnimationFrame(animate);
          if (!isVisible || document.hidden) return;
          const delta = Math.min(0.05, clock.getDelta() || 0.016);
          renderSculpture(delta);
        };

        if (prefersReducedMotion) {
          renderSculpture(0.016);
        } else {
          animate();
        }

        cleanupThree = () => {
          if (animId) cancelAnimationFrame(animId);
          canvas.removeEventListener('pointerdown', handlePointerDown);
          canvas.removeEventListener('pointerleave', endPointerHold);
          window.removeEventListener('pointermove', handlePointerMove);
          window.removeEventListener('pointerup', endPointerHold);
          window.removeEventListener('pointercancel', endPointerHold);
          window.removeEventListener('blur', endPointerHold);
          window.removeEventListener('resize', handleResize);

          disposableGeos.forEach((g) => g.dispose());
          obsidianCeramicMat.dispose();
          darkTitaniumMat.dispose();
          silverInlayMat.dispose();
          vermilionInlayMat.dispose();
          rubyGlassMat.dispose();
          innerDieMat.dispose();
          calibrationArcMat.dispose();
          envRT.dispose();
          renderer.dispose();
        };
      } catch (err) {
        // Fallback silently if WebGL is unavailable
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0].isIntersecting;
        if (isVisible && !hasInitialized) {
          initThreeScene();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(section);

    return () => {
      isDisposed = true;
      observer.disconnect();
      if (cleanupThree) cleanupThree();
    };
  }, []);

  // 2. Desktop Pinned Split-Expand Scroll Choreography (160% pinned range, no anticipatePin)
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      if (!frameRef.current || !leftWordRef.current || !rightWordRef.current) return;

      const applySymmetricClip = (progress) => {
        if (!frameRef.current) return;
        const insetY = (16 * (1 - progress)).toFixed(2);
        const insetX = (20 * (1 - progress)).toFixed(2);
        const radius = (16 * (1 - progress)).toFixed(1);
        frameRef.current.style.clipPath = `inset(${insetY}% ${insetX}% ${insetY}% ${insetX}% round ${radius}px)`;
      };

      const proxy = { progress: 0 };
      applySymmetricClip(0);

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=160%',
          pin: true,
          scrub: 0.9,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            section._scrollProgress = self.progress;
          },
        },
      });

      tl.to(
        proxy,
        {
          progress: 1,
          ease: 'power2.inOut',
          onUpdate: () => applySymmetricClip(proxy.progress),
        },
        0
      )
        .to(
          leftWordRef.current,
          {
            xPercent: -120,
            opacity: 0.12,
            ease: 'power2.inOut',
          },
          0
        )
        .to(
          rightWordRef.current,
          {
            xPercent: 120,
            opacity: 0.12,
            ease: 'power2.inOut',
          },
          0
        );

      return () => {
        if (frameRef.current) frameRef.current.style.clipPath = '';
        gsap.set([leftWordRef.current, rightWordRef.current], {
          clearProps: 'all',
        });
      };
    });

    return () => mm.revert();
  }, []);

  const handleProcessNav = (e) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate('#process');
    } else {
      document.querySelector('#process')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="manifesto"
      ref={sectionRef}
      data-canvas-theme="dark"
      aria-label={t.showreel.title}
      className="relative isolate w-full min-h-[82dvh] md:h-[100dvh] bg-[#080A12] text-[#F8F9FC] flex items-center justify-center overflow-hidden"
    >
      {/* Left Anchor for Continuous Thread */}
      <div
        data-thread-anchor="manifesto-frame"
        className="hidden md:block absolute left-10 top-1/2 w-2 h-2 pointer-events-none"
        aria-hidden="true"
      />

      {/* Giant Split Display Words Flanking the Expanding Viewfinder (Desktop & Tablet) */}
      <div
        className="hidden md:flex absolute inset-0 items-center justify-between px-6 lg:px-12 pointer-events-none z-20 select-none"
        aria-hidden="true"
      >
        <span
          ref={leftWordRef}
          className="kx-display text-[9.5vw] lg:text-[11.5vw] leading-[0.8] text-[#FF5B4D]"
        >
          {t.showreel.leftWord}
        </span>
        <span
          ref={rightWordRef}
          className="kx-display text-[9.5vw] lg:text-[11.5vw] leading-[0.8] text-[#FF5B4D]"
        >
          {t.showreel.rightWord}
        </span>
      </div>

      {/* Clean Mobile Top Display Framing */}
      <div
        className="md:hidden absolute top-20 inset-x-5 flex items-baseline justify-between pointer-events-none z-20 select-none"
        aria-hidden="true"
      >
        <span className="kx-display text-4xl leading-none text-[#FF5B4D]">
          {t.showreel.leftWord}
        </span>
        <span className="kx-display text-4xl leading-none text-[#FF5B4D]">
          {t.showreel.rightWord}
        </span>
      </div>

      {/* Expanding 3D Viewfinder Frame */}
      <div
        ref={frameRef}
        data-cursor="ORBIT"
        className="relative w-full h-[82dvh] md:h-full bg-[#111524] overflow-hidden z-10"
      >
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className={`absolute inset-0 w-full h-full touch-pan-y md:touch-none cursor-grab ${
            isDragging ? 'cursor-grabbing' : ''
          }`}
        />

        {/* Subtle Hardware Studio Scanline Overlay */}
        <div className="kx-scan absolute inset-0 pointer-events-none opacity-45" />
      </div>

      {/* Minimal Viewfinder Bottom Action over Clean Readability Scrim */}
      <div className="absolute inset-x-0 bottom-0 pointer-events-none z-30">
        <div className="w-full bg-gradient-to-t from-[#080A12] via-[#080A12]/60 to-transparent pt-8 pb-6 sm:pb-8">
          <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-10 flex justify-end">
            <a
              href="#process"
              onClick={handleProcessNav}
              className="pointer-events-auto min-h-[44px] px-5 py-2.5 rounded-full border border-white/30 bg-[#080A12]/85 text-white hover:bg-white hover:text-[#080A12] inline-flex items-center justify-center gap-2 font-mono text-xs uppercase tracking-[0.08em] transition-colors w-fit shrink-0"
            >
              <span>{t.showreel.cta}</span>
              <ArrowDown weight="bold" className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
