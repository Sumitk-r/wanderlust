if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

const mongoose = require("mongoose");
const Listing = require("../models/listing");

const dbUrl = process.env.ATLASDB_URL || process.env.MONGO_URL || "mongodb://127.0.0.1:27017/wanderlust";

const categoryRules = [
    ["Arctic", ["arctic", "snow", "ski", "aspen", "alps", "banff", "mountain"]],
    ["Boats", ["boat", "island", "maldives", "lakefront"]],
    ["Camping", ["camp", "cabin", "treehouse", "retreat"]],
    ["Castles", ["castle", "historic villa"]],
    ["Amazing pools", ["pool", "resort", "paradise"]],
    ["Farms", ["farm", "country", "cottage"]],
    ["Iconic cities", ["city", "downtown", "apartment", "penthouse", "tokyo", "boston", "amsterdam", "miami"]],
    ["Mountains", ["mountain", "chalet", "highlands"]],
    ["Rooms", ["room", "loft", "house", "bungalow"]],
];

const classify = (listing) => {
    const text = `${listing.title} ${listing.description} ${listing.location}`.toLowerCase();
    return categoryRules.find(([, words]) => words.some((word) => text.includes(word)))?.[0] || "Trending";
};

const hasCoordinates = (listing) => {
    const coordinates = listing.geometry?.coordinates;
    return Array.isArray(coordinates)
        && coordinates.length === 2
        && !(coordinates[0] === 0 && coordinates[1] === 0);
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const geocode = async (listing) => {
    const params = new URLSearchParams({
        q: `${listing.location}, ${listing.country}`,
        format: "json",
        limit: "1",
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
        headers: {
            "User-Agent": `wanderlust/1.0${process.env.CONTACT_EMAIL ? ` (${process.env.CONTACT_EMAIL})` : ""}`,
        },
    });
    const data = await response.json();
    if (!data.length) {
        return null;
    }
    return {
        type: "Point",
        coordinates: [Number(data[0].lon), Number(data[0].lat)],
    };
};

const migrate = async () => {
    await mongoose.connect(dbUrl);
    const listings = await Listing.find({}).populate("reviews");

    for (const listing of listings) {
        if (!listing.images.length && listing.image?.url) {
            listing.images = [listing.image];
        }
        listing.category = classify(listing);
        listing.maxGuests = listing.maxGuests || 4;
        listing.reviewCount = listing.reviews.length;
        listing.averageRating = listing.reviewCount
            ? listing.reviews.reduce((sum, review) => sum + review.rating, 0) / listing.reviewCount
            : 0;

        if (!hasCoordinates(listing)) {
            try {
                const geometry = await geocode(listing);
                if (geometry) {
                    listing.geometry = geometry;
                }
                await delay(1100);
            } catch (err) {
                console.log(`Could not geocode ${listing.title}: ${err.message}`);
            }
        }

        await listing.save();
        console.log(`Migrated: ${listing.title}`);
    }

    await mongoose.connection.close();
    console.log(`Migration complete: ${listings.length} listings updated.`);
};

migrate().catch(async (err) => {
    console.error(err);
    await mongoose.connection.close();
    process.exit(1);
});
