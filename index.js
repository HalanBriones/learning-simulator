import express from 'express';
import cors from 'cors';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { SYSTEM_PROMPT } from './prompt.js';

const app = express();
app.use(cors());
app.use(express.json());

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
const modelo = genAI.getGenerativeModel({
  model: 'gemini-2.0-flash-lite',
  generationConfig: { responseMimeType: 'application/json' }
});

let historialSesion = [];

app.post('/api/iniciar', async (req, res) => {
  const { contenidoCurso } = req.body;

  if (!contenidoCurso) {
    return res.status(400).json({ error: 'Falta el campo "contenidoCurso"' });
  }

  console.log('--- Iniciando nueva simulación con Gemini ---');

  historialSesion = [
    { role: 'user', parts: [{ text: SYSTEM_PROMPT + '\n\nEste es el material de estudio para basar la simulación: "' + contenidoCurso + '". Genera el escenario de práctica inicial.' }] }
  ];

  try {
    const resultado = await modelo.generateContent({ contents: historialSesion });
    const textoRespuesta = resultado.response.text();

    historialSesion.push({ role: 'model', parts: [{ text: textoRespuesta }] });
    res.json(JSON.parse(textoRespuesta));

  } catch (error) {
    console.error('Error en /api/iniciar:', error);
    res.status(500).json({ error: 'Error interno en el motor de IA.' });
  }
});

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
    const resultado = await modelo.generateContent({ contents: historialSesion });
    const textoRespuesta = resultado.response.text();

    historialSesion.push({ role: 'model', parts: [{ text: textoRespuesta }] });
    res.json(JSON.parse(textoRespuesta));

  } catch (error) {
    console.error('Error en /api/accion:', error);
    res.status(500).json({ error: 'Error al procesar la acción del usuario.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor en marcha en el puerto ${PORT}`);
});
