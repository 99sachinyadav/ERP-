import mongoose from "mongoose";

const extraFeeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    remark: { type: String, trim: true, default: "" },
    assignedBy: { type: String, default: "Director" },
    assignedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const discountSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    givenBy: { type: String, required: true, trim: true },
    remark: { type: String, required: true, trim: true },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const paymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    paymentMode: {
      type: String,
      enum: ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "DD", "OTHER"],
      default: "CASH",
    },
    receiptNo: { type: String, trim: true, default: "" },
    remark: { type: String, trim: true, default: "" },
    paidAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const refundSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0 },
    refundMode: {
      type: String,
      enum: ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"],
      default: "BANK_TRANSFER",
    },
    referenceNo: { type: String, trim: true, default: "" },
    remark: { type: String, trim: true, default: "" },
    refundedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const studentFeeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      unique: true,
    },
    rollno: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    year: { type: String, required: true, trim: true },
    batch: { type: String, required: true, trim: true },
    section: { type: String, required: true, trim: true },

    academicFee: {
      amount: { type: Number, default: 0, min: 0 },
      title: { type: String, default: "Academic / Tuition Fee" },
      assignedBy: { type: String, default: "Director" },
      assignedAt: { type: Date },
    },
    hostelFee: {
      isAssigned: { type: Boolean, default: false },
      amount: { type: Number, default: 0, min: 0 },
      remark: { type: String, default: "" },
      assignedAt: { type: Date },
    },
    transportFee: {
      isAssigned: { type: Boolean, default: false },
      amount: { type: Number, default: 0, min: 0 },
      remark: { type: String, default: "" },
      assignedAt: { type: Date },
    },
    extraFees: { type: [extraFeeSchema], default: [] },
    discounts: { type: [discountSchema], default: [] },
    payments: { type: [paymentSchema], default: [] },
    refunds: { type: [refundSchema], default: [] },

    // Computed financial summary fields
    totalFee: { type: Number, default: 0, min: 0 },
    totalDiscount: { type: Number, default: 0, min: 0 },
    netPayable: { type: Number, default: 0, min: 0 },
    totalPaid: { type: Number, default: 0, min: 0 },
    totalRefunded: { type: Number, default: 0, min: 0 },
    netPaid: { type: Number, default: 0 },
    balanceDue: { type: Number, default: 0, min: 0 },
    excessPaid: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["NOT_ASSIGNED", "PENDING", "PARTIAL", "PAID", "EXCESS_PAID"],
      default: "NOT_ASSIGNED",
    },
  },
  { timestamps: true }
);

studentFeeSchema.index({ year: 1, batch: 1, section: 1 });
studentFeeSchema.index({ rollno: 1 });

/**
 * Recalculate all aggregate fee totals, balance due, excess/advance credit, and status.
 */
studentFeeSchema.methods.recalculateTotals = function recalculateTotals() {
  const academicAmt = Number(this.academicFee?.amount || 0);
  const hostelAmt = this.hostelFee?.isAssigned ? Number(this.hostelFee?.amount || 0) : 0;
  const transportAmt = this.transportFee?.isAssigned ? Number(this.transportFee?.amount || 0) : 0;
  const extraAmt = (this.extraFees || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const totalFee = academicAmt + hostelAmt + transportAmt + extraAmt;
  const totalDiscount = (this.discounts || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const netPayable = Math.max(totalFee - totalDiscount, 0);

  const totalPaid = (this.payments || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const totalRefunded = (this.refunds || []).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const netPaid = totalPaid - totalRefunded;

  const balanceDue = Math.max(netPayable - netPaid, 0);
  const excessPaid = Math.max(netPaid - netPayable, 0);

  let status = "NOT_ASSIGNED";
  if (totalFee === 0 && totalPaid === 0) {
    status = "NOT_ASSIGNED";
  } else if (excessPaid > 0) {
    status = "EXCESS_PAID";
  } else if (balanceDue === 0 && (netPayable > 0 || totalFee > 0)) {
    status = "PAID";
  } else if (netPaid > 0 && balanceDue > 0) {
    status = "PARTIAL";
  } else {
    status = "PENDING";
  }

  this.totalFee = totalFee;
  this.totalDiscount = totalDiscount;
  this.netPayable = netPayable;
  this.totalPaid = totalPaid;
  this.totalRefunded = totalRefunded;
  this.netPaid = netPaid;
  this.balanceDue = balanceDue;
  this.excessPaid = excessPaid;
  this.status = status;

  return {
    totalFee,
    totalDiscount,
    netPayable,
    totalPaid,
    totalRefunded,
    netPaid,
    balanceDue,
    excessPaid,
    status,
  };
};

studentFeeSchema.pre("save", function (next) {
  this.recalculateTotals();
  next();
});

export const StudentFee = mongoose.model("StudentFee", studentFeeSchema);
