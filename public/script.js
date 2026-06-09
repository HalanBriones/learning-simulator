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
    alert("DMX/Telemetry update dropped.");
    buttons.forEach((btn) => (btn.disabled = false));
  }
}

function updateDashboard(data) {
  document.getElementById("phase-title").innerText =
    `ZONE: ${data.current_phase}`;
  document.getElementById("narrative-text").innerText =
    data.narrative.situation;

  let systemThreatStatus = "optimal";
  const gaugesContainer = document.getElementById("gauges-container");
  gaugesContainer.innerHTML = "";

  data.visual_elements.forEach((metric) => {
    if (metric.status === "critical") systemThreatStatus = "critical";

    const gaugeHTML = `
      <div class="gauge-item" style="border-left-color: ${metric.status === "critical" ? "var(--status-critical)" : "var(--accent-blue)"}">
        <div class="gauge-header">
          <span>⚙️ ${metric.label}</span>
          <strong style="color: ${metric.status === "critical" ? "var(--status-critical)" : "#fff"}">${metric.value}</strong>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill ${metric.status}" style="width: ${Math.min(metric.value, 100)}%"></div>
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

  const diagramContainer = document.getElementById("mermaid-diagram");
  diagramContainer.removeAttribute("data-processed");

  let rawDiagram = data.flow_diagram;
  rawDiagram = rawDiagram
    .replace(/```mermaid/g, "")
    .replace(/```/g, "")
    .trim();

  if (!rawDiagram.startsWith("graph") && !rawDiagram.startsWith("flowchart")) {
    rawDiagram = "flowchart LR\n" + rawDiagram;
  }

  diagramContainer.textContent = rawDiagram;

  try {
    mermaid.run({ nodes: [diagramContainer] });
  } catch (parseError) {
    console.warn("Mermaid structural parse hold:", parseError);
    diagramContainer.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem; text-align:center; padding:2rem; margin:0;">Re-calibrating live production line topology...</p>`;
  }
}
