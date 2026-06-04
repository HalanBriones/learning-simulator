async function initSimulation() {
  const content = document.getElementById('course-content').value.trim();
  if (!content) return alert("Please enter some training content first!");

  const startBtn = document.getElementById('start-btn');
  startBtn.innerText = "Processing Environment...";
  startBtn.disabled = true;

  try {
    const response = await fetch('/api/iniciar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ courseContent: content }) // Sent in English key
    });

    const data = await response.json();

    document.getElementById('setup-screen').classList.add('hidden');
    document.getElementById('dashboard-screen').classList.remove('hidden');

    updateDashboard(data);
  } catch (error) {
    console.error("Init Error:", error);
    alert("Failed to initialize engine.");
    startBtn.innerText = "Launch Simulation";
    startBtn.disabled = false;
  }
}

async function submitAction(actionText) {
  const buttons = document.querySelectorAll('.action-btn');
  buttons.forEach(btn => btn.disabled = true);

  try {
    const response = await fetch('/api/accion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userAction: actionText }) // Sent in English key
    });

    const data = await response.json();
    updateDashboard(data);
  } catch (error) {
    console.error("Action Error:", error);
    alert("Connection error executing action.");
    buttons.forEach(btn => btn.disabled = false);
  }
}

async function updateDashboard(data) {
  // Update texts using English JSON keys
  document.getElementById("phase-title").innerText = data.current_phase;
  document.getElementById("narrative-text").innerText = data.narrative.situation;

  // Render Visual Telemetry Metrics (Gauges)
  const gaugesContainer = document.getElementById("gauges-container");
  gaugesContainer.innerHTML = ""; 

  data.visual_elements.forEach((metric) => {
    const gaugeHTML = `
      <div class="gauge-item">
        <div class="gauge-header">
          <span>${metric.label}</span>
          <strong>${metric.value}${metric.type === "gauge" ? "%" : ""}</strong>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill ${metric.status}" style="width: ${Math.min(metric.value, 100)}%"></div>
        </div>
      </div>
    `;
    gaugesContainer.insertAdjacentHTML("beforeend", gaugeHTML);
  });

  // Render Interactive Command Buttons
  const actionsContainer = document.getElementById("actions-container");
  actionsContainer.innerHTML = ""; 

  if (data.simulation_ended) {
    actionsContainer.innerHTML = `<div style="grid-column: span 2; text-align:center; color: var(--status-normal); font-weight:bold;">Simulation Complete! Refresh to start a new loop.</div>`;
  } else {
    data.action_options.forEach((option) => {
      const btn = document.createElement("button");
      btn.className = "action-btn";
      btn.innerText = option.text;
      btn.onclick = () => submitAction(option.text);
      actionsContainer.appendChild(btn);
    });
  }

  // Render Mermaid Chart Safely
  const diagramContainer = document.getElementById("mermaid-diagram");
  diagramContainer.removeAttribute("data-processed"); 

  let rawDiagram = data.flow_diagram;
  rawDiagram = rawDiagram.replace(/```mermaid/g, '').replace(/```/g, '').trim();

  if (!rawDiagram.startsWith('graph') && !rawDiagram.startsWith('flowchart')) {
    rawDiagram = 'flowchart LR\n' + rawDiagram;
  }

  diagramContainer.textContent = rawDiagram;

  try {
    await mermaid.run({ nodes: [diagramContainer] });
  } catch (parseError) {
    console.warn("Mermaid parsing error:", parseError);
    diagramContainer.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem; text-align:center; padding:1rem; margin:0;">Updating system architecture map...</p>`;
  }
}