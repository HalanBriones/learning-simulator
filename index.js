import express from 'express';
import cors from 'cors';
import { chat } from '@replit/ai';
import { SYSTEM_PROMPT } from './prompt.js';

const app = express();
app.use(cors());
app.use(express.json());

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
    const resultado = await chat({
      model: 'chat-bison',
      messages: historialSesion,
      temperature: 0.1,
    });

    if (!resultado.ok) {
      console.error('Error de IA:', resultado.error);
      return res.status(500).json({ error: resultado.error });
    }

    const textoRespuesta = resultado.value.message.content;
    historialSesion.push({ role: 'assistant', content: textoRespuesta });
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

  console.log(`--- Procesando acción técnica: "${accionUsuario}" ---`);

  historialSesion.push({
    role: 'user',
    content: `El usuario ejecuta la siguiente acción: "${accionUsuario}". Calcula el impacto físico o lógico, actualiza las variables, el diagrama Mermaid y define la nueva situación.`
  });

  try {
    const resultado = await chat({
      model: 'chat-bison',
      messages: historialSesion,
      temperature: 0.1,
    });

    if (!resultado.ok) {
      console.error('Error de IA:', resultado.error);
      return res.status(500).json({ error: resultado.error });
    }

    const textoRespuesta = resultado.value.message.content;
    historialSesion.push({ role: 'assistant', content: textoRespuesta });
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
