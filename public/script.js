// Step 1: Initialize the simulation with the course content string
async function initSimulation() {
  const content = document.getElementById("course-content").value.trim();
  if (!content) return alert("Please enter some training content first!");

  const startBtn = document.getElementById("start-btn");
  startBtn.innerText = "Processing Environment...";
  startBtn.disabled = true;

  try {
    const response = await fetch("/api/iniciar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contenidoCurso: content }),
    });

    const data = await response.json();

    // Switch layouts once data arrives
    document.getElementById("setup-screen").classList.add("hidden");
    document.getElementById("dashboard-screen").classList.remove("hidden");

    updateDashboard(data);
  } catch (error) {
    console.error("Init Error:", error);
    alert("Failed to initialize engine. Check server logs.");
    startBtn.innerText = "Launch Simulation";
    startBtn.disabled = false;
  }
}

// Step 2: Handle interactive choices selected by the student
async function submitAction(actionText) {
  // Briefly dim out buttons to block double clicks during AI calculation
  const buttons = document.querySelectorAll(".action-btn");
  buttons.forEach((btn) => (btn.disabled = true));

  try {
    const response = await fetch("/api/accion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accionUsuario: actionText }),
    });

    const data = await response.json();
    updateDashboard(data);
  } catch (error) {
    console.error("Action Error:", error);
    alert("Connection error executing action.");
    buttons.forEach((btn) => (btn.disabled = false));
  }
}

// Step 3: Parse JSON variables and map them directly into DOM elements
async function updateDashboard(data) {
  // Update texts
  document.getElementById("phase-title").innerText = data.fase_actual;
  document.getElementById("narrative-text").innerText = data.narrativa.situacion;

  // Render Visual Telemetry Metrics (Gauges)
  const gaugesContainer = document.getElementById("gauges-container");
  gaugesContainer.innerHTML = ""; // Clean old entries

  data.elementos_visuales.forEach((metric) => {
    const gaugeHTML = `
      <div class="gauge-item">
        <div class="gauge-header">
          <span>${metric.etiqueta}</span>
          <strong>${metric.valor}${metric.tipo === "medidor" ? "%" : ""}</strong>
        </div>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill ${metric.estado}" style="width: ${Math.min(metric.valor, 100)}%"></div>
        </div>
      </div>
    `;
    gaugesContainer.insertAdjacentHTML("beforeend", gaugeHTML);
  });

  // Render Interactive Command Buttons
  const actionsContainer = document.getElementById("actions-container");
  actionsContainer.innerHTML = ""; // Clean old choices

  if (data.simulacion_terminada) {
    actionsContainer.innerHTML = `<div style="grid-column: span 2; text-align:center; color: var(--status-normal); font-                  weight:bold;">Simulation Complete! Refresh to start a new loop.</div>`;
  } else {
    data.opciones_accion.forEach((option) => {
      const btn = document.createElement("button");
      btn.className = "action-btn";
      btn.innerText = option.texto;
      btn.onclick = () => submitAction(option.texto);
      actionsContainer.appendChild(btn);
    });
  }

  // === FIXED MERMAID RENDERING SECTION ===
  const diagramContainer = document.getElementById("mermaid-diagram");
  diagramContainer.removeAttribute("data-processed"); // Forces Mermaid reset

  // 1. Sanitize the AI's Mermaid raw string configuration
  let rawDiagram = data.diagrama_flujo;

  // Clip out any markdown wrapper strings if the AI included them
  rawDiagram = rawDiagram.replace(/```mermaid/g, '').replace(/```/g, '').trim();

  // Ensure it has a baseline flowchart layout initialization prefix
  if (!rawDiagram.startsWith('graph') && !rawDiagram.startsWith('flowchart')) {
    rawDiagram = 'flowchart LR\n' + rawDiagram;
  }

  // Inject sanitized text securely
  diagramContainer.textContent = rawDiagram;

  // 2. Compile and render the graph layout
  try {
    await mermaid.run({ nodes: [diagramContainer] });
  } catch (parseError) {
    console.warn("Mermaid parsing hiccup caught:", parseError);
    // Graceful visual fallback for structural discrepancies
    diagramContainer.innerHTML = `<p style="color:var(--text-muted); font-size:0.9rem; text-align:center; padding:1rem; margin:0;">
      Updating system architecture map diagram topology...
    </p>`;
  }
}
