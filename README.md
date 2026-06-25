# AI Scenario Trainer

An interactive, AI-driven troubleshooting simulator built for the STEAM platform to train hands-on professions (like EV mechanics and technicians). It replaces boring, static technical manuals with dynamic, branching crisis-management games.

The system utilizes **Groq SDK 1.2.1** for instant text/state orchestration and **Replit AI** for context-aware problem illustrations.

## Live Demo
https://learning-simulator.replit.app

---

## The 4-Section Diagnostic Dashboard

Instead of a text wall, the UI splits into a structured, real-time state machine:
* **🔄 What's Happening (Context):** Parses complex diagnostic manuals into a live situation narrative (e.g., *High-Voltage Battery Pack Thermal Isolation Failure*).
* **📊 Live Readings (Telemetry):** Real-time gauge updates mapping strict traffic-light thresholds:
  * 🔴 **CRITICAL:** (e.g., Core Module Temp at 68°C / Coolant Flow at 0 L/min).
  * 🟡 **WARNING:** (e.g., High-Voltage Battery Pack Voltage).
  * 🟢 **OPTIMAL:** (e.g., Electric Chiller Valve Position).
* **🖼️ Illustration Hub:** Context-aware isometric graphics generated dynamically by Replit AI to visually mirror the exact engineering fault.
* **⚡ Interactive Choices:** Branching, multi-choice scenarios where users must select tactical actions (e.g., inspecting radiators vs. checking coolant pumps).

*The catch? The simulation loop runs continuously—the variables and status alerts change live based on user choices, and the simulator won't stop until the issue is fully resolved.*

---

## Tech Stack & Languages
* **Infrastructure & Hosting:** Replit
* **LLM Inference Engine:** Groq SDK 1.2.1 (Ultra-low latency scenario generation)
* **Visual Generation:** Replit AI 
* **Programming Languages:** JavaScript, HTML5, CSS3

---

## Engineering Challenges

* **Dual-AI State Syncing:** I mapped the text-based data output from **Groq** to act as a parameter seed for **Replit AI**. This ensures that if Groq triggers a battery fire scenario, the graphic engine dynamically generates a burning high-voltage pack to match the telemetry data.
* **Deterministic UI from Non-Deterministic AI:** Raw LLM data can be unpredictable. I engineered a strict parsing system to ensure Groq always feeds the UI clean numbers and string classifications (CRITICAL, WARNING, OPTIMAL) without breaking the visual gauge components.
* **State Persistence:** Designed a logical feedback loop where the user's action doesn't just pull a new random scenario, but directly mutates the current hardware state variables until success parameters are satisfied.