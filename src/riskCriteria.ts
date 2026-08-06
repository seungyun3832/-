import { Zone, RiskCriteriaDefinition } from './types';

/**
 * 위험 지대(Risk Zone) 평가 및 판정 기준 정의 모듈
 * 
 * 1. 안전 구역 (Safe Zone): CCTV 설치(Y) AND 설치대수 >= 1
 * 2. 주의 구역 (Caution Zone): CCTV 미설치(N) OR 설치대수 === 0
 * 3. 위험 사각지대 (Critical Danger Blindspot): CCTV 미설치 + 영유아/취약 시설 (어린이집, 유치원, 특수학교)
 * 4. 도로환경 고위험군 (High-Risk Road Environment): 좁은 보차 혼용 도로 (도로폭 <= 6m) 또는 CCTV 미비 구역
 */

export const RISK_CRITERIA_LIST: RiskCriteriaDefinition[] = [
  {
    level: 'LEVEL 1',
    title: '안전 구역 (Safe Zone)',
    color: '#2563eb', // Blue
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
    conditions: [
      'CCTV 설치 여부: Y (설치됨)',
      'CCTV 설치 수량: 1대 이상'
    ],
    description: '어린이보호구역 내 방범 CCTV가 정상 작동하여 실시간 감시 및 사고 예방이 가능한 구역입니다.',
    targetFacilities: '초등학교, 유치원, 어린이집 전반',
    recommendation: '기존 시설의 주기적인 영상 점검 및 모니터링 유지'
  },
  {
    level: 'LEVEL 2',
    title: '주의 구역 (Caution Zone)',
    color: '#ef4444', // Red
    badgeClass: 'bg-red-100 text-red-800 border-red-300',
    conditions: [
      'CCTV 설치 여부: N (미설치) 또는 0대',
      '기타 초등학교 및 교육 시설'
    ],
    description: 'CCTV 미설치 또는 수량 부족으로 인해 범죄 및 교통사고 발생 시 증거 확보가 어려운 지역입니다.',
    targetFacilities: 'CCTV가 미설치된 초등학교 및 일반 시설 주변',
    recommendation: '신규 CCTV 우선 확충 검토 및 노면 표시 개선'
  },
  {
    level: 'LEVEL 3',
    title: '위험 사각지대 (Critical Danger Blindspot)',
    color: '#dc2626', // Deep Red + Pulse
    badgeClass: 'bg-red-900 text-white font-bold animate-pulse',
    conditions: [
      'CCTV 미설치 (0대)',
      '영유아 및 취약계층 시설 (어린이집, 유치원, 특수학교)'
    ],
    description: '인지/대처 능력이 미흡한 만 0~6세 영유아 및 장애 아동 통학로 주변이면서 CCTV 감시 체계가 부재한 최우선 관리 대상 구역입니다.',
    targetFacilities: 'CCTV 미설치 어린이집, 유치원, 특수학교',
    recommendation: '지자체 안심 예산 최우선 배정 및 불법 주정차 단속 강화'
  },
  {
    level: 'LEVEL 4',
    title: '도로 환경 복합 위험군 (High-Risk Road Environment)',
    color: '#991b1b', // Darkest Crimson
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    conditions: [
      '보호구역 도로폭 6m 이하 (보도 미구분 골목길)',
      'CCTV 미설치 또는 1대 이하 감시 구역'
    ],
    description: '보도와 차도가 구분되지 않는 좁은 이면도로에 위치하여 통학 아동과 차량 간 접촉사고 위험이 높은 복합 위험 구역입니다.',
    targetFacilities: '주택가 및 보차 혼용 좁은 이면도로 연접 시설',
    recommendation: '보속 제한 신호등, 바닥형 엠보싱 표지판, 옐로카펫 설치'
  }
];

/**
 * 구역의 위험 수준 (Risk Level) 및 위험도 점수 (Risk Score: 0~100)를 계산합니다.
 */
export function evaluateZoneRisk(zone: Partial<Zone>): {
  riskLevel: 'SAFE' | 'CAUTION' | 'CRITICAL_BLINDSPOT';
  riskScore: number;
  isSafe: boolean;
  isBlindspot: boolean;
} {
  const cctvCount = zone.cctvCount || 0;
  const isCctvY = zone.cctvYn === 'Y' && cctvCount > 0;
  const facilityType = zone.facilityType || '초등학교';

  // 영유아/취약 시설 여부
  const isVulnerableFacility = ['어린이집', '유치원', '특수학교'].includes(facilityType);

  let isSafe = false;
  let isBlindspot = false;
  let riskLevel: 'SAFE' | 'CAUTION' | 'CRITICAL_BLINDSPOT' = 'CAUTION';
  let riskScore = 50;

  if (isCctvY) {
    isSafe = true;
    riskLevel = 'SAFE';
    // CCTV 개수가 많을수록 위험 점수가 낮아짐 (안전함)
    riskScore = Math.max(10, 35 - cctvCount * 5);
  } else {
    isSafe = false;
    if (isVulnerableFacility) {
      isBlindspot = true;
      riskLevel = 'CRITICAL_BLINDSPOT';
      riskScore = 90; // 매우 높은 위험도
    } else {
      riskLevel = 'CAUTION';
      riskScore = 65;
    }
  }

  // 도로 폭 조건 가산점
  if (zone.roadWidth) {
    const widthMatch = zone.roadWidth.match(/(\d+(\.\d+)?)/);
    if (widthMatch) {
      const widthVal = parseFloat(widthMatch[1]);
      if (widthVal > 0 && widthVal <= 6) {
        riskScore += 10; // 좁은 도로 위험 가산
      }
    }
  }

  // Cap risk score between 0 and 100
  riskScore = Math.min(100, Math.max(0, riskScore));

  return { riskLevel, riskScore, isSafe, isBlindspot };
}
