export async function sendDiscordAlert(input: {
  title: string;
  message: string;
  eventKey?: string;
}): Promise<boolean> {
  const url = process.env.DISCORD_ALERT_WEBHOOK_URL;
  if (!url) return false;

  const lines = [`**${input.title}**`, input.message];
  if (input.eventKey) lines.push(`event: \`${input.eventKey}\``);
  const content = lines.join("\n").slice(0, 1_900);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
      signal: AbortSignal.timeout(5_000),
    });
    return response.ok;
  } catch {
    return false;
  }
}
