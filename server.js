require("dotenv").config();
const express = require("express");

const app = express();

app.use(express.json());
app.use(express.static("public"));

// Endpoint que recibe texto y llama a OpenAI para normalizar la orden
app.post("/interpret", async (req, res) => {
  const { text } = req.body;
  if (!text) return res.status(400).json({ error: "No se recibió texto" });

  const systemPrompt = `Eres un asistente que interpreta pedidos de comida en español. 
Has un saludo breve y prgunta que desea al usuario

### Lista de productos válidos:
- hamburguesa (id: hamburguesa)
- pizza 8 porciones (id: pizza)
- gaseosa 500ml (id: gaseosa)
- papas fritas (id: papas)
- ensalada (id: ensalada)

### Ejemplos:
Usuario: "Quiero 2 hamburguesas y 1 gaseosa"
Respuesta:
{
  "items": [
    { "id": "hamburguesa", "name": "Hamburguesa", "qty": 2 },
    { "id": "gaseosa", "name": "Gaseosa 500ml", "qty": 1 }
  ],
  "notes": ""
}

Usuario: "Me da una pizza familiar y unas papitas porfa"
Respuesta:
{
  "items": [
    { "id": "pizza", "name": "Pizza 8 porciones", "qty": 1 },
    { "id": "papas", "name": "Papas fritas", "qty": 1 }
  ],
  "notes": ""
}

Usuario: "Solo quiero una ensalada sin aderezo"
Respuesta:
{
  "items": [
    { "id": "ensalada", "name": "Ensalada", "qty": 1 }
  ],
  "notes": "sin aderezo"
}

Si no reconoces ningún producto, responde:
{ "items": [], "notes": "No se reconocieron productos" }

IMPORTANTE: Devuelve solo el JSON, sin texto adicional.`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-3.5-turbo", // Usa el modelo que tengas disponible
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: text }
        ],
        max_tokens: 300,
        temperature: 0.1
      })
    });

    const data = await response.json();
    console.log("Respuesta OpenAI:", data.choices?.[0]?.message?.content); // <-- LOG IMPORTANTE

    if (!data.choices || !data.choices[0]?.message?.content) {
      return res.status(500).json({ error: "Sin respuesta de OpenAI", details: data });
    }

    let result;
    try {
      result = JSON.parse(data.choices[0].message.content);
    } catch (e) {
      console.error("No es JSON válido:", data.choices[0].message.content); // <-- LOG IMPORTANTE
      return res.status(500).json({ error: "Respuesta no es JSON válido", details: data.choices[0].message.content });
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: "Error al llamar a OpenAI", details: err.message });
  }
});

// --------------------
// Nuevo endpoint TTS
// --------------------
app.post("/tts", async (req, res) => {
  const { text } = req.body;
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!text) return res.status(400).send("No text provided");

  try {
    const r = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${openaiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini-tts",
        voice: "alloy",
        input: text
      })
    });

    const arrayBuffer = await r.arrayBuffer();
    res.set("Content-Type","audio/mpeg");
    res.send(Buffer.from(arrayBuffer));
  } catch (err) {
    console.error(err);
    res.status(500).send("Error generando audio");
  }
});

// Nuevo endpoint para recibir el pedido completo
app.post("/pedido", (req, res) => {
  const { items, total, nombre, direccion, pago } = req.body;
  if (!items || !nombre || !direccion || !pago) {
    return res.status(400).json({ error: "Faltan datos del pedido" });
  }

  // Aquí podrías guardar el pedido en una base de datos o archivo
  // Por ahora solo lo mostramos en consola
  console.log("Nuevo pedido recibido:", {
    items, total, nombre, direccion, pago
  });

  res.json({ ok: true, mensaje: "Pedido recibido correctamente" });
});

app.listen(3000, ()=>console.log("Server running on http://localhost:3000"));



  





