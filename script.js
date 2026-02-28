// ===============================
// Storehouse316 - Website Form JS
// ===============================

// IMPORTANT: Post to OUR site (Cloudflare Worker), not directly to Google.
const API_URL = "https://storehouse-leads.hilljamel.workers.dev";

// Quote Simulator (simple + adjustable)
const RATE_TABLE = {
  "Painting": { low: 1.75, high: 3.75 },
  "Cleaning": { low: 0.20, high: 0.45 },
  "Power Washing": { low: 0.25, high: 0.60 },
  "Textured Ceilings": { low: 2.00, high: 4.50 },
};

const LOCATION_MULTIPLIER = {
  "Pooler": 1.00,
  "Savannah": 1.10,
  "Hinesville": 1.00,
  "Statesboro": 1.00,
  "Beaufort": 1.10,
  "Bluffton": 1.10,
};

function money(n){
  return n.toLocaleString(undefined, { style:"currency", currency:"USD" });
}

function el(id){ return document.getElementById(id); }

function setStatus(type, msg){
  const s = el("formStatus");
  if(!s) return;
  s.classList.remove("ok","err","wait");
  if(type) s.classList.add(type);
  s.textContent = msg || "";
}

function updateEstimatePreview(){
  const service = (el("service")?.value || "").trim();
  const location = (el("location")?.value || "").trim();
  const sqftRaw = (el("sqft")?.value || "").toString().trim();
  const budget = (el("budget")?.value || "").trim();

  const preview = el("estimatePreview");
  if(!preview) return;

  const sqft = Number(sqftRaw);
  if(!service || !RATE_TABLE[service] || !sqft || sqft <= 0){
    preview.innerHTML = `<strong>Instant estimate preview</strong><br><span class="muted">Choose a service + enter square feet.</span>`;
    return;
  }

  const mult = LOCATION_MULTIPLIER[location] || 1.0;

  let budgetMult = 1.0;
  if (budget === "Value") budgetMult = 0.95;
  if (budget === "Premium") budgetMult = 1.12;

  const low = RATE_TABLE[service].low * sqft * mult * budgetMult;
  const high = RATE_TABLE[service].high * sqft * mult * budgetMult;

  preview.innerHTML =
    `<strong>Instant estimate preview</strong><br>` +
    `<span><strong>${service}</strong>: <strong>${money(low)}</strong> – <strong>${money(high)}</strong> <span class="muted">(based on ${sqft} sq ft)</span></span><br>` +
    `<span class="muted">Final pricing depends on prep, surfaces, access, repairs, and finish details.</span>`;
}

async function handleSubmit(e){
  e.preventDefault();

  const btn = el("submitBtn");
  if(btn) btn.disabled = true;

  setStatus("wait", "Sending…");

  const payload = {
    timestamp: new Date().toISOString(),
    name: (el("name")?.value || "").trim(),
    email: (el("email")?.value || "").trim(),
    phone: (el("phone")?.value || "").trim(),
    service: (el("service")?.value || "").trim(),
    location: (el("location")?.value || "").trim(),
    sqft: (el("sqft")?.value || "").toString().trim(),
    deadline: (el("deadline")?.value || "").trim(),
    budget: (el("budget")?.value || "").trim(),
    message: (el("message")?.value || "").trim(),
    consent: Boolean(el("consent")?.checked),
    source: "Website",
    status: "New",
    priority: "Normal",
    assignedTo: "Unassigned",
  };

  if(!payload.name || !payload.email || !payload.message || !payload.service || !payload.location || !payload.sqft){
    setStatus("err", "Missing required fields. Please complete the form.");
    if(btn) btn.disabled = false;
    return;
  }

  try{
    const resp = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type":"application/json" },
      body: JSON.stringify(payload),
    });

    const data = await resp.json().catch(() => ({ ok:false }));

    if(!resp.ok || !data.ok){
      console.error("Submission failed:", data);
      setStatus("err", data?.error ? `Error: ${data.error}` : "Network error. Please try again.");
      if(btn) btn.disabled = false;
      return;
    }

    setStatus("ok", "Message sent successfully!");
    e.target.reset();
    updateEstimatePreview();

  } catch(err){
    console.error(err);
    setStatus("err", "Network error. Please try again.");
  } finally {
    if(btn) btn.disabled = false;
  }
}

function wireUp(){
  const menuBtn = el("menuBtn");
  const mobileNav = el("mobileNav");
  if(menuBtn && mobileNav){
    menuBtn.addEventListener("click", () => mobileNav.classList.toggle("show"));
    mobileNav.querySelectorAll("a").forEach(a => a.addEventListener("click", () => mobileNav.classList.remove("show")));
  }

  const y = el("year");
  if(y) y.textContent = new Date().getFullYear();

  const form = document.querySelector("form#quoteForm");
  if(form) form.addEventListener("submit", handleSubmit);

  ["service","location","sqft","budget"].forEach((id)=>{
    const x = el(id);
    if(x){
      x.addEventListener("input", updateEstimatePreview);
      x.addEventListener("change", updateEstimatePreview);
    }
  });

  updateEstimatePreview();
}

document.addEventListener("DOMContentLoaded", wireUp);