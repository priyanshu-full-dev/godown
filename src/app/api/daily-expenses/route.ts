import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { DailyExpenseModel, IDailyExpense } from '@/models/DailyExpense';
import { getAuthUser } from '@/lib/api-auth';

// Helper to get today's date formatted as YYYY-MM-DD
function getTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const dateParam = searchParams.get('date'); // YYYY-MM-DD
    const monthParam = searchParams.get('month'); // YYYY-MM
    const categoryParam = searchParams.get('category');
    const searchQuery = searchParams.get('q') || '';
    const branch = searchParams.get('branch') || '';

    const todayStr = getTodayString();
    const activeDate = dateParam || todayStr;
    const activeMonth = monthParam || activeDate.slice(0, 7);

    // Build filter for list
    const filter: Record<string, unknown> = {};
    if (branch) {
      filter.branch = branch;
    }
    if (categoryParam && categoryParam !== 'all') {
      filter.category = categoryParam;
    }
    if (searchQuery) {
      filter.$or = [
        { title: { $regex: searchQuery, $options: 'i' } },
        { spentBy: { $regex: searchQuery, $options: 'i' } },
        { notes: { $regex: searchQuery, $options: 'i' } },
        { voucherNo: { $regex: searchQuery, $options: 'i' } },
        { expenseNo: { $regex: searchQuery, $options: 'i' } }
      ];
    }

    // If a specific date is requested, filter by that date
    if (dateParam) {
      filter.date = dateParam;
    } else if (monthParam) {
      // If month is requested without date, match regex ^YYYY-MM
      filter.date = { $regex: `^${monthParam}` };
    }

    const expenses = await DailyExpenseModel.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .lean<IDailyExpense[]>();

    // Compute Daily Total for activeDate
    const dailyExpenses = await DailyExpenseModel.find({
      date: activeDate,
      ...(branch ? { branch } : {})
    }).lean<IDailyExpense[]>();
    const dailyTotal = dailyExpenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    // Compute Monthly Total for activeMonth (YYYY-MM)
    const monthlyExpenses = await DailyExpenseModel.find({
      date: { $regex: `^${activeMonth}` },
      ...(branch ? { branch } : {})
    }).lean<IDailyExpense[]>();
    const monthlyTotal = monthlyExpenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

    // Category breakdown for activeMonth
    const categoryTotals: Record<string, { total: number; count: number }> = {};
    for (const exp of monthlyExpenses) {
      const cat = exp.category || 'misc';
      if (!categoryTotals[cat]) {
        categoryTotals[cat] = { total: 0, count: 0 };
      }
      categoryTotals[cat].total += Number(exp.amount) || 0;
      categoryTotals[cat].count += 1;
    }

    // Daily breakdown for activeMonth (to see daily trends across the month)
    const dailyBreakdown: Record<string, number> = {};
    for (const exp of monthlyExpenses) {
      const d = exp.date;
      dailyBreakdown[d] = (dailyBreakdown[d] || 0) + (Number(exp.amount) || 0);
    }

    // Suggest next Expense No (e.g. "EXP-001" or "EXP-042")
    let nextNo = 1;
    const latest = await DailyExpenseModel.findOne().sort({ createdAt: -1 }).lean<IDailyExpense>();
    if (latest && latest.expenseNo) {
      const match = latest.expenseNo.match(/\d+/);
      if (match) {
        nextNo = parseInt(match[0], 10) + 1;
      }
    }
    const formattedNextNo = `EXP-${String(nextNo).padStart(3, '0')}`;

    const formattedList = expenses.map((doc) => ({
      id: doc._id.toString(),
      expenseNo: doc.expenseNo,
      date: doc.date,
      title: doc.title,
      category: doc.category,
      amount: doc.amount,
      paymentMode: doc.paymentMode || 'cash',
      spentBy: doc.spentBy || 'Warehouse Staff',
      branch: doc.branch || 'Ranchi',
      notes: doc.notes || '',
      voucherNo: doc.voucherNo || '',
      createdAt: doc.createdAt
    }));

    return NextResponse.json({
      success: true,
      expenses: formattedList,
      stats: {
        activeDate,
        activeMonth,
        dailyTotal,
        dailyCount: dailyExpenses.length,
        monthlyTotal,
        monthlyCount: monthlyExpenses.length,
        categoryTotals,
        dailyBreakdown,
        nextExpenseNo: formattedNextNo
      }
    });
  } catch (error: unknown) {
    console.error('Error fetching daily expenses:', error);
    const msg = error instanceof Error ? error.message : 'Failed to fetch expenses';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const authUser = await getAuthUser(req);
    const body = await req.json();

    const {
      title,
      amount,
      category = 'misc',
      date,
      paymentMode = 'cash',
      spentBy,
      branch = 'Ranchi',
      notes = '',
      voucherNo = ''
    } = body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return NextResponse.json({ success: false, error: 'Expense title / description is required.' }, { status: 400 });
    }

    const numAmount = Number(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ success: false, error: 'Please enter a valid amount greater than 0.' }, { status: 400 });
    }

    const expenseDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date.trim()) ? date.trim() : getTodayString();

    // Auto-generate expenseNo if not supplied
    let expenseNo = body.expenseNo;
    if (!expenseNo) {
      let nextNo = 1;
      const latest = await DailyExpenseModel.findOne().sort({ createdAt: -1 }).lean<IDailyExpense>();
      if (latest && latest.expenseNo) {
        const match = latest.expenseNo.match(/\d+/);
        if (match) {
          nextNo = parseInt(match[0], 10) + 1;
        }
      }
      expenseNo = `EXP-${String(nextNo).padStart(3, '0')}`;
    }

    const newExpense = await DailyExpenseModel.create({
      expenseNo,
      date: expenseDate,
      title: title.trim(),
      category: category.toLowerCase().trim(),
      amount: numAmount,
      paymentMode,
      spentBy: spentBy?.trim() || authUser?.name || 'Warehouse Staff',
      branch: branch || authUser?.branch || 'Ranchi',
      notes: notes.trim(),
      voucherNo: voucherNo.trim()
    });

    return NextResponse.json({
      success: true,
      message: 'Daily expense recorded successfully.',
      expense: {
        id: newExpense._id.toString(),
        expenseNo: newExpense.expenseNo,
        date: newExpense.date,
        title: newExpense.title,
        category: newExpense.category,
        amount: newExpense.amount,
        paymentMode: newExpense.paymentMode,
        spentBy: newExpense.spentBy,
        branch: newExpense.branch,
        notes: newExpense.notes,
        voucherNo: newExpense.voucherNo,
        createdAt: newExpense.createdAt
      }
    }, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating daily expense:', error);
    const msg = error instanceof Error ? error.message : 'Failed to create expense';
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
