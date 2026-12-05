const codef = require('../codef/codef_client');

// 경로는 샌드박스 호출로 확인함. 파라미터 의미는 개발가이드에서 한 번 더 확인 필요
const APPROVAL_LIST_PATH = '/v1/kr/card/p/account/approval-list';

function toCodefDate(dateString) {
  return dateString.replace(/-/g, '');
}

function accountInfo(organization, extra = {}) {
  // businessType CD: 카드, clientType P: 개인, loginType 1: 아이디/비밀번호
  return { countryCode: 'KR', businessType: 'CD', clientType: 'P', organization, loginType: '1', ...extra };
}

// 카드사 계정을 CODEF에 등록하고 connectedId를 받음
// 이미 connectedId가 있으면 거기에 카드사를 추가함
async function connect({ connectedId, organization, loginId, password }) {
  const accountList = [accountInfo(organization, { id: loginId, password: codef.encryptPassword(password) })];
  const data = connectedId
    ? await codef.request('/v1/account/add', { connectedId, accountList })
    : await codef.request('/v1/account/create', { accountList });

  const errorList = data?.errorList || [];
  if (errorList.length && !(data?.successList || []).length) {
    throw new codef.CodefError(errorList[0].message || '카드사 로그인에 실패했어요.', errorList[0].code, errorList[0].extraMessage);
  }
  return { connectedId: data.connectedId || connectedId };
}

// 기간 안의 카드 승인내역 원본을 가져옴
async function fetchApprovals({ connectedId, organization, from, to }) {
  const data = await codef.request(APPROVAL_LIST_PATH, {
    connectedId,
    organization,
    birthDate: '',
    startDate: toCodefDate(from),
    endDate: toCodefDate(to),
    orderBy: '0',              // 최신순
    inquiryType: '1',          // 전체 카드 조회
    memberStoreInfoType: '1'   // 가맹점 정보(업종) 포함
  });
  // 결과가 한 건이면 배열이 아닌 객체로 오는 경우가 있어서 배열로 맞춤
  if (!data) return [];
  return Array.isArray(data) ? data : [data];
}

// CODEF에 등록한 카드사 계정을 삭제함
async function disconnect({ connectedId, organization }) {
  if (!connectedId) return;
  await codef.request('/v1/account/delete', { connectedId, accountList: [accountInfo(organization)] });
}

module.exports = { name: 'codef', connect, fetchApprovals, disconnect };
