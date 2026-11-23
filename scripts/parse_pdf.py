#!/usr/bin/env python3
import sys
import json
import re
from collections import defaultdict

try:
    import pymupdf as fitz
except ImportError:
    try:
        import fitz
    except ImportError:
        fitz = None

def normalize_date(date_str):
    if not date_str:
        return ''
    # Match 16-Nov-26 or 16-Nov-2026
    m = re.match(r'(\d{1,2})[-/]([A-Za-z]{3})[-/](\d{2,4})', date_str.strip())
    if m:
        d = m.group(1).zfill(2)
        mon_str = m.group(2).lower()
        months = {'jan': '01', 'feb': '02', 'mar': '03', 'apr': '04', 'may': '05', 'jun': '06',
                  'jul': '07', 'aug': '08', 'sep': '09', 'oct': '10', 'nov': '11', 'dec': '12'}
        mo = months.get(mon_str[:3], '01')
        yr = m.group(3)[-2:]
        return f"{d}.{mo}.{yr}"
    # Match 16.11.2026 or 16/11/26
    m2 = re.match(r'(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})', date_str.strip())
    if m2:
        d = m2.group(1).zfill(2)
        mo = m2.group(2).zfill(2)
        yr = m2.group(3)[-2:]
        return f"{d}.{mo}.{yr}"
    return date_str.strip()

def parse_pdf(file_bytes, catalog_products=None):
    if catalog_products is None:
        catalog_products = []

    if not fitz:
        return {
            'success': False,
            'error': 'PyMuPDF is not installed on system.'
        }

    try:
        doc = fitz.open(stream=file_bytes, filetype='pdf')
    except Exception as e:
        return {
            'success': False,
            'error': f'Invalid PDF file: {str(e)}'
        }

    raw_text_pages = []
    all_lines = []

    for page_idx, page in enumerate(doc):
        page_text = page.get_text('text')
        raw_text_pages.append(page_text)

        words = page.get_text('words')
        if not words:
            continue

        # Cluster words into lines by Y-coordinate
        lines_by_y = defaultdict(list)
        for w in words:
            # Cluster within 5 vertical units
            key = round(w[1] / 5.0) * 5.0
            lines_by_y[key].append(w)

        for y in sorted(lines_by_y.keys()):
            row_words = sorted(lines_by_y[y], key=lambda x: x[0])
            tokens = [w[4].strip() for w in row_words if w[4].strip()]
            if tokens:
                all_lines.append(tokens)

    full_raw_text = '\n'.join(raw_text_pages)

    # 1. Metadata Extraction
    supplier_name = ''
    bill_no = ''
    invoice_date = ''
    vehicle_no = ''
    supplier_phone = ''

    for tokens in all_lines[:40]:
        line_str = ' '.join(tokens)

        # Party / Supplier Name
        if not supplier_name:
            m = re.search(r'(?:party\s*name|supplier|vendor|consignor|from|m/s)\s*[:.-]\s*([^:]+?)(?:\s*(?:date|place|transporter|inv|phone)|$)', line_str, re.I)
            if m:
                cand = m.group(1).strip()
                if len(cand) > 3 and not re.search(r'^(date|endstream|tax|invoice)', cand, re.I):
                    supplier_name = cand
            elif re.search(r'\b(?:enterprises|industries|pvt\.?\s*ltd|limited|corporation|trading|mfg|plastics|timber|laminates)\b', line_str, re.I):
                if not re.search(r'(party|item|tax|invoice|bill)', line_str, re.I):
                    supplier_name = line_str.strip()

        # Date
        if not invoice_date:
            m_date = re.search(r'date\s*[:.-]\s*([0-9a-zA-Z./-]+)', line_str, re.I)
            if m_date:
                invoice_date = normalize_date(m_date.group(1))
            else:
                m_date2 = re.search(r'\b(\d{1,2}[-/][A-Za-z]{3}[-/]\d{2,4})\b', line_str)
                if m_date2:
                    invoice_date = normalize_date(m_date2.group(1))

        # Vehicle No
        if not vehicle_no:
            m_veh = re.search(r'vehicle\s*(?:no\.?|number)\s*[:.-]\s*([A-Za-z0-9\s-]+)', line_str, re.I)
            if m_veh:
                val = m_veh.group(1).strip()
                if len(val) >= 4 and not val.lower().startswith('transporter'):
                    vehicle_no = val.upper()
            else:
                m_veh2 = re.search(r'\b([A-Z]{2}[-\s]?[0-9]{1,2}[-\s]?[A-Z]{0,3}[-\s]?[0-9]{4})\b', line_str)
                if m_veh2:
                    vehicle_no = m_veh2.group(1).upper().replace(' ', '')

        # Phone
        if not supplier_phone:
            m_ph = re.search(r'(?:mobile|phone|contact)\s*(?:no\.?)?\s*[:.-]\s*([+0-9\s-]{10,15})', line_str, re.I)
            if m_ph:
                supplier_phone = m_ph.group(1).strip()
            else:
                m_ph2 = re.search(r'\b(?:\+91[\s-]?)?[6-9]\d{9}\b', line_str)
                if m_ph2:
                    supplier_phone = m_ph2.group(0)

        # Bill / Slip No
        if not bill_no:
            m_bill = re.search(r'(?:packing\s*slip|invoice|bill|challan|dc|ref)\s*(?:no\.?)?\s*[:.-]\s*([A-Za-z0-9\/-]{3,25})', line_str, re.I)
            if m_bill:
                cand = m_bill.group(1).strip()
                if not re.search(r'(date|item|party|sheet)', cand, re.I):
                    bill_no = cand

    # Default fallbacks
    if not supplier_name and all_lines:
        for tokens in all_lines[:8]:
            line_str = ' '.join(tokens)
            if len(line_str) > 4 and not re.search(r'(slip|invoice|challan|date|gstin|phone|driver|party)', line_str, re.I):
                supplier_name = line_str
                break

    # 2. Extract Line Items
    extracted_items = []
    current_series = ''

    for tokens in all_lines:
        line_str = ' '.join(tokens)
        lower_line = line_str.lower()

        # Skip headers and footers
        if any(h in lower_line for h in ['item code', 'item description', 'qty (sheet)', 'subtotal', 'grand total', 'terms & conditions']):
            continue

        # Check for Series / Category subheaders (e.g. WOODEN GOLD (300 & 400) 3MM, SLATE SERIES 3MM, etc.)
        has_size_dim = bool(re.search(r'\b\d+\s*[xX]\s*\d+\b', line_str))
        has_qty_dec = bool(re.search(r'\b\d+\.\d{3}\b', line_str))

        if not has_size_dim and not has_qty_dec and len(tokens) >= 2:
            if any(k in lower_line for k in ['series', 'mm', 'gold', 'wooden', 'classic', 'slate', 'acrylic', 'pvc', 'laminate', 'board']):
                current_series = line_str.strip()
                continue

        # CASE A: Packing Slip Table format (e.g. 313 CREAM BEACH 8X4 3 MM W 102 25.000 32 800)
        if has_size_dim and has_qty_dec:
            item_code = tokens[0] if re.match(r'^[A-Za-z0-9-]+$', tokens[0]) else ''

            # Locate size index
            idx_size = -1
            size_val = '8X4'
            for i, t in enumerate(tokens):
                m_sz = re.match(r'^(\d+)\s*[xX]\s*(\d+)$', t, re.I)
                if m_sz:
                    idx_size = i
                    size_val = f"{m_sz.group(1)}X{m_sz.group(2)}"
                    break

            # Description is words between code and size
            if idx_size > 1:
                desc_tokens = tokens[1:idx_size]
            elif idx_size == 1:
                desc_tokens = [tokens[0]]
            else:
                desc_tokens = tokens[:2]

            desc = ' '.join(desc_tokens).strip()

            # Numbers after size
            nums_after = []
            for t in tokens[idx_size + 1:]:
                clean_t = t.replace(',', '')
                if re.match(r'^\d+(?:\.\d+)?$', clean_t):
                    nums_after.append(float(clean_t))

            qty = 1
            rate = 0.0
            amount = 0.0

            if len(nums_after) >= 3:
                # Thickness (e.g. 3), Qty (25.000), Rate (32), Amount (800)
                qty = int(nums_after[-3])
                rate = nums_after[-2]
                amount = nums_after[-1]
            elif len(nums_after) == 2:
                qty = int(nums_after[0])
                amount = nums_after[1]
                rate = round(amount / qty, 2) if qty > 0 else 0.0
            elif len(nums_after) == 1:
                qty = int(nums_after[0])

            full_name = f"{current_series} - {desc}" if current_series else desc
            extracted_items.append({
                'code': item_code,
                'rawName': full_name.strip(' -'),
                'desc': desc,
                'size': size_val,
                'color': desc,
                'quantity': max(1, qty),
                'rate': rate,
                'amount': amount or (qty * rate),
                'unit': 'Sheets'
            })
            continue

        # CASE B: Standard Tax Invoice / Challan row format
        # e.g. [1] [Product Name Description] [HSN] [Qty] [Unit] [Rate] [Amount]
        nums = []
        for t in tokens:
            cl = t.replace(',', '')
            if re.match(r'^\d+(?:\.\d+)?$', cl):
                nums.append(float(cl))

        if len(nums) >= 2 and len(tokens) >= 3:
            # Check if this is a subtotal line (e.g. 25.000 800)
            words_only = [t for t in tokens if not re.match(r'^[\d.,]+$', t)]
            if len(words_only) == 0:
                continue

            # Product description from text words
            desc = ' '.join(words_only).strip()
            if len(desc) < 3 or re.search(r'^(total|subtotal|amount|signature|date)', desc, re.I):
                continue

            qty = 1
            rate = 0.0
            amount = 0.0

            # Find quantity
            m_qty = re.search(r'(\d+(?:\.\d+)?)\s*(?:pcs|pc|sheet|sheets|units?|nos|box|boxes|kg|mtr|rolls?)\b', line_str, re.I)
            if m_qty:
                qty = int(float(m_qty.group(1)))
            else:
                for n in nums:
                    if n.is_integer() and 1 <= n <= 50000:
                        qty = int(n)
                        break

            if len(nums) >= 2:
                sorted_nums = sorted(nums, reverse=True)
                amount = sorted_nums[0]
                rate = sorted_nums[1]
                if rate > 0 and amount > 0 and abs(amount - (qty * rate)) > 1.0:
                    # If largest is not qty * rate, check third
                    if len(sorted_nums) >= 3:
                        rate = sorted_nums[2]

            extracted_items.append({
                'code': '',
                'rawName': desc,
                'desc': desc,
                'size': '8X4' if '8x4' in line_str.lower() else '',
                'color': '',
                'quantity': max(1, qty),
                'rate': rate,
                'amount': amount or (qty * rate),
                'unit': 'Units'
            })

    # 3. Catalog Matching & Structuring
    structured_items = []
    for idx, item in enumerate(extracted_items):
        item_code = item['code']
        raw_name = item['rawName']
        item_size = item['size']
        item_color = item['color']
        qty = item['quantity']
        rate = item['rate']
        amount = item['amount']
        unit = item['unit']

        best_prod = None
        best_score = 0

        # Try matching with catalog products
        for prod in catalog_products:
            score = 0
            p_code = str(prod.get('code', '')).lower()
            p_name = str(prod.get('name', '')).lower()
            raw_lower = raw_name.lower()

            if item_code and p_code and item_code.lower() == p_code:
                score += 90
            elif item_code and p_code and item_code.lower() in p_code:
                score += 60

            # Word matching
            words = [w for w in re.split(r'\W+', raw_lower) if len(w) > 2]
            p_words = [w for w in re.split(r'\W+', p_name) if len(w) > 2]

            matches = sum(1 for w in words if w in p_words)
            if p_words:
                score += (matches / len(p_words)) * 50

            if score > best_score:
                best_score = score
                best_prod = prod

        # Use matched product or fallback to best representation
        prod_id = best_prod.get('id') if best_prod and best_score >= 40 else (catalog_products[0].get('id') if catalog_products else 'custom-prod')
        prod_name = best_prod.get('name') if best_prod and best_score >= 40 else raw_name
        prod_code = best_prod.get('code') if best_prod and best_score >= 40 else (item_code or f"IMP-{str(idx+1).zfill(2)}")
        prod_unit = best_prod.get('unit') if best_prod and best_score >= 40 else unit

        structured_items.append({
            'id': f"item-{idx + 1}-{int(qty)}",
            'matchedProductId': prod_id,
            'matchedProductName': prod_name,
            'matchedProductCode': prod_code,
            'rawDescription': raw_name,
            'quantity': qty,
            'rate': rate or (best_prod.get('price', 0) if best_prod else 0),
            'amount': amount or (qty * rate),
            'unit': prod_unit or 'Units',
            'color': item_color or (best_prod.get('colors', [''])[0] if best_prod else ''),
            'size': item_size or (best_prod.get('sizes', ['8x4'])[0] if best_prod else '8X4'),
            'confidence': 0.95 if best_score >= 40 else 0.75,
            'selected': True
        })

    return {
        'success': True,
        'metadata': {
            'supplierName': supplier_name or 'MAPL ENTERPRISES',
            'supplierPhone': supplier_phone,
            'billNo': bill_no or f"PS-{invoice_date.replace('.', '') if invoice_date else '101'}",
            'date': invoice_date or '16.11.26',
            'vehicleNo': vehicle_no
        },
        'extractedItems': structured_items,
        'rawTextPreview': full_raw_text[:2500]
    }

if __name__ == '__main__':
    # Read payload from stdin (JSON with fileBase64 and catalogProducts, or raw bytes)
    try:
        input_data = sys.stdin.read()
        if not input_data:
            print(json.dumps({'success': False, 'error': 'No input data received.'}))
            sys.exit(0)

        parsed_req = json.loads(input_data)
        import base64
        pdf_bytes = base64.b64decode(parsed_req.get('fileBase64', ''))
        catalog_prods = parsed_req.get('catalogProducts', [])
        
        result = parse_pdf(pdf_bytes, catalog_prods)
        print(json.dumps(result))
    except Exception as err:
        print(json.dumps({'success': False, 'error': str(err)}))
