const panel = document.getElementById("subscribe");
const form = panel.querySelector("form");
const email = form.elements.namedItem("email");
const button = form.querySelector("button");
const status = form.querySelector('[role="status"]');
const alternative = form.querySelector(".subscribe-alternative");

function openLinkedForm() {
  if (location.hash === "#subscribe") panel.open = true;
}

openLinkedForm();
window.addEventListener("hashchange", openLinkedForm);

email.addEventListener("input", () => {
  status.textContent = "";
  alternative.hidden = false;
});

// Keep the standard FormSubmit action for visitors without JavaScript.
const endpoint = new URL(form.action);
endpoint.pathname = "/ajax" + endpoint.pathname;

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  button.disabled = true;
  email.readOnly = true;
  status.textContent = "Sending your request…";

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new FormData(form),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error("FormSubmit request failed");
    const { success } = await response.json();
    if (success !== true && success !== "true") throw new Error("Signup unconfirmed");

    form.reset();
    alternative.hidden = true;
    status.textContent = "Thanks! Your signup request was sent.";
  } catch {
    status.textContent = "We couldn’t confirm your request. Please try again.";
  } finally {
    clearTimeout(timeout);
    email.readOnly = false;
    button.disabled = false;
  }
});
