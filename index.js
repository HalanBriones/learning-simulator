import express from "express";
import cors from "cors";
import { GoogleGenerativeAI } from "@google/generative-ai"; // CORREGIDO: Nombre exacto de la clase del SDK
import { SYSTEM_PROMPT } from "./prompt.js";

const app = express();
app.use(cors());
app.use(express.json());

// Inicialización corregida usando la clase estándar de Google
const ai = new GoogleGenerativeAI(process.env.MI_LLAVE_GOOGLE); // CORREGIDO: Se pasa la clave directamente sin objeto envoltorio
const modelo = ai.getGenerativeModel({
  model: "gemini-1.5-flash",
  generationConfig: { responseMimeType: "application/json" }, // Forzamos formato JSON
});

let historialSesion = [];

app.post("/api/iniciar", async (req, res) => {
  const { contenidoCurso } = req.body;
  if (!contenidoCurso)
    return res.status(400).json({ error: 'Falta "contenidoCurso"' });

  console.log("--- Iniciando nueva simulación ---");
  historialSesion = [
    { role: "user", parts: [{ text: SYSTEM_PROMPT }] },
    {
      role: "user",
      parts: [
        {
          text: `Este es el material de estudio para basar la simulación: "${contenidoCurso}". Genera el escenario de práctica inicial.`,
        },
      ],
    },
  ];

  try {
    const resultado = await modelo.generateContent({
      contents: historialSesion,
    });
    const textoRespuesta = resultado.response.text();
    historialSesion.push({ role: "model", parts: [{ text: textoRespuesta }] });
    res.json(JSON.parse(textoRespuesta));
  } catch (error) {
    console.error("Error en /api/iniciar:", error);
    res.status(500).json({ error: "Error en el motor de IA." });
  }
});

app.post("/api/accion", async (req, res) => {
  const { accionUsuario } = req.body;
  if (!accionUsuario)
    return res.status(400).json({ error: 'Falta "accionUsuario"' });

  console.log(`--- Procesando acción técnica: "${accionUsuario}" ---`);
  historialSesion.push({
    role: "user",
    parts: [
      {
        text: `El usuario ejecuta la siguiente acción: "${accionUsuario}". Calcula el impacto, actualiza las variables, el diagrama Mermaid y define la nueva situación.`,
      },
    ],
  });

  try {
    const resultado = await modelo.generateContent({
      contents: historialSesion,
    });
    const textoRespuesta = resultado.response.text();
    historialSesion.push({ role: "model", parts: [{ text: textoRespuesta }] });
    res.json(JSON.parse(textoRespuesta));
  } catch (error) {
    console.error("Error en /api/accion:", error);
    res.status(500).json({ error: "Error al procesar la acción." });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Motor Express activo y listo en el puerto ${PORT}`);
});
