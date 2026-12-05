// 날짜 계산은 모두 한국 시간 기준으로 함
// toISOString()은 UTC라서 한국 시간 오전 9시 전에는 어제 날짜가 나오므로 쓰지 않음
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
});

// Date를 'YYYY-MM-DD' 문자열로 바꿈
function toDateString(date = new Date()) {
  return formatter.format(date);
}

// 오늘 날짜 'YYYY-MM-DD'
function today() {
  return toDateString(new Date());
}

// 이번 달 'YYYY-MM'
function currentMonth() {
  return today().slice(0, 7);
}

// 'YYYY-MM-DD'에 days일을 더한 'YYYY-MM-DD'
function addDays(dateString, days) {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

// 'YYYY-MM'의 마지막 날짜(28~31)
function daysInMonth(monthString) {
  const [year, month] = monthString.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// 'YYYY-MM' 형식인지 검사함
function isMonthString(value) {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

module.exports = { toDateString, today, currentMonth, addDays, daysInMonth, isMonthString };
