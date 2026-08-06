export interface Zone {
  id: number;
  facilityType: string; // '초등학교' | '유치원' | '어린이집' | '특수학교' | '기타'
  facilityName: string;
  addressRoad: string;
  addressJibun: string;
  sido: string;
  sigungu: string;
  lat: number;
  lng: number;
  manager: string;
  police: string;
  cctvYn: 'Y' | 'N';
  cctvCount: number;
  isSafe: boolean; // cctvYn === 'Y' && cctvCount > 0
  isBlindspot: boolean; // cctvYn === 'N' && (facilityType === '어린이집' || facilityType === '유치원' || facilityType === '특수학교')
  roadWidth: string;
  riskLevel: 'SAFE' | 'CAUTION' | 'CRITICAL_BLINDSPOT';
  riskScore: number; // 0 (Safe) to 100 (High Risk)
}

export interface FilterState {
  facilityTypes: string[];
  cctvStatus: 'ALL' | 'Y' | 'N';
  blindspotOnly: boolean;
  sido: string;
  sigungu: string;
  searchQuery: string;
  maxRoadWidth: number | null; // e.g. 6m filter
}

export interface ZoneStats {
  total: number;
  safeCount: number;
  cautionCount: number;
  blindspotCount: number;
  averageRiskScore: number;
}

export interface RiskCriteriaDefinition {
  level: string;
  title: string;
  color: string;
  badgeClass: string;
  conditions: string[];
  description: string;
  targetFacilities: string;
  recommendation: string;
}
