
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { message } = await request.json();

    if (!message) {
      return NextResponse.json({ error: "Message requis" }, { status: 400 });
    }

    console.log("📝 Message reçu:", message);

    // Utiliser Groq en priorité (gratuit et rapide)
    if (process.env.GROQ_API_KEY) {
      try {
        console.log("🔄 Tentative avec Groq...");
        
        const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant", // Modèle gratuit et rapide
            messages: [
              { 
                role: "system", 
                content: "Vous êtes POEKAI, un assistant IA utile, sympathique et professionnel. Répondez en français de manière claire, concise et naturelle. Soyez direct dans vos réponses." 
              },
              { role: "user", content: message }
            ],
            temperature: 0.7,
            max_tokens: 1024,
            stream: false
          }),
          timeout: 30000
        });

        if (groqResponse.ok) {
          const data = await groqResponse.json();
          const responseText = data.choices[0].message.content;
          console.log("✅ Réponse Groq reçue avec succès");
          console.log("📝 Réponse:", responseText.substring(0, 100) + "...");
          return NextResponse.json({ response: responseText });
        } else {
          const errorData = await groqResponse.json();
          console.error("❌ Erreur Groq:", errorData);
          throw new Error(`Groq API error: ${groqResponse.status}`);
        }
      } catch (groqError: any) {
        console.error("❌ Erreur avec Groq:", groqError.message);
        // Continuer avec OpenAI si Groq échoue
      }
    }

    // Fallback sur OpenAI si configuré
    if (process.env.OPENAI_API_KEY) {
      try {
        const { OpenAI } = await import("openai");
        const openai = new OpenAI({ 
          apiKey: process.env.OPENAI_API_KEY
        });

        console.log("🔄 Tentative avec OpenAI...");
        const completion = await openai.chat.completions.create({
          model: "gpt-3.5-turbo",
          messages: [
            { 
              role: "system", 
              content: "Vous êtes POEKAI, un assistant IA utile. Répondez en français." 
            },
            { role: "user", content: message }
          ],
          max_tokens: 500,
          temperature: 0.7
        });

        const responseText = completion.choices[0].message.content;
        console.log("✅ Réponse OpenAI reçue");
        return NextResponse.json({ response: responseText });

      } catch (openaiError: any) {
        console.error("❌ Erreur OpenAI:", openaiError.message);
      }
    }

    // Si tout échoue, utiliser une réponse basique intelligente
    console.log("🔄 Utilisation du mode basique intelligent");
    const basicResponse = generateBasicResponse(message);
    return NextResponse.json({ 
      response: basicResponse
    });

  } catch (err: any) {
    console.error("💥 Erreur serveur:", err);
    return NextResponse.json({
      error: "Erreur interne du serveur",
      details: err.message
    }, { status: 500 });
  }
}
