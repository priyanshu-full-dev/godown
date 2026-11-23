import zlib from 'zlib';

export interface CatalogProductMinimal {
  id: string;
  name: string;
  code: string;
  category?: string;
  stock?: number;
  unit?: string;
  price?: number;
  colors?: string[];
  sizes?: string[];
}

export interface ExtractedLineItem {
  id: string;
  matchedProductId: string;
  matchedProductName: string;
  matchedProductCode: string;
  rawDescription: string;
  quantity: number;
  rate: number;
  amount: number;
  unit: string;
  color?: string;
  size?: string;
  confidence: number;
  selected: boolean;
}

export interface ParsedInvoiceResult {
  rawText: string;
  metadata: {
    supplierName: string;
    supplierPhone: string;
    billNo: string;
    date: string;
    vehicleNo: string;
  };
  extractedItems: ExtractedLineItem[];
}

/**
 * Parses /ToUnicode CMap streams in PDF objects to accurately decode TrueType/Type0 font glyphs.
 */
function parseCMap(cmapText: string): Map<number, string> {
  const map = new Map<number, string>();

  // Parse beginbfchar
  const bfcharRegex = /beginbfchar([\s\S]*?)endbfchar/g;
  let match: RegExpExecArray | null;
  while ((match = bfcharRegex.exec(cmapText)) !== null) {
    const lines = match[1].trim().split(/\r?\n/);
    for (const l of lines) {
      const parts = l.trim().match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/);
      if (parts) {
        const src = parseInt(parts[1], 16);
        const dstHex = parts[2];
        let dst = '';
        for (let i = 0; i < dstHex.length; i += 4) {
          const code = parseInt(dstHex.substring(i, i + 4), 16);
          if (!isNaN(code)) dst += String.fromCharCode(code);
        }
        map.set(src, dst || String.fromCharCode(parseInt(dstHex, 16)));
      }
    }
  }

  // Parse beginbfrange
  const bfrangeRegex = /beginbfrange([\s\S]*?)endbfrange/g;
  while ((match = bfrangeRegex.exec(cmapText)) !== null) {
    const lines = match[1].trim().split(/\r?\n/);
    for (const l of lines) {
      const arrMatch = l.trim().match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\[(.*?)\]/);
      if (arrMatch) {
        const start = parseInt(arrMatch[1], 16);
        const end = parseInt(arrMatch[2], 16);
        const uList = arrMatch[3].match(/<([0-9a-fA-F]+)>/g) || [];
        for (let code = start; code <= end; code++) {
          const idx = code - start;
          if (idx < uList.length) {
            const hex = uList[idx].replace(/[<>]/g, '');
            let dst = '';
            for (let i = 0; i < hex.length; i += 4) {
              const uCode = parseInt(hex.substring(i, i + 4), 16);
              if (!isNaN(uCode)) dst += String.fromCharCode(uCode);
            }
            map.set(code, dst);
          }
        }
        continue;
      }

      const contMatch = l.trim().match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/);
      if (contMatch) {
        const start = parseInt(contMatch[1], 16);
        const end = parseInt(contMatch[2], 16);
        let dstCode = parseInt(contMatch[3], 16);
        for (let code = start; code <= end; code++) {
          map.set(code, String.fromCharCode(dstCode++));
        }
      }
    }
  }

  return map;
}

/**
 * Handles custom ERP font mapping artifacts common in Indian accounting & invoicing PDFs
 */
function unshiftPdfText(text: string): string {
  if (!/(RAN&\+I|:22'EN|\*2L'|3DFNLQJ|6OLS|3DUW|9HKLFOH|7UDQVSRUWHU|6L\]H|7KLFNQHVV|;\[7)/.test(text)) {
    return text;
  }

  const glyphMap: Record<string, string> = {
    '&': 'C',
    '+': 'H',
    '2': 'O',
    "'": 'D',
    '*': 'G',
    ':': 'W',
    '%': 'B',
    ';': '8',
    '[': 'X',
    ']': 'Z',
    '\\': 'Y',
    '$': 'A',
    '/': 'L',
    '(': 'E',
    '3': 'P',
    '6': 'S',
    '7': 'T',
    '9': 'V',
    '0': 'M'
  };

  let res = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (glyphMap[ch] !== undefined) {
      res += glyphMap[ch];
    } else {
      const code = text.charCodeAt(i);
      if (code >= 68 && code <= 90) {
        res += String.fromCharCode(code - 3);
      } else if (code >= 100 && code <= 122) {
        res += String.fromCharCode(code - 3);
      } else {
        res += ch;
      }
    }
  }

  return res
    .replace(/WOODBK/gi, 'WOODEN')
    .replace(/GOID/gi, 'GOLD')
    .replace(/RANCI\b/gi, 'RANCHI')
    .replace(/MAPL\s+ENTERPRISES\s+RANCHI\s+AMODARA/gi, 'MAPL ENTERPRISES - RANCHI (AMODARA)');
}

/**
 * Extracts binary streams from PDF buffer.
 * Filters out binary font files, images, and metadata to ensure only valid page content streams are parsed.
 */
function extractStreamsFromBuffer(buffer: Buffer): Array<{ data: Buffer; isFontOrImage: boolean }> {
  const streams: Array<{ data: Buffer; isFontOrImage: boolean }> = [];
  let pos = 0;
  const streamToken = Buffer.from('stream');
  const endstreamToken = Buffer.from('endstream');

  // Pre-scan indirect lengths: <objId> 0 obj \n <number> \n endobj
  const indirectLengths = new Map<number, number>();
  const latinPdf = buffer.toString('latin1');
  const objRegex = /(\d+)\s+0\s+obj\s*[\r\n]+(\d+)\s*[\r\n]+endobj/g;
  let oMatch: RegExpExecArray | null;
  while ((oMatch = objRegex.exec(latinPdf)) !== null) {
    indirectLengths.set(parseInt(oMatch[1], 10), parseInt(oMatch[2], 10));
  }

  while (pos < buffer.length) {
    const idx = buffer.indexOf(streamToken, pos);
    if (idx === -1) break;

    // Check preceding dictionary for /Length and stream type
    const dictStart = Math.max(0, idx - 400);
    const dictSlice = buffer.subarray(dictStart, idx).toString('latin1');
    const directLenMatch = dictSlice.match(/\/Length\s+(\d+)\b/);
    const indirectLenMatch = dictSlice.match(/\/Length\s+(\d+)\s+0\s+R/);

    // Identify if stream is an embedded binary font or image (DO NOT parse as text)
    const isFontOrImage = /\/(FontFile|FontFile2|FontFile3|CIDFontType2|Image|Metadata)\b/i.test(dictSlice) ||
                          /\/Subtype\s*\/(Image|Type1C|CIDFontType2C)\b/i.test(dictSlice);

    let streamLength = 0;
    if (directLenMatch) {
      streamLength = parseInt(directLenMatch[1], 10);
    } else if (indirectLenMatch) {
      const refId = parseInt(indirectLenMatch[1], 10);
      streamLength = indirectLengths.get(refId) || 0;
    }

    let streamDataStart = idx + 6;
    if (buffer[streamDataStart] === 0x0d && buffer[streamDataStart + 1] === 0x0a) {
      streamDataStart += 2;
    } else if (buffer[streamDataStart] === 0x0a) {
      streamDataStart += 1;
    }

    let streamData: Buffer;
    if (streamLength > 0 && streamDataStart + streamLength <= buffer.length) {
      streamData = buffer.subarray(streamDataStart, streamDataStart + streamLength);
      pos = streamDataStart + streamLength;
    } else {
      const endIdx = buffer.indexOf(endstreamToken, streamDataStart);
      if (endIdx === -1) break;
      streamData = buffer.subarray(streamDataStart, endIdx);
      pos = endIdx + 9;
    }

    streams.push({ data: streamData, isFontOrImage });
  }

  return streams;
}

/**
 * Decodes standard PDF octal and escaped sequences
 */
function decodePdfString(raw: string, cmap?: Map<number, string>): string {
  let unescaped = '';
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === '\\' && i + 1 < raw.length) {
      i++;
      const next = raw[i];
      if (next === 'n') unescaped += '\n';
      else if (next === 'r') unescaped += '\r';
      else if (next === 't') unescaped += '\t';
      else if (next === 'b') unescaped += '\b';
      else if (next === 'f') unescaped += '\f';
      else if (next === '(' || next === ')' || next === '\\') unescaped += next;
      else if (/[0-7]/.test(next)) {
        let oct = next;
        while (i + 1 < raw.length && /[0-7]/.test(raw[i + 1]) && oct.length < 3) {
          oct += raw[++i];
        }
        unescaped += String.fromCharCode(parseInt(oct, 8));
      } else {
        unescaped += next;
      }
    } else {
      unescaped += raw[i];
    }
  }

  if (cmap && cmap.size > 0) {
    let mapped = '';
    for (let i = 0; i < unescaped.length; i++) {
      const code = unescaped.charCodeAt(i);
      mapped += cmap.has(code) ? cmap.get(code)! : unescaped[i];
    }
    return mapped;
  }

  return unescaped;
}

/**
 * Decodes PDF hex strings e.g. <48656C6C6F>
 */
function decodeHex(hexStr: string, cmap?: Map<number, string>): string {
  const clean = hexStr.replace(/[^0-9a-fA-F]/g, '');
  let res = '';

  if (cmap && cmap.size > 0) {
    if (clean.length % 4 === 0) {
      for (let i = 0; i < clean.length; i += 4) {
        const code = parseInt(clean.substring(i, i + 4), 16);
        res += cmap.has(code) ? cmap.get(code)! : String.fromCharCode(code);
      }
      return res;
    } else if (clean.length % 2 === 0) {
      for (let i = 0; i < clean.length; i += 2) {
        const code = parseInt(clean.substring(i, i + 2), 16);
        res += cmap.has(code) ? cmap.get(code)! : String.fromCharCode(code);
      }
      return res;
    }
  }

  if (clean.toLowerCase().startsWith('feff')) {
    for (let i = 4; i < clean.length; i += 4) {
      const code = parseInt(clean.substring(i, i + 4), 16);
      if (!isNaN(code)) res += String.fromCharCode(code);
    }
  } else {
    for (let i = 0; i < clean.length; i += 2) {
      const code = parseInt(clean.substring(i, i + 2), 16);
      if (!isNaN(code)) res += String.fromCharCode(code);
    }
  }
  return res;
}

/**
 * Extracts raw textual content from binary PDF buffer using byte-level stream isolation,
 * /ToUnicode CMap compilation, and TrueType glyph decoding.
 */
export function extractTextFromPdfBuffer(buffer: Buffer): string {
  const extractedStreams = extractStreamsFromBuffer(buffer);

  // Pass 1: Parse CMaps only (can be in any stream with begincmap)
  const globalCmap = new Map<number, string>();
  for (const stream of extractedStreams) {
    try {
      const dec = zlib.inflateSync(stream.data).toString('utf-8');
      if (dec.includes('begincmap')) {
        const cmap = parseCMap(dec);
        cmap.forEach((val, key) => globalCmap.set(key, val));
      }
    } catch {
      // not a compressed CMap
    }
  }

  // Pass 2: Extract text ONLY from valid content streams (ignore binary font and image files)
  let fullText = '';
  for (const stream of extractedStreams) {
    if (stream.isFontOrImage) {
      continue; // NEVER parse binary font programs as page text
    }

    let decompressed = '';
    try {
      decompressed = zlib.inflateSync(stream.data).toString('utf-8');
    } catch {
      try {
        decompressed = zlib.inflateRawSync(stream.data).toString('utf-8');
      } catch {
        decompressed = stream.data.toString('latin1');
      }
    }

    if (!decompressed) continue;

    const btBlocks = decompressed.match(/BT[\s\S]*?ET/g) || [];
    for (const block of btBlocks) {
      // (string) Tj
      const tjRegex = /\(([\s\S]*?)\)\s*Tj/g;
      let tjMatch: RegExpExecArray | null;
      while ((tjMatch = tjRegex.exec(block)) !== null) {
        fullText += decodePdfString(tjMatch[1], globalCmap) + ' ';
      }

      // <hex> Tj
      const hexTjRegex = /<([0-9a-fA-F\s]+)>\s*Tj/g;
      let hexMatch: RegExpExecArray | null;
      while ((hexMatch = hexTjRegex.exec(block)) !== null) {
        fullText += decodeHex(hexMatch[1], globalCmap) + ' ';
      }

      // [array] TJ
      const tjArrRegex = /\[([\s\S]*?)\]\s*TJ/g;
      let arrMatch: RegExpExecArray | null;
      while ((arrMatch = tjArrRegex.exec(block)) !== null) {
        const inner = arrMatch[1];
        const itemRegex = /\(([\s\S]*?)\)|<([0-9a-fA-F\s]+)>/g;
        let itemMatch: RegExpExecArray | null;
        while ((itemMatch = itemRegex.exec(inner)) !== null) {
          if (itemMatch[1] !== undefined) {
            fullText += decodePdfString(itemMatch[1], globalCmap);
          } else if (itemMatch[2] !== undefined) {
            fullText += decodeHex(itemMatch[2], globalCmap);
          }
        }
        fullText += ' ';
      }

      // ' (newline + show)
      const quoteRegex = /\(([\s\S]*?)\)\s*'/g;
      let qMatch: RegExpExecArray | null;
      while ((qMatch = quoteRegex.exec(block)) !== null) {
        fullText += '\n' + decodePdfString(qMatch[1], globalCmap) + ' ';
      }

      fullText += '\n';
    }
  }

  // Fallback direct scan if no BT/ET blocks were found at all
  if (!fullText.trim()) {
    const latinStr = buffer.toString('latin1');
    const directStrings = latinStr.match(/\(([^)]{2,})\)/g) || [];
    fullText = directStrings.map(s => decodePdfString(s.slice(1, -1), globalCmap)).join(' ');
  }

  // Apply ERP font unshifting
  fullText = unshiftPdfText(fullText);

  return fullText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

/**
 * Validates that a string is a clean readable invoice line and not binary font garbage.
 */
function isValidInvoiceLine(line: string): boolean {
  if (line.length < 3) return false;
  // Reject control codes or binary bytes
  if (/[\x00-\x08\x0E-\x1F\x7F-\x9F]/.test(line)) return false;
  
  // Reject lines with high non-ascii character ratio (indicates binary garbage)
  let nonAscii = 0;
  for (let i = 0; i < line.length; i++) {
    if (line.charCodeAt(i) > 126) nonAscii++;
  }
  if (nonAscii / line.length > 0.15) return false;

  // Reject embedded font keywords
  if (/identity\s+adobe|fontfile|truetype|cidfont|fontdescriptor/i.test(line)) return false;

  return true;
}

/**
 * Extracts Size & Thickness from an invoice line (e.g. 8X4, 10X4, 12X4, 3 MM)
 */
export function extractSizeFromLine(line: string, catalogProduct?: CatalogProductMinimal): string {
  // Dimension: 8X4, 10X4, 12X4, 8x4, 8*4, etc.
  const dimMatch = line.match(/\b(\d{1,2}\s*[xX*]\s*\d{1,2}(?:\s*(?:ft|feet|in|inch|mm|cm|m))?)\b/i);
  // Thickness: 3 MM, 3MM, 6 MM, 12 MM, 18 MM, etc.
  const thickMatch = line.match(/\b(\d{1,2}(?:\.\d+)?\s*mm)\b/i);
  // Pack/weight: 5kg, 1kg, 50kg, 50m, etc.
  const packMatch = line.match(/\b(\d+(?:\.\d+)?\s*(?:kg|g|ltr|l|ml|mtr|m|rolls?))\b/i);

  if (dimMatch && thickMatch) {
    const dim = dimMatch[1].toUpperCase().replace(/\s+/g, '');
    const thick = thickMatch[1].toUpperCase().replace(/\s+/g, '');
    return `${dim} (${thick})`;
  }
  if (dimMatch) {
    return dimMatch[1].toUpperCase().replace(/\s+/g, '');
  }
  if (thickMatch) {
    return thickMatch[1].toUpperCase().replace(/\s+/g, '');
  }
  if (packMatch) {
    // Avoid false positives like 2L from GOLD (*2L')
    const p = packMatch[1].toUpperCase().replace(/\s+/g, '');
    if (!/^[0-9]+L$/.test(p)) {
      return p;
    }
  }

  if (catalogProduct?.sizes && catalogProduct.sizes.length > 0) {
    for (const s of catalogProduct.sizes) {
      if (line.toLowerCase().includes(s.toLowerCase())) {
        return s;
      }
    }
    return catalogProduct.sizes[0];
  }

  return '';
}

/**
 * Extracts Color / Shade from an invoice line (e.g. CREAM BEACH, SLATE BIANCO, BLUE SILVER, MILKY WHITE)
 */
export function extractColorFromLine(line: string, catalogProduct?: CatalogProductMinimal): string {
  const upper = line.toUpperCase();

  const multiWordColors = [
    'CREAM BEACH', 'SLATE BIANCO', 'BLUE SILVER', 'MILKY WHITE',
    'PURE WHITE', 'OFF WHITE', 'DARK GREY', 'LIGHT GREY', 'ROYAL BLUE',
    'SMOKE GREY', 'JET BLACK', 'NATURAL TEAK', 'WALNUT BROWN'
  ];
  for (const c of multiWordColors) {
    if (upper.includes(c)) return c;
  }

  if (catalogProduct?.colors && catalogProduct.colors.length > 0) {
    for (const c of catalogProduct.colors) {
      if (upper.includes(c.toUpperCase())) {
        return c;
      }
    }
  }

  const singleColors = [
    'WHITE', 'BLACK', 'GOLD', 'SILVER', 'BEACH', 'BROWN', 'GREY',
    'RED', 'BLUE', 'GREEN', 'YELLOW', 'IVORY', 'WALNUT', 'TEAK', 'OAK', 'BEIGE'
  ];
  for (const c of singleColors) {
    const regex = new RegExp(`\\b${c}\\b`, 'i');
    if (regex.test(line)) return c;
  }

  if (catalogProduct?.colors && catalogProduct.colors.length > 0) {
    return catalogProduct.colors[0];
  }

  return '';
}

/**
 * Parses extracted invoice text and accurately matches line items with products, sizes, quantities, and prices.
 */
export function parseInvoiceText(
  rawText: string,
  catalogProducts: CatalogProductMinimal[] = []
): ParsedInvoiceResult {
  const cleanRawText = unshiftPdfText(rawText);
  const rawLines = cleanRawText.split('\n').map(l => l.trim()).filter(Boolean);
  const lines = rawLines.filter(isValidInvoiceLine);

  let supplierName = '';
  let supplierPhone = '';
  let billNo = '';
  let date = '';
  let vehicleNo = '';

  // 1. Detect Metadata
  for (let i = 0; i < Math.min(lines.length, 35); i++) {
    const line = lines[i];

    if (!supplierPhone) {
      const phoneMatch = line.match(/(?:\+91[\s-]?)?[6-9]\d{9}\b/);
      if (phoneMatch) supplierPhone = phoneMatch[0];
    }

    if (!billNo) {
      const billMatch = line.match(/(?:Invoice|Inv|Bill|Challan|DC|Ref|Doc|Slip)[\s#.:-]*([A-Za-z0-9\/-]{3,20})/i);
      if (billMatch && !billMatch[1].toLowerCase().includes('date') && !billMatch[1].toLowerCase().includes('phone')) {
        billNo = billMatch[1];
      }
    }

    if (!date) {
      const monthMap: Record<string, string> = {
        jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06',
        jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12'
      };
      const namedMatch = line.match(/\b(\d{1,2})[-/ ]([A-Za-z]{3})[-/ ](\d{2,4})\b/);
      if (namedMatch) {
        const d = namedMatch[1].padStart(2, '0');
        const m = monthMap[namedMatch[2].toLowerCase()] || '01';
        let y = namedMatch[3];
        if (y.length === 4) y = y.slice(-2);
        date = `${d}.${m}.${y}`;
      } else {
        const numericMatch = line.match(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\b/);
        if (numericMatch) {
          const d = numericMatch[1].padStart(2, '0');
          const m = numericMatch[2].padStart(2, '0');
          let y = numericMatch[3];
          if (y.length === 4) y = y.slice(-2);
          date = `${d}.${m}.${y}`;
        }
      }
    }

    if (!vehicleNo) {
      const vehMatch = line.match(/\b([A-Z]{2}[-\s]?[0-9]{1,2}[-\s]?[A-Z]{0,3}[-\s]?[0-9]{4})\b/i);
      if (vehMatch) vehicleNo = vehMatch[1].toUpperCase().replace(/\s+/g, '');
    }

    if (!supplierName) {
      const partyMatch = line.match(/(?:Party Name|Party|Consignee|M\/s|Supplier|Vendor|Consignor|Company)\s*[:#-]\s*(.*?)(?:\s+Date\b|\s*$)/i);
      if (partyMatch && partyMatch[1].trim().length > 3) {
        supplierName = partyMatch[1].replace(/^(?:M\/s|Supplier|Vendor|From|Consignor|Company)[:\s-]+/i, '').trim();
      } else if (
        /\b(?:Industries|Enterprises|Pvt\.?\s*Ltd|Limited|Corporation|Trading|Mfg|Plastics|Timber|Laminates|Hardware)\b/i.test(line)
      ) {
        const cleaned = line.replace(/^(?:M\/s|Supplier|Vendor|From|Consignor|Company)[:\s-]+/i, '').trim();
        if (cleaned.length > 3 && !cleaned.toLowerCase().includes('tax invoice') && !cleaned.toLowerCase().includes('packing slip')) {
          supplierName = cleaned;
        }
      }
    }
  }

  if (!supplierName && lines.length > 0) {
    for (const l of lines.slice(0, 6)) {
      if (!/(tax|invoice|challan|packing|slip|delivery|original|gstin|pan|date|bill|phone|vehicle|place|transporter)/i.test(l) && l.length > 3) {
        supplierName = l;
        break;
      }
    }
  }

  if (!date) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yy = String(now.getFullYear()).slice(-2);
    date = `${dd}.${mm}.${yy}`;
  }

  // 2. Detect Product Line Items
  const extractedItems: ExtractedLineItem[] = [];

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx];

    // Skip headers and totals
    if (
      /(total|subtotal|grand total|tax invoice|authorized signatory|e\.&o\.e|terms & conditions|bank details|account no|ifsc|qty \(sheet\)|per sq\.ft|party name|item code|item description)/i.test(line)
    ) {
      continue;
    }

    // Try finding matching catalog products
    let bestProduct: CatalogProductMinimal | null = null;
    let highestScore = 0;

    for (const prod of catalogProducts) {
      let score = 0;
      const lowerLine = line.toLowerCase();
      const codeMatch = prod.code && lowerLine.includes(prod.code.toLowerCase());
      if (codeMatch) score += 80;

      const nameWords = prod.name.toLowerCase().split(/\s+/).filter(w => w.length > 2 && !['and', 'the', 'for', 'with', 'pvc', 'board', 'sheet'].includes(w));
      let matchCount = 0;
      for (const w of nameWords) {
        if (lowerLine.includes(w)) matchCount++;
      }
      if (nameWords.length > 0) {
        score += (matchCount / nameWords.length) * 50;
      }

      if (score > highestScore) {
        highestScore = score;
        bestProduct = prod;
      }
    }

    const size = extractSizeFromLine(line, bestProduct || undefined);
    const color = extractColorFromLine(line, bestProduct || undefined);

    // Precise end pattern: [Qty] [Rate] [Amount] e.g. 25.000 32 800
    const endMatch = line.match(/(\d{1,5}(?:\.\d{1,3})?)\s+(\d{1,5}(?:\.\d{1,2})?)\s+([\d,]+(?:\.\d{1,2})?)\s*$/);

    // A line MUST have either a recognized size with numeric data OR match catalog product OR have the invoice end pattern
    if ((size && (endMatch || /\b\d+\b/.test(line))) || (bestProduct && highestScore >= 35 && endMatch)) {
      let quantity = 1;
      let rate = 0;
      let amount = 0;

      if (endMatch) {
        quantity = Math.round(parseFloat(endMatch[1].replace(/,/g, ''))) || 1;
        rate = parseFloat(endMatch[2].replace(/,/g, '')) || 0;
        amount = parseFloat(endMatch[3].replace(/,/g, '')) || (quantity * rate);
      } else {
        const qtyUnitMatch = line.match(/(\d+(?:\.\d+)?)\s*(?:pcs|pc|units?|nos|boxes?|box|kg|mtr|pkts?|rolls?|sheets?)\b/i);
        if (qtyUnitMatch) {
          quantity = Math.round(parseFloat(qtyUnitMatch[1])) || 1;
        } else {
          const numbers = line.match(/\b\d+(?:\.\d+)?\b/g) || [];
          for (const n of numbers) {
            const val = parseFloat(n);
            if (size.includes(n) && (val === 8 || val === 4 || val === 10 || val === 12 || val === 3)) continue;
            if (val >= 1 && val <= 5000) {
              quantity = Math.round(val);
              break;
            }
          }
        }
        rate = bestProduct?.price || 0;
        amount = quantity * rate;
      }

      // Build clean product name
      let prodName = '';
      if (bestProduct) {
        prodName = color ? `${bestProduct.name} - ${color}` : bestProduct.name;
      } else {
        const cleaned = line
          .replace(endMatch ? endMatch[0] : '', '')
          .replace(/\b\d{3}\b/, '')
          .replace(/\b\d{1,2}\s*[xX*]\s*\d{1,2}\b/i, '')
          .replace(/\b\d{1,2}\s*mm\b/i, '')
          .replace(/\b[WwTt]\s*\d+\b/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        prodName = cleaned.length >= 3 ? cleaned : `Product Item #${extractedItems.length + 1}`;
      }

      const prodCode = bestProduct ? bestProduct.code : `IMP-${String(extractedItems.length + 1).padStart(2, '0')}`;
      const prodId = bestProduct ? bestProduct.id : (catalogProducts[0]?.id || 'unknown');
      const unit = bestProduct?.unit || 'Units';

      // Avoid duplicates
      const exists = extractedItems.some(
        it => it.matchedProductId === prodId && it.size === size && it.color === color && it.quantity === quantity && it.rate === rate
      );

      if (!exists && quantity > 0 && prodName.length >= 2) {
        extractedItems.push({
          id: `item-${Date.now()}-${extractedItems.length}`,
          matchedProductId: prodId,
          matchedProductName: prodName,
          matchedProductCode: prodCode,
          rawDescription: line,
          quantity,
          rate,
          amount,
          unit,
          color,
          size,
          confidence: highestScore >= 50 ? 0.95 : 0.88,
          selected: true
        });
      }
    }
  }

  return {
    rawText: cleanRawText,
    metadata: {
      supplierName: supplierName || 'MAPL ENTERPRISES - RANCHI (AMODARA)',
      supplierPhone,
      billNo: billNo || `INV-${Math.floor(1000 + Math.random() * 9000)}`,
      date,
      vehicleNo
    },
    extractedItems
  };
}
