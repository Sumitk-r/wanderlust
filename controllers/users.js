const User = require("../models/user");
const Listing = require("../models/listing");
const Review = require("../models/review");
const Booking = require("../models/booking");

module.exports.renderSignupForm = (req, res) => {
    res.render("users/signup.ejs");
};
module.exports.signup = async (req, res, next) => {
    try {
        let { username, email, password } = req.body;
        const newUser = new User({ email, username });
        const registeredUser = await User.register(newUser, password);
        req.login(registeredUser, (err) => {
            if (err) {
                return next(err);
            }
            req.flash("success", "Welcome to Wanderlust!");
            res.redirect("/listings");
        })

    }
    catch (e) {
        req.flash("error", e.message);
        res.redirect("/signup");
    }
};
module.exports.renderLoginForm = (req, res) => {
    res.render("users/login.ejs");
};
module.exports.login = async (req, res) => {
    req.flash("success", "Welcome back to Wanderlust!");
    let redirectUrl = res.locals.redirectUrl || "/listings";
    res.redirect(redirectUrl);
};
module.exports.logout = (req, res, next) => {
    req.logout((err) => {
        if (err) {
            return next(err);
        }
        req.flash("success", "you are now logged out!");
        res.redirect("/listings");
    })
};

module.exports.profile = async (req, res) => {
    const user = await User.findById(req.user._id).populate("wishlist");
    const listings = await Listing.find({ owner: req.user._id }).sort({ createdAt: -1 });
    const reviews = await Review.find({ author: req.user._id }).sort({ createdAt: -1 });
    const reviewListings = await Listing.find({ reviews: { $in: reviews.map((review) => review._id) } })
        .select("title reviews");
    const listingByReview = new Map();
    reviewListings.forEach((listing) => {
        listing.reviews.forEach((reviewId) => listingByReview.set(String(reviewId), listing));
    });
    const userReviews = reviews.map((review) => ({
        review,
        listing: listingByReview.get(String(review._id)),
    }));
    const bookings = await Booking.find({ guest: req.user._id })
        .populate("listing")
        .sort({ createdAt: -1 });

    res.render("users/profile.ejs", {
        profileUser: user,
        listings,
        userReviews,
        bookings,
    });
};

module.exports.wishlist = async (req, res) => {
    const user = await User.findById(req.user._id).populate("wishlist");
    res.render("users/wishlist.ejs", { listings: user.wishlist });
};

module.exports.myListings = async (req, res) => {
    const listings = await Listing.find({ owner: req.user._id }).sort({ createdAt: -1 });
    const reservations = await Booking.find({ host: req.user._id })
        .populate("listing guest")
        .sort({ checkIn: 1 });
    res.render("users/myListings.ejs", { listings, reservations });
};
