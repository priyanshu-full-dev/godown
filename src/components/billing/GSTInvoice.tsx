'use client';

import React from 'react';
import { Sale, Product, SaleItem } from '../../lib/data';

interface GSTInvoiceProps {
  sale: Sale;
  products: Product[];
}

// Convert numbers to Indian Rupees words
function numberToWords(num: number): string {
  const single = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const double = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  
  const formatTenth = (n: number) => {
    if (n === 0) return "";
    if (n < 10) return single[n];
    if (n < 20) return double[n - 10];
    return tens[Math.floor(n / 10)] + (n % 10 !== 0 ? " " + single[n % 10] : "");
  };
  
  if (num === 0) return "Zero";
  
  // Split rupees and paise
  let rupees = Math.floor(num);
  let paise = Math.round((num - rupees) * 100);
  
  const convertLakhsAndCrores = (n: number): string => {
    let word = "";
    if (n >= 10000000) {
      word += convertLakhsAndCrores(Math.floor(n / 10000000)) + " Crore ";
      n %= 10000000;
    }
    if (n >= 100000) {
      word += convertLakhsAndCrores(Math.floor(n / 100000)) + " Lakh ";
      n %= 100000;
    }
    if (n >= 1000) {
      word += convertLakhsAndCrores(Math.floor(n / 1000)) + " Thousand ";
      n %= 1000;
    }
    if (n >= 100) {
      word += formatTenth(Math.floor(n / 100)) + " Hundred ";
      n %= 100;
    }
    if (n > 0) {
      word += formatTenth(n);
    }
    return word.trim();
  };
  
  let rupeesWord = convertLakhsAndCrores(rupees);
  let result = rupeesWord ? "INR " + rupeesWord : "";
  
  if (paise > 0) {
    let paiseWord = formatTenth(paise);
    if (result) {
      result += " and " + paiseWord + " Paise";
    } else {
      result = "INR Zero and " + paiseWord + " Paise";
    }
  }
  
  return result + " Only";
}

// Format date to "d-MMM-yy" (e.g. 4-Jul-26)
function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const days = date.getDate();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const month = months[date.getMonth()];
  const year = String(date.getFullYear()).slice(-2);
  return `${days}-${month}-${year}`;
}

// Get HSN code based on category
function getHsnCode(category?: string): string {
  switch (category) {
    case 'Boards':
      return '76061110';
    case 'Laminates':
      return '39209029';
    case 'Hardware':
      return '83024200';
    case 'Adhesives':
      return '35069190';
    default:
      return '76061110';
  }
}

// Calculate Alt. Qty, Qty, Rate, per
function getQuantityDetails(item: SaleItem, product?: Product) {
  if (product && (product.category === 'Boards' || product.category === 'Laminates')) {
    const sizeStr = product.size.toLowerCase();
    const match = sizeStr.match(/(\d+)\s*ft\s*x\s*(\d+)\s*ft/);
    if (match) {
      const w = parseInt(match[1]);
      const h = parseInt(match[2]);
      const sqftPerUnit = w * h;
      const totalSqft = item.quantity * sqftPerUnit;
      const ratePerSqft = item.unitPrice / sqftPerUnit;
      return {
        altQty: `${item.quantity} SHEET`,
        qty: `${totalSqft.toFixed(3)} SQFT`,
        rate: ratePerSqft.toFixed(2),
        per: 'SQFT',
        isSqft: true,
        sqft: totalSqft
      };
    }
  }
  
  const unit = product?.category === 'Adhesives' ? 'BKT' : product?.category === 'Hardware' ? 'NOS' : 'PCS';
  return {
    altQty: '-',
    qty: `${item.quantity.toFixed(3)} ${unit}`,
    rate: item.unitPrice.toFixed(2),
    per: unit,
    isSqft: false,
    sqft: 0
  };
}

// Generate deterministic hash string for e-Invoice IRN based on sale ID
function generateIRN(saleId: string): string {
  let hash = 0;
  for (let i = 0; i < saleId.length; i++) {
    hash = saleId.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hex = Math.abs(hash).toString(16).padEnd(8, 'f') + 
              Math.abs(hash * 3).toString(16).padEnd(8, 'a') +
              Math.abs(hash * 7).toString(16).padEnd(8, 'd') +
              Math.abs(hash * 13).toString(16).padEnd(8, 'e');
  return `20d26d4ed29c9243d71297914af164f3${hex.slice(0, 32)}`;
}

export default function GSTInvoice({ sale, products }: GSTInvoiceProps) {
  // Fallbacks for missing optional client details
  const buyerAddress = sale.buyerAddress || 'KATRAS ROAD, BESIDE MATKURIA HOME, MATKURIA, DHANBAD, JHARKHAND PIN-826001';
  const buyerGstin = sale.buyerGstin || '20BDNPS5835A1ZQ';
  const buyerState = sale.buyerState || 'Jharkhand, Code: 20';
  const dateFormatted = formatDate(sale.date);
  const irn = generateIRN(sale.id);
  const ackNo = '14262074105' + String(Math.abs(sale.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0) * 17) % 100000).padStart(5, '0');

  // Exact Tax Math matching Tally
  const taxableValue = sale.subtotal - sale.discount;
  const cgstAmount = Math.round(taxableValue * 0.09 * 100) / 100;
  const sgstAmount = Math.round(taxableValue * 0.09 * 100) / 100;
  const rawTotal = taxableValue + cgstAmount + sgstAmount;
  const roundedTotal = Math.round(rawTotal);
  const roundOff = roundedTotal - rawTotal;

  // HSN summary grouping for the Tax Breakout Table
  const hsnSummaryMap: { [hsn: string]: { taxable: number; taxRate: number; cgst: number; sgst: number } } = {};
  
  sale.items.forEach(item => {
    const product = products.find(p => p.id === item.productId);
    const hsn = getHsnCode(product?.category);
    // Proportionate share of discount for this item
    const itemShareOfSubtotal = item.totalPrice / sale.subtotal;
    const itemDiscount = sale.discount * itemShareOfSubtotal;
    const itemTaxable = item.totalPrice - itemDiscount;
    
    if (!hsnSummaryMap[hsn]) {
      hsnSummaryMap[hsn] = { taxable: 0, taxRate: 9, cgst: 0, sgst: 0 };
    }
    
    hsnSummaryMap[hsn].taxable += itemTaxable;
    hsnSummaryMap[hsn].cgst += Math.round(itemTaxable * 0.09 * 100) / 100;
    hsnSummaryMap[hsn].sgst += Math.round(itemTaxable * 0.09 * 100) / 100;
  });

  // Calculate overall sheet/quantity totals for the table footer
  let totalSheets = 0;
  let totalSqft = 0;
  let hasSqft = false;
  let singleUnit = '';

  sale.items.forEach(item => {
    const product = products.find(p => p.id === item.productId);
    const details = getQuantityDetails(item, product);
    if (details.isSqft) {
      totalSheets += item.quantity;
      totalSqft += details.sqft;
      hasSqft = true;
    } else {
      singleUnit = details.per;
    }
  });

  return (
    <div id="print-invoice-root" className="w-full max-w-[800px] bg-white text-black p-4 sm:p-6 font-mono text-[0.72rem] leading-[1.3] border border-slate-300 select-all print:p-0 print:border-none print:w-full">
      {/* 1. Page Header */}
      <div className="flex justify-between items-start mb-2 border-b border-transparent pb-1">
        <div className="w-1/3"></div>
        <div className="w-1/3 text-center">
          <h1 className="text-sm font-bold uppercase tracking-wider">Tax Invoice</h1>
        </div>
        <div className="w-1/3 text-right flex flex-col items-end gap-0.5">
          <span className="text-[0.62rem] font-bold text-slate-500">e-Invoice</span>
          {/* Detailed mock QR Code */}
          <div className="border border-black p-0.5 bg-white">
            <svg width="64" height="64" viewBox="0 0 29 29" className="text-black">
              {/* Outer corners */}
              <rect x="0" y="0" width="7" height="7" fill="currentColor" />
              <rect x="1" y="1" width="5" height="5" fill="white" />
              <rect x="2" y="2" width="3" height="3" fill="currentColor" />

              <rect x="22" y="0" width="7" height="7" fill="currentColor" />
              <rect x="23" y="1" width="5" height="5" fill="white" />
              <rect x="24" y="2" width="3" height="3" fill="currentColor" />

              <rect x="0" y="22" width="7" height="7" fill="currentColor" />
              <rect x="1" y="23" width="5" height="5" fill="white" />
              <rect x="2" y="24" width="3" height="3" fill="currentColor" />

              {/* Random QR code pixels block */}
              <rect x="9" y="0" width="2" height="2" fill="currentColor" />
              <rect x="13" y="1" width="1" height="3" fill="currentColor" />
              <rect x="17" y="0" width="3" height="1" fill="currentColor" />
              <rect x="15" y="3" width="2" height="2" fill="currentColor" />
              <rect x="9" y="5" width="3" height="1" fill="currentColor" />
              <rect x="20" y="5" width="1" height="2" fill="currentColor" />
              
              <rect x="0" y="9" width="2" height="2" fill="currentColor" />
              <rect x="3" y="12" width="2" height="1" fill="currentColor" />
              <rect x="6" y="10" width="1" height="3" fill="currentColor" />
              
              <rect x="9" y="9" width="4" height="4" fill="currentColor" />
              <rect x="10" y="10" width="2" height="2" fill="white" />
              
              <rect x="15" y="8" width="2" height="3" fill="currentColor" />
              <rect x="19" y="9" width="3" height="1" fill="currentColor" />
              <rect x="18" y="11" width="2" height="2" fill="currentColor" />
              <rect x="23" y="9" width="2" height="3" fill="currentColor" />
              <rect x="27" y="8" width="1" height="4" fill="currentColor" />

              <rect x="9" y="15" width="2" height="3" fill="currentColor" />
              <rect x="13" y="17" width="3" height="2" fill="currentColor" />
              <rect x="12" y="20" width="1" height="2" fill="currentColor" />
              
              <rect x="17" y="15" width="4" height="4" fill="currentColor" />
              <rect x="18" y="16" width="2" height="2" fill="white" />
              
              <rect x="23" y="15" width="2" height="1" fill="currentColor" />
              <rect x="26" y="14" width="3" height="2" fill="currentColor" />
              <rect x="22" y="18" width="2" height="3" fill="currentColor" />
              <rect x="26" y="19" width="2" height="2" fill="currentColor" />

              <rect x="9" y="24" width="3" height="2" fill="currentColor" />
              <rect x="14" y="23" width="1" height="4" fill="currentColor" />
              <rect x="17" y="25" width="4" height="1" fill="currentColor" />
              <rect x="19" y="22" width="2" height="2" fill="currentColor" />
              <rect x="25" y="24" width="3" height="3" fill="currentColor" />
            </svg>
          </div>
        </div>
      </div>

      {/* 2. IRN Details */}
      <div className="mb-2 text-[0.68rem] space-y-0.5">
        <div className="flex">
          <span className="w-16 font-bold">IRN</span>
          <span className="mr-1">:</span>
          <span className="flex-1 break-all select-all font-mono leading-none">{irn}</span>
        </div>
        <div className="flex">
          <span className="w-16 font-bold">Ack No.</span>
          <span className="mr-1">:</span>
          <span className="flex-1 font-mono">{ackNo}</span>
        </div>
        <div className="flex">
          <span className="w-16 font-bold">Ack Date</span>
          <span className="mr-1">:</span>
          <span className="flex-1 font-mono">{dateFormatted}</span>
        </div>
      </div>

      {/* 3. Main Grid Layout */}
      <div className="border border-black">
        {/* Row 1: Seller Details & Invoice Meta */}
        <div className="grid grid-cols-2 border-b border-black">
          <div className="p-2 border-r border-black flex flex-col gap-0.5">
            <span className="font-bold text-[0.8rem]">Godown Materials & Hardware Hub</span>
            <span>Ground Floor, Plot 42, Sector 62</span>
            <span>Gurgaon, Haryana - 122001</span>
            <span>GSTIN/UIN: 06BAMPS1688F1ZK</span>
            <span>State Name: Haryana, Code: 06</span>
            <span>E-Mail: billing@godown.com</span>
          </div>
          
          <div className="grid grid-cols-2 text-[0.68rem]">
            <div className="p-1.5 border-r border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Invoice No.</span>
              <span className="font-bold font-mono">{sale.invoiceNo}</span>
            </div>
            <div className="p-1.5 border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Dated</span>
              <span className="font-bold font-mono">{dateFormatted}</span>
            </div>
            
            <div className="p-1.5 border-r border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Delivery Note</span>
              <span>-</span>
            </div>
            <div className="p-1.5 border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Mode/Terms of Payment</span>
              <span className="font-bold">{sale.paymentMethod === 'NetBanking' ? 'RTGS/NEFT' : sale.paymentMethod}</span>
            </div>

            <div className="p-1.5 border-r border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Reference No. & Date.</span>
              <span>-</span>
            </div>
            <div className="p-1.5 border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Other References</span>
              <span>-</span>
            </div>

            <div className="p-1.5 border-r border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Buyer's Order No.</span>
              <span>-</span>
            </div>
            <div className="p-1.5 border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Dated</span>
              <span>-</span>
            </div>

            <div className="p-1.5 border-r border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Dispatch Doc No.</span>
              <span>-</span>
            </div>
            <div className="p-1.5 border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Delivery Note Date</span>
              <span>-</span>
            </div>

            <div className="p-1.5 border-r border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Dispatched through</span>
              <span>-</span>
            </div>
            <div className="p-1.5 border-b border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Destination</span>
              <span className="font-bold">Gurgaon</span>
            </div>

            <div className="p-1.5 border-r border-black flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Vessel/Flight No.</span>
              <span>-</span>
            </div>
            <div className="p-1.5 flex flex-col">
              <span className="text-[0.6rem] text-slate-500 font-bold">Place of receipt by shipper</span>
              <span>-</span>
            </div>
          </div>
        </div>

        {/* Row 2: Consignee & Terms of Delivery */}
        <div className="grid grid-cols-2 border-b border-black">
          <div className="p-2 border-r border-black flex flex-col gap-0.5">
            <span className="text-[0.6rem] text-slate-500 font-bold uppercase tracking-wider">Consignee (Ship to)</span>
            <span className="font-bold">{sale.customerName}</span>
            <span className="whitespace-pre-line">{buyerAddress}</span>
            <span className="font-bold">GSTIN/UIN: {buyerGstin}</span>
            <span>State Name: {buyerState}</span>
          </div>
          
          <div className="p-2 flex flex-col gap-1 text-[0.68rem]">
            <span className="text-[0.6rem] text-slate-500 font-bold uppercase tracking-wider">Terms of Delivery</span>
            <span className="text-[0.65rem]">1. Goods once sold will not be taken back.</span>
            <span className="text-[0.65rem]">2. Inter-state sales subject to billing terms.</span>
            <span className="text-[0.65rem]">3. Disputes subject to Gurgaon jurisdiction.</span>
          </div>
        </div>

        {/* Row 3: Buyer Bill To */}
        <div className="grid grid-cols-2 border-b border-black">
          <div className="p-2 border-r border-black flex flex-col gap-0.5">
            <span className="text-[0.6rem] text-slate-500 font-bold uppercase tracking-wider">Buyer (Bill to)</span>
            <span className="font-bold">{sale.customerName}</span>
            <span className="whitespace-pre-line">{buyerAddress}</span>
            <span className="font-bold">GSTIN/UIN: {buyerGstin}</span>
            <span>State Name: {buyerState}</span>
          </div>
          <div className="p-2 bg-slate-50/10"></div>
        </div>

        {/* Row 4: Items Table */}
        <div className="w-full">
          <table className="w-full border-collapse text-[0.68rem]">
            <thead>
              <tr className="border-b border-black font-bold bg-slate-50/30 text-center">
                <th className="p-1 border-r border-black w-[5%]">Sl. No.</th>
                <th className="p-1 border-r border-black w-[42%] text-left">Description of Goods</th>
                <th className="p-1 border-r border-black w-[10%]">HSN/SAC</th>
                <th className="p-1 border-r border-black w-[10%]">Alt. Quantity</th>
                <th className="p-1 border-r border-black w-[12%]">Quantity</th>
                <th className="p-1 border-r border-black w-[8%] text-right">Rate</th>
                <th className="p-1 border-r border-black w-[5%]">per</th>
                <th className="p-1 w-[8%] text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item, idx) => {
                const product = products.find(p => p.id === item.productId);
                const hsn = getHsnCode(product?.category);
                const details = getQuantityDetails(item, product);
                
                return (
                  <tr key={idx} className="align-top font-mono">
                    <td className="p-1 border-r border-black text-center">{idx + 1}</td>
                    <td className="p-1 border-r border-black">
                      <div className="font-bold text-[0.72rem]">{item.name}</div>
                      {product?.code && <div className="text-[0.6rem] text-slate-600">{product.code}</div>}
                    </td>
                    <td className="p-1 border-r border-black text-center">{hsn}</td>
                    <td className="p-1 border-r border-black text-center">{details.altQty}</td>
                    <td className="p-1 border-r border-black text-center font-bold">{details.qty}</td>
                    <td className="p-1 border-r border-black text-right">{details.rate}</td>
                    <td className="p-1 border-r border-black text-center">{details.per}</td>
                    <td className="p-1 text-right font-bold">{item.totalPrice.toFixed(2)}</td>
                  </tr>
                );
              })}

              {/* Blank spacers to push tax lines down if small number of items */}
              {sale.items.length < 4 && Array.from({ length: 4 - sale.items.length }).map((_, i) => (
                <tr key={`spacer-${i}`} className="h-6">
                  <td className="border-r border-black"></td>
                  <td className="border-r border-black"></td>
                  <td className="border-r border-black"></td>
                  <td className="border-r border-black"></td>
                  <td className="border-r border-black"></td>
                  <td className="border-r border-black"></td>
                  <td className="border-r border-black"></td>
                  <td></td>
                </tr>
              ))}

              {/* GST Outputs and Round Off inside description column */}
              <tr className="align-top font-mono border-t border-black/40">
                <td className="p-1 border-r border-black text-center"></td>
                <td className="p-1 border-r border-black flex flex-col gap-0.5">
                  <span className="text-right font-bold pr-4">OUTPUT CGST</span>
                  <span className="text-right font-bold pr-4">OUTPUT SGST</span>
                  {Math.abs(roundOff) > 0 && <span className="text-right font-bold pr-4">Less: ROUND OFF</span>}
                </td>
                <td className="p-1 border-r border-black text-center"></td>
                <td className="p-1 border-r border-black text-center"></td>
                <td className="p-1 border-r border-black text-center"></td>
                <td className="p-1 border-r border-black text-right"></td>
                <td className="p-1 border-r border-black text-center"></td>
                <td className="p-1 text-right font-bold flex flex-col gap-0.5">
                  <span>{cgstAmount.toFixed(2)}</span>
                  <span>{sgstAmount.toFixed(2)}</span>
                  {Math.abs(roundOff) > 0 && <span>{roundOff < 0 ? '(-)' : ''}{Math.abs(roundOff).toFixed(2)}</span>}
                </td>
              </tr>

              {/* Description Table Totals Row */}
              <tr className="border-t border-black font-bold text-center bg-slate-50/20">
                <td className="p-1 border-r border-black"></td>
                <td className="p-1 border-r border-black text-left">Total</td>
                <td className="p-1 border-r border-black"></td>
                <td className="p-1 border-r border-black font-bold">
                  {hasSqft ? `${totalSheets} SHEET` : '-'}
                </td>
                <td className="p-1 border-r border-black font-bold">
                  {hasSqft ? `${totalSqft.toFixed(3)} SQFT` : `${sale.items.reduce((sum, item) => sum + item.quantity, 0).toFixed(3)} ${singleUnit}`}
                </td>
                <td className="p-1 border-r border-black"></td>
                <td className="p-1 border-r border-black"></td>
                <td className="p-1 text-right font-bold text-[0.8rem]">₹ {sale.total.toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Row 5: Amount Chargeable in words */}
        <div className="grid grid-cols-[3fr_1fr] border-t border-black text-[0.68rem]">
          <div className="p-2 border-r border-black flex flex-col gap-0.5">
            <span className="text-[0.6rem] text-slate-500 font-bold">Amount Chargeable (in words)</span>
            <span className="font-bold capitalize">{numberToWords(sale.total)}</span>
          </div>
          <div className="p-2 text-right font-bold self-center">E. & O.E</div>
        </div>

        {/* Row 6: Tax Breakout Table */}
        <div className="w-full border-t border-black">
          <table className="w-full border-collapse text-[0.62rem] text-center">
            <thead>
              <tr className="border-b border-black font-bold bg-slate-50/30">
                <th className="p-1 border-r border-black rowspan-2 w-[15%]">HSN/SAC</th>
                <th className="p-1 border-r border-black rowspan-2 w-[15%]">Taxable Value</th>
                <th className="p-1 border-r border-black colspan-2 w-[25%]" colSpan={2}>Central Tax (CGST)</th>
                <th className="p-1 border-r border-black colspan-2 w-[25%]" colSpan={2}>State Tax (SGST)</th>
                <th className="p-1 w-[20%]">Total Tax Amount</th>
              </tr>
              <tr className="border-b border-black font-bold">
                <th className="p-1 border-r border-black w-[10%]">Rate</th>
                <th className="p-1 border-r border-black w-[15%]">Amount</th>
                <th className="p-1 border-r border-black w-[10%]">Rate</th>
                <th className="p-1 border-r border-black w-[15%]">Amount</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {Object.keys(hsnSummaryMap).map((hsn, idx) => {
                const data = hsnSummaryMap[hsn];
                const totalTax = data.cgst + data.sgst;
                return (
                  <tr key={idx} className="border-b border-black/40">
                    <td className="p-1 border-r border-black">{hsn}</td>
                    <td className="p-1 border-r border-black text-right">{data.taxable.toFixed(2)}</td>
                    <td className="p-1 border-r border-black">{data.taxRate}%</td>
                    <td className="p-1 border-r border-black text-right">{data.cgst.toFixed(2)}</td>
                    <td className="p-1 border-r border-black">{data.taxRate}%</td>
                    <td className="p-1 border-r border-black text-right">{data.sgst.toFixed(2)}</td>
                    <td className="p-1 text-right font-bold">{totalTax.toFixed(2)}</td>
                  </tr>
                );
              })}
              {/* Tax Breakout Totals Row */}
              <tr className="font-bold bg-slate-50/10">
                <td className="p-1 border-r border-black font-bold">Total</td>
                <td className="p-1 border-r border-black text-right font-bold">{taxableValue.toFixed(2)}</td>
                <td className="p-1 border-r border-black"></td>
                <td className="p-1 border-r border-black text-right font-bold">{cgstAmount.toFixed(2)}</td>
                <td className="p-1 border-r border-black"></td>
                <td className="p-1 border-r border-black text-right font-bold">{sgstAmount.toFixed(2)}</td>
                <td className="p-1 text-right font-bold">{(cgstAmount + sgstAmount).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Row 7: Tax amount in words */}
        <div className="p-2 border-t border-black text-[0.68rem] flex flex-col gap-0.5">
          <div>
            <span className="font-bold">Tax Amount (in words) : </span>
            <span className="font-bold capitalize">{numberToWords(cgstAmount + sgstAmount)}</span>
          </div>
          <div>
            <span className="font-bold">Company's PAN : </span>
            <span className="font-mono font-bold select-all">AGYPM1234F</span>
          </div>
        </div>

        {/* Row 8: Declaration & Signature Block */}
        <div className="grid grid-cols-[1.5fr_1fr] border-t border-black text-[0.68rem]">
          <div className="p-2 border-r border-black flex flex-col gap-1">
            <span className="text-[0.6rem] text-slate-500 font-bold uppercase tracking-wider">Declaration</span>
            <span>We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.</span>
          </div>
          <div className="p-2 flex flex-col justify-between items-end min-h-[70px]">
            <span className="font-bold">for Godown Materials & Hardware Hub</span>
            <div className="flex flex-col items-center">
              <span className="w-32 border-b border-black/40 mb-1"></span>
              <span className="text-[0.6rem] text-slate-500">Authorised Signatory</span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 9: Center Footer */}
      <div className="mt-4 text-center text-[0.62rem] text-slate-500">
        This is a Computer Generated Invoice
      </div>
    </div>
  );
}
