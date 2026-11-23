import StockIntakePageContainer from '@/components/stock-intake/StockIntakePageContainer';

export const metadata = {
  title: 'Stock Intake - Godown Warehouse',
  description: 'Record incoming supplier shipments and increase godown warehouse inventory stock.',
};

export default function StockIntakePage() {
  return <StockIntakePageContainer />;
}

