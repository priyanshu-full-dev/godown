import { NextResponse } from 'next/server';
import { connectToDatabase } from '@/lib/mongodb';
import { ProductModel, IProduct } from '@/models/Product';
import { CategoryModel, ICategory } from '@/models/Category';
import { getCurrentUserFromReq } from '@/lib/auth';
import { logAuditNotification } from '@/lib/auditNotification';
import { computeEffectiveProductStock, buildCategoryConfigMap } from '@/lib/productStock';

interface ProductResponse {
  id: string;
  name: string;
  code: string;
  category: string;
  thickness: string;
  size: string;
  sizes: string[];
  sizeStocks?: Record<string, number>;
  colorSizeStocks?: Record<string, Record<string, number>>;
  sizePrices?: Record<string, number>;
  colorSizePrices?: Record<string, Record<string, number>>;
  colors: string[];
  stock: number;
  unit: string;
  minStock: number;
  unitPrice: number;
  description: string;
  branch: 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore';
}

export async function GET() {
  try {
    await connectToDatabase();

    const [products, categories] = await Promise.all([
      ProductModel.find({}).sort({ category: 1, name: 1 }).lean<IProduct[]>(),
      CategoryModel.find({}).lean<ICategory[]>()
    ]);
    const catMap = buildCategoryConfigMap(categories);

    const formatted: ProductResponse[] = products.map((doc) => {
      const sizesArray = Array.isArray(doc.sizes) && doc.sizes.length > 0
        ? doc.sizes
        : (doc.size ? doc.size.split(',').map(s => s.trim()).filter(Boolean) : []);
      const colorsArray = Array.isArray(doc.colors) ? doc.colors : (doc.colors ? [doc.colors] : []);
      const catConfig = catMap.get((doc.category || '').toLowerCase());
      const effectiveStock = computeEffectiveProductStock(
        {
          colors: colorsArray,
          sizes: sizesArray,
          size: doc.size,
          sizeStocks: doc.sizeStocks || {},
          colorSizeStocks: doc.colorSizeStocks || {},
          stock: doc.stock
        },
        catConfig
      );

      return {
        id: doc._id ? doc._id.toString() : '',
        name: doc.name,
        code: doc.code,
        category: doc.category,
        thickness: doc.thickness || '',
        size: sizesArray.length > 0 ? sizesArray[0] : (doc.size || ''),
        sizes: sizesArray,
        sizeStocks: doc.sizeStocks || {},
        colorSizeStocks: doc.colorSizeStocks || {},
        sizePrices: doc.sizePrices || {},
        colorSizePrices: doc.colorSizePrices || {},
        colors: colorsArray,
        stock: effectiveStock,
        unit: doc.unit || 'Units',
        minStock: doc.minStock,
        unitPrice: doc.unitPrice,
        description: doc.description || '',
        branch: (doc.branch as 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore') || 'Ranchi'
      };
    });

    return NextResponse.json({ success: true, count: formatted.length, data: formatted });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database error';
    console.error('Error fetching products:', error);
    return NextResponse.json(
      { success: false, error: message, data: [] },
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
      sizes,
      sizeStocks,
      colorSizeStocks,
      sizePrices,
      colorSizePrices,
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

    const normalizedSizes = Array.isArray(sizes)
      ? sizes.map((s: string) => s.trim()).filter(Boolean)
      : (sizes ? String(sizes).split(',').map((s: string) => s.trim()).filter(Boolean) : (size ? [size.trim()] : []));

    const primarySize = normalizedSizes.length > 0 ? normalizedSizes[0] : (size?.trim() || '');

    const resolvedCategory = category ? category.trim() : 'Boards';
    const catMap = buildCategoryConfigMap(await CategoryModel.find({}).lean<ICategory[]>());
    const catConfig = catMap.get(resolvedCategory.toLowerCase());

    const effectiveStock = computeEffectiveProductStock(
      {
        colors: normalizedColors,
        sizes: normalizedSizes,
        size: primarySize,
        sizeStocks: sizeStocks || {},
        colorSizeStocks: colorSizeStocks || {},
        stock: Number(stock) || 0
      },
      catConfig
    );

    const created = await ProductModel.create({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      category: resolvedCategory,
      thickness: thickness?.trim() || '',
      size: primarySize,
      sizes: normalizedSizes,
      sizeStocks: sizeStocks || {},
      colorSizeStocks: colorSizeStocks || {},
      sizePrices: sizePrices || {},
      colorSizePrices: colorSizePrices || {},
      colors: normalizedColors,
      stock: effectiveStock,
      unit: unit?.trim() || 'Units',
      minStock: Number(minStock) || 10,
      unitPrice: Number(unitPrice) || 0,
      description: description?.trim() || '',
      branch: branch || 'Ranchi'
    });

    // Log audit notification for Super Admin
    const currentUser = await getCurrentUserFromReq(req);
    await logAuditNotification({
      type: 'product_create',
      title: 'Product Added',
      description: `${currentUser?.name || 'A user'} added product "${created.name}" (${created.code}) • ${created.stock} ${created.unit || 'Units'}`,
      actor: {
        id: currentUser?.userId,
        name: currentUser?.name || 'Staff User',
        phone: currentUser?.phone,
        role: currentUser?.role || 'staff'
      },
      payload: {
        productId: created._id.toString(),
        name: created.name,
        code: created.code,
        category: created.category,
        stock: created.stock,
        unit: created.unit
      }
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
        sizes: created.sizes,
        sizeStocks: created.sizeStocks || {},
        colorSizeStocks: created.colorSizeStocks || {},
        sizePrices: created.sizePrices || {},
        colorSizePrices: created.colorSizePrices || {},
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
      sizes,
      sizeStocks,
      colorSizeStocks,
      sizePrices,
      colorSizePrices,
      colors,
      stock, 
      unit,
      minStock, 
      unitPrice, 
      description, 
      branch 
    } = body;

    if (!id && !code) {
      return NextResponse.json(
        { success: false, error: 'Product ID or Code is required for update' },
        { status: 400 }
      );
    }

    const normalizedColors = Array.isArray(colors)
      ? colors.map((c: string) => c.trim()).filter(Boolean)
      : (colors !== undefined ? String(colors).split(',').map((c: string) => c.trim()).filter(Boolean) : undefined);

    const normalizedSizes = Array.isArray(sizes)
      ? sizes.map((s: string) => s.trim()).filter(Boolean)
      : (sizes !== undefined ? String(sizes).split(',').map((s: string) => s.trim()).filter(Boolean) : (size !== undefined ? [size.trim()] : undefined));

    const primarySize = normalizedSizes && normalizedSizes.length > 0 ? normalizedSizes[0] : (size !== undefined ? size.trim() : undefined);

    // Safely update by MongoDB _id if valid, or fallback to unique code
    const query = (id && typeof id === 'string' && id.length === 24 && /^[0-9a-fA-F]{24}$/.test(id))
      ? { _id: id }
      : { code: String(code || '').trim().toUpperCase() };

    const existingProduct = await ProductModel.findOne(query).lean<IProduct>();
    if (!existingProduct) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    // Only Super Admin is permitted to remove any existing size or color from a product
    const removingExistingSizes = (() => {
      if (normalizedSizes === undefined) return false;
      const prevSizes = Array.isArray(existingProduct.sizes) && existingProduct.sizes.length > 0
        ? existingProduct.sizes
        : (existingProduct.size ? existingProduct.size.split(',').map((s: string) => s.trim()).filter(Boolean) : []);
      const nextLower = new Set(normalizedSizes.map((s: string) => s.toLowerCase()));
      return prevSizes.some((sz: string) => sz && !nextLower.has(sz.toLowerCase()));
    })();

    const removingExistingColors = (() => {
      if (normalizedColors === undefined) return false;
      const prevColors = Array.isArray(existingProduct.colors) ? existingProduct.colors : [];
      const nextLower = new Set(normalizedColors.map((c: string) => c.trim().toLowerCase()));
      return prevColors.some((col: string) => col && !nextLower.has(col.trim().toLowerCase()));
    })();

    if (removingExistingSizes || removingExistingColors) {
      const currentUser = await getCurrentUserFromReq(req);
      if (!currentUser || currentUser.role !== 'super_admin') {
        return NextResponse.json(
          {
            success: false,
            error: removingExistingSizes
              ? 'Forbidden: Only Super Admin can remove existing product sizes.'
              : 'Forbidden: Only Super Admin can remove existing product colors.'
          },
          { status: 403 }
        );
      }
    }

    const updateFields: Record<string, unknown> = {};
    if (name) updateFields.name = name.trim();
    if (code) updateFields.code = code.trim().toUpperCase();
    if (category) updateFields.category = category.trim();
    if (thickness !== undefined) updateFields.thickness = thickness;
    if (primarySize !== undefined) updateFields.size = primarySize;
    if (normalizedSizes !== undefined) updateFields.sizes = normalizedSizes;
    if (sizeStocks !== undefined) updateFields.sizeStocks = sizeStocks;
    if (colorSizeStocks !== undefined) updateFields.colorSizeStocks = colorSizeStocks;
    if (sizePrices !== undefined) updateFields.sizePrices = sizePrices;
    if (colorSizePrices !== undefined) updateFields.colorSizePrices = colorSizePrices;
    if (normalizedColors !== undefined) updateFields.colors = normalizedColors;
    if (unit !== undefined) updateFields.unit = unit?.trim() || 'Units';
    if (minStock !== undefined) updateFields.minStock = Number(minStock) || 0;
    if (unitPrice !== undefined) updateFields.unitPrice = Number(unitPrice) || 0;
    if (description !== undefined) updateFields.description = description;
    if (branch !== undefined) updateFields.branch = branch;

    const resolvedCategory = category ? category.trim() : existingProduct.category;
    const catMap = buildCategoryConfigMap(await CategoryModel.find({}).lean<ICategory[]>());
    const catConfig = catMap.get((resolvedCategory || '').toLowerCase());
    const resolvedColors = normalizedColors !== undefined
      ? normalizedColors
      : (Array.isArray(existingProduct.colors) ? existingProduct.colors : []);
    const resolvedSizes = normalizedSizes !== undefined
      ? normalizedSizes
      : (Array.isArray(existingProduct.sizes) && existingProduct.sizes.length > 0
          ? existingProduct.sizes
          : (existingProduct.size ? existingProduct.size.split(',').map((s: string) => s.trim()).filter(Boolean) : []));

    updateFields.stock = computeEffectiveProductStock(
      {
        colors: resolvedColors,
        sizes: resolvedSizes,
        size: primarySize !== undefined ? primarySize : existingProduct.size,
        sizeStocks: sizeStocks !== undefined ? sizeStocks : (existingProduct.sizeStocks || {}),
        colorSizeStocks: colorSizeStocks !== undefined ? colorSizeStocks : (existingProduct.colorSizeStocks || {}),
        stock: stock !== undefined ? (Number(stock) || 0) : (existingProduct.stock || 0)
      },
      catConfig
    );

    const updated = await ProductModel.findOneAndUpdate(
      query,
      { $set: updateFields },
      { new: true, lean: true }
    );

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Product not found' },
        { status: 404 }
      );
    }

    const docSizes = Array.isArray(updated.sizes) && updated.sizes.length > 0
      ? updated.sizes
      : (normalizedSizes && normalizedSizes.length > 0 ? normalizedSizes : (updated.size ? [updated.size] : []));

    const docColors = Array.isArray(updated.colors) && updated.colors.length > 0
      ? updated.colors
      : (normalizedColors || []);

    return NextResponse.json({
      success: true,
      data: {
        id: updated._id ? updated._id.toString() : '',
        name: updated.name,
        code: updated.code,
        category: updated.category,
        thickness: updated.thickness || '',
        size: docSizes.length > 0 ? docSizes[0] : (updated.size || ''),
        sizes: docSizes,
        sizeStocks: updated.sizeStocks || sizeStocks || {},
        colorSizeStocks: updated.colorSizeStocks || colorSizeStocks || {},
        sizePrices: updated.sizePrices || sizePrices || {},
        colorSizePrices: updated.colorSizePrices || colorSizePrices || {},
        colors: docColors,
        stock: updated.stock,
        unit: updated.unit || 'Units',
        minStock: updated.minStock,
        unitPrice: updated.unitPrice,
        description: updated.description || '',
        branch: updated.branch || 'Ranchi'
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

    // Log audit notification for Super Admin with full product backup for instant undo
    const currentUser = await getCurrentUserFromReq(req);
    await logAuditNotification({
      type: 'product_delete',
      title: 'Product Deleted',
      description: `${currentUser?.name || 'A user'} deleted product "${deleted.name}" (${deleted.code}) • ${deleted.stock} ${deleted.unit || 'Units'}`,
      actor: {
        id: currentUser?.userId,
        name: currentUser?.name || 'Staff User',
        phone: currentUser?.phone,
        role: currentUser?.role || 'staff'
      },
      payload: {
        productId: deleted._id.toString(),
        product: {
          name: deleted.name,
          code: deleted.code,
          category: deleted.category,
          thickness: deleted.thickness,
          size: deleted.size,
          sizes: deleted.sizes,
          sizeStocks: deleted.sizeStocks,
          colorSizeStocks: deleted.colorSizeStocks,
          sizePrices: deleted.sizePrices,
          colorSizePrices: deleted.colorSizePrices,
          colors: deleted.colors,
          stock: deleted.stock,
          unit: deleted.unit,
          minStock: deleted.minStock,
          unitPrice: deleted.unitPrice,
          description: deleted.description,
          branch: deleted.branch
        }
      }
    });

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
