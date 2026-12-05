import { cleanText, json, readJson, validateJsonRequest } from "../../_utils/http.js";
import { readSession } from "../../_utils/session.js";

export async function onRequestPost(context) {
  const { request, env } = context;
  const session = await readSession(request, env);
  if (!session) return json({ ok: false, error: "unauthenticated" }, 401);
  const csrfError = validateJsonRequest(request);
  if (csrfError) return json({ ok: false, error: csrfError }, 403);
  if (!env.DB) return json({ ok: false, error: "database_unavailable" }, 503);
  const body = await readJson(request);
  if (!body) return json({ ok: false, error: "invalid_json" }, 400);
  const categoryId = cleanText(body.categoryId ?? body.category_id, 100);
  if (!categoryId) return json({ ok: false, error: "category_required" }, 400);
  const category = await env.DB.prepare(
    "SELECT id FROM categories WHERE id = ? AND user_id = ?"
  ).bind(categoryId, session.userId).first();
  if (!category) return json({ ok: false, error: "category_not_found" }, 404);
  const items = Array.isArray(body.cards) ? body.cards.slice(0, 500) : [];
  const validItems = items.map((item) => ({
    front: cleanText(item.front ?? item.question ?? item.pergunta, 1000),
    back: cleanText(item.back ?? item.answer ?? item.resposta, 2000),
  })).filter((item) => item.front && item.back);
  if (!validItems.length) return json({ ok: false, error: "no_valid_cards" }, 400);
  for (const item of validItems) {
    await env.DB.prepare(
      "INSERT INTO cards (id, user_id, category_id, front, back, next_review_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)"
    ).bind(crypto.randomUUID(), session.userId, categoryId, item.front, item.back).run();
  }
  return json({ ok: true, imported: validItems.length }, 201);
}
