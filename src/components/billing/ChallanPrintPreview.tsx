'use client';

import React, { forwardRef } from 'react';
import { Printer, Eye, X } from 'lucide-react';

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
  onClose?: () => void;
  pinkTheme?: boolean;
}

export const ChallanPrintDocument = forwardRef<HTMLDivElement, { challan: ChallanPrintData; isPink?: boolean }>(
  ({ challan, isPink = true }, ref) => {
    const totalPC = challan.totalPieces || challan.items.reduce((s, it) => s + (Number(it.pc) || 0), 0);
    const totalAmt = challan.totalAmount || challan.items.reduce((s, it) => s + (Number(it.amount) || ((Number(it.rate) || 0) * (Number(it.pc) || 0))), 0);

    // Provide at least 8 rows like the real slip
    const displayRows = [...challan.items];
    while (displayRows.length < 8) {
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
        id="printable-challan"
        className={`w-full max-w-[760px] mx-auto p-6 sm:p-8 rounded-lg border-2 border-slate-900 font-sans transition-colors text-slate-900 ${
          isPink ? 'bg-[#ffdfea] text-slate-900 border-[#991b1b]/80 shadow-md' : 'bg-white text-slate-900 border-slate-800'
        }`}
        style={{
          minHeight: '750px',
          boxSizing: 'border-box'
        }}
      >
        {/* Top Header: No., Title, Date */}
        <div className="flex items-center justify-between border-b-2 border-slate-900/80 pb-3 mb-4">
          <div className="flex items-baseline gap-1">
            <span className="font-bold text-base sm:text-lg tracking-wide">No.</span>
            <span className="font-extrabold text-xl sm:text-2xl text-red-700 underline underline-offset-4 font-mono ml-1">
              {challan.challanNo || '—'}
            </span>
          </div>

          <div className="text-center">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-widest uppercase border-b-2 border-slate-900 inline-block px-4 pb-0.5">
              {challan.type === 'bill' ? 'TAX INVOICE' : 'CHALLAN'}
            </h1>
          </div>

          <div className="flex items-baseline gap-1.5 text-xs sm:text-sm font-semibold">
            <span>Date:</span>
            <span className="font-mono font-bold border-b border-dotted border-slate-800 px-2 min-w-[80px] text-center">
              {challan.date || new Date().toLocaleDateString('en-IN')}
            </span>
          </div>
        </div>

        {/* Customer & Dispatch Details Grid */}
        <div className="flex flex-col gap-2.5 text-xs sm:text-sm mb-5">
          {/* Party Name */}
          <div className="flex items-baseline gap-2">
            <span className="font-bold whitespace-nowrap min-w-[90px]">Party Name:</span>
            <span className="font-bold text-sm sm:text-base border-b border-dotted border-slate-700 flex-1 px-1 py-0.5 text-slate-950 font-serif">
              {challan.partyName || '—'}
            </span>
          </div>

          {/* D.P. & S.P. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-6">
            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap min-w-[45px]">D.P.:</span>
              <span className="border-b border-dotted border-slate-700 flex-1 px-1 font-medium">
                {challan.dispatchPerson || '—'}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap min-w-[45px]">S.P.:</span>
              <span className="border-b border-dotted border-slate-700 flex-1 px-1 font-medium">
                {challan.salesPerson || '—'}
              </span>
            </div>
          </div>

          {/* Mobile No. & Vehicle No. */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-6">
            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap min-w-[90px]">Mobile No.:</span>
              <span className="font-mono font-semibold border-b border-dotted border-slate-700 flex-1 px-1">
                {challan.mobileNo ? `+91 ${challan.mobileNo}` : '—'}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap min-w-[90px]">Vehicle No.:</span>
              <span className="font-mono font-bold uppercase border-b border-dotted border-slate-700 flex-1 px-1">
                {challan.vehicleNo || '—'}
              </span>
            </div>
          </div>

          {/* Freight & Delivery */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-6">
            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap min-w-[90px]">Freight:</span>
              <span className="border-b border-dotted border-slate-700 flex-1 px-1 font-medium">
                {challan.freight || '—'}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap min-w-[90px]">Delivery:</span>
              <span className="border-b border-dotted border-slate-700 flex-1 px-1 font-bold">
                {challan.delivery || '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Challan Items Table (Exactly like the real slip) */}
        <div className="border-2 border-slate-900 rounded-sm overflow-hidden mb-6">
          <table className="w-full border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="border-b-2 border-slate-900 bg-slate-900/10 font-bold text-center">
                <th className="py-2 px-2 border-r-2 border-slate-900 w-[24%]">Code</th>
                <th className="py-2 px-2 border-r-2 border-slate-900 w-[15%]">Size</th>
                <th className="py-2 px-2 border-r-2 border-slate-900 w-[14%]">Batch</th>
                <th className="py-2 px-2 border-r-2 border-slate-900 w-[14%]">Rate</th>
                <th className="py-2 px-2 border-r-2 border-slate-900 w-[20%]">Grade</th>
                <th className="py-2 px-2 border-slate-900 w-[13%]">PC</th>
              </tr>
            </thead>
            <tbody>
              {displayRows.map((item, idx) => {
                const hasItem = Boolean(item.code || item.grade || item.pc > 0);
                return (
                  <tr 
                    key={idx} 
                    className="border-b border-slate-900/50 min-h-[32px] h-8 font-medium"
                  >
                    <td className="py-1 px-2 border-r-2 border-slate-900 font-mono font-bold text-center">
                      {hasItem ? item.code : ''}
                    </td>
                    <td className="py-1 px-2 border-r-2 border-slate-900 text-center font-mono font-semibold">
                      {hasItem ? item.size : ''}
                    </td>
                    <td className="py-1 px-2 border-r-2 border-slate-900 text-center font-mono">
                      {hasItem ? (item.batch || '—') : ''}
                    </td>
                    <td className="py-1 px-2 border-r-2 border-slate-900 text-right font-mono">
                      {hasItem && item.rate ? `₹${item.rate.toLocaleString('en-IN')}` : ''}
                    </td>
                    <td className="py-1 px-2 border-r-2 border-slate-900 text-center uppercase text-xs">
                      {hasItem ? item.grade : ''}
                    </td>
                    <td className="py-1 px-2 text-center font-bold font-mono text-sm">
                      {hasItem && item.pc > 0 ? item.pc : ''}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-900 bg-slate-900/10 font-bold">
                <td colSpan={3} className="py-2 px-3 border-r-2 border-slate-900 text-left font-bold">
                  Total Items: {challan.items.length}
                </td>
                <td className="py-2 px-2 border-r-2 border-slate-900 text-right font-mono">
                  {totalAmt > 0 ? `₹${totalAmt.toLocaleString('en-IN')}` : ''}
                </td>
                <td className="py-2 px-2 border-r-2 border-slate-900 text-right uppercase text-xs">
                  Total Pieces:
                </td>
                <td className="py-2 px-2 text-center font-mono font-extrabold text-base text-red-700">
                  {totalPC}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Footer Notes & Signatures */}
        <div className="flex flex-col gap-8 pt-4">
          {challan.notes && (
            <div className="text-xs text-slate-800 italic">
              <strong>Notes:</strong> {challan.notes}
            </div>
          )}

          <div className="flex items-end justify-between pt-8 text-xs sm:text-sm font-semibold">
            <div className="flex flex-col items-center">
              <div className="w-40 border-b border-slate-900 mb-1" />
              <span>Receiver&apos;s Signature</span>
            </div>

            <div className="flex flex-col items-center">
              <div className="w-44 border-b border-slate-900 mb-1" />
              <span>Authorized Signatory</span>
              <span className="text-[0.65rem] text-slate-600 font-normal">For Warehouse Logistics</span>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

ChallanPrintDocument.displayName = 'ChallanPrintDocument';

export default function ChallanPrintPreview({ challan, onClose, pinkTheme = true }: ChallanPrintPreviewProps) {
  const [isPink, setIsPink] = React.useState(pinkTheme);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col p-2 sm:p-6 overflow-y-auto">
      {/* Top Action Bar (Hidden during print) */}
      <div className="w-full max-w-[760px] mx-auto mb-3 flex items-center justify-between gap-3 bg-bg-secondary p-3 rounded-2xl border border-glass-border shadow-lg print:hidden">
        <div className="flex items-center gap-2">
          <Eye size={18} className="text-blue-500" />
          <span className="font-bold text-sm text-text-primary">Challan #{challan.challanNo} Preview</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Color Scheme Toggle */}
          <button
            type="button"
            onClick={() => setIsPink(!isPink)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              isPink
                ? 'bg-pink-100 text-pink-800 border-pink-300'
                : 'bg-white text-slate-800 border-slate-300'
            }`}
          >
            {isPink ? '🌸 Pink Slip' : '📄 White Paper'}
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

      {/* Printable Challan Sheet */}
      <div className="w-full flex justify-center py-2">
        <ChallanPrintDocument challan={challan} isPink={isPink} />
      </div>
    </div>
  );
}
