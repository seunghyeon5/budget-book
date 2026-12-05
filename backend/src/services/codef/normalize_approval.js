const crypto = require('crypto');

// CODEF 카드 승인내역 응답의 필드 이름 (샌드박스 응답으로 이름 확인함)
// 값의 의미(취소 코드 등)는 데모 실데이터로 한 번 더 확인해야 함
const FIELDS = {
  date: 'resUsedDate',            // 사용일자 YYYYMMDD
  time: 'resUsedTime',            // 사용시간 HHmmss
  amount: 'resUsedAmount',        // 사용금액
  merchant: 'resMemberStoreName', // 가맹점명
  merchantType: 'resMemberStoreType', // 업종
  approvalNo: 'resApprovalNo',    // 승인번호
  installment: 'resInstallmentMonth', // 할부개월
  cancelYN: 'resCancelYN',        // 취소여부 ('0' 정상, '1' 취소, '2' 부분취소, '3' 거절)
  cancelAmount: 'resCancelAmount', // 취소금액 (부분취소일 때)
  homeForeign: 'resHomeForeignType', // '1' 국내, '2' 해외
  krwAmount: 'resKRWAmt',         // 해외 결제의 원화 환산 금액
  cardNo: 'resCardNo'             // 카드번호 (마스킹)
};

const PARTIAL_CANCEL = '2';

function toNumber(value) {
  const parsed = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

// '20261205' + '132000' → '2026-12-05 13:20:00'
function toDateTime(date, time) {
  const d = String(date || '');
  const t = String(time || '').padEnd(6, '0');
  if (!/^\d{8}$/.test(d)) return null;
  return `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)} ${t.slice(0, 2)}:${t.slice(2, 4)}:${t.slice(4, 6)}`;
}

// 승인번호가 없을 때를 대비해서 같은 거래면 항상 같은 값이 나오는 ID를 만듦
function fallbackExternalId(row) {
  const source = [row[FIELDS.date], row[FIELDS.time], row[FIELDS.amount], row[FIELDS.merchant], row[FIELDS.cardNo]].join('|');
  return `h-${crypto.createHash('sha1').update(source).digest('hex').slice(0, 32)}`;
}

// 가계부에 기록할 원화 금액
// 해외 결제는 원화 환산 금액을 쓰고, 부분취소는 취소된 금액을 뺌
function getAmount(row, cancel) {
  const isForeign = String(row[FIELDS.homeForeign]) === '2' && row[FIELDS.krwAmount];
  let amount = Math.abs(toNumber(isForeign ? row[FIELDS.krwAmount] : row[FIELDS.amount]));
  if (cancel === PARTIAL_CANCEL) amount -= Math.abs(toNumber(row[FIELDS.cancelAmount]));
  return Math.max(0, amount);
}

// CODEF 응답 한 줄을 transactions 테이블에 넣을 형태로 바꿈
// 날짜를 읽을 수 없는 줄(샌드박스의 '********' 같은 마스킹 값 포함)은 null을 반환해서 건너뜀
function normalizeApproval(row) {
  const transactionDate = toDateTime(row[FIELDS.date], row[FIELDS.time]);
  if (!transactionDate) return null;
  const cancel = String(row[FIELDS.cancelYN] ?? '0');
  return {
    externalId: /^\w+$/.test(String(row[FIELDS.approvalNo] || '')) ? `${row[FIELDS.date]}-${row[FIELDS.approvalNo]}` : fallbackExternalId(row),
    transactionDate,
    amount: getAmount(row, cancel),
    merchantName: row[FIELDS.merchant] || null,
    merchantType: row[FIELDS.merchantType] || '',
    installmentMonths: toNumber(row[FIELDS.installment]),
    // 부분취소는 남은 금액만큼 쓴 것이므로 취소로 보지 않음
    isCanceled: cancel !== '0' && cancel !== '' && cancel !== PARTIAL_CANCEL,
    rawData: row
  };
}

module.exports = { normalizeApproval, FIELDS };
