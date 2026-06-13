const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");
const User = require("../models/user.js");

if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

const dbUrl = process.env.ATLASDB_URL || process.env.MONGO_URL || "mongodb://127.0.0.1:27017/wanderlust";

async function main() {
    await mongoose.connect(dbUrl);
}

const initDB = async () => {
    await Listing.deleteMany({});
    const owner = await User.findOne({ username: "demo" }) || await User.register(
        new User({ username: "demo", email: "demo@example.com" }),
        "demopassword"
    );
    const listings = initData.data.map((obj) => ({ ...obj, owner: owner._id }));
    await Listing.insertMany(listings);
    console.log("Data was initialized");
}

main()
    .then(async () => {
        console.log("Connected to DB");
        await initDB();
    })
    .catch((err) => {
        console.log(err);
    })
    .finally(() => {
        mongoose.connection.close();
    });
