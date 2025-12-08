import { NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    if (!openai) {
      return NextResponse.json({ explanation: "AI Key missing. Please set OPENAI_API_KEY in Settings." });
    }

    const completion = await openai.chat.completions.create({
      messages: [
        { role: "system", content: "Explain this technical JSON to a non-technical user in 1 sentence. Start with 'Analysis:'" },
        { role: "user", content: `Tool: ${body.tool}. Data: ${JSON.stringify(body.data)}` }
      ],
      model: "gpt-3.5-turbo",
    });

    return NextResponse.json({ explanation: completion.choices[0].message.content });

  } catch (error: any) {
    // This will show us the exact error message on the dashboard
    return NextResponse.json({ explanation: `OpenAI Error: ${error.message}` });
  }
}
