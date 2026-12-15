import express from "express";
import { authRole } from "../middelware/roleAuth.js";
import { authStudent } from "../middelware/userAuth.js";
import {
  assignSectionFee,
  assignFacilityFee,
  assignExtraFee,
  addDiscount,
  recordDeposit,
  recordRefund,
  getStudentsFeeOverview,
  getStudentFeeLedger,
  getMyFeeStatus,
} from "../controller/feeController.js";

const feeRouter = express.Router();

// Director-only fee assignment routes
feeRouter.post("/fees/assign-section", authRole("DIRECTOR"), assignSectionFee);
feeRouter.post("/fees/assign-facility", authRole("DIRECTOR"), assignFacilityFee);
feeRouter.post("/fees/assign-extra", authRole("DIRECTOR"), assignExtraFee);

// Accounts-only discount, deposit, and refund routes
feeRouter.post("/fees/add-discount", authRole("ACCOUNTS"), addDiscount);
feeRouter.post("/fees/deposit", authRole("ACCOUNTS"), recordDeposit);
feeRouter.post("/fees/refund", authRole("ACCOUNTS"), recordRefund);

// Shared read routes for Director and Accounts
feeRouter.get("/fees/students", authRole("DIRECTOR", "ACCOUNTS"), getStudentsFeeOverview);
feeRouter.get("/fees/student/:studentId", authRole("DIRECTOR", "ACCOUNTS"), getStudentFeeLedger);

// Student read-only fee status route
feeRouter.get("/fees/my-fees", authStudent, getMyFeeStatus);

export { feeRouter };
