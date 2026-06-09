import express from "express";
import cors from "cors";
import Groq from "groq-sdk";
import { SYSTEM_PROMPT } from "./prompt.js";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json());

// Disable caching so the browser always gets fresh content
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  next();
});

// Serve the frontend static files
app.use(express.static(path.join(__dirname, "public")));

// Initialize Groq client using the secure Replit Secret
const groq = new Groq({ apiKey: process.env.MY_GROQ_KEY });

// In-memory session history (resets on server restart)
let sessionHistory = [];

// Sanitize the flow_diagram field — handles both Mermaid and Markdown table formats
function sanitizeMermaid(raw) {
  if (!raw || typeof raw !== "string")
    return "No diagram available.";
  let diagram = raw.trim();
  // Strip markdown code fences if the AI wrapped it
  diagram = diagram.replace(/```mermaid/g, "").replace(/```/g, "").trim();
  // If it's a markdown table (starts with |), return as-is — no Mermaid processing needed
  if (diagram.startsWith("|")) return diagram;
  // Mermaid path: ensure valid graph declaration
  if (!diagram.startsWith("graph") && !diagram.startsWith("flowchart")) {
    diagram = "flowchart LR\n" + diagram;
  }
  // Fix: remove stray > after a closing pipe label: |text|> B => |text| B
  diagram = diagram.replace(/\|([^|]*)\|>/g, "|$1|");
  // Fix: remove duplicated node ID after closing bracket: A[Label]A --> => A[Label] -->
  diagram = diagram.replace(/(\])\s*[A-Za-z0-9_]+\s*(-->|---)/g, "$1 $2");
  return diagram;
}

/**
 * ENDPOINT: POST /api/iniciar
 * Initializes a new simulation from provided course content.
 */
app.post("/api/iniciar", async (req, res) => {
  const { courseContent } = req.body;
  if (!courseContent)
    return res.status(400).json({ error: 'Missing required field "courseContent"' });

  console.log("--- Initializing new simulation ---");

  sessionHistory = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Here is the study material for this simulation: "${courseContent}". Generate the initial troubleshooting scenario.`,
    },
  ];

  try {
    const response = await groq.chat.completions.create({
      messages: sessionHistory,
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const replyText = response.choices[0].message.content;
    sessionHistory.push({ role: "assistant", content: replyText });

    const parsed = JSON.parse(replyText);
    parsed.flow_diagram = sanitizeMermaid(parsed.flow_diagram);
    res.json(parsed);
  } catch (error) {
    console.error("Error in /api/iniciar:", error);
    res.status(500).json({ error: "AI Engine error while initializing." });
  }
});

/**
 * ENDPOINT: POST /api/accion
 * Processes a user action and returns the updated simulation state.
 */
app.post("/api/accion", async (req, res) => {
  const { userAction } = req.body;
  if (!userAction)
    return res.status(400).json({ error: 'Missing required field "userAction"' });

  console.log(`--- Processing action: "${userAction}" ---`);

  sessionHistory.push({
    role: "user",
    content: `The user executes: "${userAction}". Calculate the physical/logical impact, update all state variables, rewrite the Mermaid diagram, and return the new simulation state.`,
  });

  try {
    const response = await groq.chat.completions.create({
      messages: sessionHistory,
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const replyText = response.choices[0].message.content;
    sessionHistory.push({ role: "assistant", content: replyText });

    const parsed = JSON.parse(replyText);
    parsed.flow_diagram = sanitizeMermaid(parsed.flow_diagram);
    res.json(parsed);
  } catch (error) {
    console.error("Error in /api/accion:", error);
    res.status(500).json({ error: "AI Engine error while processing action." });
  }
});

// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Simulation Engine running on port ${PORT} using Groq`);
});
