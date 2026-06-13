const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync");
const { isLoggedIn, validateBooking, isBookingGuest } = require("../middleware");
const bookingController = require("../controllers/bookings");

router.post("/", isLoggedIn, validateBooking, wrapAsync(bookingController.createBooking));
router.patch("/:bookingId/cancel", isLoggedIn, isBookingGuest, wrapAsync(bookingController.cancelBooking));

module.exports = router;
