const notifications = require('../models/notifications');
const { getDailyStatus } = require('./budget_service');

const won = (value) => `${Math.round(value).toLocaleString('ko-KR')}원`;

// 오늘 지출이 일 예산의 경고 기준(%)을 넘었거나 일 예산을 초과했으면 알림을 남김
// 지출 등록·수정, 카드 동기화가 끝난 뒤에 호출함
// 같은 날 같은 종류의 알림은 한 번만 만들어짐 (notifications의 UNIQUE 키)
async function checkDailyBudgetAlerts(db, userId) {
  const status = await getDailyStatus(db, userId);
  const { dailyAllowance: budget, todaySpent: spent, warningPercent, date } = status;
  if (budget <= 0 || spent <= 0) return [];

  const created = [];
  const create = async (alert) => {
    if (await notifications.createOnce(db, userId, { ...alert, refDate: date })) created.push(alert);
  };

  if (spent > budget) {
    await create({
      type: 'daily_over',
      title: '오늘 예산을 넘었어요',
      message: `오늘 예산 ${won(budget)}보다 ${won(spent - budget)} 더 썼어요.`
    });
  } else if (spent >= budget * (warningPercent / 100)) {
    // 바로 초과한 경우에는 경고를 건너뛰고 초과 알림만 보냄
    await create({
      type: 'daily_warning',
      title: `오늘 예산의 ${Math.floor((spent / budget) * 100)}%를 썼어요`,
      message: `오늘 예산 ${won(budget)} 중 ${won(spent)}을 썼어요. 남은 돈은 ${won(budget - spent)}이에요.`
    });
  }
  return created;
}

// 알림 확인이 실패해도 지출 등록이나 동기화 자체는 성공으로 처리함
async function checkSafely(db, userId) {
  try { return await checkDailyBudgetAlerts(db, userId); }
  catch (error) { console.warn('예산 알림 확인 실패:', error.message); return []; }
}

module.exports = { checkDailyBudgetAlerts, checkSafely };
