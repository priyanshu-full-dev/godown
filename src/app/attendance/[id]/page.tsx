import AttendancePageContainer from '@/components/attendance/AttendancePageContainer';

export default async function EmployeeDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const decodedId = decodeURIComponent(id);

  return <AttendancePageContainer initialEmployeeId={decodedId} />;
}

