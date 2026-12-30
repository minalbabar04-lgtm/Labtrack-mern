const express = require("express");
const {
  createBill,
  getBills,
  getBillById,
  updateBill,
  deleteBill,
  createPayment,
  getPaymentHistory,
  refundPayment,
} = require("../controllers/billingController");

const router = express.Router();

router.route("/").get(getBills).post(createBill);
router.post("/payments/:paymentId/refund", refundPayment);
router.get("/:id/payments", getPaymentHistory);
router.post("/:id/payments", createPayment);
router.route("/:id").get(getBillById).put(updateBill).delete(deleteBill);

module.exports = router;
