import React from "react";
import { X, Printer, BadgeIndianRupee, CheckCircle2, AlertCircle, Wallet } from "lucide-react";
import { logo } from "@/assets/assetes";

const formatINR = (val) => `₹${Number(val || 0).toLocaleString("en-IN")}`;
const getAvatarSrc = (avtar) => {
  if (!avtar) return null;
  if (avtar.startsWith("data:") || avtar.startsWith("http")) return avtar;
  return `data:image/*;base64,${avtar}`;
};
const formatVoucherAmount = (val) =>
  Number(val || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const formatVoucherDate = (d) => {
  if (!d) return "-";
  const date = new Date(d);
  const day = date.getDate();
  const month = date.toLocaleString("en-US", { month: "short" });
  const yr = String(date.getFullYear()).slice(-2);
  return `${day}-${month}-${yr}`;
};
const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

const numberToIndianWords = (amount) => {
  const num = Math.floor(Number(amount || 0));
  if (num === 0) return "Zero";
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const twoDigits = (n) =>
    n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`;
  const threeDigits = (n) => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return `${h ? ones[h] + " Hundred" + (rem ? " " : "") : ""}${rem ? twoDigits(rem) : ""}`;
  };

  let words = "";
  const crore = Math.floor(num / 10000000);
  const lakh = Math.floor((num % 10000000) / 100000);
  const thousand = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  if (crore) words += `${twoDigits(crore)} Crore `;
  if (lakh) words += `${twoDigits(lakh)} Lakh `;
  if (thousand) words += `${twoDigits(thousand)} Thousand `;
  if (rest) words += threeDigits(rest);

  return words.trim();
};

export const FeeStatusBadge = ({ status }) => {
  const styles = {
    PAID: "bg-emerald-100 text-emerald-800 border-emerald-200",
    PARTIAL: "bg-amber-100 text-amber-800 border-amber-200",
    PENDING: "bg-rose-100 text-rose-800 border-rose-200",
    EXCESS_PAID: "bg-indigo-100 text-indigo-800 border-indigo-200",
    NOT_ASSIGNED: "bg-slate-100 text-slate-600 border-slate-200",
  };
  const labels = {
    PAID: "Paid",
    PARTIAL: "Partial",
    PENDING: "Pending",
    EXCESS_PAID: "Excess Paid",
    NOT_ASSIGNED: "Not Assigned",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] || styles.NOT_ASSIGNED
      }`}
    >
      {labels[status] || status}
    </span>
  );
};

export const printFeeReceipt = (student, fee, payment) => {
  const popup = window.open("", "_blank", "width=850,height=950");
  if (!popup) return;

  const logoSrc = new URL(logo, window.location.origin).href;
  const voucherDate = formatVoucherDate(payment?.paidAt);
  const amtFormatted = formatVoucherAmount(payment?.amount);
  const amtWords = numberToIndianWords(payment?.amount);
  const receiptNo = payment?.receiptNo || "-";
  const studentLine = `${student?.rollno || ""} ${String(student?.name || "").toUpperCase()}`.trim();
  const modeLabel = payment?.paymentMode || "CASH";
  const throughText = payment?.remark ? `${modeLabel} (${payment.remark})` : modeLabel;

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Provisional Fee Receipt Voucher - ${receiptNo}</title>
        <style>
          * { box-sizing: border-box; }
          body {
            font-family: Arial, Helvetica, sans-serif;
            margin: 0;
            padding: 24px;
            color: #111827;
            background: #f8fafc;
          }
          .no-print {
            max-width: 760px;
            margin: 0 auto 12px;
            text-align: right;
          }
          .print-btn {
            padding: 8px 18px;
            background: #1e3a8a;
            color: #fff;
            border: none;
            border-radius: 6px;
            font-size: 13px;
            font-weight: 600;
            cursor: pointer;
          }
          .sheet {
            max-width: 760px;
            min-height: 980px;
            margin: 0 auto;
            background: #ffffff;
            padding: 32px 38px 24px;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            box-shadow: 0 2px 10px rgba(0,0,0,0.08);
          }
          .inst-header {
            display: flex;
            align-items: center;
            gap: 18px;
            border-bottom: 1.5px solid #334155;
            padding-bottom: 12px;
          }
          .inst-logo {
            width: 82px;
            height: 82px;
            object-fit: contain;
            flex-shrink: 0;
          }
          .inst-text {
            flex: 1;
            text-align: center;
          }
          .inst-text h1 {
            margin: 0;
            font-family: "Times New Roman", Georgia, serif;
            font-style: italic;
            font-size: 23px;
            color: #1e293b;
            font-weight: 700;
          }
          .inst-text p {
            margin: 2px 0;
            font-size: 11px;
            color: #334155;
            line-height: 1.35;
          }
          .sub-header {
            text-align: center;
            margin-top: 14px;
            font-size: 12px;
            line-height: 1.4;
            color: #1e293b;
          }
          .sub-header .org {
            font-weight: 700;
            font-size: 12.5px;
          }
          .voucher-title {
            text-align: center;
            margin: 14px 0 18px;
            font-size: 14px;
            font-weight: 700;
            color: #111827;
          }
          .meta-row {
            display: flex;
            justify-content: space-between;
            font-size: 12.5px;
            margin-bottom: 10px;
          }
          .meta-row strong {
            margin-left: 14px;
          }
          .particulars-header {
            display: flex;
            justify-content: space-between;
            border-top: 1px solid #64748b;
            border-bottom: 1px solid #64748b;
            padding: 5px 4px;
            font-size: 12px;
            color: #334155;
          }
          .account-section {
            padding: 10px 4px;
            min-height: 290px;
          }
          .account-label {
            font-size: 12px;
            font-weight: 700;
            margin-bottom: 6px;
          }
          .account-line {
            display: flex;
            justify-content: space-between;
            padding-left: 26px;
            font-size: 12.5px;
          }
          .account-line .amt {
            font-weight: 700;
          }
          .details-section {
            padding: 6px 4px 12px;
            font-size: 12px;
            line-height: 1.55;
          }
          .detail-block {
            margin-bottom: 8px;
          }
          .detail-label {
            color: #334155;
          }
          .detail-val {
            padding-left: 26px;
            color: #111827;
          }
          .bank-row {
            display: flex;
            gap: 36px;
            padding-left: 26px;
          }
          .total-row {
            display: flex;
            justify-content: flex-end;
            margin-top: 8px;
          }
          .total-box {
            border-top: 1px solid #64748b;
            border-bottom: 1px solid #64748b;
            padding: 5px 4px;
            min-width: 130px;
            text-align: right;
            font-size: 13px;
            font-weight: 700;
          }
          .inst-footer {
            border-top: 1.5px solid #1e3a8a;
            padding-top: 8px;
            text-align: center;
            font-size: 11px;
            color: #1e293b;
            line-height: 1.45;
          }
          @media print {
            body { background: #fff; padding: 0; }
            .no-print { display: none !important; }
            .sheet { box-shadow: none; min-height: 96vh; padding: 20px 28px 16px; }
            @page { size: A4 portrait; margin: 10mm; }
          }
        </style>
      </head>
      <body>
        <div class="no-print">
          <button class="print-btn" onclick="window.print()">Print Receipt</button>
        </div>

        <div class="sheet">
          <div>
            <div class="inst-header">
              <img src="${logoSrc}" alt="RKGITM Logo" class="inst-logo" />
              <div class="inst-text">
                <h1>Raj Kumar Goel Institute of Technology &amp; Management</h1>
                <p>5th KM. Stone (Opp. Jain Tube Co. Ltd.), Delhi-Meerut Road, Ghaziabad (U.P.) - 201017</p>
                <p>Affiliated to Dr. A.P.J. Abdul Kalam Technical University, Uttar Pradesh, Lucknow</p>
                <p>(Formerly Uttar Pradesh Technical University)</p>
                <p>Approved by AICTE, New Delhi</p>
                <p>Phone No : 0120-2784774/75/76</p>
              </div>
            </div>

            <div class="sub-header">
              <div class="org">RKGITM</div>
              <div>5th KM. Stone,</div>
              <div>Delhi - Meerut Road,</div>
              <div>Ghaziabad</div>
            </div>

            <div class="voucher-title">Provisional Fee Receipt Voucher</div>

            <div class="meta-row">
              <div>No. <strong>${receiptNo}</strong></div>
              <div>Dated : <strong>${voucherDate}</strong></div>
            </div>

            <div class="particulars-header">
              <span style="padding-left: 26px;">Particulars</span>
              <span>Amount</span>
            </div>

            <div class="account-section">
              <div class="account-label">Account :</div>
              <div class="account-line">
                <span>${studentLine}</span>
                <span class="amt">${amtFormatted}</span>
              </div>
            </div>

            <div class="details-section">
              <div class="detail-block">
                <div class="detail-label">Through :</div>
                <div class="detail-val">${throughText}</div>
              </div>

              <div class="detail-block">
                <div class="detail-label">On Account of :</div>
                <div class="detail-val">Being Amount Receipt No. ${receiptNo} (${student?.year || "-"} Year / Batch ${student?.batch || "-"} / Sec ${student?.section || "-"})</div>
              </div>

              <div class="detail-block">
                <div class="detail-label">Transaction Details :</div>
                <div class="bank-row">
                  <span>${modeLabel}</span>
                  <span>${receiptNo}</span>
                  <span>${voucherDate}</span>
                  <span>${amtFormatted}</span>
                </div>
              </div>

              <div class="detail-block">
                <div class="detail-label">Amount (in words) :</div>
                <div class="detail-val">INR ${amtWords} Only</div>
              </div>

              <div class="total-row">
                <div class="total-box">₹ ${amtFormatted}</div>
              </div>
            </div>
          </div>

          <div class="inst-footer">
            <div>Trust Office : 114, Navyug Market, Ghaziabad (U.P.) 201 003. Mobile : 9810320945</div>
            <div>Website : www.rkgitm.ac.in</div>
          </div>
        </div>
      </body>
    </html>
  `;
  popup.document.write(html);
  popup.document.close();
  popup.focus();
};

const FeeLedgerModal = ({ isOpen, onClose, student, fee }) => {
  if (!isOpen || !student || !fee) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
          <div className="flex items-center gap-3.5">
            {getAvatarSrc(student.avtar) ? (
              <img
                src={getAvatarSrc(student.avtar)}
                alt={student.name}
                className="h-12 w-12 rounded-xl object-cover border border-white/20 bg-white shrink-0"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-sm font-bold text-white">
                {(student.name || "ST").slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-xs uppercase tracking-widest text-cyan-300">Student Fee Ledger</p>
              <h2 className="text-lg font-bold">
                {student.name} ({student.rollno})
              </h2>
              <p className="text-xs text-slate-300">
                {student.year} Year &bull; Batch {student.batch} &bull; Section {student.section}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <FeeStatusBadge status={fee.status} />
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white/10 p-2 text-white hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Gross Fee</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatINR(fee.totalFee)}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-amber-700">Discount</p>
              <p className="mt-1 text-lg font-bold text-amber-700">-{formatINR(fee.totalDiscount)}</p>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-blue-700">Net Payable</p>
              <p className="mt-1 text-lg font-bold text-blue-900">{formatINR(fee.netPayable)}</p>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-emerald-700">Net Paid</p>
              <p className="mt-1 text-lg font-bold text-emerald-700">{formatINR(fee.netPaid)}</p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-rose-700">Balance Due</p>
              <p className="mt-1 text-lg font-bold text-rose-700">{formatINR(fee.balanceDue)}</p>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-indigo-700">Excess Credit</p>
              <p className="mt-1 text-lg font-bold text-indigo-700">{formatINR(fee.excessPaid)}</p>
            </div>
          </div>

          {Number(fee.excessPaid || 0) > 0 && (
            <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
              <Wallet className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <p className="font-semibold">
                  Advance / Excess Credit Available: {formatINR(fee.excessPaid)}
                </p>
                <p className="text-xs text-indigo-700">
                  This student has paid {formatINR(fee.excessPaid)} extra above Net Payable. It automatically adjusts against any future Extra Fees or can be refunded by Accounts.
                </p>
              </div>
            </div>
          )}

          {/* Fee Breakdown */}
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-700">
              <BadgeIndianRupee className="h-4 w-4 text-blue-600" />
              Assigned Fee Breakdown
            </h3>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-left text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Fee Head</th>
                    <th className="px-4 py-2.5">Remark / Details</th>
                    <th className="px-4 py-2.5">Assigned On</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="px-4 py-2.5 font-medium text-slate-800">
                      {fee.academicFee?.title || "Academic / Tuition Fee"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-500">Section Base Fee</td>
                    <td className="px-4 py-2.5 text-slate-500">{formatDate(fee.academicFee?.assignedAt)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{formatINR(fee.academicFee?.amount)}</td>
                  </tr>
                  {fee.hostelFee?.isAssigned && (
                    <tr>
                      <td className="px-4 py-2.5 font-medium text-slate-800">Hostel Fee</td>
                      <td className="px-4 py-2.5 text-slate-500">{fee.hostelFee?.remark || "-"}</td>
                      <td className="px-4 py-2.5 text-slate-500">{formatDate(fee.hostelFee?.assignedAt)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{formatINR(fee.hostelFee?.amount)}</td>
                    </tr>
                  )}
                  {fee.transportFee?.isAssigned && (
                    <tr>
                      <td className="px-4 py-2.5 font-medium text-slate-800">Transport Fee</td>
                      <td className="px-4 py-2.5 text-slate-500">{fee.transportFee?.remark || "-"}</td>
                      <td className="px-4 py-2.5 text-slate-500">{formatDate(fee.transportFee?.assignedAt)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{formatINR(fee.transportFee?.amount)}</td>
                    </tr>
                  )}
                  {(fee.extraFees || []).map((ex, idx) => (
                    <tr key={ex._id || idx} className="bg-amber-50/30">
                      <td className="px-4 py-2.5 font-medium text-slate-800">Extra Fee: {ex.title}</td>
                      <td className="px-4 py-2.5 text-slate-500">{ex.remark || "-"}</td>
                      <td className="px-4 py-2.5 text-slate-500">{formatDate(ex.assignedAt)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold">{formatINR(ex.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Discounts */}
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-700">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              Discounts Applied (Amount-Based)
            </h3>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-left text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Given By</th>
                    <th className="px-4 py-2.5">Remark</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(fee.discounts || []).length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-4 py-4 text-center text-slate-400">
                        No discounts granted.
                      </td>
                    </tr>
                  ) : (
                    fee.discounts.map((d, idx) => (
                      <tr key={d._id || idx}>
                        <td className="px-4 py-2.5 text-slate-600">{formatDate(d.addedAt)}</td>
                        <td className="px-4 py-2.5 font-semibold text-slate-800">{d.givenBy}</td>
                        <td className="px-4 py-2.5 text-slate-600">{d.remark}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-amber-700">
                          -{formatINR(d.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Payments */}
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-slate-700">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              Fee Deposits / Payment History
            </h3>
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-left text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Date</th>
                    <th className="px-4 py-2.5">Receipt No</th>
                    <th className="px-4 py-2.5">Mode</th>
                    <th className="px-4 py-2.5">Remark</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                    <th className="px-4 py-2.5 text-center">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(fee.payments || []).length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-4 py-4 text-center text-slate-400">
                        No fee deposits recorded yet.
                      </td>
                    </tr>
                  ) : (
                    fee.payments.map((p, idx) => (
                      <tr key={p._id || idx}>
                        <td className="px-4 py-2.5 text-slate-600">{formatDate(p.paidAt)}</td>
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-800">
                          {p.receiptNo || "-"}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{p.paymentMode}</td>
                        <td className="px-4 py-2.5 text-slate-600">{p.remark || "-"}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">
                          {formatINR(p.amount)}
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <button
                            type="button"
                            onClick={() => printFeeReceipt(student, fee, p)}
                            className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Print
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Refunds */}
          {(fee.refunds || []).length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-slate-700">
                Refunds Issued (From Excess Credit)
              </h3>
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="w-full text-sm">
                  <thead className="bg-slate-100 text-left text-xs font-semibold uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">Date</th>
                      <th className="px-4 py-2.5">Reference No</th>
                      <th className="px-4 py-2.5">Mode</th>
                      <th className="px-4 py-2.5">Remark</th>
                      <th className="px-4 py-2.5 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {fee.refunds.map((r, idx) => (
                      <tr key={r._id || idx}>
                        <td className="px-4 py-2.5 text-slate-600">{formatDate(r.refundedAt)}</td>
                        <td className="px-4 py-2.5 font-mono text-xs font-semibold text-slate-800">
                          {r.referenceNo || "-"}
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{r.refundMode}</td>
                        <td className="px-4 py-2.5 text-slate-600">{r.remark || "-"}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-indigo-700">
                          {formatINR(r.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FeeLedgerModal;
