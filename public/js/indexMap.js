const indexMapContainer = document.getElementById("index-map");

if (indexMapContainer && window.L && indexListings.length) {
    const indexMap = L.map("index-map", { scrollWheelZoom: false });
    const bounds = [];

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(indexMap);

    indexListings.forEach((item) => {
        const [lng, lat] = item.coordinates;
        const popup = document.createElement("div");
        const title = document.createElement("strong");
        const details = document.createElement("p");
        const link = document.createElement("a");

        title.textContent = item.title;
        details.textContent = `${item.location} · ₹${Number(item.price).toLocaleString("en-IN")} night`;
        link.href = `/listings/${item.id}`;
        link.textContent = "View listing";
        popup.append(title, details, link);

        L.marker([lat, lng]).addTo(indexMap).bindPopup(popup);
        bounds.push([lat, lng]);
    });

    indexMap.fitBounds(bounds, { padding: [32, 32], maxZoom: 10 });
}
