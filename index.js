import express from 'express';
import cors from 'cors';
import { SYSTEM_PROMPT } from './prompt.js';

const app = express();
app.use(cors());
app.use(express.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

async function callGemini(contents) {
  const isOAuthToken = GEMINI_API_KEY?.startsWith('AQ.') || GEMINI_API_KEY?.startsWith('ya29.');
  
  const headers = { 'Content-Type': 'application/json' };
  const url = isOAuthToken
    ? GEMINI_URL
    : `${GEMINI_URL}?key=${GEMINI_API_KEY}`;

  if (isOAuthToken) {
    headers['Authorization'] = `Bearer ${GEMINI_API_KEY}`;
  }

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      contents,
      generationConfig: { responseMimeType: 'application/json' }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${errText}`);
  }

  const data = await response.json();
  return data.candidates[0].content.parts[0].text;
}

let historialSesion = [];

/**
 * ENDPOINT: /api/iniciar
 */
app.post('/api/iniciar', async (req, res) => {
  const { contenidoCurso } = req.body;

  if (!contenidoCurso) {
    return res.status(400).json({ error: 'Falta el campo "contenidoCurso"' });
  }

  console.log('--- Iniciando nueva simulación ---');

  historialSesion = [
    { role: 'user', parts: [{ text: SYSTEM_PROMPT }] },
    { role: 'user', parts: [{ text: `Este es el material de estudio para basar la simulación: "${contenidoCurso}". Genera el escenario de práctica inicial.` }] }
  ];

  try {
    const textoRespuesta = await callGemini(historialSesion);
    historialSesion.push({ role: 'model', parts: [{ text: textoRespuesta }] });
    res.json(JSON.parse(textoRespuesta));
  } catch (error) {
    console.error('Error en /api/iniciar:', error.message);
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

  console.log(`--- Procesando acción: "${accionUsuario}" ---`);

  historialSesion.push({
    role: 'user',
    parts: [{ text: `El usuario ejecuta la siguiente acción: "${accionUsuario}". Calcula el impacto físico o lógico, actualiza las variables, el diagrama Mermaid y define la nueva situación.` }]
  });

  try {
    const textoRespuesta = await callGemini(historialSesion);
    historialSesion.push({ role: 'model', parts: [{ text: textoRespuesta }] });
    res.json(JSON.parse(textoRespuesta));
  } catch (error) {
    console.error('Error en /api/accion:', error.message);
    res.status(500).json({ error: 'Error al procesar la acción en Gemini.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  const k = GEMINI_API_KEY || '';
  const authType = k.startsWith('AQ.') || k.startsWith('ya29.') ? 'Bearer token' : 'API key';
  console.log(`🚀 Motor de simulación corriendo en el puerto ${PORT}`);
  console.log(`Auth: ${authType} | prefix: "${k.substring(0, 10)}" | length: ${k.length}`);
});
