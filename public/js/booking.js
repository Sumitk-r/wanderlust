const checkInInput = document.getElementById("check-in");
const checkOutInput = document.getElementById("check-out");
const bookingEstimate = document.getElementById("booking-estimate");

if (checkInInput && checkOutInput) {
    const today = new Date();
    const todayString = today.toISOString().split("T")[0];
    checkInInput.min = todayString;
    checkOutInput.min = todayString;

    const updateEstimate = () => {
        if (!checkInInput.value || !checkOutInput.value || !bookingEstimate) {
            bookingEstimate.textContent = "";
            return;
        }

        const checkIn = new Date(`${checkInInput.value}T00:00:00`);
        const checkOut = new Date(`${checkOutInput.value}T00:00:00`);
        const nights = Math.ceil((checkOut - checkIn) / (24 * 60 * 60 * 1000));
        if (nights < 1) {
            bookingEstimate.textContent = "Check-out must be after check-in.";
            return;
        }

        const price = Number(bookingEstimate.dataset.price);
        bookingEstimate.innerHTML = `
            <span>₹${price.toLocaleString("en-IN")} × ${nights} nights</span>
            <strong>₹${(price * nights).toLocaleString("en-IN")}</strong>
        `;
    };

    checkInInput.addEventListener("change", () => {
        checkOutInput.min = checkInInput.value || todayString;
        if (checkOutInput.value && checkOutInput.value <= checkInInput.value) {
            checkOutInput.value = "";
        }
        updateEstimate();
    });
    checkOutInput.addEventListener("change", updateEstimate);
}
