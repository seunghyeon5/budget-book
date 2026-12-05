// CODEF 카드사 기관코드
// 0301(KB국민), 0309(우리)는 공식 SDK 예제로 확인함
// 나머지는 CODEF 개발가이드의 기관코드표에서 다시 확인해야 함
const CARD_COMPANIES = [
  { code: '0306', name: '신한카드' },
  { code: '0301', name: 'KB국민카드' },
  { code: '0303', name: '삼성카드' },
  { code: '0302', name: '현대카드' },
  { code: '0309', name: '우리카드' },
  { code: '0313', name: '하나카드' },
  { code: '0311', name: '롯데카드' },
  { code: '0305', name: 'BC카드' }
];

function findCardCompany(code) {
  return CARD_COMPANIES.find((company) => company.code === code) || null;
}

module.exports = { CARD_COMPANIES, findCardCompany };
