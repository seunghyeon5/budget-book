const crypto = require('crypto');
const { addDays } = require('../../utils/date');

// CODEF 승인내역과 같은 모양의 가짜 데이터를 만들어서
// 정규화, 중복 제거, 카테고리 분류를 실제 연동 없이 확인할 수 있게 함
const MERCHANTS = [
  { name: '스타벅스 강남점', type: '커피전문점', min: 4500, max: 9000 },
  { name: '김밥천국', type: '일반음식점 분식', min: 6000, max: 12000 },
  { name: '버거하우스', type: '패스트푸드', min: 7000, max: 15000 },
  { name: 'GS25 역삼점', type: '편의점', min: 1500, max: 9000 },
  { name: '카카오T 택시', type: '택시', min: 5000, max: 22000 },
  { name: '쿠팡', type: '온라인쇼핑', min: 9000, max: 60000 },
  { name: 'CGV 용산', type: '영화관', min: 14000, max: 30000 },
  { name: '온누리약국', type: '약국', min: 3000, max: 15000 },
  { name: '이마트 성수점', type: '대형마트', min: 20000, max: 90000 }
];

// 같은 계좌와 날짜면 항상 같은 숫자가 나오는 난수
// 동기화를 여러 번 해도 같은 거래가 나와서 중복 제거를 확인할 수 있음
function seededRandom(seedText) {
  // 비슷한 문자열(연속된 날짜)도 전혀 다른 시작값이 나오도록 해시로 시드를 만듦
  let seed = crypto.createHash('md5').update(seedText).digest().readUInt32LE(0);
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function connect() {
  return { connectedId: null };
}

async function fetchApprovals({ accountId, from, to }) {
  const rows = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const random = seededRandom(`${accountId}-${date}`);
    const count = Math.floor(random() * 4); // 하루 0~3건
    for (let index = 0; index < count; index += 1) {
      const merchant = MERCHANTS[Math.floor(random() * MERCHANTS.length)];
      const amount = Math.round((merchant.min + random() * (merchant.max - merchant.min)) / 100) * 100;
      const hour = String(8 + Math.floor(random() * 14)).padStart(2, '0');
      const minute = String(Math.floor(random() * 60)).padStart(2, '0');
      rows.push({
        resUsedDate: date.replace(/-/g, ''),
        resUsedTime: `${hour}${minute}00`,
        resUsedAmount: String(amount),
        resMemberStoreName: merchant.name,
        resMemberStoreType: merchant.type,
        resApprovalNo: `M${accountId}${date.replace(/-/g, '')}${index}`,
        resInstallmentMonth: amount >= 50000 && random() < 0.3 ? '3' : '',
        resCancelYN: random() < 0.05 ? '1' : '0',
        resCardNo: '1234********5678'
      });
    }
  }
  return rows;
}

function disconnect() {}

module.exports = { name: 'mock', connect, fetchApprovals, disconnect };
