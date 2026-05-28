import express from 'express';
import cors from 'cors';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { SYSTEM_PROMPT } from './prompt.js';

const app = express();
app.use(cors());
app.use(express.json());

// Inicializamos la IA usando la clave segura del candado de Replit
const ai = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

// Configuramos Gemini 1.5 Flash (el modelo gratuito, rápido y optimizado para JSON)
const modelo = ai.getGenerativeModel({ 
  model: "gemini-1.5-flash",
  generationConfig: { 
    responseMimeType: "application/json" // Esto obliga a Google a responder estrictamente un objeto JSON
  }
});

let historialSesion = [];

/**
 * ENDPOINT: /api/iniciar
 */
app.post('/api/iniciar', async (req, res) => {
  const { contenidoCurso } = req.body;

  if (!contenidoCurso) {
    return res.status(400).json({ error: 'Falta el campo "contenidoCurso"' });
  }

  console.log('--- Iniciando nueva simulación con Gemini Gratis ---');

  // Estructura de chat requerida por el SDK de Google
  historialSesion = [
    { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
    { role: 'user', parts: [{ text: `Este es el material de estudio para basar la simulación: "${contenidoCurso}". Genera el escenario de práctica inicial.` }] }
  ];

  try {
    const resultado = await modelo.generateContent({ contents: historialSesion });
    const textoRespuesta = resultado.response.text();

    // Guardamos la respuesta en la memoria del servidor
    historialSesion.push({ role: 'model', parts: [{ text: textoRespuesta }] });

    // Devolvemos el JSON parseado de forma limpia al frontend
    res.json(JSON.parse(textoRespuesta));

  } catch (error) {
    console.error('Error en /api/iniciar:', error);
    res.status(500).json({ error: 'Error interno en el motor de Gemini.' });
  }
});

/**
 * ENDPOINT: /api/accion
 */
app.post('/api/accion', async (req, res) => {
  const { accionUsuario } = req.body;

  if (!accionUsuario) {
    return res.status(400).json({ error: 'Falta el campo "accionUsuario"' });
  }

  console.log(`--- Procesando acción técnica: "${accionUsuario}" ---`);

  historialSesion.push({ 
    role: 'user', 
    parts: [{ text: `El usuario ejecuta la siguiente acción: "${accionUsuario}". Calcula el impacto físico o lógico, actualiza las variables, el diagrama Mermaid y define la nueva situación.` }] 
  });

  try {
    const resultado = await modelo.generateContent({ contents: historialSesion });
    const textoRespuesta = resultado.response.text();

    historialSesion.push({ role: 'model', parts: [{ text: textoRespuesta }] });
    res.json(JSON.parse(textoRespuesta));

  } catch (error) {
    console.error('Error en /api/accion:', error);
    res.status(500).json({ error: 'Error al procesar la acción en Gemini.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Motor de simulación corriendo GRATIS en el puerto ${PORT}`);
});