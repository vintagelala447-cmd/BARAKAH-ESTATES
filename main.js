let language = "en";
const langBtn = document.getElementById("langBtn");
function setLanguage(next) {
  language = next;
  document.documentElement.lang = next;
  document.querySelectorAll("[data-en][data-hi]").forEach(el => {
    el.innerHTML = el.dataset[next];
  });
  langBtn.textContent = next === "en" ? "हिन्दी" : "English";
}
langBtn.addEventListener("click", () => setLanguage(language === "en" ? "hi" : "en"));

const form = document.getElementById("leadForm");
const message = document.getElementById("formMessage");
form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = language === "hi" ? "आपकी जानकारी भेजी जा रही है..." : "Submitting your enquiry...";
  message.style.color = "#68747a";
  const data = Object.fromEntries(new FormData(form).entries());
  try {
    const response = await fetch("/api/leads", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Submission failed.");
    message.textContent = language === "hi" ? "धन्यवाद! आपकी पूछताछ मिल गई है। BARAKAH ESTATES की टीम जल्द आपसे संपर्क करेगी।" : result.message;
    message.style.color = "#26734d";
    form.reset();
  } catch (error) {
    message.textContent = language === "hi" ? "माफ़ कीजिए, जानकारी भेजी नहीं जा सकी। कृपया दोबारा कोशिश करें।" : error.message;
    message.style.color = "#b33c35";
  }
});