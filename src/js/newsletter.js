/** Front-end only: validates and acknowledges. Wire `action` to a real endpoint. */
export function initNewsletter() {
  const form = document.querySelector(".newsletter");
  const status = document.querySelector(".newsletter__status");
  if (!form || !status) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const input = form.querySelector("input[type=email]");
    if (!input.checkValidity()) {
      status.textContent = "Please enter a valid email address.";
      input.focus();
      return;
    }
    status.textContent = "Thank you. The first letter arrives with the next roast.";
    form.reset();
  });
}
