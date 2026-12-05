import { formatDateTime, formatMoney } from '../../constants';
import EmptyState from './EmptyState';

// 지출 목록을 공통으로 보여주는 컴포넌트
// 카드 동기화로 들어온 거래는 가맹점, 할부, 취소 여부를 함께 보여줌
function ExpenseList({ expenses, onEdit, onRemove, empty, emptyDescription = '새로운 지출을 등록해보세요' }) {
  if (!expenses.length) return <EmptyState title={empty} description={emptyDescription} />;

  return (
    <div className="expense-list">
      {expenses.map((expense) => {
        const title = expense.description || expense.merchantName || expense.categoryName || '지출';
        const canceled = Boolean(Number(expense.isCanceled));
        return (
          <div className={canceled ? 'expense-row canceled' : 'expense-row'} key={expense.id}>
            <div className="expense-category">{expense.categoryName?.slice(0, 1) || '₩'}</div>
            <div className="expense-info">
              <strong>
                {title}
                {expense.source && expense.source !== 'manual' && <span className="tag">카드</span>}
                {canceled && <span className="tag danger">취소</span>}
                {Number(expense.installmentMonths) > 0 && <span className="tag">{expense.installmentMonths}개월</span>}
              </strong>
              <small>{formatDateTime(expense.date)} · {expense.categoryName || '미분류'}</small>
            </div>
            <strong className={expense.type === 'income' ? 'income-text' : 'expense-amount'}>{expense.type === 'income' ? '+' : '-'}{formatMoney(expense.amount)}</strong>
            {onEdit && <button className="row-action" onClick={() => onEdit(expense)}>수정</button>}
            {onRemove && <button className="row-action danger" onClick={() => onRemove(expense.id)}>삭제</button>}
          </div>
        );
      })}
    </div>
  );
}

export default ExpenseList;
