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

  // INFINITE COURSE STREAMER: Dynamic technical hardware matching logic
  const photoElement = document.getElementById("equipment-photo");
  if (photoElement && data.equipment_name) {
    const lookUpKeyword = encodeURIComponent(data.equipment_name.trim());
    
    // Assembles strict technical keyword filters over Unsplash to return professional hardware
    photoElement.src = `https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=600&q=80&sig=${Math.floor(Math.random() * 1000)}&q=${lookUpKeyword},tech,hardware`;
    
    // High-quality technical backup fallback image if search fails
    photoElement.onerror = () => {
      photoElement.src = "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=600&q=80";
    };

    // UI Feedback Filter: Enhances contrast and colors under critical fault states
    if (data.equipment_status_type === "critical") {
      photoElement.style.filter = "brightness(0.7) contrast(1.2) sepia(0.1) saturate(1.5)";
    } else {
      photoElement.style.filter = "brightness(0.8) contrast(1.1)";
    }
  }

  // Renders the fault overlay label alert text if present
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