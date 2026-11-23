import UsersPageContainer from '@/components/users/UsersPageContainer';

export const metadata = {
  title: 'User Details - Godown Warehouse',
  description: 'View warehouse user account, login credentials, and sales dispatches history.',
};

export default async function UserDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);

  return <UsersPageContainer initialUserId={decodedId} />;
}
