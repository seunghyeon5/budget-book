import { useEffect, useState } from 'react';
import { categoryApi, expenseApi } from '../api';
import { getToday } from '../constants';
import ExpenseList from '../components/common/ExpenseList';
import Loading from '../components/common/Loading';

// 지출 등록과 지출 목록 관리를 담당하는 화면
function ExpensesPage({ notify, onAlerts }) {
  const emptyForm = { categoryId: '', amount: '', type: 'expense', description: '', date: getToday() };
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);

  // 지출 목록과 카테고리를 동시에 불러옴
  const load = () => Promise.all([expenseApi.list('?limit=50'), categoryApi.list()]).then(([expenseData, categoryData]) => { setExpenses(expenseData.expenses || []); setCategories(categoryData.categories || []); });
  useEffect(() => { load().catch((error) => notify(error.message, 'error')).finally(() => setLoading(false)); }, [notify]);

  // 신규 등록과 수정 요청을 같은 폼으로 처리함
  const submit = async (event) => {
    event.preventDefault();
    try {
      const result = editingId ? await expenseApi.update(editingId, form) : await expenseApi.create(form);
      setForm(emptyForm); setEditingId(null); await load(); notify(editingId ? '지출을 수정했어요' : '지출을 등록했어요');
      // 서버가 새 예산 알림을 만들었으면 경고로 보여줌 (성공 메시지를 덮어씀)
      onAlerts(result.alerts);
    } catch (error) { notify(error.message, 'error'); }
  };

  // 선택한 지출을 폼에 채워서 수정 모드로 바꿈
  const startEdit = (expense) => { setEditingId(expense.id); setForm({ categoryId: expense.categoryId || '', amount: expense.amount, type: expense.type, description: expense.description || expense.merchantName || '', date: expense.date?.slice(0, 10) || getToday() }); };

  // 삭제 전에 사용자에게 한 번 더 확인함
  const remove = async (id) => {
    if (!window.confirm('이 지출을 삭제할까요?')) return;
    try { await expenseApi.remove(id); await load(); notify('지출을 삭제했어요'); } catch (error) { notify(error.message, 'error'); }
  };

  if (loading) return <Loading />;

  return <section><div className="page-intro"><p className="section-kicker">EXPENSES</p><h2>지출 기록</h2><p>직접 등록한 지출과 카드에서 가져온 내역을 함께 관리해요</p></div><div className="expense-layout"><form className="panel form-panel" onSubmit={submit}><div className="panel-heading"><h3>{editingId ? '지출 수정' : '지출 등록'}</h3>{editingId && <button type="button" className="text-button" onClick={() => { setEditingId(null); setForm(emptyForm); }}>취소</button>}</div><label>금액<input type="number" min="1" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="12000" required /></label><label>날짜<input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} required /></label><label>카테고리<select value={form.categoryId} onChange={(event) => setForm({ ...form, categoryId: event.target.value })}><option value="">미분류</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label><label>설명<input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="점심 식사" /></label><button className="primary-button">{editingId ? '수정 저장' : '지출 등록'}</button></form><div className="panel list-panel"><div className="panel-heading"><h3>최근 지출</h3><span>{expenses.length}건</span></div><ExpenseList expenses={expenses} onEdit={startEdit} onRemove={remove} empty="등록된 지출이 없어요" /></div></div></section>;
}

export default ExpensesPage;
