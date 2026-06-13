
const mapContainer = document.getElementById("map");
const storedCoordinates = listing.geometry?.coordinates;

const hasUsableCoordinates = (coordinates) => (
    Array.isArray(coordinates)
    && coordinates.length === 2
    && Number.isFinite(coordinates[0])
    && Number.isFinite(coordinates[1])
    && !(coordinates[0] === 0 && coordinates[1] === 0)
);

const findCoordinates = async () => {
    if (hasUsableCoordinates(storedCoordinates)) {
        return storedCoordinates;
    }

    const query = [listing.location, listing.country].filter(Boolean).join(", ");
    if (!query) {
        return null;
    }

    const params = new URLSearchParams({
        q: query,
        format: "json",
        limit: "1",
    });
    const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
    const data = await response.json();
    if (!data.length) {
        return null;
    }

    return [Number(data[0].lon), Number(data[0].lat)];
};

const renderMap = async () => {
    if (!mapContainer || !window.L) {
        return;
    }

    mapContainer.textContent = "";
    const coordinates = await findCoordinates();
    if (!coordinates) {
        mapContainer.textContent = "Map unavailable for this listing.";
        return;
    }

    const [lng, lat] = coordinates;
    const map = L.map("map").setView([lat, lng], 9);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    L.marker([lat, lng])
        .addTo(map)
        .bindPopup(`<h4>${listing.title}</h4><p>Exact location will be provided after booking</p>`);
};

renderMap().catch(() => {
    mapContainer.textContent = "Map unavailable for this listing.";
});
