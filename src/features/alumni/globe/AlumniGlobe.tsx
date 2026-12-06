"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import dynamic from "next/dynamic";
import { Vector3 } from "three";
import type { GlobeMethods } from "react-globe.gl";
import {
  buildGlobeData,
  type AlumniProfile,
  type LocationCluster,
  type GlobeArcData,
  type GlobePointData,
  IVEY_CAMPUS_COORDINATES,
} from "../alumni-data";
import AlumniGlobeCard from "./AlumniGlobeCard";
import styles from "./AlumniGlobe.module.css";

interface GlobeRingData {
  lat: number;
  lng: number;
  color: string;
  maxRadius: number;
}

// Dynamic import of react-globe.gl to avoid SSR window errors
const Globe = dynamic(() => import("react-globe.gl"), {
  ssr: false,
  loading: () => (
    <div className={styles.loadingSpinner}>
      <span>Loading 3D Globe…</span>
    </div>
  ),
});

interface AlumniGlobeProps {
  alumni: readonly AlumniProfile[];
  onSelectCluster?: (cluster: LocationCluster | null) => void;
}

const DEFAULT_POV = {
  lat: 40,
  lng: -88,
  altitude: 2.1,
};

export default function AlumniGlobe({ alumni, onSelectCluster }: AlumniGlobeProps) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hoveredPointKeyRef = useRef<string | null>(null);
  const hoveredArcKeyRef = useRef<string | null>(null);
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);

  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [isGlobeReady, setIsGlobeReady] = useState(false);

  // Screen tracking coordinates for active card (cursor when hovering, 3D projection when clicked)
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);
  const [pinnedCoords, setPinnedCoords] = useState<{ x: number; y: number } | null>(null);
  const [isPointVisibleOnFront, setIsPointVisibleOnFront] = useState(true);

  // Index alumni by ID for fast lookup inside card
  const alumniById = useMemo(() => {
    return new Map(alumni.map((p) => [p.id, p]));
  }, [alumni]);

  // Build global network data
  const { clusters, arcs, points } = useMemo(() => {
    return buildGlobeData(alumni);
  }, [alumni]);

  const clusterByKey = useMemo(() => {
    return new Map(clusters.map((c) => [c.key, c]));
  }, [clusters]);

  const isPinned = Boolean(selectedKey);
  const activeKey = selectedKey || hoveredKey;
  const activeCluster = activeKey ? clusterByKey.get(activeKey) ?? null : null;

  // Responsive container measurement
  useEffect(() => {
    if (!containerRef.current) return;

    const updateSize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Configure controls and auto-rotation
  const applyControlsConfig = useCallback(() => {
    if (!globeRef.current) return false;
    try {
      const controls = globeRef.current.controls();
      if (controls) {
        controls.autoRotate = !selectedKey && !hoveredKey;
        controls.autoRotateSpeed = 0.55;
        controls.enableDamping = true;
        controls.dampingFactor = 0.08;
        return true;
      }
    } catch {
      // not yet mounted
    }
    return false;
  }, [selectedKey, hoveredKey]);

  // Keep auto-rotation updated when states change
  useEffect(() => {
    applyControlsConfig();
  }, [applyControlsConfig]);

  // Reliable initialization retry to start autorotate as soon as dynamic Globe mounts
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    let attempts = 0;

    const tryInit = () => {
      const configured = applyControlsConfig();
      if (configured) {
        setIsGlobeReady(true);
        if (globeRef.current && attempts === 0) {
          globeRef.current.pointOfView(DEFAULT_POV, 1000);
        }
      } else if (attempts < 25) {
        attempts += 1;
        timer = setTimeout(tryInit, 200);
      }
    };

    tryInit();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [applyControlsConfig]);

  const handleGlobeReady = useCallback(() => {
    setIsGlobeReady(true);
    applyControlsConfig();
    if (globeRef.current) {
      globeRef.current.pointOfView(DEFAULT_POV, 1200);
    }
  }, [applyControlsConfig]);

  // 60fps 3D projection tracking loop only needed while a hub is locked/pinned in place
  useEffect(() => {
    if (!isPinned || !activeCluster) {
      setPinnedCoords(null);
      setIsPointVisibleOnFront(true);
      return;
    }

    let animationFrameId: number;

    const updateScreenPosition = () => {
      if (globeRef.current && containerRef.current) {
        const [lng, lat] = activeCluster.coordinates;
        const width = containerRef.current.clientWidth;
        const height = containerRef.current.clientHeight;

        try {
          const camera = globeRef.current.camera();
          const coords = globeRef.current.getCoords(lat, lng, 0.02);

          if (camera && coords) {
            // Occlusion check: Dot product of surface normal and direction to camera
            const cx = camera.position.x;
            const cy = camera.position.y;
            const cz = camera.position.z;
            const dot =
              coords.x * (cx - coords.x) +
              coords.y * (cy - coords.y) +
              coords.z * (cz - coords.z);
            setIsPointVisibleOnFront(dot > 0);

            // Project 3D cartesian point to Normalized Device Coordinates (NDC)
            const vec = new Vector3(coords.x, coords.y, coords.z);
            vec.project(camera);

            if (vec.z <= 1) {
              const screenX = ((vec.x + 1) / 2) * width;
              const screenY = ((-vec.y + 1) / 2) * height;
              const clampedX = Math.max(16, Math.min(width - 20, screenX));
              const clampedY = Math.max(20, Math.min(height - 24, screenY));
              setPinnedCoords({ x: clampedX, y: clampedY });
            }
          }
        } catch {
          // projection fallback
        }
      }

      animationFrameId = requestAnimationFrame(updateScreenPosition);
    };

    animationFrameId = requestAnimationFrame(updateScreenPosition);
    return () => cancelAnimationFrame(animationFrameId);
  }, [activeCluster, isPinned]);

  // Camera fly-to when selecting a city
  const handleCitySelect = useCallback(
    (key: string, [lng, lat]: [number, number]) => {
      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
        hoverTimeoutRef.current = null;
      }
      hoveredPointKeyRef.current = null;
      hoveredArcKeyRef.current = null;

      setSelectedKey(key);
      setHoveredKey(null);
      const cluster = clusterByKey.get(key) ?? null;
      onSelectCluster?.(cluster);

      if (globeRef.current) {
        globeRef.current.pointOfView(
          {
            lat,
            lng,
            altitude: 1.75,
          },
          1200,
        );
      }
    },
    [clusterByKey, onSelectCluster],
  );

  const clearActiveSelection = useCallback(() => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    hoveredPointKeyRef.current = null;
    hoveredArcKeyRef.current = null;
    setSelectedKey(null);
    setHoveredKey(null);
    onSelectCluster?.(null);
  }, [onSelectCluster]);

  const syncHoverState = useCallback(() => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }

    const nextKey = hoveredPointKeyRef.current || hoveredArcKeyRef.current;
    if (nextKey) {
      if (pointerPosRef.current) {
        setCursorCoords(pointerPosRef.current);
      }
      setHoveredKey(nextKey);
    } else {
      // Short bridge prevents 1-frame flicker when moving smoothly along curved 3D trails
      hoverTimeoutRef.current = setTimeout(() => {
        setHoveredKey(null);
      }, 100);
    }
  }, []);

  const handlePointHover = useCallback(
    (point: object | null) => {
      const p = point as GlobePointData | null;
      hoveredPointKeyRef.current = p && p.key !== "ivey-campus" ? p.key : null;
      syncHoverState();
    },
    [syncHoverState],
  );

  const handleArcHover = useCallback(
    (arc: object | null) => {
      const a = arc as GlobeArcData | null;
      hoveredArcKeyRef.current = a ? a.cityKey : null;
      syncHoverState();
    },
    [syncHoverState],
  );

  const handleContainerPointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const nextPos = {
        x: Math.max(12, Math.min(rect.width - 12, event.clientX - rect.left)),
        y: Math.max(12, Math.min(rect.height - 12, event.clientY - rect.top)),
      };
      pointerPosRef.current = nextPos;
      if (hoveredKey && !selectedKey) {
        setCursorCoords(nextPos);
      }
    },
    [hoveredKey, selectedKey],
  );

  const handleContainerPointerLeave = useCallback(() => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = null;
    }
    hoveredPointKeyRef.current = null;
    hoveredArcKeyRef.current = null;
    setHoveredKey(null);
  }, []);

  // Arcs styling callbacks
  const getArcColor = useCallback(
    (arc: GlobeArcData) => {
      const isHighlighted = activeKey === arc.cityKey;
      if (isHighlighted) {
        return ["#d97550", "#ffffff"];
      }
      return ["rgba(217, 117, 80, 0.4)", "rgba(217, 232, 221, 0.35)"];
    },
    [activeKey],
  );

  const getArcStroke = useCallback(
    (arc: GlobeArcData) => {
      const isHighlighted = activeKey === arc.cityKey;
      return isHighlighted ? arc.strokeWidth * 1.5 : arc.strokeWidth;
    },
    [activeKey],
  );

  // Rings data for pulsing ripple markers around destinations & Ivey
  const ringsData = useMemo(() => {
    return [
      {
        lat: IVEY_CAMPUS_COORDINATES.lat,
        lng: IVEY_CAMPUS_COORDINATES.lng,
        color: "#d97550",
        maxRadius: 3.5,
      },
      ...clusters.map((c) => ({
        lat: c.coordinates[1],
        lng: c.coordinates[0],
        color: "#d9e8dd",
        maxRadius: Math.min(4.5, 2.0 + Math.sqrt(c.count) * 0.6),
      })),
    ];
  }, [clusters]);

  const rawCardCoords = isPinned ? pinnedCoords : cursorCoords;
  const cardFlipX = rawCardCoords ? rawCardCoords.x > dimensions.width - 260 : false;
  const cardFlipY = rawCardCoords ? rawCardCoords.y > dimensions.height * 0.56 : false;

  return (
    <section
      className={styles.globeRegion}
      ref={containerRef}
      aria-label="ITC Alumni Global Network"
      aria-busy={!isGlobeReady}
      onPointerMove={handleContainerPointerMove}
      onPointerLeave={handleContainerPointerLeave}
    >
      <div className={styles.globeCanvasContainer}>
        <Globe
          ref={globeRef}
          width={dimensions.width}
          height={dimensions.height}
          globeImageUrl="/images/globe/earth-green.png"
          backgroundColor="rgba(0,0,0,0)"
          showAtmosphere={true}
          atmosphereColor="#154d3c"
          atmosphereAltitude={0.16}
          lineHoverPrecision={0.5}
          onGlobeReady={handleGlobeReady}
          onGlobeClick={clearActiveSelection}
          // Arcs Layer
          arcsData={arcs}
          arcStartLat={(d: object) => (d as GlobeArcData).startLat}
          arcStartLng={(d: object) => (d as GlobeArcData).startLng}
          arcEndLat={(d: object) => (d as GlobeArcData).endLat}
          arcEndLng={(d: object) => (d as GlobeArcData).endLng}
          arcColor={(d: object) => getArcColor(d as GlobeArcData)}
          arcStroke={(d: object) => getArcStroke(d as GlobeArcData)}
          arcDashLength={0.85}
          arcDashGap={0.15}
          arcDashAnimateTime={2800}
          arcAltitudeAutoScale={0.4}
          onArcHover={handleArcHover}
          onArcClick={(arc: object | null) => {
            const a = arc as GlobeArcData | null;
            if (a) {
              handleCitySelect(a.cityKey, a.coordinates);
            }
          }}
          // Points Layer
          pointsData={points}
          pointLat={(d: object) => (d as GlobePointData).lat}
          pointLng={(d: object) => (d as GlobePointData).lng}
          pointColor={(d: object) => {
            const p = d as GlobePointData;
            return activeKey === p.key ? "#ffffff" : p.color;
          }}
          pointRadius={(d: object) => {
            const p = d as GlobePointData;
            return activeKey === p.key ? p.size * 1.5 : p.size;
          }}
          pointAltitude={0.015}
          onPointHover={handlePointHover}
          onPointClick={(point: object | null) => {
            const p = point as GlobePointData | null;
            if (p && p.key !== "ivey-campus") {
              const cluster = clusterByKey.get(p.key);
              if (cluster) {
                handleCitySelect(cluster.key, cluster.coordinates);
              }
            }
          }}
          // Rings Layer
          ringsData={ringsData}
          ringLat={(d: object) => (d as GlobeRingData).lat}
          ringLng={(d: object) => (d as GlobeRingData).lng}
          ringColor={(d: object) => (t: number) => {
            const r = d as GlobeRingData;
            return `rgba(${r.color === "#d97550" ? "217,117,80" : "217,232,221"},${1 - t})`;
          }}
          ringMaxRadius={(d: object) => (d as GlobeRingData).maxRadius}
          ringPropagationSpeed={1.5}
          ringRepeatPeriod={1600}
        />
      </div>

      

      {/* Bottom quick-jump hubs bar */}
      <div className={styles.hubsBottomBar} role="region" aria-label="Alumni Hubs">
        <span className={styles.hubsBarLabel}>Hubs:</span>
        {clusters.map((cluster) => {
          const isCurrent = activeKey === cluster.key;
          return (
            <button
              key={cluster.key}
              type="button"
              className={`${styles.hubPill} ${isCurrent ? styles.hubPillActive : ""}`}
              onClick={() => handleCitySelect(cluster.key, cluster.coordinates)}
            >
              <span>{cluster.label.split(",")[0]}</span>
              <span className={styles.hubCount}>{cluster.count}</span>
            </button>
          );
        })}
      </div>

      {/* Cursor-following hover card (locks onto the hub when clicked) */}
      {activeCluster && rawCardCoords ? (
        <AlumniGlobeCard
          key={activeCluster.key}
          cluster={activeCluster}
          screenCoords={rawCardCoords}
          visible={isPinned ? isPointVisibleOnFront : true}
          isPinned={isPinned}
          flipX={cardFlipX}
          flipY={cardFlipY}
          alumniById={alumniById}
          onClose={clearActiveSelection}
        />
      ) : null}
    </section>
  );
}
