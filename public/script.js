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
    feedbackPanel.style.display = "block";
  } else {
    feedbackPanel.style.display = "none";
  }

  let systemThreatStatus = "optimal";
  const gaugesContainer = document.getElementById("gauges-container");
  gaugesContainer.innerHTML = "";

  data.visual_elements.forEach((metric) => {
    if (metric.status === "critical") systemThreatStatus = "critical";

    const statusColor = metric.status === "critical"
      ? "var(--status-critical)"
      : metric.status === "warning"
        ? "var(--accent-amber)"
        : "var(--status-optimal)";

    const statusLabel = metric.status === "critical"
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

  // INTEGRATED: Parses raw table text into clean, perfectly aligned browser table rows
  const diagramContainer = document.getElementById("mermaid-diagram");
  let cleanMatrix = data.flow_diagram
    .replace(/```mermaid/g, "")
    .replace(/```/g, "")
    .trim();

  // Split raw incoming text into a row list, discarding line dividers
  const lines = cleanMatrix.split('\n').filter(line => line.trim() !== '' && !line.includes(':---'));

  let tableHTML = `<table style="width:100%; border-collapse: collapse; font-family:inherit; font-size:0.9rem; text-align:left; color:#e2e8f0;">`;

  lines.forEach((line, index) => {
    // Isolate cells by dividing strings at the pipe (|) markers
    const columns = line.split('|').map(col => col.trim()).filter(col => col !== '');

    if (columns.length > 0) {
      // Bold headers uniquely, then trace subtle panel board grid-lines underneath entries
      tableHTML += `<tr style="${index === 0 ? 'border-bottom:2px solid var(--accent-blue); color:var(--accent-amber); font-weight:bold;' : 'border-bottom:1px solid #1e2633;'}">`;
      columns.forEach(cell => {
        tableHTML += `<td style="padding:10px 8px;">${cell}</td>`;
      });
      tableHTML += `</tr>`;
    }
  });

  tableHTML += `</table>`;
  diagramContainer.innerHTML = tableHTML;
}
