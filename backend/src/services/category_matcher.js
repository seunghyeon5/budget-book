// 카드 승인내역의 업종이나 가맹점 이름으로 가계부 카테고리를 추측함
// 위에서부터 먼저 맞는 규칙을 사용하므로 '카페'를 '식비'보다 위에 둠
const RULES = [
  { category: '카페', keywords: ['커피', '카페', '스타벅스', '투썸', '이디야', '메가MGC', '빽다방', '제과', '베이커리'] },
  { category: '식비', keywords: ['음식', '한식', '중식', '일식', '양식', '분식', '치킨', '피자', '패스트푸드', '식당', '배달', '배민', '요기요'] },
  { category: '교통', keywords: ['택시', '철도', '지하철', '버스', '주유', '충전소', '고속도로', '주차', '카카오T', '코레일', 'SRT'] },
  { category: '생활', keywords: ['편의점', '마트', '슈퍼', 'GS25', 'CU', '세븐일레븐', '이마트', '홈플러스', '다이소', '통신', '관리비'] },
  { category: '쇼핑', keywords: ['쇼핑', '백화점', '의류', '온라인', '쿠팡', '11번가', 'G마켓', '무신사', '올리브영'] },
  { category: '문화/여가', keywords: ['영화', '극장', 'CGV', '메가박스', '도서', '서점', '공연', '게임', '스포츠', '헬스', '숙박', '여행'] },
  { category: '의료', keywords: ['병원', '의원', '약국', '치과', '한의원'] }
];

// text: 업종과 가맹점 이름을 이어 붙인 문자열
// categories: DB의 카테고리 목록 [{ id, name }]
function matchCategoryId(text, categories) {
  const target = String(text || '').toUpperCase();
  const rule = RULES.find(({ keywords }) => keywords.some((keyword) => target.includes(keyword.toUpperCase())));
  if (!rule) return null;
  const category = categories.find((item) => item.name === rule.category);
  return category ? category.id : null;
}

module.exports = { matchCategoryId };
