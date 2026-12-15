import { Student } from "../model/studentmodel.js";
import { StudentFee } from "../model/studentfeemodel.js";

const escapeRegex = (value) =>
  String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Find an existing StudentFee document or create a fresh instance synced with Student metadata.
 */
const getOrCreateFeeDoc = async (student) => {
  let feeDoc = await StudentFee.findOne({ student: student._id });
  if (!feeDoc) {
    feeDoc = new StudentFee({
      student: student._id,
      rollno: student.rollno,
      name: student.name,
      year: student.year,
      batch: student.batch,
      section: student.section,
    });
  } else {
    feeDoc.rollno = student.rollno;
    feeDoc.name = student.name;
    feeDoc.year = student.year;
    feeDoc.batch = student.batch;
    feeDoc.section = student.section;
  }
  return feeDoc;
};

/**
 * Build a normalized fee summary object for students who may not have a StudentFee doc yet.
 */
const buildEmptyLedger = (student) => ({
  student: student._id,
  rollno: student.rollno,
  name: student.name,
  year: student.year,
  batch: student.batch,
  section: student.section,
  academicFee: { amount: 0, title: "Academic / Tuition Fee" },
  hostelFee: { isAssigned: false, amount: 0, remark: "" },
  transportFee: { isAssigned: false, amount: 0, remark: "" },
  extraFees: [],
  discounts: [],
  payments: [],
  refunds: [],
  totalFee: 0,
  totalDiscount: 0,
  netPayable: 0,
  totalPaid: 0,
  totalRefunded: 0,
  netPaid: 0,
  balanceDue: 0,
  excessPaid: 0,
  status: "NOT_ASSIGNED",
});

/**
 * Director: Assign Academic/Section fee to all students in a given year, batch, and section.
 */
const assignSectionFee = async (req, res) => {
  try {
    const { year, batch, section, amount, title } = req.body;
    const numericAmount = Number(amount);

    if (!year || !batch || !section || Number.isNaN(numericAmount) || numericAmount < 0) {
      return res.status(400).json({
        success: false,
        message: "Year, batch, section, and a valid non-negative fee amount are required.",
      });
    }

    const sectionRegex = new RegExp(`^${escapeRegex(String(section).trim())}$`, "i");
    const students = await Student.find({
      year: String(year).trim(),
      batch: String(batch).trim(),
      section: sectionRegex,
    }).select("name rollno email father_name year batch section");

    if (!students.length) {
      return res.status(404).json({
        success: false,
        message: "No students found for the selected year, batch, and section.",
      });
    }

    const feeTitle = String(title || "Academic / Tuition Fee").trim();
    const updatedCount = [];

    for (const student of students) {
      const feeDoc = await getOrCreateFeeDoc(student);
      feeDoc.academicFee = {
        amount: numericAmount,
        title: feeTitle,
        assignedBy: "Director",
        assignedAt: new Date(),
      };
      await feeDoc.save();
      updatedCount.push(feeDoc._id);
    }

    return res.status(200).json({
      success: true,
      message: `Section fee of ₹${numericAmount.toLocaleString("en-IN")} assigned to ${updatedCount.length} students in ${year} - Batch ${batch} - Section ${String(section).toUpperCase()}.`,
      updatedCount: updatedCount.length,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Director: Assign Hostel Fee or Transport Fee to selected students.
 */
const assignFacilityFee = async (req, res) => {
  try {
    const { studentIds, feeType, amount, remark } = req.body;
    const numericAmount = Number(amount);
    const normalizedType = String(feeType || "").trim().toUpperCase();

    if (
      !Array.isArray(studentIds) ||
      studentIds.length === 0 ||
      !["HOSTEL", "TRANSPORT"].includes(normalizedType) ||
      Number.isNaN(numericAmount) ||
      numericAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Selected students, valid feeType (HOSTEL or TRANSPORT), and non-negative amount are required.",
      });
    }

    const students = await Student.find({ _id: { $in: studentIds } }).select(
      "name rollno year batch section"
    );

    if (!students.length) {
      return res.status(404).json({
        success: false,
        message: "No matching students found.",
      });
    }

    for (const student of students) {
      const feeDoc = await getOrCreateFeeDoc(student);
      const payload = {
        isAssigned: numericAmount > 0,
        amount: numericAmount,
        remark: String(remark || "").trim(),
        assignedAt: new Date(),
      };

      if (normalizedType === "HOSTEL") {
        feeDoc.hostelFee = payload;
      } else {
        feeDoc.transportFee = payload;
      }
      await feeDoc.save();
    }

    const label = normalizedType === "HOSTEL" ? "Hostel Fee" : "Transport Fee";
    return res.status(200).json({
      success: true,
      message: `${label} (₹${numericAmount.toLocaleString("en-IN")}) assigned to ${students.length} selected student(s).`,
      updatedCount: students.length,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Director: Allocate an Extra Fee (e.g., exam fee, fine, lab fee) to selected students.
 */
const assignExtraFee = async (req, res) => {
  try {
    const { studentIds, title, amount, remark } = req.body;
    const numericAmount = Number(amount);
    const trimmedTitle = String(title || "").trim();

    if (
      !Array.isArray(studentIds) ||
      studentIds.length === 0 ||
      !trimmedTitle ||
      Number.isNaN(numericAmount) ||
      numericAmount <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Selected students, fee title, and positive amount are required.",
      });
    }

    const students = await Student.find({ _id: { $in: studentIds } }).select(
      "name rollno year batch section"
    );

    if (!students.length) {
      return res.status(404).json({
        success: false,
        message: "No matching students found.",
      });
    }

    for (const student of students) {
      const feeDoc = await getOrCreateFeeDoc(student);
      feeDoc.extraFees.push({
        title: trimmedTitle,
        amount: numericAmount,
        remark: String(remark || "").trim(),
        assignedBy: "Director",
        assignedAt: new Date(),
      });
      await feeDoc.save();
    }

    return res.status(200).json({
      success: true,
      message: `Extra fee "${trimmedTitle}" (₹${numericAmount.toLocaleString("en-IN")}) allocated to ${students.length} selected student(s).`,
      updatedCount: students.length,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Accounts: Grant a fixed-amount discount (not %) with mandatory givenBy and remark.
 */
const addDiscount = async (req, res) => {
  try {
    const { studentId, amount, givenBy, remark } = req.body;
    const numericAmount = Number(amount);
    const trimmedGivenBy = String(givenBy || "").trim();
    const trimmedRemark = String(remark || "").trim();

    if (
      !studentId ||
      Number.isNaN(numericAmount) ||
      numericAmount <= 0 ||
      !trimmedGivenBy ||
      !trimmedRemark
    ) {
      return res.status(400).json({
        success: false,
        message: "Student ID, positive discount amount, 'Given By', and remark are required.",
      });
    }

    const student = await Student.findById(studentId).select("name rollno year batch section");
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const feeDoc = await getOrCreateFeeDoc(student);
    feeDoc.recalculateTotals();

    if (feeDoc.totalFee <= 0) {
      return res.status(400).json({
        success: false,
        message: "Cannot grant discount before fees are assigned to this student.",
      });
    }

    if (numericAmount > feeDoc.netPayable) {
      return res.status(400).json({
        success: false,
        message: `Discount (₹${numericAmount}) cannot exceed remaining net payable fee (₹${feeDoc.netPayable}).`,
      });
    }

    feeDoc.discounts.push({
      amount: numericAmount,
      givenBy: trimmedGivenBy,
      remark: trimmedRemark,
      addedAt: new Date(),
    });
    await feeDoc.save();

    return res.status(200).json({
      success: true,
      message: `Discount of ₹${numericAmount.toLocaleString("en-IN")} applied (Given by: ${trimmedGivenBy}).`,
      fee: feeDoc,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Accounts: Record fee deposit by student. Overpayments are allowed and tracked as excessPaid.
 */
const recordDeposit = async (req, res) => {
  try {
    const { studentId, amount, paymentMode, receiptNo, remark, paidAt } = req.body;
    const numericAmount = Number(amount);

    if (!studentId || Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Student ID and a positive deposit amount are required.",
      });
    }

    const student = await Student.findById(studentId).select("name rollno year batch section");
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const feeDoc = await getOrCreateFeeDoc(student);
    const allowedModes = ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "DD", "OTHER"];
    const normalizedMode = allowedModes.includes(String(paymentMode || "").toUpperCase())
      ? String(paymentMode).toUpperCase()
      : "CASH";

    const generatedReceipt =
      String(receiptNo || "").trim() ||
      `RCPT-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    feeDoc.payments.push({
      amount: numericAmount,
      paymentMode: normalizedMode,
      receiptNo: generatedReceipt,
      remark: String(remark || "").trim(),
      paidAt: paidAt ? new Date(paidAt) : new Date(),
    });
    await feeDoc.save();

    const excessNote =
      feeDoc.excessPaid > 0
        ? ` Excess Paid / Advance Credit: ₹${feeDoc.excessPaid.toLocaleString("en-IN")}.`
        : "";

    return res.status(200).json({
      success: true,
      message: `Deposit of ₹${numericAmount.toLocaleString("en-IN")} recorded (Receipt: ${generatedReceipt}).${excessNote}`,
      fee: feeDoc,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Accounts: Record a refund against a student's excess/advance credit.
 */
const recordRefund = async (req, res) => {
  try {
    const { studentId, amount, refundMode, referenceNo, remark } = req.body;
    const numericAmount = Number(amount);

    if (!studentId || Number.isNaN(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Student ID and a positive refund amount are required.",
      });
    }

    const student = await Student.findById(studentId).select("name rollno year batch section");
    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const feeDoc = await getOrCreateFeeDoc(student);
    feeDoc.recalculateTotals();

    if (feeDoc.excessPaid <= 0) {
      return res.status(400).json({
        success: false,
        message: "This student has no excess/advance balance available for refund.",
      });
    }

    if (numericAmount > feeDoc.excessPaid) {
      return res.status(400).json({
        success: false,
        message: `Refund amount (₹${numericAmount}) cannot exceed available excess credit (₹${feeDoc.excessPaid}).`,
      });
    }

    const allowedModes = ["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"];
    const normalizedMode = allowedModes.includes(String(refundMode || "").toUpperCase())
      ? String(refundMode).toUpperCase()
      : "BANK_TRANSFER";

    const generatedRef =
      String(referenceNo || "").trim() ||
      `RFND-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

    feeDoc.refunds.push({
      amount: numericAmount,
      refundMode: normalizedMode,
      referenceNo: generatedRef,
      remark: String(remark || "").trim(),
      refundedAt: new Date(),
    });
    await feeDoc.save();

    return res.status(200).json({
      success: true,
      message: `Refund of ₹${numericAmount.toLocaleString("en-IN")} recorded (Ref: ${generatedRef}).`,
      fee: feeDoc,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Director & Accounts: Query students + fee ledgers with filters and aggregate totals.
 */
const getStudentsFeeOverview = async (req, res) => {
  try {
    const { year, batch, section, status, search } = req.query;

    const studentFilter = {};
    if (year && String(year).trim()) {
      studentFilter.year = String(year).trim();
    }
    if (batch && String(batch).trim()) {
      studentFilter.batch = String(batch).trim();
    }
    if (section && String(section).trim()) {
      studentFilter.section = new RegExp(`^${escapeRegex(String(section).trim())}$`, "i");
    }
    if (search && String(search).trim()) {
      const searchRegex = new RegExp(escapeRegex(String(search).trim()), "i");
      studentFilter.$or = [{ name: searchRegex }, { rollno: searchRegex }];
    }

    const students = await Student.find(studentFilter)
      .select("name rollno email father_name year batch section avtar")
      .sort({ rollno: 1 })
      .limit(400)
      .lean();

    const studentIds = students.map((s) => s._id);
    const feeDocs = await StudentFee.find({ student: { $in: studentIds } }).lean();
    const feeMap = new Map(feeDocs.map((doc) => [String(doc.student), doc]));

    const statusFilter = status && String(status).trim().toUpperCase();

    const records = students
      .map((student) => {
        const fee = feeMap.get(String(student._id)) || buildEmptyLedger(student);
        return {
          student,
          fee,
        };
      })
      .filter((entry) => {
        if (!statusFilter || statusFilter === "ALL") return true;
        return entry.fee.status === statusFilter;
      });

    const summary = records.reduce(
      (acc, { fee }) => {
        acc.totalStudents += 1;
        acc.totalFee += Number(fee.totalFee || 0);
        acc.totalDiscount += Number(fee.totalDiscount || 0);
        acc.netPayable += Number(fee.netPayable || 0);
        acc.totalPaid += Number(fee.totalPaid || 0);
        acc.totalRefunded += Number(fee.totalRefunded || 0);
        acc.netPaid += Number(fee.netPaid || 0);
        acc.balanceDue += Number(fee.balanceDue || 0);
        acc.excessPaid += Number(fee.excessPaid || 0);
        return acc;
      },
      {
        totalStudents: 0,
        totalFee: 0,
        totalDiscount: 0,
        netPayable: 0,
        totalPaid: 0,
        totalRefunded: 0,
        netPaid: 0,
        balanceDue: 0,
        excessPaid: 0,
      }
    );

    return res.status(200).json({
      success: true,
      summary,
      records,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Director & Accounts: Get full fee ledger for a single student.
 */
const getStudentFeeLedger = async (req, res) => {
  try {
    const { studentId } = req.params;
    const student = await Student.findById(studentId)
      .select("name rollno email father_name year batch section avtar")
      .lean();

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const fee = (await StudentFee.findOne({ student: student._id }).lean()) || buildEmptyLedger(student);

    return res.status(200).json({
      success: true,
      student,
      fee,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Student: View own fee status, breakdown, discounts, payments, refunds, and excess credit.
 */
const getMyFeeStatus = async (req, res) => {
  try {
    const studentId = req.studentId || req.body?.studentId;
    if (!studentId) {
      return res.status(401).json({ success: false, message: "Unauthorized student." });
    }

    const student = await Student.findById(studentId)
      .select("name rollno email father_name year batch section avtar")
      .lean();

    if (!student) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    const fee = (await StudentFee.findOne({ student: student._id }).lean()) || buildEmptyLedger(student);

    return res.status(200).json({
      success: true,
      student,
      fee,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export {
  assignSectionFee,
  assignFacilityFee,
  assignExtraFee,
  addDiscount,
  recordDeposit,
  recordRefund,
  getStudentsFeeOverview,
  getStudentFeeLedger,
  getMyFeeStatus,
};
