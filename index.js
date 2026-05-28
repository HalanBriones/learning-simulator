import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';
import { SYSTEM_PROMPT } from './prompt.js';

const app = express();
app.use(cors());
app.use(express.json());

const openai = new OpenAI({ apiKey: process.env.SIMULATION_AI_KEY });
let historialSesion = [];

app.post('/api/iniciar', async (req, res) => {
  const { contenidoCurso } = req.body;

  if (!contenidoCurso) {
    return res.status(400).json({ error: 'Falta el campo "contenidoCurso"' });
  }

  console.log('--- Iniciando nueva simulación ---');

  historialSesion = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: `Este es el material de estudio para basar la simulación: "${contenidoCurso}". Genera el escenario de práctica inicial.` }
  ];

  try {
    const respuesta = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: historialSesion,
      temperature: 0.1,
    });

    const textoRespuesta = respuesta.choices[0].message.content;
    historialSesion.push({ role: 'assistant', content: textoRespuesta });
    res.json(JSON.parse(textoRespuesta));

  } catch (error) {
    console.error('Error en /api/iniciar:', error.message);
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
    content: `El usuario ejecuta la siguiente acción: "${accionUsuario}". Calcula el impacto físico o lógico, actualiza las variables, el diagrama Mermaid y define la nueva situación.`
  });

  try {
    const respuesta = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: historialSesion,
      temperature: 0.1,
    });

    const textoRespuesta = respuesta.choices[0].message.content;
    historialSesion.push({ role: 'assistant', content: textoRespuesta });
    res.json(JSON.parse(textoRespuesta));

  } catch (error) {
    console.error('Error en /api/accion:', error.message);
    res.status(500).json({ error: 'Error al procesar la acción del usuario.' });
  }
});

app.get('/debug/key', (req, res) => {
  const key = process.env.SIMULATION_AI_KEY || '';
  res.json({ prefix: key.substring(0, 10), length: key.length, startsWithSk: key.startsWith('sk-') });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor en marcha en el puerto ${PORT}`);
  console.log(`SIMULATION_AI_KEY prefix: ${(process.env.SIMULATION_AI_KEY || '').substring(0, 10)}`);
});
