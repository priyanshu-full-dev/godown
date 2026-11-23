import { NextRequest, NextResponse } from 'next/server';
import { extractTextFromPdfBuffer, parseInvoiceText, CatalogProductMinimal } from '@/lib/pdfInvoiceParser';
import { connectToDatabase } from '@/lib/mongodb';
import { ProductModel } from '@/models/Product';
import { getAuthUser } from '@/lib/api-auth';
import { spawnSync } from 'child_process';
import path from 'path';

export async function POST(req: NextRequest) {
  try {
    const authUser = await getAuthUser(req);
    if (!authUser) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. Please log in first.' },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    const rawTextInput = formData.get('rawText') as string | null;

    if ((!file || file.size === 0) && (!rawTextInput || !rawTextInput.trim())) {
      return NextResponse.json(
        { success: false, error: 'Please provide a valid PDF file or invoice text to parse.' },
        { status: 400 }
      );
    }

    // Connect to database to fetch catalog products for smart matching
    let catalogProducts: CatalogProductMinimal[] = [];
    try {
      await connectToDatabase();
      const dbProducts = await ProductModel.find().lean();
      catalogProducts = dbProducts.map((p) => {
        const item = p as unknown as Record<string, unknown>;
        return {
          id: String(item._id),
          name: String(item.name || ''),
          code: String(item.code || ''),
          category: item.category ? String(item.category) : undefined,
          stock: typeof item.stock === 'number' ? item.stock : undefined,
          unit: item.unit ? String(item.unit) : 'Units',
          price: typeof item.price === 'number' ? item.price : 0,
          colors: Array.isArray(item.colors) ? (item.colors as string[]) : [],
          sizes: Array.isArray(item.sizes) ? (item.sizes as string[]) : []
        };
      });
    } catch (dbErr) {
      console.warn('Could not fetch DB products for matching, fallback to empty:', dbErr);
    }

    // 1. Try High-Precision PyMuPDF extractor if PDF file is provided
    if (file && file.size > 0) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const base64File = buffer.toString('base64');

      try {
        const scriptPath = path.join(process.cwd(), 'scripts', 'parse_pdf.py');
        const payload = JSON.stringify({
          fileBase64: base64File,
          catalogProducts
        });

        const pyResult = spawnSync('python3', [scriptPath], {
          input: payload,
          encoding: 'utf-8',
          maxBuffer: 20 * 1024 * 1024,
          timeout: 10000
        });

        if (pyResult.status === 0 && pyResult.stdout) {
          const parsedJson = JSON.parse(pyResult.stdout);
          if (parsedJson.success && parsedJson.extractedItems && parsedJson.extractedItems.length > 0) {
            return NextResponse.json({
              success: true,
              metadata: parsedJson.metadata,
              extractedItems: parsedJson.extractedItems,
              rawTextPreview: parsedJson.rawTextPreview || '',
              totalFound: parsedJson.extractedItems.length
            });
          }
        }
      } catch (pyErr) {
        console.warn('Python PDF parser fallback to JS parser:', pyErr);
      }

      // Fallback to JS stream parser
      const rawText = extractTextFromPdfBuffer(buffer);
      const parsed = parseInvoiceText(rawText, catalogProducts);

      return NextResponse.json({
        success: true,
        metadata: parsed.metadata,
        extractedItems: parsed.extractedItems,
        rawTextPreview: parsed.rawText.slice(0, 2000),
        totalFound: parsed.extractedItems.length
      });
    }

    // 2. If raw text was pasted manually
    if (rawTextInput && rawTextInput.trim()) {
      const parsed = parseInvoiceText(rawTextInput.trim(), catalogProducts);
      return NextResponse.json({
        success: true,
        metadata: parsed.metadata,
        extractedItems: parsed.extractedItems,
        rawTextPreview: parsed.rawText.slice(0, 2000),
        totalFound: parsed.extractedItems.length
      });
    }

    return NextResponse.json(
      { success: false, error: 'Could not process the uploaded file.' },
      { status: 400 }
    );
  } catch (error: unknown) {
    console.error('PDF parsing error:', error);
    const message = error instanceof Error ? error.message : 'Failed to parse invoice PDF.';
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
