import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ProductModel, IProduct } from '@/models/Product';
import { INITIAL_PRODUCTS } from '@/lib/data';

interface ProductResponse {
  id: string;
  name: string;
  code: string;
  category: string;
  thickness: string;
  size: string;
  colors: string[];
  stock: number;
  unit: string;
  minStock: number;
  unitPrice: number;
  description: string;
  branch: 'Delhi' | 'Mumbai' | 'Bangalore';
}

export async function GET() {
  try {
    await connectToDatabase();

    let products = await ProductModel.find({}).sort({ category: 1, name: 1 }).lean<IProduct[]>();

    // Auto-seed if collection is empty
    if (!products || products.length === 0) {
      const seedData = INITIAL_PRODUCTS.map((p) => ({
        name: p.name,
        code: p.code,
        category: p.category,
        thickness: p.thickness || '',
        size: p.size || '',
        colors: p.colors || ['Standard'],
        stock: p.stock,
        unit: p.unit || 'Units',
        minStock: p.minStock,
        unitPrice: p.unitPrice,
        description: p.description || '',
        branch: p.branch || 'Delhi'
      }));

      await ProductModel.insertMany(seedData);
      products = await ProductModel.find({}).sort({ category: 1, name: 1 }).lean<IProduct[]>();
    }

    const formatted: ProductResponse[] = products.map((doc) => ({
      id: doc._id ? doc._id.toString() : '',
      name: doc.name,
      code: doc.code,
      category: doc.category,
      thickness: doc.thickness || '',
      size: doc.size || '',
      colors: Array.isArray(doc.colors) ? doc.colors : (doc.colors ? [doc.colors] : []),
      stock: doc.stock,
      unit: doc.unit || 'Units',
      minStock: doc.minStock,
      unitPrice: doc.unitPrice,
      description: doc.description || '',
      branch: (doc.branch as 'Delhi' | 'Mumbai' | 'Bangalore') || 'Delhi'
    }));

    return NextResponse.json({ success: true, count: formatted.length, data: formatted });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { success: false, error: message, data: INITIAL_PRODUCTS },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const { 
      name, 
      code, 
      category, 
      thickness, 
      size, 
      colors,
      stock, 
      unit,
      minStock, 
      unitPrice, 
      description, 
      branch 
    } = body;

    if (!name || !code) {
      return NextResponse.json(
        { success: false, error: 'Product name and code/SKU are required' },
        { status: 400 }
      );
    }

    // Check if product code already exists
    const existing = await ProductModel.findOne({ code: code.trim().toUpperCase() });
    if (existing) {
      return NextResponse.json(
        { success: false, error: `Product code ${code} already exists` },
        { status: 409 }
      );
    }

    const normalizedColors = Array.isArray(colors)
      ? colors.map((c: string) => c.trim()).filter(Boolean)
      : (colors ? String(colors).split(',').map((c: string) => c.trim()).filter(Boolean) : []);

    const created = await ProductModel.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      category: category ? category.trim() : 'Boards',
      thickness: thickness?.trim() || '',
      size: size?.trim() || '',
      colors: normalizedColors,
      stock: Number(stock) || 0,
      unit: unit?.trim() || 'Units',
      minStock: Number(minStock) || 10,
      unitPrice: Number(unitPrice) || 0,
      description: description?.trim() || '',
      branch: branch || 'Delhi'
    });

    return NextResponse.json({
      success: true,
      data: {
        id: created._id.toString(),
        name: created.name,
        code: created.code,
        category: created.category,
        thickness: created.thickness,
        size: created.size,
        colors: created.colors,
        stock: created.stock,
        unit: created.unit,
        minStock: created.minStock,
        unitPrice: created.unitPrice,
        description: created.description,
        branch: created.branch
      }
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create product';
    console.error('Error creating product:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    await connectToDatabase();

    const body = await req.json();
    const { 
      id, 
      name, 
      code, 
      category, 
      thickness, 
      size, 
      colors,
      stock, 
      unit,
      minStock, 
      unitPrice, 
      description, 
      branch 
    } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Product ID is required for update' },
        { status: 400 }
      );
    }

    const normalizedColors = Array.isArray(colors)
      ? colors.map((c: string) => c.trim()).filter(Boolean)
      : (colors ? String(colors).split(',').map((c: string) => c.trim()).filter(Boolean) : undefined);

    const updated = await ProductModel.findByIdAndUpdate(
      id,
      {
        ...(name && { name: name.trim() }),
        ...(code && { code: code.trim().toUpperCase() }),
        ...(category && { category: category.trim() }),
        thickness: thickness ?? '',
        size: size ?? '',
        ...(normalizedColors !== undefined && { colors: normalizedColors }),
        stock: Number(stock) ?? 0,
        unit: unit?.trim() || 'Units',
        minStock: Number(minStock) ?? 10,
        unitPrice: Number(unitPrice) ?? 0,
        description: description ?? '',
        branch: branch || 'Delhi'
      },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: updated._id.toString(),
        name: updated.name,
        code: updated.code,
        category: updated.category,
        thickness: updated.thickness,
        size: updated.size,
        colors: updated.colors,
        stock: updated.stock,
        unit: updated.unit,
        minStock: updated.minStock,
        unitPrice: updated.unitPrice,
        description: updated.description,
        branch: updated.branch
      }
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to update product';
    console.error('Error updating product:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Product ID is required' },
        { status: 400 }
      );
    }

    const deleted = await ProductModel.findByIdAndDelete(id);

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: 'Product deleted successfully' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to delete product';
    console.error('Error deleting product:', error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
