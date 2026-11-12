'use client';

import React, { forwardRef, useState } from 'react';
import { Printer, Eye, X, Copy, Scissors } from 'lucide-react';

export interface ChallanPrintItem {
  code: string;
  size: string;
  batch?: string;
  rate?: number;
  grade: string;
  pc: number;
  amount?: number;
}

export interface ChallanPrintData {
  id?: string;
  challanNo: string;
  date: string;
  partyName: string;
  dispatchPerson?: string;
  salesPerson?: string;
  mobileNo?: string;
  vehicleNo?: string;
  freight?: string;
  delivery?: string;
  type?: 'challan' | 'bill';
  items: ChallanPrintItem[];
  totalPieces: number;
  subtotal?: number;
  discount?: number;
  totalAmount?: number;
  notes?: string;
}

interface ChallanPrintPreviewProps {
  challan: ChallanPrintData;
  allChallans?: ChallanPrintData[];
  onClose?: () => void;
  pinkTheme?: boolean;
}

export const ChallanPrintDocument = forwardRef<
  HTMLDivElement,
  { challan: ChallanPrintData; isPink?: boolean; copyLabel?: string }
>(({ challan, isPink = true, copyLabel }, ref) => {
  const totalPC = challan.totalPieces || challan.items.reduce((s, it) => s + (Number(it.pc) || 0), 0);
  const totalAmt =
    challan.totalAmount ||
    challan.items.reduce((s, it) => s + (Number(it.amount) || (Number(it.rate) || 0) * (Number(it.pc) || 0)), 0);

  // Compact 7 rows so each slip fits cleanly in Half-A4 (~136mm height)
  const displayRows = [...challan.items];
  while (displayRows.length < 7) {
    displayRows.push({
      code: '',
      size: '',
      batch: '',
      rate: undefined,
      grade: '',
      pc: 0
    });
  }

  return (
    <div
      ref={ref}
      className={`w-full max-w-[760px] mx-auto px-4 py-3 sm:px-5 sm:py-3.5 rounded border-2 font-sans transition-colors text-slate-900 ${
        isPink
          ? 'bg-[#ffdfea] text-slate-900 border-[#991b1b]/80'
          : 'bg-white text-slate-900 border-slate-800'
      }`}
      style={{
        boxSizing: 'border-box'
      }}
    >
      {/* Top Header: No., Title, Date */}
      <div className="flex items-center justify-between border-b-2 border-slate-900/80 pb-1.5 mb-2">
        <div className="flex items-baseline gap-1">
          <span className="font-bold text-xs sm:text-sm tracking-wide">No.</span>
          <span className="font-extrabold text-base sm:text-lg text-red-700 underline underline-offset-2 font-mono ml-0.5">
            {challan.challanNo || '—'}
          </span>
          {copyLabel && (
            <span className="ml-2 text-[9px] uppercase font-bold px-1.5 py-0.5 rounded border border-slate-900/40 text-slate-800">
              {copyLabel}
            </span>
          )}
        </div>

        <div className="text-center">
          <h1 className="text-lg sm:text-xl font-extrabold tracking-widest uppercase border-b-2 border-slate-900 inline-block px-3 pb-0.5 leading-none">
            {challan.type === 'bill' ? 'TAX INVOICE' : 'CHALLAN'}
          </h1>
        </div>

        <div className="flex items-baseline gap-1 text-[11px] sm:text-xs font-semibold">
          <span>Date:</span>
          <span className="font-mono font-bold border-b border-dotted border-slate-800 px-1.5 min-w-[70px] text-center">
            {challan.date || new Date().toLocaleDateString('en-IN')}
          </span>
        </div>
      </div>

      {/* Customer & Dispatch Details Grid (Compact) */}
      <div className="flex flex-col gap-1 text-[11px] sm:text-xs mb-2.5">
        {/* Party Name */}
        <div className="flex items-baseline gap-1.5">
          <span className="font-bold whitespace-nowrap min-w-[74px]">Party Name:</span>
          <span className="font-bold text-xs sm:text-sm border-b border-dotted border-slate-700 flex-1 px-1 text-slate-950 font-serif leading-tight">
            {challan.partyName || '—'}
          </span>
        </div>

        {/* D.P. & S.P. */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold whitespace-nowrap min-w-[34px]">D.P.:</span>
            <span className="border-b border-dotted border-slate-700 flex-1 px-1 font-medium truncate">
              {challan.dispatchPerson || '—'}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold whitespace-nowrap min-w-[34px]">S.P.:</span>
            <span className="border-b border-dotted border-slate-700 flex-1 px-1 font-medium truncate">
              {challan.salesPerson || '—'}
            </span>
          </div>
        </div>

        {/* Mobile No. & Vehicle No. */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold whitespace-nowrap min-w-[74px]">Mobile No.:</span>
            <span className="font-mono font-semibold border-b border-dotted border-slate-700 flex-1 px-1 truncate">
              {challan.mobileNo ? `+91 ${challan.mobileNo}` : '—'}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold whitespace-nowrap min-w-[74px]">Vehicle No.:</span>
            <span className="font-mono font-bold uppercase border-b border-dotted border-slate-700 flex-1 px-1 truncate">
              {challan.vehicleNo || '—'}
            </span>
          </div>
        </div>

        {/* Freight & Delivery */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold whitespace-nowrap min-w-[74px]">Freight:</span>
            <span className="border-b border-dotted border-slate-700 flex-1 px-1 font-medium truncate">
              {challan.freight || '—'}
            </span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-bold whitespace-nowrap min-w-[60px]">Delivery:</span>
            <span className="border-b border-dotted border-slate-700 flex-1 px-1 font-bold truncate">
              {challan.delivery || '—'}
            </span>
          </div>
        </div>
      </div>

      {/* Challan Items Table (Compact) */}
      <div className="border-2 border-slate-900 rounded-xs overflow-hidden mb-2.5">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr className="border-b-2 border-slate-900 bg-slate-900/10 font-bold text-center">
              <th className="py-1 px-1.5 border-r-2 border-slate-900 w-[23%]">Code</th>
              <th className="py-1 px-1.5 border-r-2 border-slate-900 w-[14%]">Size</th>
              <th className="py-1 px-1.5 border-r-2 border-slate-900 w-[14%]">Batch</th>
              <th className="py-1 px-1.5 border-r-2 border-slate-900 w-[14%]">Rate</th>
              <th className="py-1 px-1.5 border-r-2 border-slate-900 w-[22%]">Grade</th>
              <th className="py-1 px-1.5 border-slate-900 w-[13%]">PC</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.map((item, idx) => {
              const hasItem = Boolean(item.code || item.grade || item.pc > 0);
              return (
                <tr key={idx} className="border-b border-slate-900/40 h-[21px] font-medium">
                  <td className="py-0.5 px-1.5 border-r-2 border-slate-900 font-mono font-bold text-center leading-tight">
                    {hasItem ? item.code : ''}
                  </td>
                  <td className="py-0.5 px-1.5 border-r-2 border-slate-900 text-center font-mono font-semibold leading-tight">
                    {hasItem ? item.size : ''}
                  </td>
                  <td className="py-0.5 px-1.5 border-r-2 border-slate-900 text-center font-mono leading-tight">
                    {hasItem ? item.batch || '—' : ''}
                  </td>
                  <td className="py-0.5 px-1.5 border-r-2 border-slate-900 text-right font-mono leading-tight">
                    {hasItem && item.rate ? `₹${item.rate.toLocaleString('en-IN')}` : ''}
                  </td>
                  <td className="py-0.5 px-1.5 border-r-2 border-slate-900 text-center uppercase text-[10px] leading-tight">
                    {hasItem ? item.grade : ''}
                  </td>
                  <td className="py-0.5 px-1.5 text-center font-bold font-mono text-xs leading-tight">
                    {hasItem && item.pc > 0 ? item.pc : ''}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-900 bg-slate-900/10 font-bold">
              <td colSpan={3} className="py-1 px-2 border-r-2 border-slate-900 text-left text-[11px]">
                Total Items: {challan.items.length}
              </td>
              <td className="py-1 px-1.5 border-r-2 border-slate-900 text-right font-mono text-[11px]">
                {totalAmt > 0 ? `₹${totalAmt.toLocaleString('en-IN')}` : ''}
              </td>
              <td className="py-1 px-1.5 border-r-2 border-slate-900 text-right uppercase text-[10px]">
                Total PC:
              </td>
              <td className="py-1 px-1.5 text-center font-mono font-extrabold text-sm text-red-700">
                {totalPC}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Footer Notes & Compact Signatures */}
      <div className="flex items-end justify-between pt-4 text-[11px] font-semibold">
        <div className="flex flex-col items-center">
          <div className="w-36 border-b border-slate-900 mb-0.5" />
          <span>Receiver&apos;s Signature</span>
        </div>

        <div className="flex flex-col items-center">
          <div className="w-40 border-b border-slate-900 mb-0.5" />
          <span>Authorized Signatory</span>
        </div>
      </div>
    </div>
  );
});

ChallanPrintDocument.displayName = 'ChallanPrintDocument';

export default function ChallanPrintPreview({
  challan,
  allChallans = [],
  onClose,
  pinkTheme = true
}: ChallanPrintPreviewProps) {
  const [isPink, setIsPink] = useState(pinkTheme);
  // 'two-up-duplicate' = 2 copies on 1 A4, 'two-up-custom' = pick 2nd challan, 'single' = 1 compact half-A4 slip
  const [printLayout, setPrintLayout] = useState<'two-up' | 'single'>('two-up');
  const [secondChallanId, setSecondChallanId] = useState<string>('duplicate');

  const secondChallan =
    secondChallanId === 'duplicate'
      ? challan
      : allChallans.find((c) => c.id === secondChallanId) || challan;

  const otherChallans = allChallans.filter((c) => c.id && c.id !== challan.id);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col p-2 sm:p-5 overflow-y-auto">
      {/* Top Action Bar (Hidden during print) */}
      <div className="w-full max-w-[780px] mx-auto mb-3 flex flex-wrap items-center justify-between gap-2.5 bg-bg-secondary p-3 rounded-2xl border border-glass-border shadow-lg print:hidden">
        <div className="flex items-center gap-2">
          <Eye size={18} className="text-blue-500" />
          <span className="font-bold text-sm text-text-primary">
            Challan #{challan.challanNo} Preview
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 1 vs 2 per A4 Layout Toggle */}
          <div className="inline-flex rounded-xl bg-bg-tertiary border border-glass-border p-0.5 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setPrintLayout('two-up')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer flex items-center gap-1 ${
                printLayout === 'two-up'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              title="Print 2 challan slips on 1 A4 page"
            >
              <Copy size={12} />
              <span>2 on 1 A4</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintLayout('single')}
              className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                printLayout === 'single'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-text-muted hover:text-text-primary'
              }`}
              title="Print 1 compact half-A4 slip"
            >
              1 Slip
            </button>
          </div>

          {/* Second Slip Selector when 2-up is active */}
          {printLayout === 'two-up' && otherChallans.length > 0 && (
            <select
              value={secondChallanId}
              onChange={(e) => setSecondChallanId(e.target.value)}
              className="glass-input text-xs py-1 px-2 rounded-xl cursor-pointer max-w-[175px]"
              title="Choose what goes on bottom half of A4"
            >
              <option value="duplicate">2nd: Duplicate Copy (#{challan.challanNo})</option>
              {otherChallans.map((c) => (
                <option key={c.id} value={c.id}>
                  2nd: #{c.challanNo} - {c.partyName}
                </option>
              ))}
            </select>
          )}

          {/* Color Scheme Toggle */}
          <button
            type="button"
            onClick={() => setIsPink(!isPink)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              isPink
                ? 'bg-pink-100 text-pink-800 border-pink-300'
                : 'bg-white text-slate-800 border-slate-300'
            }`}
          >
            {isPink ? '🌸 Pink' : '📄 White'}
          </button>

          {/* Print / Save PDF Button */}
          <button
            type="button"
            onClick={handlePrint}
            className="btn-primary py-1.5 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-md"
          >
            <Printer size={15} />
            <span>Print / Save PDF</span>
          </button>

          {/* Close Modal */}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-text-muted hover:text-text-primary hover:bg-white/10 cursor-pointer transition-colors"
              title="Close Preview"
            >
              <X size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Printable A4 Sheet Container */}
      <div className="w-full flex justify-center py-1">
        <div
          id="printable-challan"
          className="w-full max-w-[760px] flex flex-col gap-3"
        >
          {/* Slip 1 (Top Half of A4) */}
          <ChallanPrintDocument
            challan={challan}
            isPink={isPink}
            copyLabel={
              printLayout === 'two-up' && secondChallanId === 'duplicate'
                ? 'Original Copy'
                : undefined
            }
          />

          {/* Cut Here Line + Slip 2 (Bottom Half of A4) */}
          {printLayout === 'two-up' && (
            <>
              <div className="flex items-center gap-2 text-slate-400 print:text-slate-600 my-0.5 px-2">
                <Scissors size={13} className="shrink-0" />
                <div className="flex-1 border-b border-dashed border-slate-400 print:border-slate-600" />
                <span className="text-[9px] uppercase tracking-widest font-mono">Cut Here</span>
                <div className="flex-1 border-b border-dashed border-slate-400 print:border-slate-600" />
              </div>

              <ChallanPrintDocument
                challan={secondChallan}
                isPink={isPink}
                copyLabel={
                  secondChallanId === 'duplicate' ? 'Party / Duplicate Copy' : undefined
                }
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
