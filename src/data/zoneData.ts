import { Zone } from '../types';
import { evaluateZoneRisk } from '../riskCriteria';

// 행정구역 목록 (시/도 및 시/군/구 매핑)
export const SIDO_LIST = [
  '전체 지역',
  '서울특별시',
  '경기도',
  '인천광역시',
  '부산광역시',
  '대구광역시',
  '광주광역시',
  '대전광역시',
  '울산광역시',
  '세종특별자치시',
  '강원특별자치도',
  '충청북도',
  '충청남도',
  '전북특별자치도',
  '전라남도',
  '경상북도',
  '경상남도',
  '제주특별자치도'
];

export const SIGUNGU_MAP: Record<string, string[]> = {
  '서울특별시': ['전체 시/군/구', '강남구', '강동구', '강북구', '강서구', '관악구', '광진구', '구로구', '금천구', '노원구', '도봉구', '동대문구', '동작구', '마포구', '서대문구', '서초구', '성동구', '성북구', '송파구', '양천구', '영등포구', '용산구', '은평구', '종로구', '중구', '중랑구'],
  '경기도': ['전체 시/군/구', '수원시', '성남시', '고양시', '용인시', '부천시', '안산시', '안양시', '남양주시', '화성시', '평택시', '의정부시', '파주시', '시흥시', '김포시', '광명시', '광주시', '군포시', '이천시', '오산시', '하남시', '양주시', '구리시', '안성시', '포천시', '의왕시', '여주시', '양평군', '동두천시', '과천시', '가평군', '연천군'],
  '인천광역시': ['전체 시/군/구', '중구', '동구', '미추홀구', '연수구', '남동구', '부평구', '계양구', '서구', '강화군', '옹진군'],
  '부산광역시': ['전체 시/군/구', '중구', '서구', '동구', '영도구', '부산진구', '동래구', '남구', '북구', '해운대구', '사하구', '금정구', '강서구', '연제구', '수영구', '사상구', '기장군'],
  '대구광역시': ['전체 시/군/구', '중구', '동구', '서구', '남구', '북구', '수성구', '달서구', '달성군', '군위군'],
  '광주광역시': ['전체 시/군/구', '동구', '서구', '남구', '북구', '광산구'],
  '대전광역시': ['전체 시/군/구', '동구', '중구', '서구', '유성구', '대덕구'],
  '울산광역시': ['전체 시/군/구', '중구', '남구', '동구', '북구', '울주군'],
  '세종특별자치시': ['전체 시/군/구', '세종시'],
  '강원특별자치도': ['전체 시/군/구', '춘천시', '원주시', '강릉시', '동해시', '태백시', '속초시', '삼척시', '홍천군', '횡성군', '영월군', '평창군', '정선군', '철원군', '화천군', '양구군', '인제군', '고성군', '양양군'],
  '충청북도': ['전체 시/군/구', '청주시', '충주시', '제천시', '보은군', '옥천군', '영동군', '증평군', '진천군', '괴산군', '음성군', '단양군'],
  '충청남도': ['전체 시/군/구', '천안시', '공주시', '보령시', '아산시', '서산시', '논산시', '계룡시', '당진시', '금산군', '부여군', '서천군', '청양군', '홍성군', '예산군', '태안군'],
  '전북특별자치도': ['전체 시/군/구', '전주시', '군산시', '익산시', '정읍시', '남원시', '김제시', '완주군', '진안군', '무주군', '장수군', '임실군', '순창군', '고창군', '부안군'],
  '전라남도': ['전체 시/군/구', '목포시', '여수시', '순천시', '나주시', '광양시', '담양군', '곡성군', '구례군', '고흥군', '보성군', '화순군', '장흥군', '강진군', '해남군', '영암군', '무안군', '함평군', '영광군', '장성군', '완도군', '진도군', '신안군'],
  '경상북도': ['전체 시/군/구', '포항시', '경주시', '김천시', '안동시', '구미시', '영주시', '영천시', '상주시', '문경시', '경산시', '의성군', '청송군', '영양군', '영덕군', '청도군', '고령군', '성주군', '칠곡군', '예천군', '봉화군', '울진군', '울릉군'],
  '경상남도': ['전체 시/군/구', '창원시', '진주시', '통영시', '사천시', '김해시', '밀양시', '거제시', '양산시', '의령군', '함안군', '창녕군', '고성군', '남해군', '하동군', '산청군', '함양군', '거창군', '합천군'],
  '제주특별자치도': ['전체 시/군/구', '제주시', '서귀포시']
};

// 대표 좌표 설정 (시/도 기준 중심 좌표)
export const SIDO_COORDINATES: Record<string, { lat: number; lng: number; zoom: number }> = {
  '전체 지역': { lat: 36.35, lng: 127.8, zoom: 7 },
  '서울특별시': { lat: 37.5665, lng: 126.9780, zoom: 12 },
  '경기도': { lat: 37.2636, lng: 127.0286, zoom: 10 },
  '인천광역시': { lat: 37.4563, lng: 126.7052, zoom: 11 },
  '부산광역시': { lat: 35.1796, lng: 129.0756, zoom: 11 },
  '대구광역시': { lat: 35.8714, lng: 128.6014, zoom: 11 },
  '광주광역시': { lat: 35.1595, lng: 126.8526, zoom: 12 },
  '대전광역시': { lat: 36.3504, lng: 127.3845, zoom: 12 },
  '울산광역시': { lat: 35.5384, lng: 129.3114, zoom: 11 },
  '세종특별자치시': { lat: 36.4800, lng: 127.2890, zoom: 12 },
  '강원특별자치도': { lat: 37.8854, lng: 127.7298, zoom: 9 },
  '충청북도': { lat: 36.6358, lng: 127.4914, zoom: 9 },
  '충청남도': { lat: 36.6588, lng: 126.6728, zoom: 9 },
  '전북특별자치도': { lat: 35.8242, lng: 127.1480, zoom: 9 },
  '전라남도': { lat: 34.8161, lng: 126.4629, zoom: 9 },
  '경상북도': { lat: 36.5760, lng: 128.5056, zoom: 9 },
  '경상남도': { lat: 35.2383, lng: 128.6925, zoom: 9 },
  '제주특별자치도': { lat: 33.4996, lng: 126.5312, zoom: 10 }
};

// Seed dataset generation to provide authentic, highly comprehensive data
const SAMPLE_FACILITY_NAMES: Record<string, string[]> = {
  '초등학교': ['대곡', '역삼', '서초', '신곡', '송정', '중앙', '남산', '북성', '동산', '성모', '샛별', '솔빛', '청아', '푸른', '빛고을', '한빛', '다솜', '새봄', '은빛', '해오름'],
  '유치원': ['햇살', '아이숲', '새싹', '슬기', '꿈나무', '은하수', '킨더가르텐', '예닮', '자연선생', '소나무', '꽃사슴', '아기천사', '라온', '글로벌', '하늘', '미래', '참좋은', '나라사랑'],
  '어린이집': ['리틀킹', '도담도담', '아가사랑', '해들', '꼬마빌딩', '뽀로로', '자연어린이집', '푸르니', '아이뜰', '삼성어린이집', '시립어린이집', '구립어린이집', '행복한', '꿈꾸는', '튼튼', '희망'],
  '특수학교': ['혜성', '정민', '밀알', '성심', '동암', '인강', '은평', '경운', '다함', '나사렛'],
  '기타': ['국제학교', '대안학교', '안심아동센터', '꿈나무배움터', '청소년꿈터']
};

const POLICE_STATIONS: Record<string, string[]> = {
  '서울특별시': ['강남경찰서', '서초경찰서', '송파경찰서', '마포경찰서', '영등포경찰서', '종로경찰서', '용산경찰서', '성북경찰서'],
  '경기도': ['수원남부경찰서', '성남분당경찰서', '고양경찰서', '용인동부경찰서', '이천경찰서', '화성동탄경찰서', '부천원미경찰서'],
  '인천광역시': ['인천남동경찰서', '인천부평경찰서', '인천연수경찰서', '인천서부경찰서'],
  '부산광역시': ['부산해운대경찰서', '부산진경찰서', '부산동래경찰서', '부산사하경찰서'],
  '대구광역시': ['대구수성경찰서', '대구달서경찰서', '대구중부경찰서'],
  '광주광역시': ['광주북부경찰서', '광주서부경찰서', '광주광산경찰서'],
  '대전광역시': ['대전유성경찰서', '대전서부경찰서', '대전중부경찰서'],
  '울산광역시': ['울산남부경찰서', '울산중부경찰서'],
  '세종특별자치시': ['세종경찰서'],
  '강원특별자치도': ['춘천경찰서', '원주경찰서', '강릉경찰서'],
  '충청북도': ['청주흥덕경찰서', '충주경찰서'],
  '충청남도': ['천안서북경찰서', '아산경찰서'],
  '전북특별자치도': ['전주완산경찰서', '군산경찰서'],
  '전라남도': ['목포경찰서', '여수경찰서', '순천경찰서'],
  '경상북도': ['포항북부경찰서', '구미경찰서', '경주경찰서'],
  '경상남도': ['창원중부경찰서', '김해중부경찰서', '진주경찰서'],
  '제주특별자치도': ['제주동부경찰서', '서귀포경찰서']
};

export function generateZoneDataset(): Zone[] {
  const zones: Zone[] = [];
  let idCounter = 1;

  // Generate records distributed realistically across cities and facility types
  const sidoKeys = Object.keys(SIGUNGU_MAP);

  sidoKeys.forEach((sido) => {
    const sigungus = SIGUNGU_MAP[sido].filter(s => s !== '전체 시/군/구');
    const baseCoords = SIDO_COORDINATES[sido] || { lat: 36.35, lng: 127.8 };

    // Density factor per region
    let countPerSido = 90;
    if (sido === '서울특별시' || sido === '경기도') countPerSido = 180;
    if (sido === '부산광역시' || sido === '인천광역시' || sido === '경상남도') countPerSido = 120;

    for (let i = 0; i < countPerSido; i++) {
      const sigungu = sigungus[i % sigungus.length] || '중구';
      
      // Determine facility type ratio (roughly matching PRD distributions: ~48% 초등학교, 29% 유치원, 21% 어린이집, 1.2% 특수, 0.8% 기타)
      const randType = Math.random();
      let facilityType = '초등학교';
      if (randType < 0.48) facilityType = '초등학교';
      else if (randType < 0.77) facilityType = '유치원';
      else if (randType < 0.97) facilityType = '어린이집';
      else if (randType < 0.99) facilityType = '특수학교';
      else facilityType = '기타';

      const names = SAMPLE_FACILITY_NAMES[facilityType];
      const namePrefix = names[i % names.length];
      const facilityName = `${sigungu} ${namePrefix}${facilityType}`;

      // Lat/lng jitter around region center
      const latJitter = (Math.random() - 0.5) * (sido === '경기도' || sido === '강원특별자치도' ? 0.6 : 0.25);
      const lngJitter = (Math.random() - 0.5) * (sido === '경기도' || sido === '강원특별자치도' ? 0.8 : 0.3);
      const lat = parseFloat((baseCoords.lat + latJitter).toFixed(6));
      const lng = parseFloat((baseCoords.lng + lngJitter).toFixed(6));

      // CCTV ratio: ~70.9% Y, ~29.1% N (PRD ratios)
      // For Daycare/Kindergartens, slightly lower CCTV rate to reflect blindspot statistics in PRD
      let cctvRatio = 0.72;
      if (facilityType === '어린이집' || facilityType === '유치원') cctvRatio = 0.62;

      const hasCctv = Math.random() < cctvRatio;
      const cctvYn: 'Y' | 'N' = hasCctv ? 'Y' : 'N';
      const cctvCount = hasCctv ? Math.floor(Math.random() * 5) + 1 : 0;

      // Road width
      const roadWidths = ['4m 이하', '5~6m (보차 혼용)', '8m (일방통행)', '10~12m', '15m 이상 (왕복 4차선)', '정보 없음'];
      const roadWidth = roadWidths[Math.floor(Math.random() * roadWidths.length)];

      const polices = POLICE_STATIONS[sido] || [`${sido}경찰서`];
      const police = polices[i % polices.length];
      const manager = `${sido} ${sigungu}청`;

      const addressRoad = `${sido} ${sigungu} 안심로 ${10 + i * 3}번길 (스쿨존)`;
      const addressJibun = `${sido} ${sigungu} 중앙동 ${100 + i}`;

      const evalResult = evaluateZoneRisk({
        facilityType,
        cctvYn,
        cctvCount,
        roadWidth
      });

      zones.push({
        id: idCounter++,
        facilityType,
        facilityName,
        addressRoad,
        addressJibun,
        sido,
        sigungu,
        lat,
        lng,
        manager,
        police,
        cctvYn,
        cctvCount,
        isSafe: evalResult.isSafe,
        isBlindspot: evalResult.isBlindspot,
        roadWidth,
        riskLevel: evalResult.riskLevel,
        riskScore: evalResult.riskScore
      });
    }
  });

  return zones;
}
