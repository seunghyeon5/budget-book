import EmptyState from './EmptyState';

// 지출 목록을 공통으로 보여주는 컴포넌트
function ExpenseList({ expenses, onEdit, onRemove, empty }) {
  if (!expenses.length) return <EmptyState title={empty} description="새로운 지출을 등록해보자" />;

  return (
    <div className="expense-list">
      {expenses.map((expense) => (
        <div className="expense-row" key={expense.id}>
          <div className="expense-category">{expense.categoryName?.slice(0, 1) || '₩'}</div>
          <div className="expense-info"><strong>{expense.description || expense.categoryName || '지출'}</strong><small>{expense.date?.slice(0, 10)} · {expense.categoryName || '미분류'}</small></div>
          <strong className={expense.type === 'income' ? 'income-text' : 'expense-amount'}>{expense.type === 'income' ? '+' : '-'}{Number(expense.amount || 0).toLocaleString('ko-KR')}원</strong>
          {onEdit && <button className="row-action" onClick={() => onEdit(expense)}>수정</button>}
          {onRemove && <button className="row-action danger" onClick={() => onRemove(expense.id)}>삭제</button>}
        </div>
      ))}
    </div>
  );
}

export default ExpenseList;
