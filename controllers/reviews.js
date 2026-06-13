const Listing = require("../models/listing");
const Review = require("../models/review.js");

const updateRatingSummary = async (listingId) => {
    const listing = await Listing.findById(listingId).populate("reviews");
    if (!listing) {
        return;
    }
    listing.reviewCount = listing.reviews.length;
    listing.averageRating = listing.reviewCount
        ? listing.reviews.reduce((total, review) => total + review.rating, 0) / listing.reviewCount
        : 0;
    await listing.save();
};

module.exports.createReview = async (req, res) => {
    let listing = await Listing.findById(req.params.id);
    if (!listing) {
        req.flash("error", "Listing does not exist!");
        return res.redirect("/listings");
    }
    let newReview = new Review(req.body.review);
    newReview.author = req.user._id;
    listing.reviews.push(newReview);
    await newReview.save();
    await listing.save();
    await updateRatingSummary(listing._id);

    req.flash("success", "New review created!");
    res.redirect(`/listings/${listing._id}`);
};
module.exports.destroyReview = async (req, res) => {
    let { id, reviewId } = req.params;
    await Listing.findByIdAndUpdate(id, { $pull: { reviews: reviewId } });
    await Review.findByIdAndDelete(reviewId);
    await updateRatingSummary(id);
    req.flash("success", "Review Deleted!");
    res.redirect(`/listings/${id}`);
};
