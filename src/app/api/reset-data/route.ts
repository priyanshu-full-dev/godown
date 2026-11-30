import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ProductModel } from '@/models/Product';
import { CategoryModel } from '@/models/Category';
import { EmployeeModel } from '@/models/Employee';
import { AttendanceModel } from '@/models/Attendance';
import { PartyModel } from '@/models/Party';
import { SalesPersonModel } from '@/models/SalesPerson';
import { ChallanModel } from '@/models/Challan';
import { DailyExpenseModel } from '@/models/DailyExpense';
import { StockIntakeModel } from '@/models/StockIntake';
import { AuditNotificationModel } from '@/models/AuditNotification';

export async function POST() {
  try {
    await connectToDatabase();

    const [
      deletedProducts,
      deletedCategories,
      deletedEmployees,
      deletedAttendance,
      deletedParties,
      deletedSalesPersons,
      deletedChallans,
      deletedExpenses,
      deletedStockIntakes,
      deletedNotifications
    ] = await Promise.all([
      ProductModel.deleteMany({}),
      CategoryModel.deleteMany({}),
      EmployeeModel.deleteMany({}),
      AttendanceModel.deleteMany({}),
      PartyModel.deleteMany({}),
      SalesPersonModel.deleteMany({}),
      ChallanModel.deleteMany({}),
      DailyExpenseModel.deleteMany({}),
      StockIntakeModel.deleteMany({}),
      AuditNotificationModel.deleteMany({})
    ]);

    return NextResponse.json({
      success: true,
      message: 'All dummy records, transactions, catalog items, and logs cleared successfully. User accounts preserved.',
      cleared: {
        products: deletedProducts.deletedCount,
        categories: deletedCategories.deletedCount,
        employees: deletedEmployees.deletedCount,
        attendance: deletedAttendance.deletedCount,
        parties: deletedParties.deletedCount,
        salesPersons: deletedSalesPersons.deletedCount,
        challans: deletedChallans.deletedCount,
        expenses: deletedExpenses.deletedCount,
        stockIntakes: deletedStockIntakes.deletedCount,
        notifications: deletedNotifications.deletedCount
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to reset database';
    console.error('Reset data error:', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function GET() {
  return POST();
}

