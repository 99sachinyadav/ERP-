import React, { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { backendUrl } from "../App";
import { logo } from "../assets/assets";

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

const StatusBadge = ({ status }) => {
  const styles = {
    PAID: "bg-emerald-100 text-emerald-800 border-emerald-200",
    PARTIAL: "bg-amber-100 text-amber-800 border-amber-200",
    PENDING: "bg-rose-100 text-rose-800 border-rose-200",
    EXCESS_PAID: "bg-indigo-100 text-indigo-800 border-indigo-200",
    NOT_ASSIGNED: "bg-slate-100 text-slate-600 border-slate-200",
  };
  const labels = {
    PAID: "Paid in Full",
    PARTIAL: "Partially Paid",
    PENDING: "Payment Pending",
    EXCESS_PAID: "Excess Paid (Advance Credit)",
    NOT_ASSIGNED: "Fees Not Assigned",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
        styles[status] || styles.NOT_ASSIGNED
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current"></span>
      {labels[status] || status}
    </span>
  );
};

const StudentFees = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState(null);
  const [fee, setFee] = useState(null);
  const [activeTab, setActiveTab] = useState("all");

  const fetchMyFees = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${backendUrl}/api/fees/my-fees`, {
        headers: { token },
      });
      if (res.data.success) {
        setStudent(res.data.student);
        setFee(res.data.fee);
      }
    } catch (error) {
      toast.error(error?.response?.data?.message || "Failed to load fee details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyFees();
  }, []);

  const printReceipt = (payment) => {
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
            body { font-family: Arial, Helvetica, sans-serif; margin: 0; padding: 24px; color: #111827; background: #f8fafc; }
            .no-print { max-width: 760px; margin: 0 auto 12px; text-align: right; }
            .print-btn { padding: 8px 18px; background: #1e3a8a; color: #fff; border: none; border-radius: 6px; font-size: 13px; font-weight: 600; cursor: pointer; }
            .sheet { max-width: 760px; min-height: 980px; margin: 0 auto; background: #ffffff; padding: 32px 38px 24px; display: flex; flex-direction: column; justify-content: space-between; box-shadow: 0 2px 10px rgba(0,0,0,0.08); }
            .inst-header { display: flex; align-items: center; gap: 18px; border-bottom: 1.5px solid #334155; padding-bottom: 12px; }
            .inst-logo { width: 82px; height: 82px; object-fit: contain; flex-shrink: 0; }
            .inst-text { flex: 1; text-align: center; }
            .inst-text h1 { margin: 0; font-family: "Times New Roman", Georgia, serif; font-style: italic; font-size: 23px; color: #1e293b; font-weight: 700; }
            .inst-text p { margin: 2px 0; font-size: 11px; color: #334155; line-height: 1.35; }
            .sub-header { text-align: center; margin-top: 14px; font-size: 12px; line-height: 1.4; color: #1e293b; }
            .sub-header .org { font-weight: 700; font-size: 12.5px; }
            .voucher-title { text-align: center; margin: 14px 0 18px; font-size: 14px; font-weight: 700; color: #111827; }
            .meta-row { display: flex; justify-content: space-between; font-size: 12.5px; margin-bottom: 10px; }
            .meta-row strong { margin-left: 14px; }
            .particulars-header { display: flex; justify-content: space-between; border-top: 1px solid #64748b; border-bottom: 1px solid #64748b; padding: 5px 4px; font-size: 12px; color: #334155; }
            .account-section { padding: 10px 4px; min-height: 290px; }
            .account-label { font-size: 12px; font-weight: 700; margin-bottom: 6px; }
            .account-line { display: flex; justify-content: space-between; padding-left: 26px; font-size: 12.5px; }
            .account-line .amt { font-weight: 700; }
            .details-section { padding: 6px 4px 12px; font-size: 12px; line-height: 1.55; }
            .detail-block { margin-bottom: 8px; }
            .detail-label { color: #334155; }
            .detail-val { padding-left: 26px; color: #111827; }
            .bank-row { display: flex; gap: 36px; padding-left: 26px; }
            .total-row { display: flex; justify-content: flex-end; margin-top: 8px; }
            .total-box { border-top: 1px solid #64748b; border-bottom: 1px solid #64748b; padding: 5px 4px; min-width: 130px; text-align: right; font-size: 13px; font-weight: 700; }
            .inst-footer { border-top: 1.5px solid #1e3a8a; padding-top: 8px; text-align: center; font-size: 11px; color: #1e293b; line-height: 1.45; }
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB]">
        <div className="text-center">
          <i className="ri-loader-4-line animate-spin text-4xl text-blue-700"></i>
          <p className="mt-2 text-sm font-semibold text-slate-600">Loading your fee ledger...</p>
        </div>
      </div>
    );
  }

  const netPayable = Number(fee?.netPayable || 0);
  const netPaid = Number(fee?.netPaid || 0);
  const paidPercent =
    netPayable > 0 ? Math.min(Math.round((netPaid / netPayable) * 100), 100) : netPaid > 0 ? 100 : 0;

  const initials = student?.name
    ? student.name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "ST";

  const tabs = [
    { id: "all", label: "All Ledger Details", icon: "ri-file-list-3-line" },
    { id: "breakdown", label: "Fee Structure", icon: "ri-bill-line" },
    { id: "discounts", label: "Discounts", icon: "ri-price-tag-3-line" },
    { id: "payments", label: "Payments & Receipts", icon: "ri-bank-card-line" },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FB] px-4 py-7 sm:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Top ERP Student Header Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              {getAvatarSrc(student?.avtar) ? (
                <img
                  src={getAvatarSrc(student.avtar)}
                  alt={student.name}
                  className="h-14 w-14 shrink-0 rounded-2xl object-cover border border-slate-200 shadow-sm"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#0F1B33] text-lg font-extrabold text-white shadow-sm">
                  {initials}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-blue-700">
                    Student Fee Portal
                  </span>
                  <span className="text-slate-300">&bull;</span>
                  <span className="text-xs font-medium text-slate-500">
                    {student?.year} Year &bull; Batch {student?.batch} &bull; Section {student?.section}
                  </span>
                </div>
                <h1 className="mt-0.5 text-2xl font-extrabold text-slate-900">
                  {student?.name || "Student"}
                </h1>
                <p className="text-xs text-slate-500">
                  Roll No: <span className="font-mono font-bold text-slate-700">{student?.rollno}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <StatusBadge status={fee?.status} />
              <button
                type="button"
                onClick={fetchMyFees}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <i className="ri-refresh-line"></i>
                Refresh
              </button>
              <button
                type="button"
                onClick={() => navigate("/home")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F1B33] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <i className="ri-arrow-left-line"></i>
                Dashboard
              </button>
            </div>
          </div>

          {/* Payment Progress Bar */}
          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
              <span className="text-slate-600">Fee Payment Progress</span>
              <span className="text-slate-800">
                {paidPercent}% Paid ({formatINR(netPaid)} of {formatINR(netPayable)})
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  Number(fee?.excessPaid || 0) > 0
                    ? "bg-indigo-600"
                    : paidPercent >= 100
                    ? "bg-emerald-600"
                    : "bg-blue-600"
                }`}
                style={{ width: `${paidPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* 5 Pastel KPI Cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-blue-100 bg-[#EFF4FF] p-4 shadow-sm">
            <p className="text-xs font-semibold text-slate-500">Gross Total Fee</p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{formatINR(fee?.totalFee)}</p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-[#FFF5EB] p-4 shadow-sm">
            <p className="text-xs font-semibold text-amber-800">Discount Applied (₹)</p>
            <p className="mt-1 text-2xl font-extrabold text-amber-800">
              -{formatINR(fee?.totalDiscount)}
            </p>
          </div>
          <div className="rounded-2xl border border-indigo-100 bg-[#EEF2FF] p-4 shadow-sm">
            <p className="text-xs font-semibold text-indigo-800">Net Payable</p>
            <p className="mt-1 text-2xl font-extrabold text-indigo-900">{formatINR(fee?.netPayable)}</p>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-[#E6F9EE] p-4 shadow-sm">
            <p className="text-xs font-semibold text-emerald-800">Total Paid (Net)</p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-900">{formatINR(fee?.netPaid)}</p>
          </div>
          <div
            className={`rounded-2xl border p-4 shadow-sm col-span-2 sm:col-span-1 ${
              Number(fee?.excessPaid || 0) > 0
                ? "border-indigo-200 bg-indigo-50"
                : "border-rose-200 bg-rose-50"
            }`}
          >
            <p
              className={`text-xs font-semibold ${
                Number(fee?.excessPaid || 0) > 0 ? "text-indigo-800" : "text-rose-800"
              }`}
            >
              {Number(fee?.excessPaid || 0) > 0 ? "Excess Credit (Adv)" : "Remaining Due"}
            </p>
            <p
              className={`mt-1 text-2xl font-extrabold ${
                Number(fee?.excessPaid || 0) > 0 ? "text-indigo-900" : "text-rose-900"
              }`}
            >
              {Number(fee?.excessPaid || 0) > 0
                ? formatINR(fee?.excessPaid)
                : formatINR(fee?.balanceDue)}
            </p>
          </div>
        </div>

        {/* Excess Paid Highlight Banner */}
        {Number(fee?.excessPaid || 0) > 0 && (
          <div className="flex items-start gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-indigo-950 shadow-sm">
            <i className="ri-wallet-3-line text-2xl text-indigo-600"></i>
            <div>
              <h3 className="text-sm font-bold">
                Excess Paid / Advance Credit Available: {formatINR(fee?.excessPaid)}
              </h3>
              <p className="mt-0.5 text-xs text-indigo-800">
                You have paid {formatINR(fee?.excessPaid)} above your current payable fee. This
                advance credit automatically adjusts against any extra fee assigned later, or can
                be refunded by the Accounts office.
              </p>
            </div>
          </div>
        )}

        {/* Section Tabs */}
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                activeTab === tab.id
                  ? "bg-[#1D5BF5] text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <i className={tab.icon}></i>
              {tab.label}
            </button>
          ))}
        </div>

        {/* Fee Breakdown */}
        {(activeTab === "all" || activeTab === "breakdown") && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                <i className="ri-bill-line mr-2 text-blue-600"></i>
                Assigned Fee Structure
              </h2>
              <span className="text-xs font-bold text-slate-600">
                Gross Total: {formatINR(fee?.totalFee)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-600">
                  <tr>
                    <th className="px-6 py-3">Fee Head</th>
                    <th className="px-6 py-3">Details / Remark</th>
                    <th className="px-6 py-3">Assigned Date</th>
                    <th className="px-6 py-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="px-6 py-3 font-semibold text-slate-800">
                      {fee?.academicFee?.title || "Academic / Tuition Fee"}
                    </td>
                    <td className="px-6 py-3 text-slate-500">Section Base Fee</td>
                    <td className="px-6 py-3 text-slate-500">
                      {formatDate(fee?.academicFee?.assignedAt)}
                    </td>
                    <td className="px-6 py-3 text-right font-bold">
                      {formatINR(fee?.academicFee?.amount)}
                    </td>
                  </tr>
                  {fee?.hostelFee?.isAssigned && (
                    <tr>
                      <td className="px-6 py-3 font-semibold text-slate-800">Hostel Fee</td>
                      <td className="px-6 py-3 text-slate-500">{fee?.hostelFee?.remark || "-"}</td>
                      <td className="px-6 py-3 text-slate-500">
                        {formatDate(fee?.hostelFee?.assignedAt)}
                      </td>
                      <td className="px-6 py-3 text-right font-bold">
                        {formatINR(fee?.hostelFee?.amount)}
                      </td>
                    </tr>
                  )}
                  {fee?.transportFee?.isAssigned && (
                    <tr>
                      <td className="px-6 py-3 font-semibold text-slate-800">Transport Fee</td>
                      <td className="px-6 py-3 text-slate-500">
                        {fee?.transportFee?.remark || "-"}
                      </td>
                      <td className="px-6 py-3 text-slate-500">
                        {formatDate(fee?.transportFee?.assignedAt)}
                      </td>
                      <td className="px-6 py-3 text-right font-bold">
                        {formatINR(fee?.transportFee?.amount)}
                      </td>
                    </tr>
                  )}
                  {(fee?.extraFees || []).map((ex, idx) => (
                    <tr key={ex._id || idx} className="bg-amber-50/30">
                      <td className="px-6 py-3 font-semibold text-slate-800">
                        Extra Fee: {ex.title}
                      </td>
                      <td className="px-6 py-3 text-slate-500">{ex.remark || "-"}</td>
                      <td className="px-6 py-3 text-slate-500">{formatDate(ex.assignedAt)}</td>
                      <td className="px-6 py-3 text-right font-bold">{formatINR(ex.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Discounts Applied */}
        {(activeTab === "all" || activeTab === "discounts") && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                <i className="ri-price-tag-3-line mr-2 text-amber-600"></i>
                Discounts Applied (Amount-Based)
              </h2>
              <span className="text-xs font-bold text-amber-700">
                Total Discount: -{formatINR(fee?.totalDiscount)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-600">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Given By</th>
                    <th className="px-6 py-3">Remark</th>
                    <th className="px-6 py-3 text-right">Discount Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(fee?.discounts || []).length === 0 ? (
                    <tr>
                      <td colSpan="4" className="px-6 py-6 text-center text-slate-400">
                        No discounts applied.
                      </td>
                    </tr>
                  ) : (
                    fee.discounts.map((d, idx) => (
                      <tr key={d._id || idx}>
                        <td className="px-6 py-3 text-slate-600">{formatDate(d.addedAt)}</td>
                        <td className="px-6 py-3 font-semibold text-slate-800">{d.givenBy}</td>
                        <td className="px-6 py-3 text-slate-600">{d.remark}</td>
                        <td className="px-6 py-3 text-right font-bold text-amber-700">
                          -{formatINR(d.amount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Payment History */}
        {(activeTab === "all" || activeTab === "payments") && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                <i className="ri-bank-card-line mr-2 text-emerald-600"></i>
                Payment / Deposit History
              </h2>
              <span className="text-xs font-bold text-emerald-700">
                Total Deposited: {formatINR(fee?.totalPaid)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-600">
                  <tr>
                    <th className="px-6 py-3">#</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Receipt No</th>
                    <th className="px-6 py-3">Mode</th>
                    <th className="px-6 py-3">Remark</th>
                    <th className="px-6 py-3 text-right">Amount Paid</th>
                    <th className="px-6 py-3 text-center">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {(fee?.payments || []).length === 0 ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-6 text-center text-slate-400">
                        No fee payments recorded yet.
                      </td>
                    </tr>
                  ) : (
                    fee.payments.map((p, idx) => (
                      <tr key={p._id || idx} className="hover:bg-slate-50">
                        <td className="px-6 py-3 text-slate-500">{idx + 1}</td>
                        <td className="px-6 py-3 text-slate-600">{formatDate(p.paidAt)}</td>
                        <td className="px-6 py-3 font-mono text-xs font-semibold text-slate-800">
                          {p.receiptNo || "-"}
                        </td>
                        <td className="px-6 py-3 text-slate-700">{p.paymentMode}</td>
                        <td className="px-6 py-3 text-slate-600">{p.remark || "—"}</td>
                        <td className="px-6 py-3 text-right font-bold text-emerald-700">
                          {formatINR(p.amount)}
                        </td>
                        <td className="px-6 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => printReceipt(p)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            <i className="ri-printer-line"></i>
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
        )}

        {/* Refunds (if any) */}
        {(fee?.refunds || []).length > 0 && (activeTab === "all" || activeTab === "payments") && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-4">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800">
                <i className="ri-refund-2-line mr-2 text-indigo-600"></i>
                Refunds Issued (Excess Credit)
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs font-bold text-slate-600">
                  <tr>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Reference No</th>
                    <th className="px-6 py-3">Mode</th>
                    <th className="px-6 py-3">Remark</th>
                    <th className="px-6 py-3 text-right">Refunded Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {fee.refunds.map((r, idx) => (
                    <tr key={r._id || idx}>
                      <td className="px-6 py-3 text-slate-600">{formatDate(r.refundedAt)}</td>
                      <td className="px-6 py-3 font-mono text-xs font-semibold text-slate-800">
                        {r.referenceNo || "-"}
                      </td>
                      <td className="px-6 py-3 text-slate-700">{r.refundMode}</td>
                      <td className="px-6 py-3 text-slate-600">{r.remark || "-"}</td>
                      <td className="px-6 py-3 text-right font-bold text-indigo-700">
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
  );
};

export default StudentFees;
