import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { message } = await request.json();

    if (!message) {
      return NextResponse.json({ error: "Message requis" }, { status: 400 });
    }

    // Mode DEMO si pas de clé
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        response: `Mode démo : vous avez dit "${message}"`,
        note: "Ajoutez OPENAI_API_KEY pour activer l’IA réelle."
      });
    }

    const { OpenAI } = await import("openai");
    const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

    let completion;
    try {
      completion = await openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          { role: "system", content: "Vous êtes un assistant utile. Répondez en français." },
          { role: "user", content: message }
        ],
        max_tokens: 500
      });
    } catch (err: any) {
      console.error("Erreur OpenAI:", err);
      return NextResponse.json({
        error: "Erreur OpenAI",
        details: err.message || err.toString()
      }, { status: 500 });
    }

    const responseText = completion.choices?.[0]?.message?.content;
    if (!responseText) {
      return NextResponse.json({ error: "Pas de réponse de l'IA" }, { status: 500 });
    }

    return NextResponse.json({ response: responseText });

  } catch (err: any) {
    console.error("Erreur serveur /api/chat:", err);
    return NextResponse.json({
      error: "Erreur serveur",
      details: err.message || "Unknown error"
    }, { status: 500 });
  }
}
