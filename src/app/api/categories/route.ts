import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { CategoryModel, ICategory } from '@/models/Category';
import { ProductModel } from '@/models/Product';
import { getCurrentUserFromReq } from '@/lib/auth';
import { logAuditNotification } from '@/lib/auditNotification';

export async function GET() {
  try {
    await connectToDatabase();

    let categories = await CategoryModel.find({}).sort({ createdAt: 1 }).lean<ICategory[]>();

    // Also pick up any custom categories from existing products
    const productCategories = await ProductModel.distinct('category');
    const existingNames = new Set(categories.map(c => c.name.toLowerCase()));

    const missingFromProducts = productCategories.filter(
      (cat: string) => cat && !existingNames.has(cat.toLowerCase())
    );

    if (missingFromProducts.length > 0) {
      const newEntries = missingFromProducts.map((cat: string) => ({
        name: cat,
        defaultUnit: 'Units',
        description: `${cat} Inventory`,
        color: 'cyan',
        hasColors: true,
        hasSizes: true
      }));
      await CategoryModel.insertMany(newEntries);
      categories = await CategoryModel.find({}).sort({ createdAt: 1 }).lean<ICategory[]>();
    }

    const formatted = categories.map(c => ({
      id: c._id.toString(),
      name: c.name,
      defaultUnit: c.defaultUnit || 'Units',
      description: c.description || '',
      color: c.color || 'blue',
      hasColors: c.hasColors !== false,
      hasSizes: c.hasSizes !== false
    }));

    return NextResponse.json({ success: true, data: formatted });
  } catch (error) {
    console.error('Error fetching categories from MongoDB:', error);
    return NextResponse.json({
      success: true,
      data: []
    });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { name, defaultUnit, description, color, hasColors, hasSizes } = body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return NextResponse.json(
        { success: false, error: 'Category name is required' },
        { status: 400 }
      );
    }

    const trimmedName = name.trim();

    // Check if category already exists (case-insensitive)
    const existing = await CategoryModel.findOne({
      name: { $regex: new RegExp(`^${trimmedName}$`, 'i') }
    });

    if (existing) {
      return NextResponse.json(
        { success: false, error: `Category "${existing.name}" already exists` },
        { status: 409 }
      );
    }

    const newCategory = await CategoryModel.create({
      name: trimmedName,
      defaultUnit: (defaultUnit || 'Sheets').trim(),
      description: (description || '').trim(),
      color: (color || 'blue').trim(),
      hasColors: hasColors !== false,
      hasSizes: hasSizes !== false
    });

    // Log audit notification for Super Admin
    const currentUser = await getCurrentUserFromReq(req);
    await logAuditNotification({
      type: 'category_create',
      title: 'Category Added',
      description: `${currentUser?.name || 'A user'} added new category "${newCategory.name}"`,
      actor: {
        id: currentUser?.userId,
        name: currentUser?.name || 'Staff User',
        phone: currentUser?.phone,
        role: currentUser?.role || 'staff'
      },
      payload: {
        categoryId: newCategory._id.toString(),
        name: newCategory.name,
        defaultUnit: newCategory.defaultUnit,
        description: newCategory.description,
        color: newCategory.color,
        hasColors: newCategory.hasColors !== false,
        hasSizes: newCategory.hasSizes !== false
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        id: newCategory._id.toString(),
        name: newCategory.name,
        defaultUnit: newCategory.defaultUnit,
        description: newCategory.description,
        color: newCategory.color,
        hasColors: newCategory.hasColors !== false,
        hasSizes: newCategory.hasSizes !== false
      }
    });
  } catch (error) {
    console.error('Error creating category in MongoDB:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to create category' },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    await connectToDatabase();
    const body = await req.json();
    const { id, oldName, name, defaultUnit, description, color, hasColors, hasSizes } = body;

    let category = null;
    if (id) {
      category = await CategoryModel.findById(id);
    }
    if (!category && (oldName || name)) {
      category = await CategoryModel.findOne({ name: oldName || name });
    }

    if (!category) {
      return NextResponse.json({ success: false, error: 'Category not found' }, { status: 404 });
    }

    const previousName = category.name;
    const newName = name ? name.trim() : previousName;

    // If name is changing, check for conflict with existing
    if (newName.toLowerCase() !== previousName.toLowerCase()) {
      const conflict = await CategoryModel.findOne({
        name: { $regex: new RegExp(`^${newName}$`, 'i') },
        _id: { $ne: category._id }
      });
      if (conflict) {
        return NextResponse.json(
          { success: false, error: `Category "${conflict.name}" already exists` },
          { status: 409 }
        );
      }
    }

    category.name = newName;
    if (defaultUnit !== undefined) category.defaultUnit = defaultUnit.trim();
    if (description !== undefined) category.description = description.trim();
    if (color !== undefined) category.color = color.trim();
    if (hasColors !== undefined) category.hasColors = Boolean(hasColors);
    if (hasSizes !== undefined) category.hasSizes = Boolean(hasSizes);

    await category.save();

    // If category name changed, update all products in this category
    if (previousName.toLowerCase() !== newName.toLowerCase()) {
      await ProductModel.updateMany(
        { category: previousName },
        { $set: { category: newName } }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: category._id.toString(),
        name: category.name,
        defaultUnit: category.defaultUnit,
        description: category.description,
        color: category.color,
        hasColors: category.hasColors !== false,
        hasSizes: category.hasSizes !== false
      }
    });
  } catch (error) {
    console.error('Error updating category in MongoDB:', error);
    return NextResponse.json({ success: false, error: 'Failed to update category' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const name = searchParams.get('name');

    let category = null;
    if (id) {
      category = await CategoryModel.findById(id);
    }
    if (!category && name) {
      category = await CategoryModel.findOne({ name });
    }

    if (!category) {
      return NextResponse.json({ success: false, error: 'Category not found' }, { status: 404 });
    }

    const catName = category.name;
    await CategoryModel.findByIdAndDelete(category._id);

    // Audit notification
    const currentUser = await getCurrentUserFromReq(req);
    await logAuditNotification({
      type: 'category_delete',
      title: 'Category Deleted',
      description: `${currentUser?.name || 'A user'} deleted category "${catName}"`,
      actor: {
        id: currentUser?.userId,
        name: currentUser?.name || 'Staff User',
        phone: currentUser?.phone,
        role: currentUser?.role || 'staff'
      },
      payload: {
        categoryId: category._id.toString(),
        name: catName
      }
    });

    return NextResponse.json({
      success: true,
      message: `Category "${catName}" deleted successfully.`
    });
  } catch (error) {
    console.error('Error deleting category from MongoDB:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete category' }, { status: 500 });
  }
}
