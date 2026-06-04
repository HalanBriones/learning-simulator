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

//Bridge and connection to the frontend
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  next();
});
app.use(express.static(path.join(__dirname, "public")));

// Initialize Groq using your secure Replit Secret environment variable
const groq = new Groq({ apiKey: process.env.MY_GROQ_KEY });

// Array to store the ongoing session messages (conversational state)
let sessionHistory = [];

// Sanitize AI-generated Mermaid diagrams to fix common syntax mistakes
function sanitizeMermaid(raw) {
  if (!raw || typeof raw !== "string")
    return "graph TD\n  A[No diagram available]";
  let diagram = raw.trim();
  // Ensure it starts with a valid graph declaration
  if (!diagram.startsWith("graph") && !diagram.startsWith("flowchart")) {
    diagram = "graph TD\n" + diagram;
  }
  // Fix: remove stray > after a closing pipe label: |text|> B => |text| B
  diagram = diagram.replace(/\|([^|]*)\|>/g, "|$1|");
  // Fix: remove duplicated node ID after closing bracket: A[Label]A --> => A[Label] -->
  diagram = diagram.replace(/(\])\s*[A-Za-z0-9_]+\s*(-->|---)/g, "$1 $2");
  // Fix: remove parentheses from inside node labels — Mermaid misparses () inside []
  diagram = diagram.replace(/\[([^\]]*)\]/g, (match, label) => {
    return "[" + label.replace(/[()]/g, "") + "]";
  });
  return diagram;
}

/**
 * ENDPOINT: POST /api/iniciar
 * Purpose: Initializes a brand new simulation scenario based on a technical training text.
 */
app.post("/api/iniciar", async (req, res) => {
  const { contenidoCurso } = req.body;
  if (!contenidoCurso) {
    return res
      .status(400)
      .json({ error: 'Missing required field "contenidoCurso"' });
  }

  console.log("--- Initializing new simulation with Groq (Free Tier) ---");

  // Set up the initial chat payload following the ChatCompletion structure
  sessionHistory = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Here is the reference study material for this simulation: "${contenidoCurso}". Generate the initial practical troubleshooting scenario.`,
    },
  ];

  try {
    // Request a structured response from Llama 3
    const response = await groq.chat.completions.create({
      messages: sessionHistory,
      model: "llama-3.3-70b-versatile",
      temperature: 0.1, // Kept low for consistent JSON output adhering to constraints
      response_format: { type: "json_object" }, // Enforces a strict JSON object structure
    });

    const replyText = response.choices[0].message.content;

    // Save the assistant's response to keep context fluid for future turns
    sessionHistory.push({ role: "assistant", content: replyText });

    // Parse the raw text into a valid JSON object and return it to the frontend
    const parsed = JSON.parse(replyText);
    parsed.diagrama_flujo = sanitizeMermaid(parsed.diagrama_flujo);
    res.json(parsed);
  } catch (error) {
    console.error("Error encountered in /api/iniciar:", error);
    res
      .status(500)
      .json({ error: "Internal AI Engine error while initializing." });
  }
});

/**
 * ENDPOINT: POST /api/accion
 * Purpose: Processes a user-submitted action, computes logical consequences, and updates variables.
 */
app.post("/api/iniciar", async (req, res) => {
  const { courseContent } = req.body; // Changed to English payload key
  if (!courseContent)
    return res.status(400).json({ error: 'Missing "courseContent"' });

  console.log("--- Initializing new simulation with Groq (English) ---");

  sessionHistory = [
    { role: "system", content: SYSTEM_PROMPT },
    {
      role: "user",
      content: `Here is the study material to base the simulation on: "${courseContent}". Generate the initial practice scenario.`,
    },
  ];

  try {
    const response = await groq.chat.completions.create({
      messages: sessionHistory,
      model: "llama3-8b-8192",
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const replyText = response.choices[0].message.content;
    sessionHistory.push({ role: "assistant", content: replyText });
    res.json(JSON.parse(replyText));
  } catch (error) {
    console.error("Error in /api/iniciar:", error);
    res.status(500).json({ error: "AI Engine Error." });
  }
});

app.post("/api/accion", async (req, res) => {
  const { userAction } = req.body; // Changed to English payload key
  if (!userAction)
    return res.status(400).json({ error: 'Missing "userAction"' });

  console.log(`--- Processing action: "${userAction}" ---`);
  sessionHistory.push({
    role: "user",
    content: `The user executes the following action: "${userAction}". Calculate the impact, update variables, the Mermaid diagram, and define the new situation.`,
  });

  try {
    const response = await groq.chat.completions.create({
      messages: sessionHistory,
      model: "llama3-8b-8192",
      temperature: 0.1,
      response_format: { type: "json_object" },
    });

    const replyText = response.choices[0].message.content;
    sessionHistory.push({ role: "assistant", content: replyText });
    res.json(JSON.parse(replyText));
  } catch (error) {
    console.error("Error in /api/accion:", error);
    res.status(500).json({ error: "AI Engine Error." });
  }
});
// Configure and start up the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Simulation Engine server running on port ${PORT} using Groq`);
});
