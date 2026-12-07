/** Extrai o primeiro objeto JSON de uma resposta de modelo (remove cercas ```json e texto em volta). */
export function parseModelJson(raw: string): unknown {
  let text = raw.trim();
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();

  try {
    return JSON.parse(text);
  } catch {
    /* tenta extrair o objeto balanceado */
  }

  const start = text.indexOf('{');
  if (start === -1) throw new Error('A IA não retornou JSON.');

  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        return JSON.parse(text.slice(start, i + 1));
      }
    }
  }
  throw new Error('JSON da IA veio incompleto (resposta cortada).');
}
