import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { DailyExpenseModel, IDailyExpense } from '@/models/DailyExpense';

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PUT(req: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();
    const { id } = await params;
    const body = await req.json();

    const expense = await DailyExpenseModel.findById(id);
    if (!expense) {
      return NextResponse.json({ success: false, error: 'Expense record not found' }, { status: 404 });
    }

    const {
      title,
      amount,
      category,
      date,
      paymentMode,
      spentBy,
      branch,
      notes,
      voucherNo
    } = body;

    if (title !== undefined) {
      if (!title || typeof title !== 'string' || !title.trim()) {
        return NextResponse.json({ success: false, error: 'Title cannot be empty.' }, { status: 400 });
      }
      expense.title = title.trim();
    }

    if (amount !== undefined) {
      const num = Number(amount);
      if (isNaN(num) || num <= 0) {
        return NextResponse.json({ success: false, error: 'Valid amount > 0 is required.' }, { status: 400 });
      }
      expense.amount = num;
    }

    if (category !== undefined) expense.category = category.toLowerCase().trim();
    if (date !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(date.trim())) expense.date = date.trim();
    if (paymentMode !== undefined) expense.paymentMode = paymentMode;
    if (spentBy !== undefined) expense.spentBy = spentBy.trim();
    if (branch !== undefined) expense.branch = branch.trim();
    if (notes !== undefined) expense.notes = notes.trim();
    if (voucherNo !== undefined) expense.voucherNo = voucherNo.trim();

    await expense.save();

    return NextResponse.json({
      success: true,
      message: 'Expense updated successfully.',
      expense: {
        id: expense._id.toString(),
        expenseNo: expense.expenseNo,
        date: expense.date,
        title: expense.title,
        category: expense.category,
        amount: expense.amount,
        paymentMode: expense.paymentMode,
        spentBy: expense.spentBy,
        branch: expense.branch,
        notes: expense.notes,
        voucherNo: expense.voucherNo,
        updatedAt: expense.updatedAt
      }
    });
  } catch (error: unknown) {
    console.error('Error updating expense:', error);
    const msg = error instanceof Error ? error.message : 'Failed to update expense';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();
    const { id } = await params;

    const expense = await DailyExpenseModel.findById(id).lean<IDailyExpense>();
    if (!expense) {
      return NextResponse.json({ success: false, error: 'Expense record not found' }, { status: 404 });
    }

    await DailyExpenseModel.findByIdAndDelete(id);

    return NextResponse.json({
      success: true,
      message: 'Expense record deleted successfully.'
    });
  } catch (error: unknown) {
    console.error('Error deleting expense:', error);
    const msg = error instanceof Error ? error.message : 'Failed to delete expense';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
