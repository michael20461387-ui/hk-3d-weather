/**
 * Pure Native HTML5 Canvas 3D Extruded Hong Kong Sandbox Map Engine
 * Zero External Map Libraries, Zero 3D CDNs, Zero External Map Tiles.
 *
 * Features:
 * - True 3D perspective camera (orbit yaw, tilt pitch, zoom, pan, smooth flyTo)
 * - 22 authentic WGS84 Hong Kong district & island 3D extruded prism blocks
 * - Directional Lambertian wall shading, seabed drop shadows, coastal contour ripples
 * - Clipped 3D perspective micro-grid texture on every extruded block
 * - Smooth spring hover-lift & glow + click hit-testing on both 3D blocks and pins
 * - 3D vertical locator pins + zoom-tiered AABB collision-free temperature capsules
 */

(function (global) {
  'use strict';

  const LON0 = 114.142;
  const LAT0 = 22.338;
  const COS_LAT = Math.cos((LAT0 * Math.PI) / 180); // ~0.92495 metric aspect correction
  const WORLD_SCALE = 4.35;

  const SEA_LABELS = [
    { text: '維多利亞港', lon: 114.172, lat: 22.290, minZoom: 0.90 },
    { text: '吐露港',     lon: 114.228, lat: 22.438, minZoom: 0.95 },
    { text: '將軍澳灣',   lon: 114.263, lat: 22.298, minZoom: 1.45 },
    { text: '后海灣',     lon: 113.945, lat: 22.468, minZoom: 0.90 },
    { text: '東博寮海峽', lon: 114.118, lat: 22.238, minZoom: 1.15 },
    { text: '南中國海',   lon: 114.165, lat: 22.155, minZoom: 0.70 }
  ];

  // Iconic Hong Kong 3D Topographic Mountain Peaks (real WGS84 coords & scaled 3D height)
  const HK_PEAKS = [
    { name: '大帽山', lon: 114.1230, lat: 22.4110, r: 0.088, h: 0.145, plateId: 'tw' },
    { name: '鳳凰山', lon: 113.9190, lat: 22.2510, r: 0.082, h: 0.138, plateId: 'lantau' },
    { name: '大東山', lon: 113.9530, lat: 22.2570, r: 0.072, h: 0.122, plateId: 'lantau' },
    { name: '馬鞍山', lon: 114.2510, lat: 22.4090, r: 0.068, h: 0.105, plateId: 'st' },
    { name: '飛鵝山', lon: 114.2210, lat: 22.3440, r: 0.058, h: 0.092, plateId: 'sk' },
    { name: '太平山', lon: 114.1496, lat: 22.2711, r: 0.056, h: 0.088, plateId: 'cw' },
    { name: '獅子山', lon: 114.1870, lat: 22.3530, r: 0.054, h: 0.082, plateId: 'wts' },
    { name: '蚺蛇尖', lon: 114.3740, lat: 22.4320, r: 0.052, h: 0.078, plateId: 'sk' }
  ];

  // Authentic Hong Kong 3D Skyscrapers & High-Rise Estate Clusters (depth-sorted 3D prisms)
  const HK_BUILDINGS = [
    // 中環 IFC / 中銀 / 金鐘 / 灣仔天際線
    { lon: 114.1589, lat: 22.2855, w: 0.015, d: 0.015, h: 0.145, plateId: 'cw', accent: true }, // Two IFC
    { lon: 114.1615, lat: 22.2793, w: 0.013, d: 0.013, h: 0.128, plateId: 'cw', accent: true }, // BOC Tower
    { lon: 114.1552, lat: 22.2841, w: 0.013, d: 0.013, h: 0.112, plateId: 'cw' },
    { lon: 114.1652, lat: 22.2788, w: 0.014, d: 0.012, h: 0.095, plateId: 'cw' },
    { lon: 114.1738, lat: 22.2802, w: 0.014, d: 0.014, h: 0.122, plateId: 'wc', accent: true }, // Central Plaza
    { lon: 114.1848, lat: 22.2802, w: 0.014, d: 0.013, h: 0.092, plateId: 'wc' }, // Causeway Bay
    { lon: 114.1892, lat: 22.2795, w: 0.012, d: 0.012, h: 0.078, plateId: 'wc' },
    // 太古城 & 港島東
    { lon: 114.2175, lat: 22.2862, w: 0.013, d: 0.012, h: 0.076, plateId: 'ea' },
    { lon: 114.2208, lat: 22.2852, w: 0.012, d: 0.012, h: 0.068, plateId: 'ea' },
    { lon: 114.2002, lat: 22.2912, w: 0.012, d: 0.012, h: 0.082, plateId: 'ea' },
    // 西九龍 ICC & 尖沙咀 & 旺角
    { lon: 114.1602, lat: 22.3034, w: 0.017, d: 0.017, h: 0.162, plateId: 'ytm', accent: true }, // ICC
    { lon: 114.1636, lat: 22.3046, w: 0.012, d: 0.012, h: 0.095, plateId: 'ytm' },
    { lon: 114.1735, lat: 22.2975, w: 0.014, d: 0.013, h: 0.098, plateId: 'ytm' }, // TST
    { lon: 114.1765, lat: 22.2988, w: 0.012, d: 0.012, h: 0.082, plateId: 'ytm' },
    { lon: 114.1694, lat: 22.3193, w: 0.013, d: 0.013, h: 0.088, plateId: 'ytm' }, // Mong Kok
    // 啟德 & 紅磡 & 觀塘
    { lon: 114.1895, lat: 22.3046, w: 0.013, d: 0.012, h: 0.078, plateId: 'kc' },
    { lon: 114.2055, lat: 22.3220, w: 0.013, d: 0.013, h: 0.086, plateId: 'kc' },
    { lon: 114.2247, lat: 22.3125, w: 0.014, d: 0.013, h: 0.094, plateId: 'kt' },
    { lon: 114.2138, lat: 22.3235, w: 0.013, d: 0.012, h: 0.084, plateId: 'kt' },
    // 日出康城 (LOHAS Park) 濱海摩天住宅群 + 將軍澳南
    { lon: 114.2708, lat: 22.2952, w: 0.012, d: 0.012, h: 0.114, plateId: 'sk', accent: true },
    { lon: 114.2730, lat: 22.2966, w: 0.011, d: 0.011, h: 0.104, plateId: 'sk', accent: true },
    { lon: 114.2724, lat: 22.2932, w: 0.011, d: 0.011, h: 0.098, plateId: 'sk' },
    { lon: 114.2688, lat: 22.2974, w: 0.011, d: 0.011, h: 0.092, plateId: 'sk' },
    { lon: 114.2746, lat: 22.2945, w: 0.010, d: 0.010, h: 0.086, plateId: 'sk' },
    { lon: 114.2595, lat: 22.3075, w: 0.013, d: 0.012, h: 0.086, plateId: 'sk' }, // 將軍澳市中心
    { lon: 114.2528, lat: 22.3046, w: 0.012, d: 0.012, h: 0.082, plateId: 'sk' }, // 調景嶺
    { lon: 114.2644, lat: 22.3168, w: 0.012, d: 0.011, h: 0.078, plateId: 'sk' }, // 坑口
    // 沙田 / 馬鞍山 / 荃灣如心廣場 / 屯門 / 天水圍 / 東涌
    { lon: 114.1912, lat: 22.3820, w: 0.014, d: 0.013, h: 0.086, plateId: 'st' },
    { lon: 114.2323, lat: 22.4244, w: 0.013, d: 0.012, h: 0.084, plateId: 'st' },
    { lon: 114.1132, lat: 22.3688, w: 0.015, d: 0.014, h: 0.118, plateId: 'tw', accent: true }, // Nina Tower
    { lon: 113.9742, lat: 22.3920, w: 0.014, d: 0.013, h: 0.082, plateId: 'tm' },
    { lon: 114.0020, lat: 22.4596, w: 0.013, d: 0.013, h: 0.078, plateId: 'yl' },
    { lon: 113.9416, lat: 22.2890, w: 0.013, d: 0.012, h: 0.082, plateId: 'lantau' }
  ];

  // Iconic 3D Bridges across Hong Kong waters
  const HK_BRIDGES = [
    { name: '青馬大橋', from: [114.084, 22.352], to: [114.060, 22.350], archH: 0.065, towers: true },
    { name: '將軍澳跨灣大橋', from: [114.257, 22.299], to: [114.270, 22.295], archH: 0.048, towers: false }
  ];

  function lonLatToWorld(lon, lat) {
    return [
      (lon - LON0) * COS_LAT * WORLD_SCALE,
      -(lat - LAT0) * WORLD_SCALE
    ];
  }

  function rgbStr(rgb, alpha) {
    if (alpha !== undefined) {
      return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
    }
    return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`;
  }

  function adjustRgb(rgb, factor, add = 0) {
    return [
      Math.max(0, Math.min(255, Math.round(rgb[0] * factor + add))),
      Math.max(0, Math.min(255, Math.round(rgb[1] * factor + add))),
      Math.max(0, Math.min(255, Math.round(rgb[2] * factor + add)))
    ];
  }

  function pointInRing2D(px, py, ring2d) {
    let inside = false;
    const n = ring2d.length;
    for (let i = 0, j = n - 1; i < n; j = i++) {
      const xi = ring2d[i][0], yi = ring2d[i][1];
      const xj = ring2d[j][0], yj = ring2d[j][1];
      const intersect =
        yi > py !== yj > py &&
        px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  class HKSandbox3D {
    constructor(canvas, plates, stations, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.onSelect = options.onSelect || null;
      this.getRightSafeInset = options.getRightSafeInset || (() => 0);

      this.isNight = false;
      this.width = 1;
      this.height = 1;
      this.dpr = 1;

      // Dramatic 3D architectural camera angle by default (~37 deg tilt)
      this.targetYaw = -0.22;
      this.targetPitch = 0.64;
      this.targetZoom = 1.15;
      this.targetPanX = 0.05;
      this.targetPanZ = 0.03;

      this.yaw = this.targetYaw;
      this.pitch = this.targetPitch;
      this.zoom = this.targetZoom;
      this.panX = this.targetPanX;
      this.panZ = this.targetPanZ;

      // Preconvert plate rings to world coordinates
      this.plates = (plates || []).map((p) => {
        const worldRings = p.rings.map((ring) =>
          ring.map((pt) => lonLatToWorld(pt[0], pt[1]))
        );
        const cWorld = lonLatToWorld(p.center[0], p.center[1]);
        // Bounding box in world XZ for clipped micro-grid generation
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        for (const r of worldRings) {
          for (const v of r) {
            if (v[0] < minX) minX = v[0];
            if (v[0] > maxX) maxX = v[0];
            if (v[1] < minZ) minZ = v[1];
            if (v[1] > maxZ) maxZ = v[1];
          }
        }
        return {
          ...p,
          worldCenter: cWorld,
          worldRings,
          bounds: { minX, maxX, minZ, maxZ },
          tempC: 23,
          thermalFactor: 0.5,
          hoverAmt: 0,
          selectAmt: 0,
          projTopRings: []
        };
      });

      this.plateMap = new Map(this.plates.map((p) => [p.id, p]));

      this.stations = (stations || []).map((s) => {
        const w = lonLatToWorld(s.coords[0], s.coords[1]);
        return {
          ...s,
          wx: w[0],
          wz: w[1],
          tempC: 23,
          thermalFactor: 0.5
        };
      });

      this.hoveredPlateId = null;
      this.hoveredStationId = null;
      this.selectedPlateId = 'ytm';
      this.selectedStationId = 'hko';
      this.locatedStationId = null;

      this._pinHitBoxes = [];
      this._pointer = { x: -9999, y: -9999 };

      this._bindEvents();
      this.resize();
      window.addEventListener('resize', () => this.resize());

      this._lastTs = performance.now();
      this._elapsed = 0;
      this._tick = this._tick.bind(this);
      requestAnimationFrame(this._tick);
    }

    setNight(flag) {
      this.isNight = Boolean(flag);
    }

    setWeatherTemperatures({ stationTemps, plateTemps, minTemp, maxTemp }) {
      for (const p of this.plates) {
        if (plateTemps && typeof plateTemps[p.id] === 'number') {
          p.tempC = plateTemps[p.id];
          p.thermalFactor = global.HKOService.computeThermalFactor(p.tempC, minTemp, maxTemp);
        }
      }
      for (const s of this.stations) {
        if (stationTemps && typeof stationTemps[s.id] === 'number') {
          s.tempC = stationTemps[s.id];
          s.thermalFactor = global.HKOService.computeThermalFactor(s.tempC, minTemp, maxTemp);
        }
      }
    }

    setSelection(plateId, stationId) {
      this.selectedPlateId = plateId;
      this.selectedStationId = stationId;
    }

    setLocatedStation(stationId) {
      this.locatedStationId = stationId;
    }

    flyToLonLat(lon, lat, zoomLevel = 1.85) {
      const [wx, wz] = lonLatToWorld(lon, lat);
      this.targetPanX = Math.max(-1.25, Math.min(1.25, wx));
      this.targetPanZ = Math.max(-0.95, Math.min(0.95, wz));
      this.targetZoom = Math.max(0.72, Math.min(4.8, zoomLevel));
      this.targetPitch = Math.min(this.targetPitch, 0.72);
    }

    resetOverview() {
      this.targetYaw = -0.22;
      this.targetPitch = 0.64;
      this.targetZoom = 1.15;
      this.targetPanX = 0.05;
      this.targetPanZ = 0.03;
    }

    toggleTiltMode() {
      const isLow3D = this.targetPitch < 0.85;
      this.targetPitch = isLow3D ? 1.18 : 0.60;
      return !isLow3D;
    }

    resize() {
      const parent = this.canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      this.width = Math.max(1, w);
      this.height = Math.max(1, h);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
    }

    _bindEvents() {
      let dragging = false;
      let dragMode = 'orbit'; // 'orbit' | 'pan'
      let moved = false;
      let startX = 0, startY = 0;
      let lastX = 0, lastY = 0;
      let pinchDist = 0;

      this.canvas.style.touchAction = 'none';
      this.canvas.style.cursor = 'grab';

      this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      this.canvas.addEventListener('pointerdown', (e) => {
        dragging = true;
        moved = false;
        startX = lastX = e.clientX;
        startY = lastY = e.clientY;
        dragMode = e.button === 2 || e.shiftKey ? 'pan' : 'orbit';
        this.canvas.style.cursor = 'grabbing';
      });

      window.addEventListener('pointermove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        this._pointer.x = e.clientX - rect.left;
        this._pointer.y = e.clientY - rect.top;

        if (!dragging) {
          this._updateHover(this._pointer.x, this._pointer.y);
          return;
        }

        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        if (Math.hypot(e.clientX - startX, e.clientY - startY) > 5) moved = true;
        lastX = e.clientX;
        lastY = e.clientY;

        if (dragMode === 'pan') {
          const panSpeed = 0.0026 / this.zoom;
          const cosY = Math.cos(this.yaw);
          const sinY = Math.sin(this.yaw);
          const worldDx = -(dx * cosY + (dy / Math.max(0.35, Math.sin(this.pitch))) * sinY) * panSpeed;
          const worldDz = -(-dx * sinY + (dy / Math.max(0.35, Math.sin(this.pitch))) * cosY) * panSpeed;
          this.targetPanX = Math.max(-1.25, Math.min(1.25, this.targetPanX + worldDx));
          this.targetPanZ = Math.max(-0.95, Math.min(0.95, this.targetPanZ + worldDz));
        } else {
          this.targetYaw += dx * 0.0068;
          this.targetPitch = Math.max(0.36, Math.min(1.38, this.targetPitch + dy * 0.0058));
        }
      });

      window.addEventListener('pointerup', (e) => {
        if (!dragging) return;
        dragging = false;

        const rect = this.canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;

        if (!moved) {
          this._handleClick(mx, my);
        }
        this._updateHover(mx, my);
      });

      this.canvas.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          const factor = Math.exp(-e.deltaY * 0.0011);
          this.targetZoom = Math.max(0.68, Math.min(4.8, this.targetZoom * factor));
        },
        { passive: false }
      );

      this.canvas.addEventListener(
        'touchstart',
        (e) => {
          if (e.touches.length === 2) {
            dragging = false;
            pinchDist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
          }
        },
        { passive: true }
      );

      this.canvas.addEventListener(
        'touchmove',
        (e) => {
          if (e.touches.length === 2 && pinchDist > 0) {
            const d = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            const ratio = d / pinchDist;
            this.targetZoom = Math.max(0.68, Math.min(4.8, this.targetZoom * ratio));
            pinchDist = d;
          }
        },
        { passive: true }
      );
    }

    _hitTestPin(mx, my) {
      for (let i = this._pinHitBoxes.length - 1; i >= 0; i--) {
        const hb = this._pinHitBoxes[i];
        if (mx >= hb.x && mx <= hb.x + hb.w && my >= hb.y && my <= hb.y + hb.h) {
          return hb.station;
        }
      }
      return null;
    }

    _hitTestPlate(mx, my) {
      // Test selected/lifted first, then others
      const ordered = [...this.plates].sort((a, b) => (b.hoverAmt + b.selectAmt) - (a.hoverAmt + a.selectAmt));
      for (const p of ordered) {
        for (const ring2d of p.projTopRings) {
          if (ring2d.length >= 3 && pointInRing2D(mx, my, ring2d)) {
            return p;
          }
        }
      }
      return null;
    }

    _updateHover(mx, my) {
      const hitStation = this._hitTestPin(mx, my);
      if (hitStation) {
        this.hoveredStationId = hitStation.id;
        this.hoveredPlateId = hitStation.plateId;
        this.canvas.style.cursor = 'pointer';
        return;
      }
      this.hoveredStationId = null;
      const hitPlate = this._hitTestPlate(mx, my);
      if (hitPlate) {
        this.hoveredPlateId = hitPlate.id;
        this.canvas.style.cursor = 'pointer';
      } else {
        this.hoveredPlateId = null;
        this.canvas.style.cursor = 'grab';
      }
    }

    _handleClick(mx, my) {
      const hitStation = this._hitTestPin(mx, my);
      if (hitStation) {
        const plate = this.plateMap.get(hitStation.plateId) || this.plates[0];
        this.selectedStationId = hitStation.id;
        this.selectedPlateId = plate.id;
        this.flyToLonLat(hitStation.coords[0], hitStation.coords[1], Math.max(this.targetZoom, 1.55));
        if (this.onSelect) this.onSelect({ plate, station: hitStation });
        return;
      }

      const hitPlate = this._hitTestPlate(mx, my);
      if (hitPlate) {
        // Pick primary station belonging to this plate (or nearest station)
        let st = this.stations.find((s) => s.plateId === hitPlate.id);
        if (!st) {
          st = global.HKOService.findNearestStation(hitPlate.center[0], hitPlate.center[1]).station;
          st = this.stations.find((s) => s.id === st.id) || this.stations[0];
        }
        this.selectedPlateId = hitPlate.id;
        this.selectedStationId = st.id;
        this.flyToLonLat(hitPlate.center[0], hitPlate.center[1], Math.max(this.targetZoom, 1.42));
        if (this.onSelect) this.onSelect({ plate: hitPlate, station: st });
      }
    }

    // 3D World -> 2D Screen Perspective Projection
    project(wx, wy, wz, cam) {
      const dx = wx - cam.panX;
      const dz = wz - cam.panZ;

      // Rotate around Y axis by yaw
      const rx = dx * cam.cosY - dz * cam.sinY;
      const rz = dx * cam.sinY + dz * cam.cosY;

      // Tilt around X axis by pitch
      const yCam = wy * cam.cosP - rz * cam.sinP;
      const zCam = wy * cam.sinP + rz * cam.cosP;

      const depth = cam.dist + zCam;
      if (depth <= 0.25) return null;

      const scale = cam.fovScale / depth;
      return [
        cam.cx + rx * scale,
        cam.cy - yCam * scale,
        depth,
        scale
      ];
    }

    _tick(now) {
      const dt = Math.min(0.05, (now - this._lastTs) * 0.001);
      this._lastTs = now;
      this._elapsed += dt;

      // Smooth spring camera interpolation
      const k = 1 - Math.exp(-dt * 8.5);
      this.yaw += (this.targetYaw - this.yaw) * k;
      this.pitch += (this.targetPitch - this.pitch) * k;
      this.zoom += (this.targetZoom - this.zoom) * k;
      this.panX += (this.targetPanX - this.panX) * k;
      this.panZ += (this.targetPanZ - this.panZ) * k;

      // Smooth hover & selection lift per plate
      const liftLerp = 1 - Math.exp(-dt * 12.0);
      for (const p of this.plates) {
        const hTarget = p.id === this.hoveredPlateId ? 1 : 0;
        const sTarget = p.id === this.selectedPlateId ? 1 : 0;
        p.hoverAmt += (hTarget - p.hoverAmt) * liftLerp;
        p.selectAmt += (sTarget - p.selectAmt) * liftLerp;
      }

      this._render();
      requestAnimationFrame(this._tick);
    }

    _buildCameraParams() {
      const rightInset = this.getRightSafeInset ? this.getRightSafeInset() : 0;
      const usableW = Math.max(280, this.width - rightInset);
      return {
        panX: this.panX,
        panZ: this.panZ,
        cosY: Math.cos(this.yaw),
        sinY: Math.sin(this.yaw),
        cosP: Math.cos(this.pitch),
        sinP: Math.sin(this.pitch),
        dist: 3.45 / this.zoom,
        fovScale: Math.min(usableW, this.height) * 1.36,
        cx: usableW * 0.5,
        cy: this.height * 0.53
      };
    }

    _render() {
      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      const cam = this._buildCameraParams();

      // 1. Sea Backdrop & Perspective Coordinate Graticule
      this._drawSeaAndGrid(ctx, cam);

      // 2. Compute heights & projected vertices for all plates
      const basePlates = [];
      const liftedPlates = [];

      for (const p of this.plates) {
        const baseH = 0.088 + p.thermalFactor * 0.026;
        const lift = p.hoverAmt * 0.036 + p.selectAmt * 0.052;
        p.curBaseH = baseH;
        p.curTopY = baseH + lift;
        p.curLift = lift;

        // Project top & bottom rings
        p.projTopRings = [];
        p.projBotRings = [];
        for (const r of p.worldRings) {
          const topR = [];
          const botR = [];
          for (const v of r) {
            const ptTop = this.project(v[0], p.curTopY, v[1], cam);
            const ptBot = this.project(v[0], 0, v[1], cam);
            if (ptTop && ptBot) {
              topR.push(ptTop);
              botR.push(ptBot);
            }
          }
          if (topR.length >= 3 && botR.length === topR.length) {
            p.projTopRings.push(topR);
            p.projBotRings.push(botR);
          }
        }

        if (lift > 0.003) {
          liftedPlates.push(p);
        } else {
          basePlates.push(p);
        }
      }

      // 3. Draw seabed drop shadows & coastal contour ripples
      this._drawCoastalRipplesAndShadows(ctx, cam);

      // 4. Render non-lifted 3D plates (depth-sorted side walls, then top caps with 3D micro-grid)
      this._renderPlateGroup(ctx, cam, basePlates, false);

      // 5. Render lifted (hovered / selected) 3D plates on top with elevated cast shadows
      if (liftedPlates.length > 0) {
        liftedPlates.sort((a, b) => a.curTopY - b.curTopY);
        for (const lp of liftedPlates) {
          this._drawElevatedShadow(ctx, cam, lp);
          this._renderPlateGroup(ctx, cam, [lp], true);
        }
      }

      // 6. True 3D Topographic Mountain Peaks, Suspension Bridges & Skyscraper Clusters
      this._draw3DPeaks(ctx, cam);
      this._draw3DBridges(ctx, cam);
      this._draw3DBuildings(ctx, cam);

      // 7. Sea geographical water names & 3D Compass Rose
      this._drawSeaLabelsAndCompass(ctx, cam);

      // 8. Render 3D Standing Station Pins & Non-Overlapping Temperature Capsules
      this._drawStationPins(ctx, cam);
    }

    _drawSeaAndGrid(ctx, cam) {
      const w = this.width;
      const h = this.height;

      const grad = ctx.createRadialGradient(cam.cx, cam.cy * 0.9, 40, cam.cx, cam.cy, Math.max(w, h) * 0.85);
      if (this.isNight) {
        grad.addColorStop(0, '#0c1e38');
        grad.addColorStop(0.55, '#071326');
        grad.addColorStop(1, '#030914');
      } else {
        grad.addColorStop(0, '#e8f3fc');
        grad.addColorStop(0.58, '#d4e7f7');
        grad.addColorStop(1, '#bfd8ef');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle holographic radar rings around Hong Kong center on sea plane (y = -0.004)
      ctx.save();
      for (const radius of [0.65, 1.15, 1.65]) {
        ctx.beginPath();
        const segs = 72;
        let started = false;
        for (let i = 0; i <= segs; i++) {
          const ang = (i / segs) * Math.PI * 2;
          const pt = this.project(Math.cos(ang) * radius, -0.004, Math.sin(ang) * radius, cam);
          if (!pt) continue;
          if (!started) {
            ctx.moveTo(pt[0], pt[1]);
            started = true;
          } else {
            ctx.lineTo(pt[0], pt[1]);
          }
        }
        ctx.strokeStyle = this.isNight ? 'rgba(56, 189, 248, 0.08)' : 'rgba(2, 132, 199, 0.08)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 3D Lat / Lon Coordinate Graticule on Sea Plane
      ctx.strokeStyle = this.isNight ? 'rgba(56, 189, 248, 0.07)' : 'rgba(15, 23, 42, 0.055)';
      ctx.lineWidth = 1;
      ctx.font = '500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillStyle = this.isNight ? 'rgba(148, 163, 184, 0.42)' : 'rgba(71, 85, 105, 0.48)';

      for (let lon = 113.8; lon <= 114.45; lon += 0.1) {
        const [wx, zStart] = lonLatToWorld(lon, 22.12);
        const [, zEnd] = lonLatToWorld(lon, 22.58);
        const p1 = this.project(wx, -0.004, zStart, cam);
        const p2 = this.project(wx, -0.004, zEnd, cam);
        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.stroke();
          if (lon >= 113.9 && lon <= 114.4) {
            ctx.fillText(`${lon.toFixed(1)}°E`, p1[0] + 4, p1[1] - 4);
          }
        }
      }

      for (let lat = 22.2; lat <= 22.55; lat += 0.1) {
        const [xStart, wz] = lonLatToWorld(113.80, lat);
        const [xEnd] = lonLatToWorld(114.46, lat);
        const p1 = this.project(xStart, -0.004, wz, cam);
        const p2 = this.project(xEnd, -0.004, wz, cam);
        if (p1 && p2) {
          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.stroke();
          ctx.fillText(`${lat.toFixed(1)}°N`, p1[0] + 6, p1[1] - 4);
        }
      }
      ctx.restore();
    }

    _drawCoastalRipplesAndShadows(ctx, cam) {
      ctx.save();

      // Outer coastal water-line ripple on y = 0
      ctx.beginPath();
      for (const p of this.plates) {
        for (const botR of p.projBotRings) {
          ctx.moveTo(botR[0][0], botR[0][1]);
          for (let i = 1; i < botR.length; i++) ctx.lineTo(botR[i][0], botR[i][1]);
          ctx.closePath();
        }
      }
      ctx.lineJoin = 'round';
      ctx.strokeStyle = this.isNight ? 'rgba(56, 189, 248, 0.16)' : 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 7 * Math.min(1.5, this.zoom);
      ctx.stroke();

      ctx.strokeStyle = this.isNight ? 'rgba(14, 165, 233, 0.34)' : 'rgba(14, 165, 233, 0.22)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Soft seabed ambient shadow offset slightly SE
      ctx.beginPath();
      for (const p of this.plates) {
        for (const r of p.worldRings) {
          let first = true;
          for (const v of r) {
            const sp = this.project(v[0] + 0.024, -0.006, v[1] + 0.028, cam);
            if (!sp) continue;
            if (first) {
              ctx.moveTo(sp[0], sp[1]);
              first = false;
            } else {
              ctx.lineTo(sp[0], sp[1]);
            }
          }
          ctx.closePath();
        }
      }
      ctx.fillStyle = this.isNight ? 'rgba(0, 0, 0, 0.55)' : 'rgba(15, 23, 42, 0.16)';
      ctx.fill();
      ctx.restore();
    }

    _drawElevatedShadow(ctx, cam, plate) {
      ctx.save();
      ctx.beginPath();
      const shadowY = plate.curBaseH * 0.9;
      const off = plate.curLift * 0.55;
      for (const r of plate.worldRings) {
        let first = true;
        for (const v of r) {
          const sp = this.project(v[0] + off, shadowY, v[1] + off, cam);
          if (!sp) continue;
          if (first) {
            ctx.moveTo(sp[0], sp[1]);
            first = false;
          } else {
            ctx.lineTo(sp[0], sp[1]);
          }
        }
        ctx.closePath();
      }
      ctx.fillStyle = this.isNight ? 'rgba(2, 6, 23, 0.62)' : 'rgba(15, 23, 42, 0.24)';
      ctx.shadowColor = this.isNight ? 'rgba(56, 189, 248, 0.35)' : 'rgba(15, 23, 42, 0.28)';
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.restore();
    }

    _renderPlateGroup(ctx, cam, plateList, isHighlighted) {
      // Collect all 3D side-wall quads across plateList and depth-sort back-to-front
      const lightX = -0.62;
      const lightZ = -0.78;
      const walls = [];

      for (const p of plateList) {
        const baseRgb = global.HKOService.thermalRampRgb(p.thermalFactor, this.isNight);
        p._baseRgb = baseRgb;

        for (let rIdx = 0; rIdx < p.projTopRings.length; rIdx++) {
          const topR = p.projTopRings[rIdx];
          const botR = p.projBotRings[rIdx];
          const worldR = p.worldRings[rIdx];
          const n = topR.length;

          for (let i = 0; i < n; i++) {
            const j = (i + 1) % n;
            const t1 = topR[i], t2 = topR[j];
            const b1 = botR[i], b2 = botR[j];

            // Compute average depth of quad
            const avgDepth = (t1[2] + t2[2] + b1[2] + b2[2]) * 0.25;

            // Outward wall normal in world XZ
            const w1 = worldR[i], w2 = worldR[j];
            const edx = w2[0] - w1[0];
            const edz = w2[1] - w1[1];
            const eLen = Math.hypot(edx, edz) || 1;
            const nx = edz / eLen;
            const nz = -edx / eLen;
            const ndotl = Math.max(-1, Math.min(1, nx * lightX + nz * lightZ));
            const shade = this.isNight
              ? 0.42 + (ndotl * 0.5 + 0.5) * 0.36
              : 0.56 + (ndotl * 0.5 + 0.5) * 0.32;

            walls.push({
              depth: avgDepth,
              t1, t2, b1, b2,
              color: rgbStr(adjustRgb(baseRgb, shade, isHighlighted ? 14 : 0))
            });
          }
        }
      }

      // Back-to-front painter's sort for crisp 3D extrusion walls
      walls.sort((a, b) => b.depth - a.depth);

      ctx.save();
      ctx.lineJoin = 'round';
      for (const w of walls) {
        ctx.fillStyle = w.color;
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(w.t1[0], w.t1[1]);
        ctx.lineTo(w.t2[0], w.t2[1]);
        ctx.lineTo(w.b2[0], w.b2[1]);
        ctx.lineTo(w.b1[0], w.b1[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      // Render top surfaces with temperature gradient, 3D micro-grid texture & crisp district borders
      for (const p of plateList) {
        if (p.projTopRings.length === 0) continue;
        const baseRgb = p._baseRgb;
        const boost = p.hoverAmt * 22 + p.selectAmt * 28;
        const topLight = adjustRgb(baseRgb, this.isNight ? 1.05 : 1.12, boost);
        const topDark = adjustRgb(baseRgb, this.isNight ? 0.82 : 0.94, boost * 0.6);

        ctx.save();
        ctx.beginPath();
        let minSx = Infinity, maxSx = -Infinity, minSy = Infinity, maxSy = -Infinity;
        for (const topR of p.projTopRings) {
          ctx.moveTo(topR[0][0], topR[0][1]);
          for (let i = 0; i < topR.length; i++) {
            const pt = topR[i];
            if (i > 0) ctx.lineTo(pt[0], pt[1]);
            if (pt[0] < minSx) minSx = pt[0];
            if (pt[0] > maxSx) maxSx = pt[0];
            if (pt[1] < minSy) minSy = pt[1];
            if (pt[1] > maxSy) maxSy = pt[1];
          }
          ctx.closePath();
        }

        const faceGrad = ctx.createLinearGradient(minSx, minSy, maxSx, maxSy);
        faceGrad.addColorStop(0, rgbStr(topLight, this.isNight ? 0.93 : 0.96));
        faceGrad.addColorStop(1, rgbStr(topDark, this.isNight ? 0.93 : 0.96));
        ctx.fillStyle = faceGrad;
        ctx.fill();

        // Clipped 3D Perspective Micro-Grid Texture on top of the block
        ctx.save();
        ctx.clip();
        const step = 0.045;
        const b = p.bounds;
        ctx.strokeStyle = this.isNight ? 'rgba(255, 255, 255, 0.13)' : 'rgba(15, 23, 42, 0.075)';
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        const gx0 = Math.floor(b.minX / step) * step;
        const gz0 = Math.floor(b.minZ / step) * step;
        for (let gx = gx0; gx <= b.maxX + step; gx += step) {
          const pA = this.project(gx, p.curTopY, b.minZ - step, cam);
          const pB = this.project(gx, p.curTopY, b.maxZ + step, cam);
          if (pA && pB) {
            ctx.moveTo(pA[0], pA[1]);
            ctx.lineTo(pB[0], pB[1]);
          }
        }
        for (let gz = gz0; gz <= b.maxZ + step; gz += step) {
          const pA = this.project(b.minX - step, p.curTopY, gz, cam);
          const pB = this.project(b.maxX + step, p.curTopY, gz, cam);
          if (pA && pB) {
            ctx.moveTo(pA[0], pA[1]);
            ctx.lineTo(pB[0], pB[1]);
          }
        }
        ctx.stroke();
        ctx.restore();

        // Top bevel & district boundary stroke
        if (isHighlighted) {
          ctx.shadowColor = this.isNight ? 'rgba(56, 189, 248, 0.85)' : 'rgba(2, 132, 199, 0.55)';
          ctx.shadowBlur = 12;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2.0;
        } else {
          ctx.strokeStyle = this.isNight ? 'rgba(226, 232, 240, 0.55)' : 'rgba(255, 255, 255, 0.88)';
          ctx.lineWidth = 1.15;
        }
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();
      }
    }

    _draw3DPeaks(ctx, cam) {
      const faces = [];
      for (const pk of HK_PEAKS) {
        const plate = this.plateMap.get(pk.plateId);
        const baseY = plate ? plate.curTopY : 0.095;
        const [wx, wz] = lonLatToWorld(pk.lon, pk.lat);
        const r = pk.r;
        const apex = this.project(wx, baseY + pk.h, wz, cam);
        const c0 = this.project(wx - r, baseY, wz - r * 0.45, cam);
        const c1 = this.project(wx + r * 0.45, baseY, wz - r, cam);
        const c2 = this.project(wx + r, baseY, wz + r * 0.45, cam);
        const c3 = this.project(wx - r * 0.45, baseY, wz + r, cam);
        if (!apex || !c0 || !c1 || !c2 || !c3) continue;

        const baseRgb = (plate && plate._baseRgb) ? plate._baseRgb : [45, 160, 130];
        const tris = [
          [c0, c1, apex, this.isNight ? 0.96 : 1.06],
          [c1, c2, apex, this.isNight ? 0.72 : 0.88],
          [c2, c3, apex, this.isNight ? 0.56 : 0.74],
          [c3, c0, apex, this.isNight ? 0.78 : 0.92]
        ];
        for (const [a, b, tip, shade] of tris) {
          faces.push({
            depth: (a[2] + b[2] + tip[2]) / 3,
            a, b, tip,
            fill: rgbStr(adjustRgb(baseRgb, shade, this.isNight ? 8 : 16), this.isNight ? 0.82 : 0.84)
          });
        }
      }
      faces.sort((a, b) => b.depth - a.depth);
      ctx.save();
      ctx.lineJoin = 'round';
      for (const f of faces) {
        ctx.fillStyle = f.fill;
        ctx.strokeStyle = this.isNight ? 'rgba(226, 232, 240, 0.16)' : 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(f.a[0], f.a[1]);
        ctx.lineTo(f.b[0], f.b[1]);
        ctx.lineTo(f.tip[0], f.tip[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    _draw3DBridges(ctx, cam) {
      ctx.save();
      for (const br of HK_BRIDGES) {
        const [x1, z1] = lonLatToWorld(br.from[0], br.from[1]);
        const [x2, z2] = lonLatToWorld(br.to[0], br.to[1]);
        const deckY = 0.088;
        const p1 = this.project(x1, deckY, z1, cam);
        const p2 = this.project(x2, deckY, z2, cam);
        const pMid = this.project((x1 + x2) * 0.5, deckY + br.archH, (z1 + z2) * 0.5, cam);
        if (!p1 || !p2 || !pMid) continue;

        // Bridge deck
        ctx.strokeStyle = this.isNight ? 'rgba(251, 191, 36, 0.92)' : 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = Math.max(2, 2.2 * Math.min(1.8, this.zoom));
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.stroke();

        // Suspension / Cross Bay Link glowing arch
        ctx.strokeStyle = this.isNight ? 'rgba(56, 189, 248, 0.92)' : 'rgba(14, 165, 233, 0.9)';
        ctx.lineWidth = Math.max(1.5, 1.7 * Math.min(1.6, this.zoom));
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.quadraticCurveTo(pMid[0], pMid[1], p2[0], p2[1]);
        ctx.stroke();

        if (br.towers) {
          for (const tFrac of [0.28, 0.72]) {
            const tx = x1 + (x2 - x1) * tFrac;
            const tz = z1 + (z2 - z1) * tFrac;
            const bPt = this.project(tx, 0.0, tz, cam);
            const tPt = this.project(tx, deckY + br.archH * 0.85, tz, cam);
            if (bPt && tPt) {
              ctx.strokeStyle = this.isNight ? '#e2e8f0' : '#475569';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(bPt[0], bPt[1]);
              ctx.lineTo(tPt[0], tPt[1]);
              ctx.stroke();
            }
          }
        }
      }
      ctx.restore();
    }

    _draw3DBuildings(ctx, cam) {
      const boxes = [];
      for (const b of HK_BUILDINGS) {
        const plate = this.plateMap.get(b.plateId);
        const baseY = plate ? plate.curTopY : 0.095;
        const [wx, wz] = lonLatToWorld(b.lon, b.lat);
        const hw = b.w * 0.5;
        const hd = b.d * 0.5;
        const topY = baseY + b.h;

        const b0 = this.project(wx - hw, baseY, wz - hd, cam);
        const b1 = this.project(wx + hw, baseY, wz - hd, cam);
        const b2 = this.project(wx + hw, baseY, wz + hd, cam);
        const b3 = this.project(wx - hw, baseY, wz + hd, cam);
        const t0 = this.project(wx - hw, topY, wz - hd, cam);
        const t1 = this.project(wx + hw, topY, wz - hd, cam);
        const t2 = this.project(wx + hw, topY, wz + hd, cam);
        const t3 = this.project(wx - hw, topY, wz + hd, cam);
        if (!b0 || !b1 || !b2 || !b3 || !t0 || !t1 || !t2 || !t3) continue;

        const depth = (b0[2] + b2[2] + t0[2] + t2[2]) * 0.25;
        boxes.push({ b, depth, b0, b1, b2, b3, t0, t1, t2, t3 });
      }

      // Painter's back-to-front sort for crisp 3D skyline
      boxes.sort((a, b) => b.depth - a.depth);

      ctx.save();
      ctx.lineJoin = 'round';
      for (const box of boxes) {
        const { b, b0, b1, b2, b3, t0, t1, t2, t3 } = box;
        const faces = [
          { pts: [b0, b1, t1, t0], depth: (b0[2] + b1[2] + t1[2] + t0[2]) * 0.25, shade: 'left' },
          { pts: [b1, b2, t2, t1], depth: (b1[2] + b2[2] + t2[2] + t1[2]) * 0.25, shade: 'right' },
          { pts: [b2, b3, t3, t2], depth: (b2[2] + b3[2] + t3[2] + t2[2]) * 0.25, shade: 'front' },
          { pts: [b3, b0, t0, t3], depth: (b3[2] + b0[2] + t0[2] + t3[2]) * 0.25, shade: 'back' }
        ];
        faces.sort((a, c) => c.depth - a.depth);

        // Draw the 2 nearest visible vertical walls
        for (let i = 2; i < 4; i++) {
          const f = faces[i];
          if (this.isNight) {
            ctx.fillStyle = b.accent
              ? (i === 3 ? 'rgba(56, 189, 248, 0.88)' : 'rgba(30, 64, 175, 0.90)')
              : (i === 3 ? 'rgba(100, 116, 139, 0.90)' : 'rgba(51, 65, 85, 0.92)');
            ctx.strokeStyle = b.accent ? 'rgba(186, 230, 253, 0.55)' : 'rgba(148, 163, 184, 0.28)';
          } else {
            ctx.fillStyle = b.accent
              ? (i === 3 ? 'rgba(241, 245, 249, 0.96)' : 'rgba(186, 206, 228, 0.96)')
              : (i === 3 ? 'rgba(226, 232, 240, 0.94)' : 'rgba(148, 163, 184, 0.92)');
            ctx.strokeStyle = 'rgba(15, 23, 42, 0.16)';
          }
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(f.pts[0][0], f.pts[0][1]);
          ctx.lineTo(f.pts[1][0], f.pts[1][1]);
          ctx.lineTo(f.pts[2][0], f.pts[2][1]);
          ctx.lineTo(f.pts[3][0], f.pts[3][1]);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Lit 3D Rooftop Cap
        ctx.fillStyle = this.isNight
          ? (b.accent ? '#7dd3fc' : '#cbd5e1')
          : (b.accent ? '#ffffff' : '#f8fafc');
        ctx.beginPath();
        ctx.moveTo(t0[0], t0[1]);
        ctx.lineTo(t1[0], t1[1]);
        ctx.lineTo(t2[0], t2[1]);
        ctx.lineTo(t3[0], t3[1]);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawSeaLabelsAndCompass(ctx, cam) {
      ctx.save();
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "PingFang HK", "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = this.isNight ? 'rgba(125, 211, 252, 0.42)' : 'rgba(30, 64, 175, 0.38)';

      for (const lbl of SEA_LABELS) {
        if (this.zoom < lbl.minZoom) continue;
        const [wx, wz] = lonLatToWorld(lbl.lon, lbl.lat);
        const pt = this.project(wx, 0.002, wz, cam);
        if (pt && pt[0] > 40 && pt[0] < this.width - 40 && pt[1] > 60 && pt[1] < this.height - 40) {
          ctx.fillText(lbl.text, pt[0], pt[1]);
        }
      }

      // 3D Rotating Compass Rose in bottom-left of sea plane (screen-space anchored with 3D yaw!)
      const cx = 52;
      const cy = this.height - 118;
      if (this.height > 420) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.fillStyle = this.isNight ? 'rgba(15, 23, 42, 0.76)' : 'rgba(255, 255, 255, 0.82)';
        ctx.strokeStyle = this.isNight ? 'rgba(56, 189, 248, 0.35)' : 'rgba(15, 23, 42, 0.16)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.rotate(-this.yaw);
        ctx.fillStyle = this.isNight ? '#38bdf8' : '#dc2626';
        ctx.beginPath();
        ctx.moveTo(0, -17);
        ctx.lineTo(5, 2);
        ctx.lineTo(-5, 2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = this.isNight ? 'rgba(148, 163, 184, 0.5)' : 'rgba(100, 116, 139, 0.5)';
        ctx.beginPath();
        ctx.moveTo(0, 17);
        ctx.lineTo(5, 2);
        ctx.lineTo(-5, 2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = this.isNight ? '#f8fafc' : '#0f172a';
        ctx.font = '700 12px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillText('北', 0, -6);
        ctx.restore();
      }

      ctx.restore();
    }

    _drawStationPins(ctx, cam) {
      this._pinHitBoxes = [];
      const rightInset = this.getRightSafeInset ? this.getRightSafeInset() : 0;
      const safeRight = this.width - rightInset - 14;
      const safeTop = 66;
      const safeBottom = this.height - 18;

      const maxTier = this.zoom < 1.25 ? 1 : this.zoom < 1.72 ? 2 : this.zoom < 2.25 ? 3 : 4;

      const candidates = [];
      for (const s of this.stations) {
        const isSelected = s.id === this.selectedStationId;
        const isHovered = s.id === this.hoveredStationId || s.plateId === this.hoveredPlateId;
        const isLocated = s.id === this.locatedStationId;
        const isPriority = isSelected || isHovered || isLocated;

        if (!isPriority && s.tier > maxTier) continue;

        const parentPlate = this.plateMap.get(s.plateId);
        const baseY = parentPlate ? parentPlate.curTopY : 0.055;
        const stemH = isSelected ? 0.145 : isHovered ? 0.125 : 0.095;

        const pBase = this.project(s.wx, baseY, s.wz, cam);
        const pTip = this.project(s.wx, baseY + stemH, s.wz, cam);
        if (!pBase || !pTip) continue;

        if (!isPriority && (pTip[0] < 38 || pTip[0] > safeRight || pTip[1] < safeTop || pTip[1] > safeBottom)) {
          continue;
        }

        const prioScore =
          (isSelected ? 1000 : 0) +
          (isHovered ? 500 : 0) +
          (isLocated ? 300 : 0) +
          (4 - s.tier) * 50;

        candidates.push({
          station: s,
          pBase,
          pTip,
          isSelected,
          isHovered,
          isLocated,
          isPriority,
          prioScore
        });
      }

      // Sort highest priority first for collision placement
      candidates.sort((a, b) => b.prioScore - a.prioScore || a.pTip[2] - b.pTip[2]);

      ctx.save();
      ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "PingFang HK", "Noto Sans TC", sans-serif';

      const placedBoxes = [];
      const accepted = [];
      const pad = 6;

      for (const c of candidates) {
        const tempStr = `${Math.round(c.station.tempC)}°`;
        const prefix = c.isLocated ? '📍' : '';
        const labelText = `${prefix}${c.station.label}`;
        const labelW = ctx.measureText(labelText).width;
        const tempW = ctx.measureText(tempStr).width;
        const bw = Math.ceil(labelW + tempW + 28);
        const bh = c.isSelected ? 26 : 24;
        const bx = c.pTip[0] - bw * 0.5;
        const by = c.pTip[1] - bh;

        const box = { x1: bx - pad, y1: by - pad, x2: bx + bw + pad, y2: by + bh + pad };
        let collides = false;
        for (const pb of placedBoxes) {
          if (!(box.x2 < pb.x1 || box.x1 > pb.x2 || box.y2 < pb.y1 || box.y1 > pb.y2)) {
            collides = true;
            break;
          }
        }

        if (!collides || c.isSelected || c.isLocated) {
          placedBoxes.push(box);
          accepted.push({ ...c, bx, by, bw, bh, labelText, tempStr });
        }
      }

      // Render back-to-front (with selected always on top)
      accepted.sort((a, b) => {
        if (a.isSelected !== b.isSelected) return a.isSelected ? 1 : -1;
        return b.pTip[2] - a.pTip[2];
      });

      for (const item of accepted) {
        const { station, pBase, pTip, bx, by, bw, bh, labelText, tempStr, isSelected, isHovered, isLocated } = item;
        const dotRgb = global.HKOService.thermalRampRgb(station.thermalFactor, this.isNight);

        // Pulsing beacon ring if located or selected
        if (isSelected || isLocated) {
          const pulse = 0.5 + 0.5 * Math.sin(this._elapsed * 4.2);
          ctx.strokeStyle = isLocated ? `rgba(56, 189, 248, ${0.4 + 0.45 * pulse})` : `rgba(255, 255, 255, ${0.35 + 0.4 * pulse})`;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(pBase[0], pBase[1], 6 + pulse * 5, (6 + pulse * 5) * Math.sin(this.pitch), 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Base anchor dot on 3D plate surface
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pBase[0], pBase[1], isSelected ? 3.4 : 2.5, 0, Math.PI * 2);
        ctx.fill();

        // 3D Vertical Pin Stem
        ctx.strokeStyle = isSelected
          ? '#38bdf8'
          : this.isNight
          ? 'rgba(226, 232, 240, 0.72)'
          : 'rgba(15, 23, 42, 0.58)';
        ctx.lineWidth = isSelected || isHovered ? 2.0 : 1.35;
        ctx.beginPath();
        ctx.moveTo(pBase[0], pBase[1]);
        ctx.lineTo(pTip[0], by + bh);
        ctx.stroke();

        // Capsule Pill Background
        if (isSelected) {
          ctx.fillStyle = this.isNight ? 'rgba(14, 116, 144, 0.96)' : 'rgba(2, 132, 199, 0.96)';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.8;
        } else if (isHovered) {
          ctx.fillStyle = this.isNight ? 'rgba(30, 41, 59, 0.96)' : 'rgba(255, 255, 255, 0.97)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5;
        } else {
          ctx.fillStyle = this.isNight ? 'rgba(15, 23, 42, 0.86)' : 'rgba(255, 255, 255, 0.92)';
          ctx.strokeStyle = this.isNight ? 'rgba(148, 163, 184, 0.38)' : 'rgba(15, 23, 42, 0.16)';
          ctx.lineWidth = 1.1;
        }

        ctx.shadowColor = 'rgba(0, 0, 0, 0.24)';
        ctx.shadowBlur = isSelected ? 10 : 6;
        ctx.beginPath();
        if (ctx.roundRect) {
          ctx.roundRect(bx, by, bw, bh, 999);
        } else {
          ctx.rect(bx, by, bw, bh);
        }
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.stroke();

        // Thermal color dot inside capsule
        const dotX = bx + 10;
        const midY = by + bh * 0.5;
        ctx.fillStyle = isSelected ? '#ffffff' : rgbStr(dotRgb);
        ctx.beginPath();
        ctx.arc(dotX, midY, 3.6, 0, Math.PI * 2);
        ctx.fill();

        // Label + Temperature text
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isSelected ? '#ffffff' : this.isNight ? '#f8fafc' : '#0f172a';
        ctx.font = '600 12px -apple-system, BlinkMacSystemFont, "PingFang HK", "Noto Sans TC", sans-serif';
        ctx.fillText(labelText, dotX + 7, midY + 0.5);

        const lw = ctx.measureText(labelText).width;
        ctx.font = '700 12px -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif';
        ctx.fillStyle = isSelected ? '#e0f2fe' : this.isNight ? '#38bdf8' : '#0284c7';
        ctx.fillText(tempStr, dotX + 7 + lw + 4, midY + 0.5);

        this._pinHitBoxes.push({ x: bx, y: by, w: bw, h: bh, station });
      }

      ctx.restore();
    }
  }

  global.HKSandbox3D = HKSandbox3D;
})(window);
