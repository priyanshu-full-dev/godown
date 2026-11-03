import AttendancePageContainer from '@/components/attendance/AttendancePageContainer';

export default async function AttendancePage({
  searchParams
}: {
  searchParams?: Promise<{ employee?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const employeeId = resolvedSearchParams?.employee 
    ? decodeURIComponent(resolvedSearchParams.employee) 
    : undefined;

  return <AttendancePageContainer initialEmployeeId={employeeId} />;
}
