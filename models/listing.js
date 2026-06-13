const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const Review = require("./review.js");

const imageSchema = new Schema({
    url: String,
    filename: String,
}, { _id: false });

const listingSchema = new Schema({
    title: {
        type: String,
        required: true
    },
    description: String,
    image: {
        url: {
            type: String,
            default: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=60",
        },
        filename: {
            type: String,
            default: "listingimage",
        },
    },
    images: {
        type: [imageSchema],
        default: [],
    },
    price: Number,
    location: String,
    country: String,
    category: {
        type: String,
        enum: [
            "Trending",
            "Rooms",
            "Iconic cities",
            "Mountains",
            "Castles",
            "Amazing pools",
            "Camping",
            "Farms",
            "Arctic",
            "Boats",
        ],
        default: "Trending",
    },
    maxGuests: {
        type: Number,
        min: 1,
        max: 20,
        default: 4,
    },
    averageRating: {
        type: Number,
        min: 0,
        max: 5,
        default: 0,
    },
    reviewCount: {
        type: Number,
        min: 0,
        default: 0,
    },
    reviews: [
        {
            type: Schema.Types.ObjectId,
            ref: "Review",
        },
    ],
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
    },
    geometry: {
        type: {
            type: String, // Don't do `{ location: { type: String } }`
            enum: ['Point'], // 'location.type' must be 'Point'
            default: "Point",
        },
        coordinates: {
            type: [Number],
            default: [0, 0],
        },
    },
}, { timestamps: true });

listingSchema.post("findOneAndDelete", async (listing) => {
    if (listing) {
        const Booking = require("./booking.js");
        const User = require("./user.js");
        await Review.deleteMany({ _id: { $in: listing.reviews } });
        await Booking.deleteMany({ listing: listing._id });
        await User.updateMany({}, { $pull: { wishlist: listing._id } });
    }
});

const Listing = mongoose.model("Listing", listingSchema);
module.exports = Listing;
