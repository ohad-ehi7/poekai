// api/chat/route.ts - Version améliorée
import { NextRequest, NextResponse } from "next/server";

// Types pour les réponses structurées
interface StructuredResponse {
  content: string;
  type: 'text' | 'list' | 'steps' | 'table' | 'code';
  sections?: Array<{
    title: string;
    content: string;
  }>;
  items?: string[];
  steps?: Array<{
    step: number;
    description: string;
  }>;
}

export async function POST(request: NextRequest) {
  try {
    const { message } = await request.json();

    if (!message) {
      return NextResponse.json({ error: "Message requis" }, { status: 400 });
    }

    console.log("📝 Message reçu:", message);

    // Utiliser Groq en priorité
    if (process.env.GROQ_API_KEY) {
      try {
        console.log("🔄 Tentative avec Groq...");
        
        const systemPrompt = `Vous êtes POEKAI, un assistant IA professionnel. Structurez vos réponses de manière claire et organisée.



Répondez toujours en français.`;

        const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            messages: [
              { 
                role: "system", 
                content: systemPrompt
              },
              { role: "user", content: message }
            ],
            temperature: 0.7,
            max_tokens: 2048, // Plus de tokens pour les réponses structurées
            stream: false
          }),
        });

        if (groqResponse.ok) {
          const data = await groqResponse.json();
          const responseText = data.choices[0].message.content;
          console.log("✅ Réponse Groq structurée reçue");
          return NextResponse.json({ 
            response: responseText,
            structured: true
          });
        } else {
          throw new Error(`Groq API error: ${groqResponse.status}`);
        }
      } catch (groqError: any) {
        console.error("❌ Erreur avec Groq:", groqError.message);
        // Fallback sur la réponse basique structurée
      }
    }

    // Réponse basique structurée
    const basicResponse = generateStructuredResponse(message);
    return NextResponse.json({ 
      response: basicResponse,
      structured: true
    });

  } catch (err: any) {
    console.error("💥 Erreur serveur:", err);
    return NextResponse.json({
      error: "Erreur interne du serveur",
      details: err.message
    }, { status: 500 });
  }
}

// Génère des réponses basiques structurées
function generateStructuredResponse(message: string): string {
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes("comment") && lowerMessage.includes("créer")) {
    return `📋 **Création de Projet - Guide Étape par Étape**


💡 *Besoin de détails sur une étape spécifique ?*`;
  }

  if (lowerMessage.includes("avantages") || lowerMessage.includes("bénéfices")) {
    return `🌟 **Avantages Principaux**



📊 *Je peux vous fournir une analyse détaillée si besoin !*`;
  }

  // Réponse par défaut structurée
  return `🤖 **Réponse de POEKAI**

J'ai bien reçu votre message : "${message}"



*Comment puis-je vous aider davantage ?*`;
}