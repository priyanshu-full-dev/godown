import { NextRequest, NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { CategoryModel, ICategory } from '@/models/Category';
import { ProductModel } from '@/models/Product';

const DEFAULT_CATEGORIES = [
  {
    name: 'Boards',
    defaultUnit: 'Sheets',
    description: 'PVC Foam Boards, WPC Solid Sheets & Particle Boards',
    color: 'blue',
    hasColors: true,
    hasSizes: true
  },
  {
    name: 'Laminates',
    defaultUnit: 'Sheets',
    description: 'High-Gloss Acrylics, Decorative Woodgrain & Matte Sheets',
    color: 'purple',
    hasColors: true,
    hasSizes: true
  },
  {
    name: 'Hardware',
    defaultUnit: 'Pcs',
    description: 'Soft-Close Hinges, Drawer Channels, Screws & Fittings',
    color: 'amber',
    hasColors: false,
    hasSizes: true
  },
  {
    name: 'Adhesives',
    defaultUnit: 'Buckets',
    description: 'Marine Waterproof Glue, Contact Adhesives & Sealants',
    color: 'emerald',
    hasColors: false,
    hasSizes: true
  }
];

export async function GET() {
  try {
    await connectToDatabase();

    let categories = await CategoryModel.find({}).sort({ createdAt: 1 }).lean<ICategory[]>();

    // Auto-seed default categories if empty
    if (!categories || categories.length === 0) {
      await CategoryModel.insertMany(DEFAULT_CATEGORIES);
      categories = await CategoryModel.find({}).sort({ createdAt: 1 }).lean<ICategory[]>();
    }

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
    // Fallback to default categories
    return NextResponse.json({
      success: true,
      data: DEFAULT_CATEGORIES.map((c, i) => ({ id: `cat-${i}`, ...c }))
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
