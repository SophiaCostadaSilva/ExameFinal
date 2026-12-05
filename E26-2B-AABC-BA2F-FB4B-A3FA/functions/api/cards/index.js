import { cleanText, json, readJson, validateJsonRequest } from "../../_utils/http.js";
import { readSession } from "../../_utils/session.js";

export async function onRequest(context) {
  const { request, env } = context;
  const session = await readSession(request, env);
  if (!session) return json({ ok: false, error: "unauthenticated" }, 401);
  if (!env.DB) return json({ ok: false, error: "database_unavailable" }, 503);

  if (request.method === "GET") {
    const categoryId = new URL(request.url).searchParams.get("category");
    let result;
    if (categoryId) {
      result = await env.DB.prepare(
        "SELECT c.* FROM cards c JOIN categories cat ON cat.id = c.category_id WHERE c.user_id = ? AND c.category_id = ? ORDER BY c.created_at DESC"
      ).bind(session.userId, cleanText(categoryId, 100)).all();
    } else {
      result = await env.DB.prepare(
        "SELECT * FROM cards WHERE user_id = ? ORDER BY created_at DESC"
      ).bind(session.userId).all();
    }
    return json({ ok: true, cards: result.results || [] });
  }

  if (request.method === "POST") {
    const csrfError = validateJsonRequest(request);
    if (csrfError) return json({ ok: false, error: csrfError }, 403);
    const body = await readJson(request);
    if (!body) return json({ ok: false, error: "invalid_json" }, 400);
    const front = cleanText(body.front ?? body.question, 1000);
    const back = cleanText(body.back ?? body.answer, 2000);
    const categoryId = cleanText(body.categoryId ?? body.category_id, 100);
    if (!front || !back || !categoryId) return json({ ok: false, error: "missing_card_fields" }, 400);
    const category = await env.DB.prepare(
      "SELECT id FROM categories WHERE id = ? AND user_id = ?"
    ).bind(categoryId, session.userId).first();
    if (!category) return json({ ok: false, error: "category_not_found" }, 404);
    const id = crypto.randomUUID();
    await env.DB.prepare(
      "INSERT INTO cards (id, user_id, category_id, front, back, next_review_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)"
    ).bind(id, session.userId, categoryId, front, back).run();
    const card = await env.DB.prepare("SELECT * FROM cards WHERE id = ? AND user_id = ?")
      .bind(id, session.userId).first();
    return json({ ok: true, card }, 201);
  }

  return json({ ok: false, error: "method_not_allowed" }, 405);
}
