const Listing = require("../models/listing");
const User = require("../models/user");

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const categories = [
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
];

const getUploadUrl = (file) => {
    if (!file) {
        return null;
    }

    if (file.path.startsWith("public")) {
        return file.path.replace(/\\/g, "/").replace("public", "");
    }

    return file.path;
};

const filesToImages = (files = []) => files.map((file) => ({
    url: getUploadUrl(file),
    filename: file.filename,
}));

const listingImages = (listing) => {
    if (listing.images?.length) {
        return listing.images;
    }
    return listing.image?.url ? [listing.image] : [];
};

const getGeometry = async (location, country) => {
    const query = [location, country].filter(Boolean).join(", ");
    if (!query) {
        return { type: "Point", coordinates: [0, 0] };
    }

    try {
        const params = new URLSearchParams({
            q: query,
            format: "json",
            limit: "1",
        });
        const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`, {
            headers: {
                "User-Agent": `wanderlust/1.0${process.env.CONTACT_EMAIL ? ` (${process.env.CONTACT_EMAIL})` : ""}`,
            },
        });
        const data = await response.json();
        if (data.length > 0) {
            return {
                type: "Point",
                coordinates: [Number(data[0].lon), Number(data[0].lat)],
            };
        }
    } catch (err) {
        console.log("Geocoding failed:", err.message);
    }

    return { type: "Point", coordinates: [0, 0] };
};


module.exports.index = async (req, res) => {
    const searchQuery = req.query.q?.trim();
    const category = categories.includes(req.query.category) ? req.query.category : "";
    const minPrice = req.query.minPrice === undefined || req.query.minPrice === ""
        ? null
        : Number(req.query.minPrice);
    const maxPrice = req.query.maxPrice === undefined || req.query.maxPrice === ""
        ? null
        : Number(req.query.maxPrice);
    const sort = req.query.sort || "newest";
    const filter = {};

    if (searchQuery) {
        filter.$or = [
            { title: { $regex: escapeRegex(searchQuery), $options: "i" } },
            { location: { $regex: escapeRegex(searchQuery), $options: "i" } },
            { country: { $regex: escapeRegex(searchQuery), $options: "i" } },
        ];
    }
    if (category) {
        filter.category = category;
    }
    if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
        filter.price = {};
        if (Number.isFinite(minPrice)) {
            filter.price.$gte = minPrice;
        }
        if (Number.isFinite(maxPrice)) {
            filter.price.$lte = maxPrice;
        }
    }

    const sortOptions = {
        newest: { createdAt: -1, _id: -1 },
        priceAsc: { price: 1 },
        priceDesc: { price: -1 },
        rating: { averageRating: -1, reviewCount: -1 },
    };
    const allListing = await Listing.find(filter).sort(sortOptions[sort] || sortOptions.newest);
    const wishlistIds = new Set(
        req.user
            ? (await User.findById(req.user._id).select("wishlist")).wishlist.map(String)
            : []
    );
    const mapListings = allListing
        .filter((listing) => {
            const coordinates = listing.geometry?.coordinates;
            return Array.isArray(coordinates)
                && coordinates.length === 2
                && !(coordinates[0] === 0 && coordinates[1] === 0);
        })
        .map((listing) => ({
            id: listing._id,
            title: listing.title,
            price: listing.price,
            location: listing.location,
            coordinates: listing.geometry.coordinates,
        }));
    const filterUrl = (overrides = {}) => {
        const params = new URLSearchParams();
        const values = {
            q: searchQuery || "",
            category,
            minPrice: req.query.minPrice || "",
            maxPrice: req.query.maxPrice || "",
            sort,
            ...overrides,
        };
        Object.entries(values).forEach(([key, value]) => {
            if (value) {
                params.set(key, value);
            }
        });
        const query = params.toString();
        return query ? `/listings?${query}` : "/listings";
    };

    res.render("listings/index.ejs", {
        allListing,
        searchQuery,
        categories,
        filters: {
            category,
            minPrice: req.query.minPrice || "",
            maxPrice: req.query.maxPrice || "",
            sort,
        },
        wishlistIds,
        mapListings,
        listingImages,
        filterUrl,
    });
};
module.exports.renderNewForm = async (req, res) => {
    res.render("listings/new.ejs", { categories });
};
module.exports.showListing = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id).populate({ path: "reviews", populate: { path: "author" }, }).populate("owner");
    if (!listing) {
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }
    const isWishlisted = req.user
        ? await User.exists({ _id: req.user._id, wishlist: listing._id })
        : false;
    res.render("listings/show.ejs", {
        listing,
        galleryImages: listingImages(listing),
        isWishlisted: Boolean(isWishlisted),
    });
};
module.exports.createListing = async (req, res, next) => {
    const newListing = new Listing(req.body.listing);
    newListing.owner = req.user._id;
    const images = filesToImages(req.files);
    if (images.length) {
        newListing.images = images;
        newListing.image = images[0];
    }
    newListing.geometry = await getGeometry(req.body.listing.location, req.body.listing.country);

    await newListing.save();
    req.flash("success", "New listing created!");
    res.redirect("/listings");
};
module.exports.renderEditForm = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id);
    if (!listing) {
        req.flash("error", "Listing you requested for does not exist!");
        return res.redirect("/listings");
    }
    res.render("listings/edit.ejs", {
        listing,
        galleryImages: listingImages(listing),
        categories,
    });
};
module.exports.updateListing = async (req, res) => {
    let { id } = req.params;
    const listing = await Listing.findById(id);
    const locationChanged = listing.location !== req.body.listing.location
        || listing.country !== req.body.listing.country;

    Object.assign(listing, req.body.listing);
    const images = filesToImages(req.files);
    if (images.length) {
        listing.images = [...listingImages(listing), ...images].slice(0, 8);
        listing.image = listing.images[0];
    }
    if (locationChanged) {
        listing.geometry = await getGeometry(listing.location, listing.country);
    }
    await listing.save();

    req.flash("success", "Listing Updated!");
    res.redirect(`/listings/${id}`);
};
module.exports.destroyListing = async (req, res) => {
    let { id } = req.params;
    await Listing.findByIdAndDelete(id);
    req.flash("success", "Listing Deleted");
    res.redirect("/listings");
};

module.exports.toggleWishlist = async (req, res) => {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
        req.flash("error", "Listing does not exist.");
        return res.redirect("/listings");
    }

    const user = await User.findById(req.user._id);
    const saved = user.wishlist.some((listingId) => listingId.equals(listing._id));
    if (saved) {
        user.wishlist.pull(listing._id);
        req.flash("success", "Removed from wishlist.");
    } else {
        user.wishlist.push(listing._id);
        req.flash("success", "Saved to wishlist.");
    }
    await user.save();
    res.redirect(req.get("referer") || `/listings/${listing._id}`);
};
