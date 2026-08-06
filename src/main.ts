import './index.css';
import { Zone, FilterState, ZoneStats } from './types';
import { generateZoneDataset, SIDO_LIST, SIGUNGU_MAP, SIDO_COORDINATES } from './data/zoneData';
import { RISK_CRITERIA_LIST } from './riskCriteria';

declare const L: any;

// Global Application State
let allZones: Zone[] = [];
let filteredZones: Zone[] = [];
let map: any = null;
let clusterGroup: any = null;
let markerMap: Map<number, any> = new Map();
let myLocationMarker: any = null;
let myLocationCircle: any = null;

// Initial Filter State
const filterState: FilterState = {
  facilityTypes: ['초등학교', '유치원', '어린이집', '특수학교', '기타'],
  cctvStatus: 'ALL',
  blindspotOnly: false,
  sido: '전체 지역',
  sigungu: '전체 시/군/구',
  searchQuery: '',
  maxRoadWidth: null
};

// Icon class mapping by facility type
const FACILITY_ICON_MAP: Record<string, string> = {
  '초등학교': 'fa-school',
  '유치원': 'fa-icons',
  '어린이집': 'fa-baby',
  '특수학교': 'fa-wheelchair',
  '기타': 'fa-building'
};

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  initDataset();
  initMap();
  initDropdowns();
  initEventListeners();
  renderCriteriaModalContent();
  applyFiltersAndRender();
});

function initDataset() {
  allZones = generateZoneDataset();
  filteredZones = [...allZones];
}

function initMap() {
  const defaultCoords = SIDO_COORDINATES['전체 지역'];
  
  // Initialize Leaflet Map
  map = L.map('map', {
    zoomControl: false,
    attributionControl: false
  }).setView([defaultCoords.lat, defaultCoords.lng], defaultCoords.zoom);

  // Add CartoDB Voyager Tile Layer for clean, friendly, modern aesthetic
  L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
    maxZoom: 19,
    subdomains: 'abcd',
    attribution: '&copy; OpenStreetMap &copy; CARTO'
  }).addTo(map);

  // Add custom zoom control at bottom right
  L.control.zoom({ position: 'bottomright' }).addTo(map);

  // Initialize Marker Cluster Group
  clusterGroup = L.markerClusterGroup({
    chunkedLoading: true,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true,
    disableClusteringAtZoom: 16,
    maxClusterRadius: 40
  });

  map.addLayer(clusterGroup);
}

function initDropdowns() {
  const sidoSelect = document.getElementById('sido-select') as HTMLSelectElement;
  if (!sidoSelect) return;

  sidoSelect.innerHTML = SIDO_LIST.map(sido => `<option value="${sido}">${sido}</option>`).join('');
}

function initEventListeners() {
  // Mobile Sidebar Toggle
  const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
  const sidebar = document.getElementById('app-sidebar');
  if (sidebarToggleBtn && sidebar) {
    sidebarToggleBtn.addEventListener('click', () => {
      sidebar.classList.toggle('-translate-x-full');
    });
  }

  // Sido Select Change
  const sidoSelect = document.getElementById('sido-select') as HTMLSelectElement;
  const sigunguSelect = document.getElementById('sigungu-select') as HTMLSelectElement;

  if (sidoSelect && sigunguSelect) {
    sidoSelect.addEventListener('change', (e) => {
      const selectedSido = (e.target as HTMLSelectElement).value;
      filterState.sido = selectedSido;
      filterState.sigungu = '전체 시/군/구';

      if (selectedSido === '전체 지역') {
        sigunguSelect.innerHTML = '<option value="전체 시/군/구">전체 시/군/구</option>';
        sigunguSelect.disabled = true;
      } else {
        const sigungus = SIGUNGU_MAP[selectedSido] || ['전체 시/군/구'];
        sigunguSelect.innerHTML = sigungus.map(sg => `<option value="${sg}">${sg}</option>`).join('');
        sigunguSelect.disabled = false;
      }

      // Move map to region center
      if (SIDO_COORDINATES[selectedSido]) {
        const target = SIDO_COORDINATES[selectedSido];
        map.flyTo([target.lat, target.lng], target.zoom, { duration: 1.2 });
      }

      applyFiltersAndRender();
    });

    sigunguSelect.addEventListener('change', (e) => {
      filterState.sigungu = (e.target as HTMLSelectElement).value;
      applyFiltersAndRender();
    });
  }

  // Facility Type Buttons
  const facilityBtns = document.querySelectorAll('.facility-type-btn');
  facilityBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const type = btn.getAttribute('data-type');
      if (!type) return;

      if (filterState.facilityTypes.includes(type)) {
        filterState.facilityTypes = filterState.facilityTypes.filter(t => t !== type);
        btn.classList.remove('active', 'border-rose-200', 'bg-rose-50', 'text-rose-700', 'shadow-xs');
        btn.classList.add('border-slate-200', 'bg-white', 'text-slate-500');
      } else {
        filterState.facilityTypes.push(type);
        btn.classList.add('active', 'border-rose-200', 'bg-rose-50', 'text-rose-700', 'shadow-xs');
        btn.classList.remove('border-slate-200', 'bg-white', 'text-slate-500');
      }

      applyFiltersAndRender();
    });
  });

  // CCTV Status Buttons
  const cctvBtns = document.querySelectorAll('.cctv-status-btn');
  cctvBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const status = btn.getAttribute('data-status') as 'ALL' | 'Y' | 'N';
      if (!status) return;

      filterState.cctvStatus = status;

      cctvBtns.forEach(b => {
        b.classList.remove('bg-white', 'text-slate-900', 'shadow-xs');
        b.classList.add('text-slate-600');
      });
      btn.classList.add('bg-white', 'text-slate-900', 'shadow-xs');
      btn.classList.remove('text-slate-600');

      applyFiltersAndRender();
    });
  });

  // Danger Blindspot Toggle
  const blindspotToggle = document.getElementById('blindspot-toggle') as HTMLInputElement;
  if (blindspotToggle) {
    blindspotToggle.addEventListener('change', (e) => {
      filterState.blindspotOnly = (e.target as HTMLInputElement).checked;
      applyFiltersAndRender();
    });
  }

  // Narrow Road Checkbox
  const narrowRoadCheckbox = document.getElementById('narrow-road-checkbox') as HTMLInputElement;
  if (narrowRoadCheckbox) {
    narrowRoadCheckbox.addEventListener('change', (e) => {
      filterState.maxRoadWidth = (e.target as HTMLInputElement).checked ? 6 : null;
      applyFiltersAndRender();
    });
  }

  // Reset Filters Button
  const resetFiltersBtn = document.getElementById('reset-filters-btn');
  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener('click', () => {
      filterState.facilityTypes = ['초등학교', '유치원', '어린이집', '특수학교', '기타'];
      filterState.cctvStatus = 'ALL';
      filterState.blindspotOnly = false;
      filterState.sido = '전체 지역';
      filterState.sigungu = '전체 시/군/구';
      filterState.searchQuery = '';
      filterState.maxRoadWidth = null;

      // Reset UI elements
      if (sidoSelect) sidoSelect.value = '전체 지역';
      if (sigunguSelect) {
        sigunguSelect.innerHTML = '<option value="전체 시/군/구">전체 시/군/구</option>';
        sigunguSelect.disabled = true;
      }
      if (blindspotToggle) blindspotToggle.checked = false;
      if (narrowRoadCheckbox) narrowRoadCheckbox.checked = false;

      const searchInput = document.getElementById('search-input') as HTMLInputElement;
      if (searchInput) searchInput.value = '';

      facilityBtns.forEach(btn => {
        btn.classList.add('active', 'border-rose-200', 'bg-rose-50', 'text-rose-700', 'shadow-xs');
        btn.classList.remove('border-slate-200', 'bg-white', 'text-slate-500');
      });

      cctvBtns.forEach(b => {
        const st = b.getAttribute('data-status');
        if (st === 'ALL') {
          b.classList.add('bg-white', 'text-slate-900', 'shadow-xs');
          b.classList.remove('text-slate-600');
        } else {
          b.classList.remove('bg-white', 'text-slate-900', 'shadow-xs');
          b.classList.add('text-slate-600');
        }
      });

      const defaultCoords = SIDO_COORDINATES['전체 지역'];
      map.flyTo([defaultCoords.lat, defaultCoords.lng], defaultCoords.zoom);

      applyFiltersAndRender();
    });
  }

  // Search Input & Autocomplete
  const searchInput = document.getElementById('search-input') as HTMLInputElement;
  const searchClearBtn = document.getElementById('search-clear-btn');
  const autocompleteDropdown = document.getElementById('autocomplete-dropdown');

  if (searchInput && autocompleteDropdown && searchClearBtn) {
    searchInput.addEventListener('input', (e) => {
      const query = (e.target as HTMLInputElement).value.trim();
      filterState.searchQuery = query;

      if (query.length > 0) {
        searchClearBtn.classList.remove('hidden');
        renderAutocomplete(query);
      } else {
        searchClearBtn.classList.add('hidden');
        autocompleteDropdown.classList.add('hidden');
      }

      applyFiltersAndRender();
    });

    searchClearBtn.addEventListener('click', () => {
      searchInput.value = '';
      filterState.searchQuery = '';
      searchClearBtn.classList.add('hidden');
      autocompleteDropdown.classList.add('hidden');
      applyFiltersAndRender();
    });

    // Close autocomplete on click outside
    document.addEventListener('click', (e) => {
      if (!searchInput.contains(e.target as Node) && !autocompleteDropdown.contains(e.target as Node)) {
        autocompleteDropdown.classList.add('hidden');
      }
    });
  }

  // Geolocation Button
  const geoLocationBtn = document.getElementById('geo-location-btn');
  if (geoLocationBtn) {
    geoLocationBtn.addEventListener('click', () => {
      if (!navigator.geolocation) {
        alert('이 브라우저는 위치 정보를 지원하지 않습니다.');
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;

          if (myLocationMarker) map.removeLayer(myLocationMarker);
          if (myLocationCircle) map.removeLayer(myLocationCircle);

          myLocationMarker = L.marker([lat, lng], {
            icon: L.divIcon({
              className: 'my-location-pin',
              html: `<div class="w-6 h-6 rounded-full bg-blue-600 border-2 border-white shadow-lg animate-ping"></div><div class="w-6 h-6 rounded-full bg-blue-600 border-2 border-white shadow-lg absolute top-0 left-0"></div>`,
              iconSize: [24, 24],
              iconAnchor: [12, 12]
            })
          }).addTo(map);

          myLocationCircle = L.circle([lat, lng], {
            radius: pos.coords.accuracy || 200,
            color: '#2563eb',
            fillColor: '#3b82f6',
            fillOpacity: 0.15
          }).addTo(map);

          map.flyTo([lat, lng], 15);
        },
        (err) => {
          alert('위치 정보를 가져올 수 없습니다: ' + err.message);
        }
      );
    });
  }

  // Reset Map View Button
  const resetViewBtn = document.getElementById('reset-view-btn');
  if (resetViewBtn) {
    resetViewBtn.addEventListener('click', () => {
      const target = SIDO_COORDINATES['전체 지역'];
      map.flyTo([target.lat, target.lng], target.zoom);
    });
  }

  // Toggle Legend
  const toggleLegendBtn = document.getElementById('toggle-legend-btn');
  const legendPanel = document.getElementById('legend-panel');
  const closeLegendBtn = document.getElementById('close-legend-btn');

  if (toggleLegendBtn && legendPanel) {
    toggleLegendBtn.addEventListener('click', () => {
      legendPanel.classList.toggle('hidden');
    });
  }
  if (closeLegendBtn && legendPanel) {
    closeLegendBtn.addEventListener('click', () => {
      legendPanel.classList.add('hidden');
    });
  }

  // Modal Triggers
  const openCriteriaModalBtn = document.getElementById('open-criteria-modal-btn');
  const closeCriteriaModalBtn = document.getElementById('close-criteria-modal-btn');
  const criteriaModal = document.getElementById('criteria-modal');
  const applyBlindspotModalBtn = document.getElementById('apply-blindspot-filter-modal-btn');

  if (openCriteriaModalBtn && criteriaModal && closeCriteriaModalBtn) {
    openCriteriaModalBtn.addEventListener('click', () => {
      criteriaModal.classList.remove('hidden');
    });
    closeCriteriaModalBtn.addEventListener('click', () => {
      criteriaModal.classList.add('hidden');
    });
  }

  if (applyBlindspotModalBtn && criteriaModal) {
    applyBlindspotModalBtn.addEventListener('click', () => {
      criteriaModal.classList.add('hidden');
      filterState.blindspotOnly = true;
      const blindspotToggle = document.getElementById('blindspot-toggle') as HTMLInputElement;
      if (blindspotToggle) blindspotToggle.checked = true;
      applyFiltersAndRender();
    });
  }

  // Analytics Modal Triggers
  const openAnalyticsModalBtn = document.getElementById('open-analytics-modal-btn');
  const closeAnalyticsModalBtn = document.getElementById('close-analytics-modal-btn');
  const analyticsModal = document.getElementById('analytics-modal');

  if (openAnalyticsModalBtn && analyticsModal && closeAnalyticsModalBtn) {
    openAnalyticsModalBtn.addEventListener('click', () => {
      renderAnalyticsTable();
      analyticsModal.classList.remove('hidden');
    });
    closeAnalyticsModalBtn.addEventListener('click', () => {
      analyticsModal.classList.add('hidden');
    });
  }
}

function renderAutocomplete(query: string) {
  const dropdown = document.getElementById('autocomplete-dropdown');
  if (!dropdown) return;

  const q = query.toLowerCase();
  const matches = allZones.filter(z => 
    z.facilityName.toLowerCase().includes(q) || 
    z.addressRoad.toLowerCase().includes(q) ||
    z.addressJibun.toLowerCase().includes(q)
  ).slice(0, 8);

  if (matches.length === 0) {
    dropdown.innerHTML = '<div class="px-4 py-3 text-xs text-slate-400 text-center">검색 결과가 없습니다.</div>';
  } else {
    dropdown.innerHTML = matches.map(z => `
      <div data-zone-id="${z.id}" class="autocomplete-item px-4 py-3 hover:bg-slate-50 cursor-pointer flex items-center justify-between transition-colors">
        <div class="truncate pr-2">
          <div class="text-xs font-bold text-slate-900 truncate">${highlightMatch(z.facilityName, query)}</div>
          <div class="text-[11px] text-slate-500 truncate">${z.addressRoad}</div>
        </div>
        <span class="text-[10px] px-2 py-0.5 rounded-full font-bold ${z.isBlindspot ? 'bg-rose-100 text-rose-700 border border-rose-300' : z.isSafe ? 'bg-blue-100 text-blue-700 border border-blue-200' : 'bg-amber-100 text-amber-700 border border-amber-200'}">${z.facilityType}</span>
      </div>
    `).join('');

    const items = dropdown.querySelectorAll('.autocomplete-item');
    items.forEach(item => {
      item.addEventListener('click', () => {
        const id = parseInt(item.getAttribute('data-zone-id') || '0', 10);
        const targetZone = allZones.find(z => z.id === id);
        if (targetZone) {
          dropdown.classList.add('hidden');
          flyToZoneAndOpenPopup(targetZone);
        }
      });
    });
  }

  dropdown.classList.remove('hidden');
}

function highlightMatch(text: string, query: string): string {
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return text;
  return `${text.substring(0, idx)}<span class="text-rose-600 font-bold bg-rose-50 px-0.5 rounded">${text.substring(idx, idx + query.length)}</span>${text.substring(idx + query.length)}`;
}

function applyFiltersAndRender() {
  filteredZones = allZones.filter(zone => {
    // Facility Type Filter
    if (!filterState.facilityTypes.includes(zone.facilityType)) return false;

    // CCTV Status Filter
    if (filterState.cctvStatus === 'Y' && !zone.isSafe) return false;
    if (filterState.cctvStatus === 'N' && zone.isSafe) return false;

    // Blindspot Only Filter
    if (filterState.blindspotOnly && !zone.isBlindspot) return false;

    // Sido Filter
    if (filterState.sido !== '전체 지역' && zone.sido !== filterState.sido) return false;

    // Sigungu Filter
    if (filterState.sigungu !== '전체 시/군/구' && zone.sigungu !== filterState.sigungu) return false;

    // Search Query Filter
    if (filterState.searchQuery) {
      const q = filterState.searchQuery.toLowerCase();
      const matchName = zone.facilityName.toLowerCase().includes(q);
      const matchRoad = zone.addressRoad.toLowerCase().includes(q);
      const matchJibun = zone.addressJibun.toLowerCase().includes(q);
      if (!matchName && !matchRoad && !matchJibun) return false;
    }

    // Road width filter
    if (filterState.maxRoadWidth !== null) {
      if (zone.roadWidth.includes('정보 없음')) return false;
      const widthMatch = zone.roadWidth.match(/(\d+(\.\d+)?)/);
      if (widthMatch) {
        const val = parseFloat(widthMatch[1]);
        if (val > filterState.maxRoadWidth) return false;
      }
    }

    return true;
  });

  updateStats();
  renderMapMarkers();
  renderZoneCardList();
}

function updateStats() {
  const stats: ZoneStats = {
    total: filteredZones.length,
    safeCount: filteredZones.filter(z => z.isSafe).length,
    cautionCount: filteredZones.filter(z => !z.isSafe).length,
    blindspotCount: filteredZones.filter(z => z.isBlindspot).length,
    averageRiskScore: filteredZones.length > 0 
      ? Math.round(filteredZones.reduce((acc, z) => acc + z.riskScore, 0) / filteredZones.length) 
      : 0
  };

  const statTotal = document.getElementById('stat-total-count');
  const statSafe = document.getElementById('stat-safe-count');
  const statCaution = document.getElementById('stat-caution-count');
  const statBlindspot = document.getElementById('stat-blindspot-count');
  const zoneListCount = document.getElementById('zone-list-count');

  if (statTotal) statTotal.textContent = stats.total.toLocaleString();
  if (statSafe) statSafe.textContent = stats.safeCount.toLocaleString();
  if (statCaution) statCaution.textContent = stats.cautionCount.toLocaleString();
  if (statBlindspot) statBlindspot.textContent = stats.blindspotCount.toLocaleString();
  if (zoneListCount) zoneListCount.textContent = `${stats.total.toLocaleString()}개 보호구역`;
}

function renderMapMarkers() {
  if (!clusterGroup) return;

  clusterGroup.clearLayers();
  markerMap.clear();

  filteredZones.forEach(zone => {
    let pinClass = 'pin-safe';
    if (zone.isBlindspot) pinClass = 'pin-blindspot';
    else if (!zone.isSafe) pinClass = 'pin-caution';

    const iconClass = FACILITY_ICON_MAP[zone.facilityType] || 'fa-building';

    const customIcon = L.divIcon({
      className: 'custom-marker',
      html: `
        <div class="custom-pin ${pinClass} w-9 h-9">
          <i class="fa-solid ${iconClass}"></i>
        </div>
      `,
      iconSize: [36, 36],
      iconAnchor: [18, 18],
      popupAnchor: [0, -18]
    });

    const marker = L.marker([zone.lat, zone.lng], { icon: customIcon });

    // Popup Card HTML - Clean Modern Light Theme
    const popupContent = `
      <div class="bg-white text-slate-800 rounded-2xl overflow-hidden shadow-lg border border-slate-100">
        <!-- Header -->
        <div class="p-3.5 ${zone.isBlindspot ? 'bg-gradient-to-r from-rose-500/10 to-amber-500/10 border-b border-rose-200' : 'bg-slate-50 border-b border-slate-100'} flex items-start justify-between">
          <div>
            <div class="flex items-center space-x-1.5 mb-1">
              <span class="text-[10px] px-2 py-0.5 rounded-full font-bold ${zone.isBlindspot ? 'bg-rose-600 text-white shadow-xs' : zone.isSafe ? 'bg-blue-100 text-blue-700 border border-blue-200' : 'bg-amber-100 text-amber-700 border border-amber-200'}">
                ${zone.facilityType}
              </span>
              <span class="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-200/70 text-slate-700">
                위험도 지수: ${zone.riskScore}
              </span>
            </div>
            <h3 class="font-bold text-sm text-slate-900 leading-snug">${zone.facilityName}</h3>
          </div>
        </div>

        <!-- Details Grid -->
        <div class="p-3.5 space-y-2.5 text-xs">
          <!-- Address -->
          <div class="flex items-start space-x-2">
            <i class="fa-solid fa-location-dot text-rose-500 mt-0.5 shrink-0"></i>
            <span class="text-slate-600 leading-snug">${zone.addressRoad}</span>
          </div>

          <!-- CCTV Status -->
          <div class="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <span class="text-slate-500 text-[11px] font-semibold">CCTV 설치 상태</span>
            <span class="font-bold text-xs ${zone.cctvYn === 'Y' ? 'text-blue-600' : 'text-rose-600'}">
              ${zone.cctvYn === 'Y' ? `설치 완료 (${zone.cctvCount}대)` : '미설치 (0대)'}
            </span>
          </div>

          <!-- Environment Info -->
          <div class="grid grid-cols-2 gap-2 text-[11px]">
            <div class="bg-slate-50 p-2 rounded-xl border border-slate-100">
              <span class="text-slate-400 block text-[10px] font-medium">도로 폭</span>
              <span class="text-slate-700 font-bold">${zone.roadWidth}</span>
            </div>
            <div class="bg-slate-50 p-2 rounded-xl border border-slate-100">
              <span class="text-slate-400 block text-[10px] font-medium">관할 경찰서</span>
              <span class="text-slate-700 font-bold">${zone.police}</span>
            </div>
          </div>
        </div>

        <!-- External Maps Footer -->
        <div class="px-3.5 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
          <span class="text-slate-400 text-[10px] font-semibold">지도 바로가기</span>
          <div class="flex items-center space-x-1.5">
            <a href="https://map.kakao.com/link/map/${encodeURIComponent(zone.facilityName)},${zone.lat},${zone.lng}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 bg-yellow-400 hover:bg-yellow-500 text-slate-900 text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1">
              카카오맵
            </a>
            <a href="https://map.naver.com/v5/search/${encodeURIComponent(zone.facilityName)}" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-white text-[10px] font-bold rounded-lg transition-colors flex items-center gap-1">
              네이버지도
            </a>
          </div>
        </div>
      </div>
    `;

    marker.bindPopup(popupContent, { maxWidth: 310 });
    clusterGroup.addLayer(marker);
    markerMap.set(zone.id, marker);
  });
}

function renderZoneCardList() {
  const container = document.getElementById('zone-card-list');
  if (!container) return;

  if (filteredZones.length === 0) {
    container.innerHTML = `
      <div class="p-8 text-center text-slate-400 space-y-2">
        <i class="fa-solid fa-folder-open text-3xl text-slate-300"></i>
        <div class="text-xs font-bold text-slate-600">조건에 일치하는 결과가 없습니다.</div>
        <div class="text-[11px] text-slate-400">검색어 변경 또는 필터를 초기화해 보세요.</div>
      </div>
    `;
    return;
  }

  // Display top 80 items for crisp performance
  const displayItems = filteredZones.slice(0, 80);

  container.innerHTML = displayItems.map(zone => {
    let badgeColor = 'bg-blue-50 text-blue-700 border-blue-200';
    let statusText = 'CCTV 안심';
    if (zone.isBlindspot) {
      badgeColor = 'bg-rose-50 text-rose-700 border-rose-300 font-bold';
      statusText = '집중 사각지대';
    } else if (!zone.isSafe) {
      badgeColor = 'bg-amber-50 text-amber-700 border-amber-200';
      statusText = 'CCTV 미설치';
    }

    const iconClass = FACILITY_ICON_MAP[zone.facilityType] || 'fa-building';

    return `
      <div data-zone-id="${zone.id}" class="zone-list-card bg-white hover:bg-slate-50 border border-slate-200 hover:border-rose-400 p-3.5 rounded-2xl cursor-pointer transition-all space-y-2 shadow-xs hover:shadow-md group">
        <div class="flex items-start justify-between">
          <div class="flex items-center space-x-2.5">
            <div class="w-8 h-8 rounded-xl ${zone.isBlindspot ? 'bg-rose-100 text-rose-600 font-bold' : zone.isSafe ? 'bg-blue-100 text-blue-600' : 'bg-amber-100 text-amber-600'} flex items-center justify-center text-xs shrink-0">
              <i class="fa-solid ${iconClass}"></i>
            </div>
            <div class="truncate">
              <div class="text-xs font-bold text-slate-900 group-hover:text-rose-600 transition-colors truncate">${zone.facilityName}</div>
              <div class="text-[11px] text-slate-400">${zone.sido} ${zone.sigungu}</div>
            </div>
          </div>
        </div>

        <div class="text-[11px] text-slate-600 truncate flex items-center gap-1">
          <i class="fa-solid fa-location-dot text-slate-400 text-[10px]"></i>
          <span class="truncate">${zone.addressRoad}</span>
        </div>

        <div class="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
          <span class="text-[10px]">CCTV: <strong class="${zone.cctvYn === 'Y' ? 'text-blue-600' : 'text-rose-600'}">${zone.cctvCount}대</strong></span>
          <span class="px-2 py-0.5 border text-[10px] rounded-full ${badgeColor}">${statusText}</span>
        </div>
      </div>
    `;
  }).join('');

  if (filteredZones.length > 80) {
    container.innerHTML += `
      <div class="p-2.5 text-center text-[11px] text-slate-500 bg-slate-100/70 rounded-xl border border-slate-200/80 font-medium">
        상위 80개 표시 중 (전체 ${filteredZones.length.toLocaleString()}개)
      </div>
    `;
  }

  // Attach card click event listeners
  const cards = container.querySelectorAll('.zone-list-card');
  cards.forEach(card => {
    card.addEventListener('click', () => {
      const id = parseInt(card.getAttribute('data-zone-id') || '0', 10);
      const zone = allZones.find(z => z.id === id);
      if (zone) {
        flyToZoneAndOpenPopup(zone);
      }
    });
  });
}

function flyToZoneAndOpenPopup(zone: Zone) {
  if (!map) return;

  map.flyTo([zone.lat, zone.lng], 17, { duration: 1.2 });

  setTimeout(() => {
    const marker = markerMap.get(zone.id);
    if (marker && clusterGroup) {
      clusterGroup.zoomToShowLayer(marker, () => {
        marker.openPopup();
      });
    }
  }, 600);
}

function renderCriteriaModalContent() {
  const container = document.getElementById('criteria-cards-list');
  if (!container) return;

  container.innerHTML = RISK_CRITERIA_LIST.map(item => `
    <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-2.5">
      <div class="flex items-center justify-between">
        <div class="flex items-center space-x-2">
          <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 border border-rose-200">${item.level}</span>
          <h3 class="text-sm font-bold text-slate-900">${item.title}</h3>
        </div>
      </div>
      <p class="text-xs text-slate-600 leading-relaxed">${item.description}</p>
      
      <div class="bg-white p-3 rounded-xl text-[11px] space-y-1 border border-slate-100">
        <div class="text-rose-600 font-bold mb-1"><i class="fa-solid fa-angle-right mr-1"></i>평가 세부 기준:</div>
        <ul class="list-disc list-inside text-slate-600 space-y-0.5 pl-1">
          ${item.conditions.map(c => `<li>${c}</li>`).join('')}
        </ul>
      </div>

      <div class="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] pt-1 gap-1 text-slate-500">
        <span>대상 시설: <strong>${item.targetFacilities}</strong></span>
        <span class="text-rose-600 font-medium">권장 대책: ${item.recommendation}</span>
      </div>
    </div>
  `).join('');
}

function renderAnalyticsTable() {
  const tbody = document.getElementById('analytics-table-body');
  if (!tbody) return;

  // Aggregate by Sido
  const sidoStats: Record<string, { total: number; safe: number; caution: number; blindspot: number }> = {};

  SIDO_LIST.filter(s => s !== '전체 지역').forEach(sido => {
    sidoStats[sido] = { total: 0, safe: 0, caution: 0, blindspot: 0 };
  });

  allZones.forEach(z => {
    if (sidoStats[z.sido]) {
      sidoStats[z.sido].total++;
      if (z.isSafe) sidoStats[z.sido].safe++;
      else sidoStats[z.sido].caution++;
      if (z.isBlindspot) sidoStats[z.sido].blindspot++;
    }
  });

  tbody.innerHTML = Object.entries(sidoStats).map(([sido, stat]) => {
    const safeRate = stat.total > 0 ? ((stat.safe / stat.total) * 100).toFixed(1) : '0.0';
    return `
      <tr class="hover:bg-slate-50/80 transition-colors">
        <td class="py-3 px-4 font-bold text-slate-900">${sido}</td>
        <td class="py-3 px-4 text-center text-slate-600 font-medium">${stat.total.toLocaleString()}</td>
        <td class="py-3 px-4 text-center text-blue-600 font-bold">${stat.safe.toLocaleString()}</td>
        <td class="py-3 px-4 text-center text-amber-600 font-bold">${stat.caution.toLocaleString()}</td>
        <td class="py-3 px-4 text-center font-bold text-rose-600">${stat.blindspot.toLocaleString()}</td>
        <td class="py-3 px-4 text-center">
          <span class="px-2.5 py-1 rounded-full text-[11px] font-bold ${parseFloat(safeRate) >= 70 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-amber-50 text-amber-700 border border-amber-200'}">
            ${safeRate}%
          </span>
        </td>
      </tr>
    `;
  }).join('');
}
