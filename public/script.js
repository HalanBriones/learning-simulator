async function initSimulation() {
  const content = document.getElementById("course-content").value.trim();
  if (!content)
    return alert("Please input your technical scenario manual text block!");

  const startBtn = document.getElementById("start-btn");
  startBtn.innerText = "METERING DISPATCH LOOP...";
  startBtn.disabled = true;

  try {
    const response = await fetch("/api/iniciar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseContent: content }),
    });

    const data = await response.json();

    document.getElementById("setup-screen").classList.add("hidden");
    document.getElementById("dashboard-screen").classList.remove("hidden");

    updateDashboard(data);
  } catch (error) {
    console.error("Initialization Breakdown:", error);
    alert("API Signal Lost. Verify server status.");
    startBtn.innerText = "Launch Simulation";
    startBtn.disabled = false;
  }
}

async function submitAction(actionText) {
  const buttons = document.querySelectorAll(".action-btn");
  buttons.forEach((btn) => (btn.disabled = true));

  try {
    const response = await fetch("/api/accion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userAction: actionText }),
    });

    const data = await response.json();
    updateDashboard(data);
  } catch (error) {
    console.error("Action Loop Failure:", error);
    alert("Diagnostic matrix sync dropped.");
    buttons.forEach((btn) => (btn.disabled = false));
  }
}

function updateDashboard(data) {
  document.getElementById("phase-title").innerText =
    `ZONE: ${data.current_phase}`;
  document.getElementById("narrative-text").innerText =
    data.narrative.situation;

  // Render action feedback if present
  const feedbackPanel = document.getElementById("feedback-panel");
  const feedbackText = document.getElementById("feedback-text");
  if (data.action_feedback) {
    feedbackText.innerText = data.action_feedback;
    if (feedbackPanel) feedbackPanel.style.display = "block";
  } else {
    if (feedbackPanel) feedbackPanel.style.display = "none";
  }

  let systemThreatStatus = "optimal";
  const gaugesContainer = document.getElementById("gauges-container");
  gaugesContainer.innerHTML = "";

  data.visual_elements.forEach((metric) => {
    if (metric.status === "critical") systemThreatStatus = "critical";

    const statusColor =
      metric.status === "critical"
        ? "var(--status-critical)"
        : metric.status === "warning"
          ? "var(--accent-amber)"
          : "var(--status-optimal)";

    const statusLabel =
      metric.status === "critical"
        ? "CRITICAL"
        : metric.status === "warning"
          ? "WARNING"
          : "OPTIMAL";

    const val = parseFloat(metric.value) ?? 0;
    const max = parseFloat(metric.max) || 100;
    // Bar fills as value/max — clamp to 0–100% visually, but show real value as text
    const pct = Math.max(0, Math.min((val / max) * 100, 100));
    // Display raw value — trim trailing zeros for clean readout
    const displayVal = Number.isInteger(val) ? val : parseFloat(val.toFixed(2));

    const gaugeHTML = `
      <div class="gauge-item" style="border-left-color: ${statusColor}">
        <div class="gauge-header">
          <span style="color: var(--text-muted)">⚙️ ${metric.label}</span>
          <div style="display:flex; align-items:center; gap:5px; line-height:1;">
            <span style="display:inline-flex; align-items:center; height:16px; font-size:0.6rem; font-weight:bold; color:${statusColor}; border:1px solid ${statusColor}; padding:0 4px; border-radius:2px; letter-spacing:1px;">${statusLabel}</span>
            <strong style="display:inline-flex; align-items:center; height:16px; color:${statusColor}; font-size:0.82rem;">${displayVal}<span style="font-size:0.65rem; opacity:0.6; margin-left:3px;">/ ${max}</span></strong>
          </div>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill ${metric.status}" style="width: ${pct}%"></div>
        </div>
      </div>
    `;
    gaugesContainer.insertAdjacentHTML("beforeend", gaugeHTML);
  });

  const beacon = document.getElementById("master-beacon");
  if (systemThreatStatus === "critical") {
    beacon.innerText = data.narrative.alert || "SYS FAULT DETECTED";
    beacon.style.borderColor = "var(--status-critical)";
    beacon.style.color = "var(--status-critical)";
    beacon.style.background = "rgba(239, 35, 60, 0.15)";
  } else {
    beacon.innerText = "ALL LINES CLEAR";
    beacon.style.borderColor = "var(--status-optimal)";
    beacon.style.color = "var(--status-optimal)";
    beacon.style.background = "rgba(56, 176, 0, 0.15)";
  }

  const actionsContainer = document.getElementById("actions-container");
  actionsContainer.innerHTML = "";

  if (data.simulation_ended) {
    actionsContainer.innerHTML = `<div style="grid-column: span 2; text-align:center; color: var(--accent-amber); font-weight:bold; font-size:1.2rem;">🛠️ RUN ANALYSIS COMPLETE. MAIN BREAKERS TRIPPED SECURELY.</div>`;
  } else {
    data.action_options.forEach((option) => {
      const btn = document.createElement("button");
      btn.className = "action-btn";
      btn.innerText = `[CMD] > ${option.text}`;
      btn.onclick = () => submitAction(option.text);
      actionsContainer.appendChild(btn);
    });
  }

  // Curated SVG library — keyed by equipment_category from the AI
  const EQUIPMENT_SVG = {
    switch: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="8" y="22" width="104" height="36" rx="5" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="16" y="30" width="7" height="6" rx="1" fill="#00b4d8"/><rect x="27" y="30" width="7" height="6" rx="1" fill="#00b4d8"/>
      <rect x="38" y="30" width="7" height="6" rx="1" fill="#ef233c"/><rect x="49" y="30" width="7" height="6" rx="1" fill="#ef233c"/>
      <rect x="60" y="30" width="7" height="6" rx="1" fill="#00b4d8"/><rect x="71" y="30" width="7" height="6" rx="1" fill="#00b4d8"/>
      <rect x="82" y="30" width="7" height="6" rx="1" fill="#00b4d8"/><rect x="93" y="30" width="7" height="6" rx="1" fill="#00b4d8"/>
      <circle cx="19" cy="42" r="2" fill="#38b000"/><circle cx="30" cy="42" r="2" fill="#38b000"/>
      <circle cx="41" cy="42" r="2" fill="#ef233c"/><circle cx="52" cy="42" r="2" fill="#ef233c"/>
      <circle cx="63" cy="42" r="2" fill="#38b000"/><circle cx="74" cy="42" r="2" fill="#38b000"/>
      <circle cx="85" cy="42" r="2" fill="#38b000"/><circle cx="96" cy="42" r="2" fill="#38b000"/>
      <line x1="19" y1="22" x2="19" y2="14" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="30" y1="22" x2="30" y2="14" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="41" y1="22" x2="41" y2="14" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="52" y1="22" x2="52" y2="14" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="63" y1="22" x2="63" y2="14" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="96" y1="22" x2="96" y2="14" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="100" y="26" width="8" height="8" rx="1" fill="#151a22" stroke="#ffb703" stroke-width="1.5"/>
      <circle cx="104" cy="30" r="1.5" fill="#ffb703"/>
    </svg>`,
    router: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="20" y="30" width="80" height="28" rx="6" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <line x1="40" y1="30" x2="34" y2="12" stroke="#00b4d8" stroke-width="2"/><circle cx="34" cy="10" r="3" fill="#00b4d8"/>
      <line x1="60" y1="30" x2="60" y2="10" stroke="#ef233c" stroke-width="2"/><circle cx="60" cy="8" r="3" fill="#ef233c"/>
      <line x1="80" y1="30" x2="86" y2="12" stroke="#00b4d8" stroke-width="2"/><circle cx="86" cy="10" r="3" fill="#00b4d8"/>
      <circle cx="35" cy="44" r="4" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="50" cy="44" r="4" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="65" cy="44" r="4" fill="#151a22" stroke="#ef233c" stroke-width="1.5"/>
      <circle cx="80" cy="44" r="4" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="95" cy="44" r="3" fill="#38b000"/>
      <circle cx="35" cy="44" r="2" fill="#38b000"/><circle cx="50" cy="44" r="2" fill="#38b000"/>
      <circle cx="65" cy="44" r="2" fill="#ef233c"/><circle cx="80" cy="44" r="2" fill="#38b000"/>
    </svg>`,
    motor: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="60" y="28" width="48" height="24" rx="3" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <circle cx="46" cy="40" r="26" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <circle cx="46" cy="40" r="16" fill="#151a22" stroke="#ef233c" stroke-width="1.5"/>
      <circle cx="46" cy="40" r="6" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="46" y1="24" x2="46" y2="30" stroke="#00b4d8" stroke-width="2"/>
      <line x1="46" y1="50" x2="46" y2="56" stroke="#00b4d8" stroke-width="2"/>
      <line x1="30" y1="40" x2="36" y2="40" stroke="#00b4d8" stroke-width="2"/>
      <line x1="56" y1="40" x2="62" y2="40" stroke="#00b4d8" stroke-width="2"/>
      <line x1="108" y1="34" x2="115" y2="34" stroke="#00b4d8" stroke-width="2"/>
      <line x1="108" y1="40" x2="115" y2="40" stroke="#ef233c" stroke-width="2"/>
      <line x1="108" y1="46" x2="115" y2="46" stroke="#00b4d8" stroke-width="2"/>
      <circle cx="72" cy="36" r="2" fill="#38b000"/><circle cx="84" cy="36" r="2" fill="#ef233c"/><circle cx="96" cy="36" r="2" fill="#ffb703"/>
    </svg>`,
    breaker: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="10" y="8" width="100" height="64" rx="4" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="18" y="16" width="20" height="48" rx="3" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="44" y="16" width="20" height="48" rx="3" fill="#151a22" stroke="#ef233c" stroke-width="1.5"/>
      <rect x="70" y="16" width="20" height="48" rx="3" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="22" y="26" width="12" height="18" rx="2" fill="#38b000"/>
      <rect x="48" y="26" width="12" height="18" rx="2" fill="#ef233c"/>
      <rect x="74" y="26" width="12" height="18" rx="2" fill="#38b000"/>
      <rect x="96" y="20" width="8" height="40" rx="2" fill="#151a22" stroke="#ffb703" stroke-width="1"/>
      <circle cx="100" cy="36" r="3" fill="#ffb703"/>
    </svg>`,
    server: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="10" y="8" width="100" height="14" rx="2" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="10" y="26" width="100" height="14" rx="2" fill="#0e1520" stroke="#ef233c" stroke-width="1.5"/>
      <rect x="10" y="44" width="100" height="14" rx="2" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="10" y="62" width="100" height="10" rx="2" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="20" cy="15" r="2.5" fill="#38b000"/><rect x="26" y="12" width="40" height="6" rx="1" fill="#151a22"/>
      <circle cx="20" cy="33" r="2.5" fill="#ef233c"/><rect x="26" y="30" width="40" height="6" rx="1" fill="#1a0a0a"/>
      <circle cx="20" cy="51" r="2.5" fill="#38b000"/><rect x="26" y="48" width="40" height="6" rx="1" fill="#151a22"/>
      <rect x="96" y="11" width="8" height="8" rx="1" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="96" y="29" width="8" height="8" rx="1" fill="#151a22" stroke="#ef233c" stroke-width="1"/>
      <rect x="96" y="47" width="8" height="8" rx="1" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
    </svg>`,
    amplifier: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="8" y="12" width="104" height="56" rx="5" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <circle cx="28" cy="40" r="14" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="28" cy="40" r="8" fill="#0e1520" stroke="#00b4d8" stroke-width="1"/>
      <circle cx="28" cy="40" r="3" fill="#00b4d8"/>
      <rect x="50" y="20" width="8" height="40" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="51" y="30" width="6" height="20" rx="1" fill="#ef233c"/>
      <rect x="63" y="20" width="8" height="40" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="64" y="35" width="6" height="15" rx="1" fill="#ffb703"/>
      <rect x="76" y="20" width="8" height="40" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="77" y="28" width="6" height="22" rx="1" fill="#38b000"/>
      <circle cx="98" cy="32" r="5" fill="#151a22" stroke="#ffb703" stroke-width="1.5"/>
      <circle cx="98" cy="50" r="5" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="14" cy="24" r="3" fill="#ef233c"/>
    </svg>`,
    hvac: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="8" y="8" width="60" height="64" rx="5" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <circle cx="38" cy="40" r="22" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="38" cy="40" r="8" fill="#0e1520"/>
      <line x1="38" y1="18" x2="38" y2="28" stroke="#ef233c" stroke-width="3" stroke-linecap="round"/>
      <line x1="54" y1="24" x2="47" y2="31" stroke="#ef233c" stroke-width="3" stroke-linecap="round"/>
      <line x1="60" y1="40" x2="50" y2="40" stroke="#ef233c" stroke-width="3" stroke-linecap="round"/>
      <line x1="54" y1="56" x2="47" y2="49" stroke="#00b4d8" stroke-width="3" stroke-linecap="round"/>
      <line x1="38" y1="62" x2="38" y2="52" stroke="#00b4d8" stroke-width="3" stroke-linecap="round"/>
      <line x1="22" y1="56" x2="29" y2="49" stroke="#00b4d8" stroke-width="3" stroke-linecap="round"/>
      <line x1="16" y1="40" x2="26" y2="40" stroke="#00b4d8" stroke-width="3" stroke-linecap="round"/>
      <line x1="22" y1="24" x2="29" y2="31" stroke="#00b4d8" stroke-width="3" stroke-linecap="round"/>
      <rect x="74" y="8" width="38" height="64" rx="5" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="80" y1="20" x2="106" y2="20" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="80" y1="30" x2="106" y2="30" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="80" y1="40" x2="106" y2="40" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="80" y1="50" x2="106" y2="50" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="80" y1="60" x2="106" y2="60" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="86" cy="67" r="3" fill="#ef233c"/>
    </svg>`,
    battery: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="8" y="18" width="90" height="44" rx="5" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="98" y="30" width="14" height="20" rx="3" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="14" y="26" width="16" height="28" rx="2" fill="#38b000"/>
      <rect x="34" y="26" width="16" height="28" rx="2" fill="#38b000"/>
      <rect x="54" y="26" width="16" height="28" rx="2" fill="#ffb703"/>
      <rect x="74" y="26" width="16" height="28" rx="2" fill="#ef233c"/>
      <line x1="22" y1="18" x2="22" y2="12" stroke="#00b4d8" stroke-width="2"/>
      <line x1="18" y1="12" x2="26" y2="12" stroke="#00b4d8" stroke-width="2"/>
      <line x1="42" y1="18" x2="42" y2="14" stroke="#00b4d8" stroke-width="2"/>
    </svg>`,
    transformer: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="30" y="14" width="60" height="52" rx="4" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <ellipse cx="48" cy="40" rx="10" ry="18" fill="none" stroke="#00b4d8" stroke-width="2"/>
      <ellipse cx="48" cy="40" rx="6" ry="14" fill="none" stroke="#00b4d8" stroke-width="1.5"/>
      <ellipse cx="72" cy="40" rx="10" ry="18" fill="none" stroke="#ef233c" stroke-width="2"/>
      <ellipse cx="72" cy="40" rx="6" ry="14" fill="none" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="10" y1="30" x2="30" y2="30" stroke="#00b4d8" stroke-width="2"/>
      <line x1="10" y1="50" x2="30" y2="50" stroke="#00b4d8" stroke-width="2"/>
      <line x1="90" y1="30" x2="110" y2="30" stroke="#ef233c" stroke-width="2"/>
      <line x1="90" y1="50" x2="110" y2="50" stroke="#ef233c" stroke-width="2"/>
      <circle cx="60" cy="40" r="3" fill="#ffb703"/>
    </svg>`,
    panel: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="14" y="6" width="92" height="68" rx="4" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="20" y="14" width="36" height="52" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="64" y="14" width="36" height="52" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="24" y="18" width="28" height="6" rx="1" fill="#38b000"/>
      <rect x="24" y="28" width="28" height="6" rx="1" fill="#38b000"/>
      <rect x="24" y="38" width="28" height="6" rx="1" fill="#ef233c"/>
      <rect x="24" y="48" width="28" height="6" rx="1" fill="#ffb703"/>
      <rect x="24" y="58" width="28" height="4" rx="1" fill="#38b000"/>
      <rect x="68" y="18" width="28" height="6" rx="1" fill="#38b000"/>
      <rect x="68" y="28" width="28" height="6" rx="1" fill="#ef233c"/>
      <rect x="68" y="38" width="28" height="6" rx="1" fill="#ef233c"/>
      <rect x="68" y="48" width="28" height="6" rx="1" fill="#38b000"/>
      <rect x="68" y="58" width="28" height="4" rx="1" fill="#38b000"/>
    </svg>`,
    generator: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="6" y="24" width="80" height="36" rx="5" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <circle cx="26" cy="42" r="12" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="26" cy="42" r="5" fill="#0e1520" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="26" y1="30" x2="26" y2="36" stroke="#00b4d8" stroke-width="2"/>
      <line x1="26" y1="48" x2="26" y2="54" stroke="#00b4d8" stroke-width="2"/>
      <line x1="14" y1="42" x2="20" y2="42" stroke="#00b4d8" stroke-width="2"/>
      <line x1="32" y1="42" x2="38" y2="42" stroke="#00b4d8" stroke-width="2"/>
      <rect x="46" y="30" width="34" height="24" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <polyline points="50,46 55,34 60,46 65,34 70,46 75,34 80,46" fill="none" stroke="#ef233c" stroke-width="2" stroke-linejoin="round"/>
      <rect x="88" y="28" width="26" height="14" rx="2" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="88" y="46" width="26" height="14" rx="2" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="94" y1="34" x2="108" y2="34" stroke="#38b000" stroke-width="1.5"/>
      <line x1="94" y1="52" x2="108" y2="52" stroke="#ef233c" stroke-width="1.5"/>
    </svg>`,
    pump: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <circle cx="52" cy="40" r="28" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <circle cx="52" cy="40" r="18" fill="#151a22" stroke="#ef233c" stroke-width="1.5"/>
      <circle cx="52" cy="40" r="6" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <path d="M52 22 Q66 30 66 40 Q66 50 52 58 Q38 50 38 40 Q38 30 52 22Z" fill="none" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="80" y="36" width="30" height="8" rx="3" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <polygon points="104,32 114,40 104,48" fill="#00b4d8"/>
      <rect x="8" y="36" width="16" height="8" rx="3" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="38" y="6" width="8" height="16" rx="3" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="38" y="58" width="8" height="16" rx="3" fill="#0e1520" stroke="#ef233c" stroke-width="1.5"/>
      <circle cx="52" cy="40" r="3" fill="#ef233c"/>
    </svg>`,
    inverter: `<svg viewBox="0 0 140 90" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <!-- Solar panels left side -->
      <rect x="2" y="8" width="24" height="16" rx="2" fill="#0a1018" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="10" y1="8" x2="10" y2="24" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="18" y1="8" x2="18" y2="24" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="2" y1="14" x2="26" y2="14" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="2" y1="19" x2="26" y2="19" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <rect x="2" y="28" width="24" height="16" rx="2" fill="#0a1018" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="10" y1="28" x2="10" y2="44" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="18" y1="28" x2="18" y2="44" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="2" y1="34" x2="26" y2="34" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="2" y1="38" x2="26" y2="38" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <!-- DC feeder lines to inverter -->
      <line x1="26" y1="15" x2="40" y2="30" stroke="#ffb703" stroke-width="2"/>
      <line x1="26" y1="36" x2="40" y2="38" stroke="#ffb703" stroke-width="2"/>
      <!-- Ground fault flash on feeder -->
      <circle cx="34" cy="24" r="5" fill="#ef233c" opacity="0.95"/>
      <line x1="31" y1="21" x2="37" y2="27" stroke="#fff" stroke-width="1.5"/>
      <line x1="37" y1="21" x2="31" y2="27" stroke="#fff" stroke-width="1.5"/>
      <!-- Inverter chassis -->
      <rect x="40" y="12" width="62" height="60" rx="4" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <!-- Fault display screen -->
      <rect x="46" y="18" width="38" height="28" rx="2" fill="#0d0508" stroke="#ef233c" stroke-width="1.5"/>
      <rect x="49" y="21" width="32" height="6" rx="1" fill="#ef233c" opacity="0.9"/>
      <polyline points="48,38 52,32 55,43 58,32 62,43 65,38 82,38" fill="none" stroke="#ef233c" stroke-width="1.5" stroke-linejoin="round"/>
      <!-- Ground fault relay box -->
      <rect x="46" y="50" width="38" height="16" rx="2" fill="#1a0505" stroke="#ef233c" stroke-width="1.2"/>
      <rect x="50" y="53" width="10" height="2" rx="0.5" fill="#ef233c"/>
      <rect x="50" y="57" width="8" height="2" rx="0.5" fill="#ef233c"/>
      <rect x="50" y="61" width="10" height="2" rx="0.5" fill="#ef233c"/>
      <polygon points="66,51 62,59 65,59 61,64 70,56 67,56" fill="#ef233c"/>
      <!-- Status LEDs -->
      <circle cx="90" cy="25" r="4" fill="#ef233c"/>
      <circle cx="90" cy="37" r="4" fill="#300505" stroke="#ef233c" stroke-width="1"/>
      <circle cx="90" cy="49" r="4" fill="#051a05" stroke="#38b000" stroke-width="1"/>
      <!-- AC output lines -->
      <line x1="102" y1="28" x2="116" y2="22" stroke="#38b000" stroke-width="1.5"/>
      <line x1="102" y1="36" x2="116" y2="36" stroke="#ef233c" stroke-width="1.5" stroke-dasharray="4,2"/>
      <line x1="102" y1="44" x2="116" y2="50" stroke="#38b000" stroke-width="1.5"/>
      <rect x="116" y="20" width="12" height="34" rx="2" fill="#0e1520" stroke="#00b4d8" stroke-width="1"/>
      <line x1="119" y1="25" x2="125" y2="25" stroke="#38b000" stroke-width="1.5"/>
      <line x1="119" y1="36" x2="125" y2="36" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="119" y1="47" x2="125" y2="47" stroke="#38b000" stroke-width="1.5"/>
      <!-- Earth ground symbol with fault -->
      <line x1="62" y1="72" x2="62" y2="82" stroke="#ef233c" stroke-width="2"/>
      <line x1="54" y1="82" x2="70" y2="82" stroke="#ef233c" stroke-width="2"/>
      <line x1="57" y1="86" x2="67" y2="86" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="60" y1="89" x2="64" y2="89" stroke="#ef233c" stroke-width="1"/>
      <polygon points="55,73 69,73 62,64" fill="#ef233c" opacity="0.85"/>
      <line x1="62" y1="67" x2="62" y2="70" stroke="#fff" stroke-width="1.5"/>
      <circle cx="62" cy="72" r="0.8" fill="#fff"/>
    </svg>`,
    solar: `<svg viewBox="0 0 140 90" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="2" y="8" width="24" height="16" rx="2" fill="#0a1018" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="10" y1="8" x2="10" y2="24" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="18" y1="8" x2="18" y2="24" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="2" y1="14" x2="26" y2="14" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="2" y1="19" x2="26" y2="19" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <rect x="2" y="28" width="24" height="16" rx="2" fill="#0a1018" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="10" y1="28" x2="10" y2="44" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="18" y1="28" x2="18" y2="44" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="2" y1="34" x2="26" y2="34" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="2" y1="38" x2="26" y2="38" stroke="#00b4d8" stroke-width="0.7" opacity="0.6"/>
      <line x1="26" y1="15" x2="40" y2="30" stroke="#ffb703" stroke-width="2"/>
      <line x1="26" y1="36" x2="40" y2="38" stroke="#ffb703" stroke-width="2"/>
      <circle cx="34" cy="24" r="5" fill="#ef233c" opacity="0.95"/>
      <line x1="31" y1="21" x2="37" y2="27" stroke="#fff" stroke-width="1.5"/>
      <line x1="37" y1="21" x2="31" y2="27" stroke="#fff" stroke-width="1.5"/>
      <rect x="40" y="12" width="62" height="60" rx="4" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="46" y="18" width="38" height="28" rx="2" fill="#0d0508" stroke="#ef233c" stroke-width="1.5"/>
      <rect x="49" y="21" width="32" height="6" rx="1" fill="#ef233c" opacity="0.9"/>
      <polyline points="48,38 52,32 55,43 58,32 62,43 65,38 82,38" fill="none" stroke="#ef233c" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="46" y="50" width="38" height="16" rx="2" fill="#1a0505" stroke="#ef233c" stroke-width="1.2"/>
      <rect x="50" y="53" width="10" height="2" rx="0.5" fill="#ef233c"/>
      <rect x="50" y="57" width="8" height="2" rx="0.5" fill="#ef233c"/>
      <rect x="50" y="61" width="10" height="2" rx="0.5" fill="#ef233c"/>
      <polygon points="66,51 62,59 65,59 61,64 70,56 67,56" fill="#ef233c"/>
      <circle cx="90" cy="25" r="4" fill="#ef233c"/>
      <circle cx="90" cy="37" r="4" fill="#300505" stroke="#ef233c" stroke-width="1"/>
      <circle cx="90" cy="49" r="4" fill="#051a05" stroke="#38b000" stroke-width="1"/>
      <line x1="102" y1="28" x2="116" y2="22" stroke="#38b000" stroke-width="1.5"/>
      <line x1="102" y1="36" x2="116" y2="36" stroke="#ef233c" stroke-width="1.5" stroke-dasharray="4,2"/>
      <line x1="102" y1="44" x2="116" y2="50" stroke="#38b000" stroke-width="1.5"/>
      <rect x="116" y="20" width="12" height="34" rx="2" fill="#0e1520" stroke="#00b4d8" stroke-width="1"/>
      <line x1="119" y1="25" x2="125" y2="25" stroke="#38b000" stroke-width="1.5"/>
      <line x1="119" y1="36" x2="125" y2="36" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="119" y1="47" x2="125" y2="47" stroke="#38b000" stroke-width="1.5"/>
      <line x1="62" y1="72" x2="62" y2="82" stroke="#ef233c" stroke-width="2"/>
      <line x1="54" y1="82" x2="70" y2="82" stroke="#ef233c" stroke-width="2"/>
      <line x1="57" y1="86" x2="67" y2="86" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="60" y1="89" x2="64" y2="89" stroke="#ef233c" stroke-width="1"/>
      <polygon points="55,73 69,73 62,64" fill="#ef233c" opacity="0.85"/>
      <line x1="62" y1="67" x2="62" y2="70" stroke="#fff" stroke-width="1.5"/>
      <circle cx="62" cy="72" r="0.8" fill="#fff"/>
    </svg>`,
    cable: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="6" y="32" width="20" height="16" rx="3" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="94" y="32" width="20" height="16" rx="3" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <path d="M26 36 Q60 10 94 36" fill="none" stroke="#00b4d8" stroke-width="3" stroke-linecap="round"/>
      <path d="M26 44 Q60 68 94 44" fill="none" stroke="#ef233c" stroke-width="3" stroke-linecap="round"/>
      <circle cx="60" cy="30" r="5" fill="#ef233c" opacity="0.8"/>
      <rect x="10" y="36" width="5" height="8" rx="1" fill="#00b4d8"/>
      <rect x="105" y="36" width="5" height="8" rx="1" fill="#00b4d8"/>
      <circle cx="16" cy="40" r="2" fill="#38b000"/>
      <circle cx="104" cy="40" r="2" fill="#ef233c"/>
    </svg>`,
    plc: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="8" y="10" width="40" height="60" rx="3" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="12" y="14" width="32" height="20" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="16" y="18" width="24" height="12" rx="1" fill="#090d14" stroke="#00b4d8" stroke-width="0.8"/>
      <circle cx="20" cy="23" r="2" fill="#38b000"/><circle cx="26" cy="23" r="2" fill="#ef233c"/><circle cx="32" cy="23" r="2" fill="#ffb703"/>
      <rect x="12" y="38" width="14" height="26" rx="1" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="14" y="41" width="10" height="2" rx="0.5" fill="#38b000"/>
      <rect x="14" y="45" width="10" height="2" rx="0.5" fill="#38b000"/>
      <rect x="14" y="49" width="10" height="2" rx="0.5" fill="#ef233c"/>
      <rect x="14" y="53" width="10" height="2" rx="0.5" fill="#ef233c"/>
      <rect x="14" y="57" width="10" height="2" rx="0.5" fill="#38b000"/>
      <rect x="30" y="38" width="14" height="26" rx="1" fill="#151a22" stroke="#ef233c" stroke-width="1"/>
      <rect x="32" y="41" width="10" height="2" rx="0.5" fill="#ef233c"/>
      <rect x="32" y="45" width="10" height="2" rx="0.5" fill="#ef233c"/>
      <rect x="32" y="49" width="10" height="2" rx="0.5" fill="#ef233c"/>
      <rect x="32" y="53" width="10" height="2" rx="0.5" fill="#ffb703"/>
      <rect x="32" y="57" width="10" height="2" rx="0.5" fill="#38b000"/>
      <rect x="52" y="10" width="60" height="60" rx="3" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="52" y1="25" x2="112" y2="25" stroke="#00b4d8" stroke-width="0.8" opacity="0.4"/>
      <line x1="52" y1="40" x2="112" y2="40" stroke="#00b4d8" stroke-width="0.8" opacity="0.4"/>
      <line x1="52" y1="55" x2="112" y2="55" stroke="#00b4d8" stroke-width="0.8" opacity="0.4"/>
      <rect x="58" y="16" width="46" height="6" rx="1" fill="#151a22" stroke="#00b4d8" stroke-width="0.8"/>
      <rect x="58" y="31" width="46" height="6" rx="1" fill="#151a22" stroke="#ef233c" stroke-width="0.8"/>
      <rect x="58" y="46" width="46" height="6" rx="1" fill="#151a22" stroke="#00b4d8" stroke-width="0.8"/>
      <circle cx="107" cy="19" r="2" fill="#38b000"/><circle cx="107" cy="34" r="2" fill="#ef233c"/><circle cx="107" cy="49" r="2" fill="#38b000"/>
    </svg>`,
    vfd: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="8" y="6" width="104" height="68" rx="4" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="16" y="12" width="52" height="30" rx="2" fill="#090d14" stroke="#00b4d8" stroke-width="1"/>
      <polyline points="20,34 24,20 28,38 33,20 37,38 42,20 46,38 50,22 54,34 64,34" fill="none" stroke="#ef233c" stroke-width="2" stroke-linejoin="round"/>
      <line x1="16" y1="27" x2="68" y2="27" stroke="#00b4d8" stroke-width="0.5" opacity="0.3"/>
      <rect x="20" y="14" width="44" height="5" rx="1" fill="#151a22"/>
      <rect x="22" y="15" width="30" height="3" rx="0.5" fill="#ef233c" opacity="0.7"/>
      <rect x="74" y="12" width="30" height="30" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <circle cx="84" cy="22" r="6" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/><circle cx="84" cy="22" r="2" fill="#00b4d8"/>
      <circle cx="100" cy="22" r="6" fill="#0e1520" stroke="#ffb703" stroke-width="1.5"/><circle cx="100" cy="22" r="2" fill="#ffb703"/>
      <rect x="78" y="32" width="22" height="6" rx="1" fill="#0e1520" stroke="#ef233c" stroke-width="1"/>
      <rect x="16" y="48" width="88" height="18" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <line x1="32" y1="48" x2="32" y2="66" stroke="#00b4d8" stroke-width="0.8" opacity="0.4"/>
      <line x1="48" y1="48" x2="48" y2="66" stroke="#00b4d8" stroke-width="0.8" opacity="0.4"/>
      <line x1="64" y1="48" x2="64" y2="66" stroke="#00b4d8" stroke-width="0.8" opacity="0.4"/>
      <line x1="80" y1="48" x2="80" y2="66" stroke="#00b4d8" stroke-width="0.8" opacity="0.4"/>
      <circle cx="24" cy="57" r="3" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="40" cy="57" r="3" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="56" cy="57" r="3" fill="#0e1520" stroke="#ef233c" stroke-width="1.5"/>
      <circle cx="72" cy="57" r="3" fill="#0e1520" stroke="#ef233c" stroke-width="1.5"/>
      <circle cx="88" cy="57" r="3" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="100" cy="57" r="3" fill="#ef233c"/>
    </svg>`,
    sensor: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="50" y="6" width="20" height="44" rx="4" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <polygon points="50,50 70,50 60,64" fill="#0e1520" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="60" cy="62" r="3" fill="#ef233c"/>
      <circle cx="60" cy="20" r="8" fill="#151a22" stroke="#ef233c" stroke-width="1.5"/>
      <circle cx="60" cy="20" r="4" fill="#0e1520" stroke="#00b4d8" stroke-width="1"/>
      <circle cx="60" cy="20" r="1.5" fill="#ef233c"/>
      <line x1="50" y1="35" x2="14" y2="35" stroke="#00b4d8" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="6" y="22" width="26" height="26" rx="3" fill="#151a22" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="10" y="26" width="18" height="14" rx="1" fill="#090d14" stroke="#00b4d8" stroke-width="0.8"/>
      <circle cx="15" cy="33" r="2" fill="#38b000"/><circle cx="22" cy="33" r="2" fill="#ef233c"/>
      <rect x="80" y="16" width="34" height="22" rx="2" fill="#090d14" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="84" y="30" width="4" height="6" rx="0.5" fill="#38b000"/>
      <rect x="90" y="25" width="4" height="11" rx="0.5" fill="#38b000"/>
      <rect x="96" y="21" width="4" height="15" rx="0.5" fill="#ffb703"/>
      <rect x="102" y="18" width="4" height="18" rx="0.5" fill="#ef233c"/>
      <path d="M70 30 Q76 30 80 28" fill="none" stroke="#00b4d8" stroke-width="1.5" stroke-linecap="round"/>
    </svg>`,
    relay: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="20" y="16" width="80" height="48" rx="4" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="26" y="24" width="30" height="32" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <line x1="30" y1="30" x2="52" y2="30" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="30" y1="35" x2="52" y2="35" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="30" y1="40" x2="52" y2="40" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="30" y1="45" x2="52" y2="45" stroke="#ef233c" stroke-width="1.5"/>
      <line x1="30" y1="50" x2="52" y2="50" stroke="#00b4d8" stroke-width="1.5"/>
      <rect x="56" y="26" width="4" height="36" rx="1" fill="#00b4d8"/>
      <rect x="64" y="24" width="30" height="32" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <line x1="68" y1="34" x2="78" y2="34" stroke="#38b000" stroke-width="2"/>
      <line x1="78" y1="34" x2="86" y2="30" stroke="#ef233c" stroke-width="2"/>
      <circle cx="87" cy="29" r="2" fill="#ef233c"/>
      <line x1="68" y1="46" x2="78" y2="46" stroke="#38b000" stroke-width="2"/>
      <line x1="80" y1="46" x2="90" y2="46" stroke="#38b000" stroke-width="2"/>
      <rect x="8" y="28" width="12" height="6" rx="1" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="8" y="42" width="12" height="6" rx="1" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="100" y="28" width="12" height="6" rx="1" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="100" y="42" width="12" height="6" rx="1" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <line x1="20" y1="31" x2="8" y2="31" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="20" y1="45" x2="8" y2="45" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="94" y1="31" x2="100" y2="31" stroke="#00b4d8" stroke-width="1.5"/>
      <line x1="94" y1="45" x2="100" y2="45" stroke="#00b4d8" stroke-width="1.5"/>
      <circle cx="56" cy="26" r="3" fill="#ef233c"/>
    </svg>`,
    default: `<svg viewBox="0 0 120 80" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      <rect x="16" y="16" width="88" height="48" rx="6" fill="#0e1520" stroke="#00b4d8" stroke-width="2"/>
      <rect x="24" y="24" width="30" height="32" rx="3" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="62" y="24" width="34" height="14" rx="2" fill="#151a22" stroke="#00b4d8" stroke-width="1"/>
      <rect x="62" y="42" width="34" height="14" rx="2" fill="#151a22" stroke="#ef233c" stroke-width="1"/>
      <circle cx="34" cy="36" r="8" fill="#0e1520" stroke="#ef233c" stroke-width="1.5"/>
      <circle cx="34" cy="36" r="3" fill="#ef233c"/>
      <line x1="62" y1="36" x2="96" y2="36" stroke="#ffb703" stroke-width="1.5"/>
      <circle cx="96" cy="49" r="3" fill="#ef233c"/>
      <circle cx="24" cy="58" r="3" fill="#38b000"/>
      <circle cx="34" cy="58" r="3" fill="#ffb703"/>
    </svg>`
  };

  const illustrationBox = document.getElementById("illustration-container");
  if (illustrationBox) {
    const raw = (data.equipment_category || "").toLowerCase().trim();
    // Alias map — handles multi-word returns and common AI variations
    const ALIASES = {
      "network": "switch", "networking": "switch", "ethernet": "switch", "lan": "switch",
      "hub": "switch", "network switch": "switch", "managed switch": "switch",
      "wifi": "router", "wireless": "router", "gateway": "router", "firewall": "router",
      "network router": "router", "access point": "router",
      "circuit breaker": "breaker", "circuit": "breaker", "electrical": "breaker",
      "fuse": "breaker", "mccb": "breaker", "mcb": "breaker",
      "distribution board": "panel", "distribution": "panel", "switchboard": "panel",
      "electrical panel": "panel", "load center": "panel",
      "electric motor": "motor", "ac motor": "motor", "dc motor": "motor",
      "induction motor": "motor", "servo": "motor",
      "water pump": "pump", "centrifugal pump": "pump", "centrifugal": "pump",
      "hydraulic": "pump", "sump pump": "pump",
      "solar inverter": "solar", "solar panel": "solar", "pv": "solar",
      "photovoltaic": "solar", "grid-tied": "solar", "string inverter": "solar",
      "dc-ac inverter": "inverter", "power inverter": "inverter", "ups inverter": "inverter",
      "ups": "battery", "uninterruptible": "battery", "battery bank": "battery",
      "lead acid": "battery", "lithium": "battery",
      "air conditioning": "hvac", "air handler": "hvac", "ac unit": "hvac",
      "cooling": "hvac", "refrigeration": "hvac", "chiller": "hvac", "compressor": "hvac",
      "rack server": "server", "datacenter": "server", "data center": "server",
      "web server": "server", "rack unit": "server",
      "fiber": "cable", "coax": "cable", "wiring": "cable", "fiber optic": "cable",
      "patch cable": "cable", "ethernet cable": "cable",
      "plc controller": "plc", "programmable logic": "plc", "programmable": "plc",
      "variable frequency drive": "vfd", "variable frequency": "vfd", "frequency drive": "vfd",
      "speed drive": "vfd", "drive": "vfd",
      "temperature sensor": "sensor", "pressure sensor": "sensor", "probe": "sensor",
      "transducer": "sensor", "level sensor": "sensor", "flow sensor": "sensor",
      "protection relay": "relay", "contactor": "relay", "control relay": "relay",
      "power transformer": "transformer", "isolation transformer": "transformer",
      "step-up": "transformer", "step-down": "transformer",
      "standby generator": "generator", "diesel generator": "generator",
      "genset": "generator", "alternator": "generator",
      "audio amplifier": "amplifier", "power amplifier": "amplifier",
      "pa system": "amplifier", "mixing": "amplifier",
    };
    // 1. Exact match, 2. Alias match, 3. Substring match against known keys, 4. Default
    const knownKeys = Object.keys(EQUIPMENT_SVG);
    const resolved = EQUIPMENT_SVG[raw]
      ? raw
      : ALIASES[raw]
      ?? knownKeys.find(k => raw.includes(k))
      ?? "default";
    illustrationBox.innerHTML = EQUIPMENT_SVG[resolved] || EQUIPMENT_SVG.default;
  }

  const faultOverlay = document.getElementById("fault-label-overlay");
  if (faultOverlay && data.fault_label) {
    faultOverlay.innerText = data.fault_label;
    faultOverlay.style.display = "block";
  } else if (faultOverlay) {
    faultOverlay.style.display = "none";
  }

  // Renders the floating status badge parameters safely
  const badge = document.getElementById("equipment-badge");
  if (badge) {
    badge.innerText = data.equipment_status || "UNKNOWN";
    if (data.equipment_status_type === "critical") {
      badge.style.background = "#ff4d4d";
      badge.style.color = "#ffffff";
    } else {
      badge.style.background = "#2ecc71";
      badge.style.color = "#ffffff";
    }
  }

  // Renders the equipment technical specifications right below the illustration box
  const specsContainer = document.getElementById("equipment-specs");
  if (specsContainer) {
    specsContainer.innerHTML = `
      <div style="margin-bottom: 6px;"><strong>Component Model:</strong> ${data.equipment_name || "Generic"}</div>
      <div><strong>Active Terminal State:</strong> ${data.equipment_reading || "No readings available"}</div>
    `;
  }
}