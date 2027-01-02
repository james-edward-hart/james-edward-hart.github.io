const panel = document.getElementById("subscribe");
const form = panel.querySelector("form");
const email = form.elements.namedItem("email");
const button = form.querySelector("button");
const status = form.querySelector('[role="status"]');
const alternative = form.querySelector(".subscribe-alternative");
const draft = alternative.querySelector("a");
const defaultDraft = draft.href;

function openLinkedForm() {
  if (location.hash === "#subscribe") panel.open = true;
}

openLinkedForm();
window.addEventListener("hashchange", openLinkedForm);

function updateDraft() {
  draft.href = email.validity.valid && email.value
    ? defaultDraft + "%0D%0AEmail%3A%20" + encodeURIComponent(email.value)
    : defaultDraft;
}

email.addEventListener("input", () => {
  updateDraft();
  status.textContent = "";
  alternative.hidden = false;
});

// Keep the standard FormSubmit action for visitors without JavaScript.
const endpoint = new URL(form.action);
endpoint.pathname = "/ajax" + endpoint.pathname;

function signupError(response, result) {
  // An activation notice can arrive with HTTP 200. It isn't a signup receipt.
  if (/\b(activate|activation|unactivated|not (?:yet )?activated)\b/i.test(result?.message)) {
    return "The site owner needs to activate this form.";
  }
  if (!response.ok) return `The signup service returned an error (${response.status}).`;
  if (result?.success === true || result?.success === "true") return "";
  if (result?.success === false || result?.success === "false") {
    return "The signup service declined the request.";
  }
  return "The signup service returned an unexpected response.";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (button.disabled) return;

  updateDraft();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  button.disabled = true;
  email.readOnly = true;
  status.textContent = "Sending your request…";

  try {
    // Use standard URL-encoded form fields and include a readable request
    // even if the service treats the email field only as a reply address.
    const fields = new URLSearchParams(new FormData(form));
    fields.set("message", `Please subscribe ${email.value} to website updates.`);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: fields,
      signal: controller.signal,
    });
    const result = await response.json().catch((error) => {
      if (error instanceof SyntaxError) return null;
      throw error;
    });
    const error = signupError(response, result);
    if (error) {
      status.textContent = error;
      return;
    }

    form.reset();
    draft.href = defaultDraft;
    alternative.hidden = true;
    status.textContent = "Thanks! Your signup request was sent.";
  } catch {
    status.textContent = controller.signal.aborted
      ? "The signup service timed out."
      : "Your browser couldn’t read a response from FormSubmit.";
  } finally {
    clearTimeout(timeout);
    email.readOnly = false;
    button.disabled = false;
  }
});
