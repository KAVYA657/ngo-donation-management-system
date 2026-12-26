
const contactForm = document.getElementById("contactForm");
const contactSuccess = document.getElementById("contactSuccess");

contactForm.addEventListener("submit", function(event) {

    event.preventDefault();

    contactSuccess.textContent =
        "Thank you! Your message has been sent.";

    contactSuccess.classList.add("show");

    contactForm.reset();

});
