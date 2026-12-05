/**
 * Hong Kong Observatory (HKO) Open Data Client & Station-to-Plate Mapper
 * 100% Pure Native JavaScript — Zero External Dependencies
 * Connects to official HKO Open Data APIs:
 *   - rhrread: Regional live temperature, humidity, 1-hour rainfall, UV, weather icon
 *   - fnd: 9-Day Weather Forecast & General Situation
 *   - warnsum: Active Weather Warning Signals
 */

(function (global) {
  'use strict';

  const HKO_ENDPOINTS = {
    rhrread: 'https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=rhrread&lang=tc',
    fnd: 'https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=fnd&lang=tc',
    warnsum: 'https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=warnsum&lang=tc'
  };

  // Official HKO Automatic Weather Stations mapped to real WGS84 [lon, lat] & 3D Sandbox Plate IDs
  // tier 1: panoramic overview; tier 2: medium zoom (>= 1.25x); tier 3: close-up zoom (>= 1.75x)
  const HKO_STATIONS = [
    // Tier 1 — Primary representative stations across Hong Kong
    { id: 'hko',  place: '香港天文台', label: '尖沙咀', area: '九龍 · 油尖旺區', district: '油尖旺', plateId: 'ytm',    coords: [114.1742, 22.3020], tier: 1 },
    { id: 'hkp',  place: '香港公園',   label: '中環',   area: '香港島 · 中西區', district: '中西區', plateId: 'cw',     coords: [114.1621, 22.2783], tier: 1 },
    { id: 'wch',  place: '黃竹坑',     label: '黃竹坑', area: '香港島 · 南區',   district: '南區',   plateId: 'so',     coords: [114.1736, 22.2478], tier: 1 },
    { id: 'st',   place: '沙田',       label: '沙田',   area: '新界東 · 沙田區', district: '沙田',   plateId: 'st',     coords: [114.2100, 22.4025], tier: 1 },
    { id: 'tko',  place: '將軍澳',     label: '將軍澳', area: '新界東 · 西貢區', district: '西貢',   plateId: 'sk',     coords: [114.2556, 22.3158], tier: 1 },
    { id: 'sk',   place: '西貢',       label: '西貢',   area: '新界東 · 西貢區', district: '西貢',   plateId: 'sk',     coords: [114.2744, 22.3756], tier: 1 },
    { id: 'tp',   place: '大埔',       label: '大埔',   area: '新界東 · 大埔區', district: '大埔',   plateId: 'tp',     coords: [114.1789, 22.4425], tier: 1 },
    { id: 'tkl',  place: '打鼓嶺',     label: '打鼓嶺', area: '新界北 · 北區',   district: '北區',   plateId: 'no',     coords: [114.1567, 22.5286], tier: 1 },
    { id: 'ylp',  place: '元朗公園',   label: '元朗',   area: '新界西 · 元朗區', district: '元朗',   plateId: 'yl',     coords: [114.0183, 22.4408], tier: 1 },
    { id: 'tm',   place: '屯門',       label: '屯門',   area: '新界西 · 屯門區', district: '屯門',   plateId: 'tm',     coords: [113.9642, 22.3858], tier: 1 },
    { id: 'clk',  place: '赤鱲角',     label: '赤鱲角', area: '離島區 · 香港國際機場', district: '離島區', plateId: 'clk', coords: [113.9219, 22.3094], tier: 1 },
    { id: 'cch',  place: '長洲',       label: '長洲',   area: '離島區 · 長洲',   district: '離島區', plateId: 'cc',     coords: [114.0267, 22.2011], tier: 1 },

    // Tier 2 — Secondary district stations visible on zoom-in
    { id: 'tw',   place: '荃灣城門谷', label: '荃灣',   area: '新界西 · 荃灣區', district: '荃灣',   plateId: 'tw',     coords: [114.1267, 22.3756], tier: 2 },
    { id: 'ty',   place: '青衣',       label: '青衣',   area: '新界西 · 葵青區', district: '葵青',   plateId: 'ty',     coords: [114.1000, 22.3442], tier: 2 },
    { id: 'kt',   place: '觀塘',       label: '觀塘',   area: '九龍東 · 觀塘區', district: '觀塘',   plateId: 'kt',     coords: [114.2247, 22.3186], tier: 2 },
    { id: 'ssp',  place: '深水埗',     label: '深水埗', area: '九龍西 · 深水埗區', district: '深水埗', plateId: 'ssp',  coords: [114.1510, 22.3328], tier: 2 },
    { id: 'skw',  place: '筲箕灣',     label: '筲箕灣', area: '香港島 · 東區',   district: '東區',   plateId: 'ea',     coords: [114.2300, 22.2795], tier: 2 },
    { id: 'sty',  place: '赤柱',       label: '赤柱',   area: '香港島 · 南區',   district: '南區',   plateId: 'so',     coords: [114.2156, 22.2185], tier: 2 },
    { id: 'lfs',  place: '流浮山',     label: '流浮山', area: '新界西 · 元朗區', district: '元朗',   plateId: 'yl',     coords: [113.9836, 22.4689], tier: 2 },
    { id: 'tmt',  place: '大美督',     label: '大美督', area: '新界東 · 大埔區', district: '大埔',   plateId: 'tp',     coords: [114.2375, 22.4753], tier: 2 },
    { id: 'ltc',  place: '東涌',       label: '大嶼山', area: '離島區 · 大嶼山', district: '離島區', plateId: 'lantau', coords: [113.9438, 22.2620], tier: 2 },

    // Tier 3 — Fine-grained urban & valley HKO stations on deep zoom
    { id: 'hv',   place: '跑馬地',     label: '跑馬地', area: '香港島 · 灣仔區', district: '灣仔',   plateId: 'wc',     coords: [114.1836, 22.2706], tier: 3 },
    { id: 'kp',   place: '京士柏',     label: '京士柏', area: '九龍 · 油尖旺區', district: '油尖旺', plateId: 'ytm',    coords: [114.1728, 22.3119], tier: 3 },
    { id: 'klc',  place: '九龍城',     label: '九龍城', area: '九龍 · 九龍城區', district: '九龍城', plateId: 'kc',     coords: [114.1885, 22.3320], tier: 3 },
    { id: 'ktp',  place: '啟德跑道公園', label: '啟德', area: '九龍 · 九龍城區', district: '九龍城', plateId: 'kc',     coords: [114.2115, 22.3065], tier: 3 },
    { id: 'wts',  place: '黃大仙',     label: '黃大仙', area: '九龍 · 黃大仙區', district: '黃大仙', plateId: 'wts',    coords: [114.1965, 22.3425], tier: 3 },
    { id: 'sek',  place: '石崗',       label: '石崗',   area: '新界 · 元朗區',   district: '元朗',   plateId: 'yl',     coords: [114.0847, 22.4361], tier: 3 },
    { id: 'twh',  place: '荃灣可觀',   label: '可觀',   area: '新界 · 荃灣區',   district: '荃灣',   plateId: 'tw',     coords: [114.1078, 22.3836], tier: 3 },

    // Sub-Districts & Major Residential Estates (細分至社區／大型屋苑級別，實時數據對應最近天文台站)
    // 將軍澳及西貢細分
    { id: 'lohas', place: '將軍澳', label: '日出康城', area: '西貢區 · 將軍澳東南 (LOHAS Park)', district: '西貢', plateId: 'sk', coords: [114.2708, 22.2952], tier: 2, isSubArea: true, keywords: '康城,LOHAS Park,將軍澳南,跨灣大橋' },
    { id: 'tkl_tko', place: '將軍澳', label: '調景嶺', area: '西貢區 · 將軍澳', district: '西貢', plateId: 'sk', coords: [114.2528, 22.3046], tier: 3, isSubArea: true, keywords: '維景灣畔,都會駅' },
    { id: 'hh',    place: '將軍澳', label: '坑口',     area: '西貢區 · 將軍澳', district: '西貢', plateId: 'sk', coords: [114.2644, 22.3168], tier: 3, isSubArea: true, keywords: '東港城,蔚藍灣畔' },
    { id: 'pl',    place: '將軍澳', label: '寶琳',     area: '西貢區 · 將軍澳', district: '西貢', plateId: 'sk', coords: [114.2584, 22.3234], tier: 4, isSubArea: true, keywords: '新都城' },
    { id: 'cwb_sk', place: '西貢',  label: '清水灣',   area: '西貢區 · 清水灣半島', district: '西貢', plateId: 'sk', coords: [114.2945, 22.2912], tier: 3, isSubArea: true, keywords: '科大,銀線灣' },

    // 香港島細分
    { id: 'ktown', place: '香港公園', label: '堅尼地城', area: '香港島 · 中西區', district: '中西區', plateId: 'cw', coords: [114.1282, 22.2815], tier: 3, isSubArea: true, keywords: '西環,西營盤' },
    { id: 'peak',  place: '香港公園', label: '太平山頂', area: '香港島 · 中西區 (海拔 552m)', district: '中西區', plateId: 'cw', coords: [114.1496, 22.2711], tier: 3, isSubArea: true, tempOffset: -3, keywords: '山頂,凌霄閣' },
    { id: 'cwb',   place: '跑馬地',   label: '銅鑼灣',   area: '香港島 · 灣仔區', district: '灣仔', plateId: 'wc', coords: [114.1848, 22.2802], tier: 2, isSubArea: true, keywords: '灣仔,天后' },
    { id: 'np',    place: '筲箕灣',   label: '北角',     area: '香港島 · 東區',   district: '東區', plateId: 'ea', coords: [114.2002, 22.2912], tier: 3, isSubArea: true, keywords: '炮台山,鰂魚涌' },
    { id: 'tksh',  place: '筲箕灣',   label: '太古城',   area: '香港島 · 東區',   district: '東區', plateId: 'ea', coords: [114.2175, 22.2862], tier: 2, isSubArea: true, keywords: '康怡,西灣河' },
    { id: 'hfc',   place: '筲箕灣',   label: '杏花邨',   area: '香港島 · 東區',   district: '東區', plateId: 'ea', coords: [114.2400, 22.2768], tier: 3, isSubArea: true, keywords: '柴灣,小西灣' },
    { id: 'cyber', place: '黃竹坑',   label: '數碼港',   area: '香港島 · 南區',   district: '南區', plateId: 'so', coords: [114.1306, 22.2610], tier: 3, isSubArea: true, keywords: '薄扶林,貝沙灣' },
    { id: 'alc',   place: '黃竹坑',   label: '鴨脷洲',   area: '香港島 · 南區',   district: '南區', plateId: 'so', coords: [114.1490, 22.2435], tier: 3, isSubArea: true, keywords: '海怡半島,香港仔' },

    // 九龍細分
    { id: 'wkln',  place: '香港天文台', label: '西九龍', area: '九龍 · 油尖旺區', district: '油尖旺', plateId: 'ytm', coords: [114.1605, 22.3045], tier: 3, isSubArea: true, keywords: '九龍站,奧運,ICC' },
    { id: 'mk',    place: '京士柏',     label: '旺角',   area: '九龍 · 油尖旺區', district: '油尖旺', plateId: 'ytm', coords: [114.1694, 22.3193], tier: 2, isSubArea: true, keywords: '太子,油麻地' },
    { id: 'hhm',   place: '九龍城',     label: '紅磡黃埔', area: '九龍 · 九龍城區', district: '九龍城', plateId: 'kc', coords: [114.1895, 22.3046], tier: 3, isSubArea: true, keywords: '紅磡,黃埔花園,土瓜灣' },
    { id: 'klt',   place: '九龍城',     label: '九龍塘', area: '九龍 · 九龍城區', district: '九龍城', plateId: 'kc', coords: [114.1762, 22.3370], tier: 4, isSubArea: true, keywords: '又一城' },
    { id: 'mf',    place: '深水埗',     label: '美孚',   area: '九龍 · 深水埗區', district: '深水埗', plateId: 'ssp', coords: [114.1376, 22.3378], tier: 3, isSubArea: true, keywords: '荔枝角,長沙灣' },
    { id: 'dh',    place: '黃大仙',     label: '鑽石山', area: '九龍 · 黃大仙區', district: '黃大仙', plateId: 'wts', coords: [114.2016, 22.3401], tier: 4, isSubArea: true, keywords: '慈雲山,新蒲崗' },
    { id: 'klb',   place: '觀塘',       label: '九龍灣', area: '九龍 · 觀塘區',   district: '觀塘', plateId: 'kt', coords: [114.2138, 22.3235], tier: 3, isSubArea: true, keywords: '德福,牛頭角' },
    { id: 'yt',    place: '觀塘',       label: '油塘藍田', area: '九龍 · 觀塘區', district: '觀塘', plateId: 'kt', coords: [114.2368, 22.2975], tier: 3, isSubArea: true, keywords: '油塘,藍田,鯉魚門' },

    // 新界及離島細分
    { id: 'tw_st', place: '沙田',       label: '大圍',   area: '新界東 · 沙田區', district: '沙田', plateId: 'st', coords: [114.1786, 22.3728], tier: 3, isSubArea: true, keywords: '名城,顯徑' },
    { id: 'mos',   place: '沙田',       label: '馬鞍山', area: '新界東 · 沙田區', district: '沙田', plateId: 'st', coords: [114.2323, 22.4244], tier: 2, isSubArea: true, keywords: '烏溪沙,新港城' },
    { id: 'hkstp', place: '大埔',       label: '白石角', area: '新界東 · 大埔／沙田', district: '大埔', plateId: 'tp', coords: [114.2116, 22.4258], tier: 3, isSubArea: true, keywords: '科學園,大學' },
    { id: 'ss',    place: '打鼓嶺',     label: '上水',   area: '新界北 · 北區',   district: '北區', plateId: 'no', coords: [114.1279, 22.5011], tier: 2, isSubArea: true, keywords: '粉嶺,羅湖' },
    { id: 'fl',    place: '打鼓嶺',     label: '粉嶺',   area: '新界北 · 北區',   district: '北區', plateId: 'no', coords: [114.1387, 22.4922], tier: 3, isSubArea: true, keywords: '聯和墟' },
    { id: 'tsw',   place: '流浮山',     label: '天水圍', area: '新界西 · 元朗區', district: '元朗', plateId: 'yl', coords: [114.0020, 22.4596], tier: 2, isSubArea: true, keywords: '嘉湖山莊,濕地公園' },
    { id: 'gc',    place: '屯門',       label: '黃金海岸', area: '新界西 · 屯門區', district: '屯門', plateId: 'tm', coords: [113.9935, 22.3725], tier: 3, isSubArea: true, keywords: '掃管笏,小欖' },
    { id: 'sj',    place: '荃灣城門谷', label: '深井',   area: '新界西 · 荃灣區', district: '荃灣', plateId: 'tw', coords: [114.0608, 22.3665], tier: 3, isSubArea: true, keywords: '青龍頭,汀九' },
    { id: 'mw',    place: '青衣',       label: '馬灣',   area: '新界西 · 荃灣區', district: '荃灣', plateId: 'tw', coords: [114.0598, 22.3502], tier: 3, isSubArea: true, keywords: '珀麗灣,挪亞方舟,青馬大橋' },
    { id: 'db',    place: '赤鱲角',     label: '愉景灣', area: '離島區 · 大嶼山', district: '離島區', plateId: 'lantau', coords: [114.0168, 22.2958], tier: 2, isSubArea: true, keywords: 'Discovery Bay,欣澳,迪士尼' },
    { id: 'lamma', place: '長洲',       label: '南丫島', area: '離島區 · 南丫島', district: '離島區', plateId: 'lamma', coords: [114.1135, 22.2266], tier: 2, isSubArea: true, keywords: '榕樹灣,索罟灣' }
  ];

  function describeHKOIcon(iconCode) {
    const code = Number(iconCode);
    if ([50, 51, 52, 70, 71, 72, 73, 74, 75].includes(code)) {
      return { text: code >= 70 ? '天色良好' : '陽光充沛', emoji: code >= 70 ? '🌙' : '☀️', effect: 'clear' };
    }
    if ([53, 54].includes(code)) {
      return { text: '間有陽光及驟雨', emoji: '🌦️', effect: 'rain' };
    }
    if ([60, 61, 76, 77].includes(code)) {
      return { text: '大致多雲', emoji: '☁️', effect: 'cloudy' };
    }
    if ([62, 63, 64].includes(code)) {
      return { text: code === 64 ? '大雨滂沱' : '有陣雨', emoji: '🌧️', effect: 'rain' };
    }
    if (code === 65) {
      return { text: '雷暴', emoji: '⛈️', effect: 'storm' };
    }
    if (code === 80) return { text: '強風', emoji: '💨', effect: 'cloudy' };
    if (code === 81) return { text: '乾燥', emoji: '☀️', effect: 'clear' };
    if (code === 82) return { text: '潮濕', emoji: '💧', effect: 'cloudy' };
    if ([83, 84, 85].includes(code)) return { text: '薄霧／有霧', emoji: '🌫️', effect: 'cloudy' };
    if ([90, 91].includes(code)) return { text: '酷熱', emoji: '🌡️', effect: 'clear' };
    if ([92, 93].includes(code)) return { text: '清涼／寒冷', emoji: '🌬️', effect: 'cloudy' };
    return { text: '部分時間有陽光', emoji: '⛅', effect: 'cloudy' };
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRgb(c1, c2, t) {
    return [
      Math.round(lerp(c1[0], c2[0], t)),
      Math.round(lerp(c1[1], c2[1], t)),
      Math.round(lerp(c1[2], c2[2], t))
    ];
  }

  // Smooth multi-stop thermal gradient:
  // 0.00 Cool Blue -> 0.33 Cyan-Teal -> 0.65 Jade-Green -> 1.00 Warm Amber-Orange
  function thermalRampRgb(t, isNight) {
    const clamped = Math.max(0, Math.min(1, t));
    const stops = isNight
      ? [
          [37, 99, 235],   // Cool sapphire blue
          [14, 165, 233],  // Crisp cyan
          [16, 185, 129],  // Comfortable emerald-teal
          [234, 179, 8],   // Warm gold
          [249, 115, 22]   // Warm coral-orange
        ]
      : [
          [59, 130, 246],  // Soft cool blue
          [6, 182, 212],   // Refreshing cyan
          [16, 185, 129],  // Comfortable teal-green
          [245, 158, 11],  // Warm amber
          [234, 88, 12]    // Warm tangerine
        ];

    const scaled = clamped * (stops.length - 1);
    const idx = Math.min(stops.length - 2, Math.floor(scaled));
    const frac = scaled - idx;
    return lerpRgb(stops[idx], stops[idx + 1], frac);
  }

  // Blend relative cross-HK spread (68%) + absolute temperature (32%) so regional HK differences stand out clearly!
  function computeThermalFactor(tempC, minTemp, maxTemp) {
    if (typeof tempC !== 'number') return 0.5;
    const span = Math.max(1.5, maxTemp - minTemp);
    const rel = Math.max(0, Math.min(1, (tempC - minTemp) / span));
    const abs = Math.max(0, Math.min(1, (tempC - 13) / 19));
    return rel * 0.72 + abs * 0.28;
  }

  function distanceKm(lon1, lat1, lon2, lat2) {
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function findNearestStation(lon, lat) {
    let best = HKO_STATIONS[0];
    let bestD = Infinity;
    for (const s of HKO_STATIONS) {
      const d = distanceKm(lon, lat, s.coords[0], s.coords[1]);
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return { station: best, distanceKm: bestD };
  }

  // Fill any temporarily missing station reading using inverse-distance weighting from active HKO sensors
  function enrichTemperatures(rawTemps, plates) {
    const active = [];
    for (const s of HKO_STATIONS) {
      if (!s.isSubArea && typeof rawTemps[s.place] === 'number') {
        active.push({ lon: s.coords[0], lat: s.coords[1], val: rawTemps[s.place] });
      }
    }

    const stationTemps = {};
    for (const s of HKO_STATIONS) {
      const offset = typeof s.tempOffset === 'number' ? s.tempOffset : 0;
      if (typeof rawTemps[s.place] === 'number') {
        stationTemps[s.id] = Math.round((rawTemps[s.place] + offset) * 10) / 10;
      } else if (active.length > 0) {
        let num = 0;
        let den = 0;
        for (const a of active) {
          const d = Math.max(0.5, distanceKm(s.coords[0], s.coords[1], a.lon, a.lat));
          const w = 1 / (d * d);
          num += a.val * w;
          den += w;
        }
        stationTemps[s.id] = Math.round(((num / den) + offset) * 10) / 10;
      } else {
        stationTemps[s.id] = 23 + offset;
      }
    }

    const plateTemps = {};
    if (Array.isArray(plates)) {
      for (const p of plates) {
        const directOfficial = HKO_STATIONS.filter((s) => !s.isSubArea && s.plateId === p.id && typeof stationTemps[s.id] === 'number');
        const direct = directOfficial.length > 0
          ? directOfficial
          : HKO_STATIONS.filter((s) => s.plateId === p.id && typeof stationTemps[s.id] === 'number');
        if (direct.length > 0) {
          const avg = direct.reduce((acc, s) => acc + stationTemps[s.id], 0) / direct.length;
          plateTemps[p.id] = Math.round(avg * 10) / 10;
        } else if (active.length > 0) {
          let num = 0;
          let den = 0;
          for (const a of active) {
            const d = Math.max(0.5, distanceKm(p.center[0], p.center[1], a.lon, a.lat));
            const w = 1 / (d * d);
            num += a.val * w;
            den += w;
          }
          plateTemps[p.id] = Math.round((num / den) * 10) / 10;
        } else {
          plateTemps[p.id] = 23;
        }
      }
    }

    const allVals = Object.values(stationTemps);
    const minTemp = allVals.length ? Math.min(...allVals) : 20;
    const maxTemp = allVals.length ? Math.max(...allVals) : 26;

    return { stationTemps, plateTemps, minTemp, maxTemp };
  }

  async function fetchJsonWithTimeout(url, timeoutMs = 6500) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      clearTimeout(timer);
      throw err;
    }
  }

  function createFallbackData(plates) {
    const now = new Date();
    const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    const rawTemps = {
      '香港天文台': 24, '香港公園': 23, '黃竹坑': 24, '沙田': 23, '將軍澳': 22,
      '西貢': 22, '大埔': 23, '打鼓嶺': 21, '元朗公園': 24, '屯門': 25,
      '赤鱲角': 25, '長洲': 22, '荃灣城門谷': 24, '青衣': 24, '觀塘': 23,
      '深水埗': 25, '筲箕灣': 22, '赤柱': 23, '流浮山': 24, '大美督': 22,
      '跑馬地': 24, '京士柏': 24, '九龍城': 24, '啟德跑道公園': 23, '黃大仙': 24,
      '石崗': 22, '荃灣可觀': 21
    };
    const enriched = enrichTemperatures(rawTemps, plates);
    const forecast = [];
    for (let i = 0; i < 9; i++) {
      const d = new Date(now.getTime() + i * 86400000);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      forecast.push({
        forecastDate: `${y}${m}${day}`,
        week: weekdays[d.getDay()],
        forecastWeather: i % 3 === 1 ? '大致多雲，有一兩陣微雨。' : '部分時間有陽光，日間乾燥。',
        forecastMaxtemp: { value: 24 + (i % 3), unit: 'C' },
        forecastMintemp: { value: 19 + (i % 2), unit: 'C' },
        ForecastIcon: i % 3 === 1 ? 62 : 51,
        PSR: i % 3 === 1 ? '中低' : '低'
      });
    }
    return {
      isLive: false,
      updateTime: now.toISOString(),
      iconCode: 51,
      humidity: 72,
      uvIndex: { value: 4, desc: '中' },
      ...enriched,
      rainfallByDistrict: {},
      warnings: [],
      generalSituation: '東北季候風正影響廣東沿岸，本港天色大致良好。（離線後備數據）',
      nineDayForecast: forecast
    };
  }

  async function fetchAllHKOData(plates) {
    const [rhrRes, fndRes, warnRes] = await Promise.allSettled([
      fetchJsonWithTimeout(HKO_ENDPOINTS.rhrread),
      fetchJsonWithTimeout(HKO_ENDPOINTS.fnd),
      fetchJsonWithTimeout(HKO_ENDPOINTS.warnsum)
    ]);

    if (rhrRes.status !== 'fulfilled') {
      return createFallbackData(plates);
    }

    const rhr = rhrRes.value || {};
    const fnd = fndRes.status === 'fulfilled' ? fndRes.value : null;
    const warnObj = warnRes.status === 'fulfilled' ? warnRes.value : null;

    const rawTemps = {};
    if (rhr.temperature && Array.isArray(rhr.temperature.data)) {
      for (const item of rhr.temperature.data) {
        if (item && item.place != null && typeof item.value === 'number') {
          rawTemps[item.place] = item.value;
        }
      }
    }

    const enriched = enrichTemperatures(rawTemps, plates);

    const rainfallByDistrict = {};
    if (rhr.rainfall && Array.isArray(rhr.rainfall.data)) {
      for (const item of rhr.rainfall.data) {
        if (item && item.place) {
          rainfallByDistrict[item.place] = {
            max: typeof item.max === 'number' ? item.max : 0,
            min: typeof item.min === 'number' ? item.min : 0,
            unit: item.unit || 'mm'
          };
        }
      }
    }

    let humidity = null;
    if (rhr.humidity && Array.isArray(rhr.humidity.data) && rhr.humidity.data.length > 0) {
      humidity = rhr.humidity.data[0].value;
    }

    let uvIndex = null;
    if (rhr.uvindex && Array.isArray(rhr.uvindex.data) && rhr.uvindex.data.length > 0) {
      uvIndex = {
        value: rhr.uvindex.data[0].value,
        desc: rhr.uvindex.data[0].desc || ''
      };
    }

    const iconCode = Array.isArray(rhr.icon) && rhr.icon.length > 0 ? rhr.icon[0] : 51;

    const warnings = [];
    if (warnObj && typeof warnObj === 'object') {
      for (const key of Object.keys(warnObj)) {
        const w = warnObj[key];
        if (w && w.name) {
          warnings.push({
            key,
            name: w.name,
            type: w.type || '',
            code: w.code || key,
            issueTime: w.issueTime || ''
          });
        }
      }
    }

    return {
      isLive: true,
      updateTime: rhr.updateTime || (rhr.temperature && rhr.temperature.recordTime) || new Date().toISOString(),
      iconCode,
      humidity,
      uvIndex,
      ...enriched,
      rainfallByDistrict,
      warnings,
      generalSituation: (fnd && fnd.generalSituation) || '',
      nineDayForecast: (fnd && Array.isArray(fnd.weatherForecast) ? fnd.weatherForecast : [])
    };
  }

  global.HKOService = {
    HKO_STATIONS,
    fetchAllHKOData,
    describeHKOIcon,
    thermalRampRgb,
    computeThermalFactor,
    findNearestStation,
    distanceKm
  };
})(window);
