/** One call to the OpenAI-compatible AI service. Returns null on any failure. */
export async function askAi(system: string, user: string): Promise<string | null> {
  const key = process.env.AI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch('https://abliterator.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: 'deepseek-v4.1-flash-abliterated', max_tokens: 800,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) return null;
    const data = await res.json() as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content?.trim().slice(0, 700) || null;
  } catch { return null; }
}
