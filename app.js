/**
 * Hong Kong 3D Extruded Sandbox Weather Application Controller
 * 100% Pure Native JavaScript — Zero External Libraries or Map Tiles
 * Connects HKO Open Data APIs to the 3D Hong Kong Extruded District Map.
 */

(function () {
  'use strict';

  function getHKTHour() {
    const now = new Date();
    return (now.getUTCHours() + 8) % 24;
  }

  function formatHKOUpdateTime(iso) {
    if (!iso) return '實時數據';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '實時數據';
    const hh = String((d.getUTCHours() + 8) % 24).padStart(2, '0');
    const mm = String(d.getUTCMinutes()).padStart(2, '0');
    return `天文台 ${hh}:${mm} 更新`;
  }

  const plates = window.HK_GEO_PLATES || [];
  const stations = window.HKOService.HKO_STATIONS || [];

  const state = {
    isNight: getHKTHour() >= 18 || getHKTHour() < 6,
    hkoData: null,
    selectedPlate: plates.find((p) => p.id === 'ytm') || plates[0],
    selectedStation: stations[0],
    effectOverride: 'auto',
    panelCollapsed: false
  };

  let toastTimer = null;
  function showToast(msg, autoHideMs = 4200) {
    const toast = document.getElementById('status-toast');
    const text = document.getElementById('status-toast-text');
    if (!toast || !text) return;
    if (toastTimer) clearTimeout(toastTimer);
    if (!msg) {
      toast.hidden = true;
      return;
    }
    text.textContent = msg;
    toast.hidden = false;
    if (autoHideMs > 0) {
      toastTimer = setTimeout(() => {
        toast.hidden = true;
      }, autoHideMs);
    }
  }

  const overlay = new window.WeatherOverlay(document.getElementById('weather-canvas'));

  const sandbox = new window.HKSandbox3D(
    document.getElementById('sandbox-canvas'),
    plates,
    stations,
    {
      getRightSafeInset: () => {
        if (window.innerWidth <= 768 || state.panelCollapsed) return 0;
        return 356;
      },
      onSelect: ({ plate, station }) => {
        state.selectedPlate = plate;
        state.selectedStation = station;
        if (state.panelCollapsed) {
          state.panelCollapsed = false;
          document.getElementById('info-panel').classList.remove('is-collapsed');
          document.getElementById('btn-toggle-panel').textContent = '收合面板';
        }
        renderSidePanel();
      }
    }
  );

  function applyTheme() {
    document.body.classList.toggle('theme-night', state.isNight);
    const btn = document.getElementById('btn-theme');
    if (btn) {
      btn.textContent = state.isNight ? '🌙 夜景科技模式' : '☀️ 日間淺色模式';
    }
    sandbox.setNight(state.isNight);
    overlay.setNight(state.isNight);
  }

  function syncWeatherOverlay() {
    if (state.effectOverride === 'none') {
      overlay.setMode('none');
      return;
    }
    if (state.effectOverride !== 'auto') {
      overlay.setMode(state.effectOverride);
      return;
    }
    const code = state.hkoData ? state.hkoData.iconCode : 51;
    const desc = window.HKOService.describeHKOIcon(code);
    overlay.setMode(desc.effect);
  }

  function renderSidePanel() {
    const data = state.hkoData;
    const plate = state.selectedPlate;
    const station = state.selectedStation;
    if (!data || !plate || !station) return;

    const tempVal =
      typeof data.stationTemps[station.id] === 'number'
        ? data.stationTemps[station.id]
        : data.plateTemps[plate.id];
    const iconDesc = window.HKOService.describeHKOIcon(data.iconCode);
    const rainDistrict = plate.rainDistrict || station.district;
    const rainInfo = data.rainfallByDistrict[rainDistrict];
    const rainText = rainInfo ? `${rainInfo.max} ${rainInfo.unit}` : '0 mm';

    document.getElementById('hko-update-badge').textContent = data.isLive
      ? formatHKOUpdateTime(data.updateTime)
      : '離線後備數據';

    document.getElementById('legend-min').textContent = `${Math.floor(data.minTemp)}°C`;
    document.getElementById('legend-max').textContent = `${Math.ceil(data.maxTemp)}°C`;

    if (station.isSubArea) {
      document.getElementById('panel-station-name').textContent = station.label;
      document.getElementById('panel-station-area').textContent =
        `${station.area} · 實時參考天文台${station.place}站`;
    } else {
      const sameTitle = plate.name.replace('區', '') === station.label;
      document.getElementById('panel-station-name').textContent = sameTitle
        ? plate.name
        : `${plate.name} · ${station.label}`;
      document.getElementById('panel-station-area').textContent = `${plate.area}（${station.place}氣象站）`;
    }
    document.getElementById('panel-station-temp').textContent =
      typeof tempVal === 'number' ? `${Math.round(tempVal)}°` : '--°';
    document.getElementById('panel-station-cond').textContent = `${iconDesc.emoji} ${iconDesc.text}`;

    document.getElementById('panel-humidity').textContent =
      data.humidity != null ? `${data.humidity}%` : '--%';
    document.getElementById('panel-rainfall').textContent = rainText;
    document.getElementById('panel-uv').textContent = data.uvIndex
      ? `${data.uvIndex.value} (${data.uvIndex.desc})`
      : '—';

    const warnEl = document.getElementById('panel-warnings');
    if (data.warnings && data.warnings.length > 0) {
      warnEl.innerHTML = data.warnings
        .map((w) => `<span class="warn-chip">⚠️ ${w.name}${w.type ? ' · ' + w.type : ''}</span>`)
        .join('');
    } else {
      warnEl.innerHTML = '<span class="warn-none">現時並無任何生效警告信號</span>';
    }

    document.getElementById('panel-situation').textContent = data.generalSituation || '';
    const fndList = document.getElementById('panel-fnd-list');
    const days = data.nineDayForecast || [];
    if (days.length === 0) {
      fndList.innerHTML = '<div class="warn-none">暫未能讀取九天天氣預報</div>';
      return;
    }

    const minAll = Math.min(...days.map((d) => d.forecastMintemp.value));
    const maxAll = Math.max(...days.map((d) => d.forecastMaxtemp.value));
    const span = Math.max(1, maxAll - minAll);

    fndList.innerHTML = days
      .map((d) => {
        const md = d.forecastDate ? `${d.forecastDate.slice(4, 6)}/${d.forecastDate.slice(6, 8)}` : '';
        const wk = d.week ? d.week.replace('星期', '週') : '';
        const icon = window.HKOService.describeHKOIcon(d.ForecastIcon);
        const low = d.forecastMintemp.value;
        const high = d.forecastMaxtemp.value;
        const leftPct = ((low - minAll) / span) * 100;
        const widthPct = Math.max(12, ((high - low) / span) * 100);
        return `
          <div class="fnd-row" title="${d.forecastWeather || ''}">
            <span class="fnd-date">${md} ${wk}</span>
            <span style="text-align:center;">${icon.emoji}</span>
            <span class="fnd-psr">${d.PSR || '—'}</span>
            <span style="color:var(--text-muted);text-align:right;font-variant-numeric:tabular-nums;">${low}°</span>
            <span class="fnd-bar-track"><span class="fnd-bar-fill" style="left:${leftPct}%;width:${widthPct}%"></span></span>
            <span style="font-weight:650;font-variant-numeric:tabular-nums;">${high}°</span>
          </div>
        `;
      })
      .join('');
  }

  async function refreshHKOData(showFeedback) {
    if (showFeedback) showToast('正在讀取香港天文台實時開放數據...', 2500);
    const data = await window.HKOService.fetchAllHKOData(plates);
    state.hkoData = data;
    sandbox.setWeatherTemperatures(data);
    renderSidePanel();
    syncWeatherOverlay();
    if (showFeedback) {
      showToast(data.isLive ? '已同步香港天文台最新分區氣溫與預報。' : '未能連線天文台，顯示內建後備數據。', 3200);
    }
  }

  function selectStationOrPlate(station, plate, zoom = 1.6) {
    const resolvedPlate = plate || plates.find((p) => p.id === station.plateId) || plates[0];
    let resolvedStation = station;
    if (!resolvedStation) {
      resolvedStation =
        stations.find((s) => s.plateId === resolvedPlate.id) ||
        window.HKOService.findNearestStation(resolvedPlate.center[0], resolvedPlate.center[1]).station;
    }
    state.selectedPlate = resolvedPlate;
    state.selectedStation = resolvedStation;
    sandbox.setSelection(resolvedPlate.id, resolvedStation.id);
    const targetCoords = station ? station.coords : resolvedPlate.center;
    sandbox.flyToLonLat(targetCoords[0], targetCoords[1], zoom);
    renderSidePanel();
  }

  function setLocateLoading(loading) {
    const btn = document.getElementById('btn-locate');
    const lbl = document.getElementById('btn-locate-label');
    if (btn) {
      btn.disabled = loading;
      btn.classList.toggle('is-loading', loading);
    }
    if (lbl) lbl.textContent = loading ? '定位中...' : '目前位置';
  }

  function locateUserInHK(isAutoInit) {
    if (!navigator.geolocation) {
      if (!isAutoInit) showToast('此瀏覽器不支援定位，預設顯示香港全景沙盤。');
      return;
    }

    setLocateLoading(true);
    if (!isAutoInit) showToast('正在獲取您的位置並鎖定最近的香港分區...', 0);

    try {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocateLoading(false);
          const { latitude, longitude } = pos.coords;
          const inHK = latitude >= 22.12 && latitude <= 22.58 && longitude >= 113.80 && longitude <= 114.48;
          if (!inHK) {
            if (!isAutoInit) showToast('偵測到您位於香港境外，已顯示全港 3D 沙盤全景。');
            sandbox.resetOverview();
            return;
          }
          const { station, distanceKm } = window.HKOService.findNearestStation(longitude, latitude);
          sandbox.setLocatedStation(station.id);
          selectStationOrPlate(station, null, 1.72);
          showToast(`已定位至最近分區：${station.label}（距氣象站約 ${distanceKm.toFixed(1)} km）。`);
        },
        () => {
          setLocateLoading(false);
          if (!isAutoInit) {
            showToast('未能取得定位權限，預設顯示香港全景沙盤。');
          }
        },
        { enableHighAccuracy: false, timeout: 7000, maximumAge: 300000 }
      );
    } catch (_) {
      setLocateLoading(false);
    }
  }

  // Quick Estate / Sub-district Jump Strip (including 日出康城 LOHAS Park)
  const QUICK_IDS = ['lohas', 'hkp', 'hko', 'tksh', 'ktp', 'mos', 'tsw', 'db', 'peak', 'sty'];
  function renderQuickSubareas() {
    const bar = document.getElementById('quick-subareas');
    if (!bar) return;
    bar.innerHTML = QUICK_IDS.map((id) => {
      const s = stations.find((st) => st.id === id);
      if (!s) return '';
      const active = state.selectedStation && state.selectedStation.id === s.id;
      return `<button type="button" class="subarea-chip ${active ? 'is-active' : ''}" data-quick-id="${s.id}">${s.label}</button>`;
    }).join('');
    bar.querySelectorAll('[data-quick-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = stations.find((s) => s.id === btn.dataset.quickId);
        if (st) {
          selectStationOrPlate(st, null, st.isSubArea ? 2.45 : 1.95);
          renderQuickSubareas();
        }
      });
    });
  }

  // UI Event Listeners
  document.getElementById('btn-locate').addEventListener('click', () => locateUserInHK(false));

  document.getElementById('btn-tilt').addEventListener('click', (e) => {
    const isNow3D = sandbox.toggleTiltMode();
    e.currentTarget.textContent = isNow3D ? '🧊 3D 視角' : '🗺️ 俯視視角';
  });

  document.getElementById('btn-theme').addEventListener('click', () => {
    state.isNight = !state.isNight;
    applyTheme();
  });

  document.getElementById('select-effect').addEventListener('change', (e) => {
    state.effectOverride = e.target.value;
    syncWeatherOverlay();
  });

  document.getElementById('btn-overview').addEventListener('click', () => {
    sandbox.resetOverview();
    const tiltBtn = document.getElementById('btn-tilt');
    if (tiltBtn) tiltBtn.textContent = '🧊 3D 視角';
  });

  document.getElementById('btn-zoom-in').addEventListener('click', () => {
    sandbox.targetZoom = Math.min(4.8, sandbox.targetZoom * 1.32);
  });

  document.getElementById('btn-zoom-out').addEventListener('click', () => {
    sandbox.targetZoom = Math.max(0.68, sandbox.targetZoom / 1.32);
  });

  document.getElementById('btn-toggle-panel').addEventListener('click', (e) => {
    state.panelCollapsed = !state.panelCollapsed;
    document.getElementById('info-panel').classList.toggle('is-collapsed', state.panelCollapsed);
    e.currentTarget.textContent = state.panelCollapsed ? '顯示面板' : '收合面板';
  });

  document.getElementById('btn-refresh-hko').addEventListener('click', () => refreshHKOData(true));

  document.getElementById('station-search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('station-search-input');
    const q = input.value.trim();
    if (!q) return;
    const ql = q.toLowerCase();

    const stMatch = stations.find(
      (s) =>
        s.label.includes(q) ||
        s.place.includes(q) ||
        s.district.includes(q) ||
        s.area.toLowerCase().includes(ql) ||
        (s.keywords && s.keywords.toLowerCase().includes(ql))
    );
    if (stMatch) {
      selectStationOrPlate(stMatch, null, stMatch.isSubArea ? 2.55 : 1.95);
      renderQuickSubareas();
      input.value = '';
      return;
    }

    const plateMatch = plates.find(
      (p) => p.name.includes(q) || p.area.includes(q) || p.rainDistrict.includes(q)
    );
    if (plateMatch) {
      selectStationOrPlate(null, plateMatch, 1.75);
      renderQuickSubareas();
      input.value = '';
      return;
    }

    showToast(`找不到香港分區或屋苑「${q}」，可試輸入：日出康城、太古城、馬鞍山、天水圍、愉景灣、啟德、中環、長洲。`);
  });

  // Boot
  applyTheme();
  renderQuickSubareas();
  refreshHKOData(false).then(() => {
    locateUserInHK(true);
  });
})();
