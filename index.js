import express from 'express';
import cors from 'cors';
import { GoogleGenAI } from '@google/genai';
import { SYSTEM_PROMPT } from './prompt.js';

const app = express();
app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

let historialSesion = [];

/**
 * ENDPOINT: /api/iniciar
 */
app.post('/api/iniciar', async (req, res) => {
  const { contenidoCurso } = req.body;

  if (!contenidoCurso) {
    return res.status(400).json({ error: 'Falta el campo "contenidoCurso"' });
  }

  console.log('--- Iniciando nueva simulación con Gemini ---');

  historialSesion = [
    { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
    { role: 'user', parts: [{ text: `Este es el material de estudio para basar la simulación: "${contenidoCurso}". Genera el escenario de práctica inicial.` }] }
  ];

  try {
    const resultado = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: historialSesion,
      config: { responseMimeType: 'application/json' }
    });

    const textoRespuesta = resultado.text;
    historialSesion.push({ role: 'model', parts: [{ text: textoRespuesta }] });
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
    const resultado = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: historialSesion,
      config: { responseMimeType: 'application/json' }
    });

    const textoRespuesta = resultado.text;
    historialSesion.push({ role: 'model', parts: [{ text: textoRespuesta }] });
    res.json(JSON.parse(textoRespuesta));

  } catch (error) {
    console.error('Error en /api/accion:', error);
    res.status(500).json({ error: 'Error al procesar la acción en Gemini.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  const k = process.env.GEMINI_API_KEY || '';
  console.log(`🚀 Motor de simulación corriendo en el puerto ${PORT}`);
  console.log(`GEMINI_API_KEY → prefix: "${k.substring(0, 10)}" | length: ${k.length}`);
});
