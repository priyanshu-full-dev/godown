import DailyExpenseContainer from '@/components/expenses/DailyExpenseContainer';

export const metadata = {
  title: 'Daily Expense - Godown Warehouse',
  description: 'Warehouse daily petty cash, tea, tempo cartage, loading charges, and monthly expense ledger.',
};

export default function DailyExpensePage() {
  return <DailyExpenseContainer />;
}
