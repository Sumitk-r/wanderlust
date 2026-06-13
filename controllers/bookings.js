const Booking = require("../models/booking");
const Listing = require("../models/listing");

module.exports.createBooking = async (req, res) => {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
        req.flash("error", "Listing does not exist.");
        return res.redirect("/listings");
    }
    if (!listing.owner) {
        req.flash("error", "This listing cannot be booked yet.");
        return res.redirect(`/listings/${listing._id}`);
    }
    if (listing.owner.equals(req.user._id)) {
        req.flash("error", "You cannot reserve your own listing.");
        return res.redirect(`/listings/${listing._id}`);
    }

    const checkIn = new Date(`${req.body.booking.checkIn}T00:00:00`);
    const checkOut = new Date(`${req.body.booking.checkOut}T00:00:00`);
    const guests = Number(req.body.booking.guests);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (checkIn < today) {
        req.flash("error", "Check-in date cannot be in the past.");
        return res.redirect(`/listings/${listing._id}`);
    }
    if (guests > listing.maxGuests) {
        req.flash("error", `This listing allows up to ${listing.maxGuests} guests.`);
        return res.redirect(`/listings/${listing._id}`);
    }

    const overlappingBooking = await Booking.exists({
        listing: listing._id,
        status: "confirmed",
        checkIn: { $lt: checkOut },
        checkOut: { $gt: checkIn },
    });
    if (overlappingBooking) {
        req.flash("error", "Those dates are already booked.");
        return res.redirect(`/listings/${listing._id}`);
    }

    const nights = Math.ceil((checkOut - checkIn) / (24 * 60 * 60 * 1000));
    await Booking.create({
        listing: listing._id,
        guest: req.user._id,
        host: listing.owner,
        checkIn,
        checkOut,
        guests,
        nights,
        totalPrice: nights * listing.price,
    });

    req.flash("success", "Reservation confirmed!");
    res.redirect("/profile");
};

module.exports.cancelBooking = async (req, res) => {
    req.booking.status = "cancelled";
    await req.booking.save();
    req.flash("success", "Reservation cancelled.");
    res.redirect("/profile");
};
