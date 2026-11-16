import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const TerminalHero3D: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight || 480;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 18);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);

    // Group for entire 3D rig
    const rig = new THREE.Group();
    scene.add(rig);

    // 1. Isometric / Floating Monolith Window (Terminal Frame)
    // Front panel wireframe & glass box
    const boxGeometry = new THREE.BoxGeometry(11, 6.8, 0.4);
    const boxEdges = new THREE.EdgesGeometry(boxGeometry);
    const boxLineMaterial = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.4,
    });
    const boxWireframe = new THREE.LineSegments(boxEdges, boxLineMaterial);
    rig.add(boxWireframe);

    // Inner dark translucent plane
    const planeGeo = new THREE.PlaneGeometry(10.8, 6.6);
    const planeMat = new THREE.MeshBasicMaterial({
      color: 0x05080d,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
    });
    const planeMesh = new THREE.Mesh(planeGeo, planeMat);
    planeMesh.position.z = -0.05;
    rig.add(planeMesh);

    // 2. Global Node Lattice / Constellation (representing remote SSH topology)
    const nodeCount = 42;
    const nodeGeometry = new THREE.SphereGeometry(0.06, 12, 12);
    const nodeMaterial = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const nodesGroup = new THREE.Group();
    const nodePositions: THREE.Vector3[] = [];

    // Scatter nodes in an orbital ring around the floating terminal
    for (let i = 0; i < nodeCount; i++) {
      const angle = (i / nodeCount) * Math.PI * 2;
      const radius = 7.5 + Math.sin(i * 3) * 1.8;
      const x = Math.cos(angle) * radius;
      const y = (Math.sin(i * 5) * 2.5);
      const z = Math.sin(angle) * radius * 0.7;

      const pos = new THREE.Vector3(x, y, z);
      nodePositions.push(pos);

      const nodeMesh = new THREE.Mesh(nodeGeometry, nodeMaterial);
      nodeMesh.position.copy(pos);
      nodesGroup.add(nodeMesh);
    }
    rig.add(nodesGroup);

    // 3. Dynamic Connecting Beams / Vectors
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.16,
    });
    const lineGeo = new THREE.BufferGeometry();
    const linePositions: number[] = [];

    for (let i = 0; i < nodePositions.length; i++) {
      for (let j = i + 1; j < nodePositions.length; j++) {
        if (nodePositions[i].distanceTo(nodePositions[j]) < 4.5) {
          linePositions.push(
            nodePositions[i].x, nodePositions[i].y, nodePositions[i].z,
            nodePositions[j].x, nodePositions[j].y, nodePositions[j].z
          );
        }
      }
    }
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    const linesMesh = new THREE.LineSegments(lineGeo, lineMat);
    rig.add(linesMesh);

    // 4. Floating Particles (Stream Bytes)
    const particleCount = 140;
    const particleGeo = new THREE.BufferGeometry();
    const pCoords = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      pCoords[i] = (Math.random() - 0.5) * 16;
      pCoords[i + 1] = (Math.random() - 0.5) * 10;
      pCoords[i + 2] = (Math.random() - 0.5) * 12;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pCoords, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x6ee7b7,
      size: 0.045,
      transparent: true,
      opacity: 0.5,
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    rig.add(particleSystem);

    // Mouse Parallax
    let targetRotationX = 0.08;
    let targetRotationY = -0.15;
    let currentRotationX = 0.08;
    let currentRotationY = -0.15;

    const handleMouseMove = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
      targetRotationY = x * 0.35;
      targetRotationX = -y * 0.25;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // Resize Handler
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Smooth camera / rig tilt
      currentRotationX += (targetRotationX - currentRotationX) * 0.05;
      currentRotationY += (targetRotationY - currentRotationY) * 0.05;

      rig.rotation.x = currentRotationX + Math.sin(elapsedTime * 0.4) * 0.04;
      rig.rotation.y = currentRotationY + Math.cos(elapsedTime * 0.3) * 0.05;
      rig.position.y = Math.sin(elapsedTime * 0.8) * 0.15;

      // Slow orbit for node lattice
      nodesGroup.rotation.y = elapsedTime * 0.08;
      linesMesh.rotation.y = elapsedTime * 0.08;

      // Subtle float of particles
      particleSystem.rotation.y = -elapsedTime * 0.03;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
      boxGeometry.dispose();
      boxEdges.dispose();
      planeGeo.dispose();
      nodeGeometry.dispose();
      lineGeo.dispose();
      particleGeo.dispose();
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden"
      style={{ zIndex: 0 }}
      aria-hidden="true"
    />
  );
};
