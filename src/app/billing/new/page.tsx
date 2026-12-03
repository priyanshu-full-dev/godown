import BillingPageContainer from '@/components/billing/BillingPageContainer';

export const metadata = {
  title: 'Create New Challan - Godown Warehouse',
  description: 'Select warehouse products and issue a delivery challan.',
};

export default function NewChallanPage() {
  return <BillingPageContainer initialMode="create" />;
}
