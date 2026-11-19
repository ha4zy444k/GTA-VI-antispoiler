const toggle = document.getElementById("toggle");
const status = document.getElementById("status");
const description = document.getElementById("description");

function render(enabled) {
  status.textContent = enabled ? "Защита активна" : "Защита отключена";
  description.textContent = enabled
    ? "GTA VI и Rockstar материалы размываются."
    : "Контент больше не проверяется.";
  toggle.textContent = enabled ? "Отключить защиту" : "Включить защиту";
  toggle.classList.toggle("off", !enabled);
}

chrome.storage.local.get("gtaShieldEnabled", result => {
  render(result.gtaShieldEnabled !== false);
});

toggle.addEventListener("click", async () => {
  const result = await chrome.storage.local.get("gtaShieldEnabled");
  const next = result.gtaShieldEnabled === false;
  await chrome.storage.local.set({ gtaShieldEnabled: next });
  render(next);
});