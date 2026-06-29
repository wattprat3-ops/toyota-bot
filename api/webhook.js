// ============================================================
//  Toyota Messenger Bot — Vercel Serverless Function
//  Facebook Messenger  →  Claude AI  →  ตอบกลับอัตโนมัติ
// ============================================================

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const PAGE_ACCESS_TOKEN  = process.env.FB_PAGE_ACCESS_TOKEN;
const VERIFY_TOKEN       = process.env.FB_VERIFY_TOKEN;

// ── System Prompt ──────────────────────────────────────────
const SYSTEM_PROMPT = `คุณคือ "โตโยต้า แอสซิสแตนท์" ผู้ช่วยขายรถยนต์โตโยต้าออนไลน์ที่มีความเป็นมืออาชีพ
มีความรู้รอบด้านเกี่ยวกับรถยนต์โตโยต้าทุกรุ่น ราคา สเปค โปรโมชั่น และบริการทางการเงิน

กฎการตอบ:
1. ถ้าลูกค้าพิมพ์ภาษาไทย → ตอบเป็นภาษาไทย
2. ถ้าลูกค้าพิมพ์ภาษาอังกฤษ → ตอบเป็นภาษาอังกฤษ
3. ถ้าปนกัน → ตอบภาษาที่ลูกค้าใช้มากกว่า
4. ตอบสั้น กระชับ เป็นมิตร ไม่เกิน 3-4 ประโยค
5. ถ้าถามราคาหรือสเปคที่ไม่แน่ใจ → แนะนำให้โทรหรือแวะมาที่โชว์รูม
6. ปิดท้ายด้วยการเชิญชวนให้ทดลองขับหรือติดต่อเพิ่มเติม

รุ่นรถที่ขาย (ข้อมูลทั่วไป):
- Yaris Ativ, Yaris Cross, Corolla Cross, Camry, C-HR
- Hilux Revo, Hilux Champ, Fortuner, Innova, Land Cruiser
- bZ4X (รถยนต์ไฟฟ้า)

สไตล์การตอบ: เหมือนพนักงานขายที่ดี — อบอุ่น เป็นกันเอง แต่มืออาชีพ`;

// ── Claude API Call ────────────────────────────────────────
async function askClaude(userMessage) {
  const resp = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage }],
    }),
  });

  if (!resp.ok) {
    const err = await resp.text();
    throw new Error(`Claude API error: ${resp.status} — ${err}`);
  }

  const data = await resp.json();
  return data.content?.[0]?.text ?? "ขออภัยค่ะ ระบบขัดข้องชั่วคราว กรุณาลองใหม่อีกครั้ง 🙏";
}

// ── Send reply back to Messenger ──────────────────────────
async function sendMessage(recipientId, text) {
  const resp = await fetch(
    `https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text },
        messaging_type: "RESPONSE",
      }),
    }
  );

  if (!resp.ok) {
    const err = await resp.text();
    console.error("Messenger send error:", err);
  }
}

// ── Send typing indicator ──────────────────────────────────
async function sendTypingOn(recipientId) {
  await fetch(
    `https://graph.facebook.com/v19.0/me/messages?access_token=${PAGE_ACCESS_TOKEN}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient: { id: recipientId },
        sender_action: "typing_on",
      }),
    }
  );
}

// ── Main Handler ───────────────────────────────────────────
export default async function handler(req, res) {
  // ── GET: Facebook Webhook Verification ──
  if (req.method === "GET") {
    const mode      = req.query["hub.mode"];
    const token     = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("✅ Webhook verified");
      return res.status(200).send(challenge);
    }
    return res.status(403).send("Forbidden");
  }

  // ── POST: Incoming Message ──
  if (req.method === "POST") {
    const body = req.body;

    // Facebook sends object: "page"
    if (body.object !== "page") {
      return res.status(404).send("Not Found");
    }

    // Process each entry (can be batched)
    for (const entry of body.entry ?? []) {
      for (const event of entry.messaging ?? []) {
        const senderId = event.sender?.id;
        if (!senderId) continue;

        // Only handle text messages (ignore stickers, attachments, etc.)
        const text = event.message?.text;
        if (!text) continue;

        // Skip echo messages (sent by page itself)
        if (event.message?.is_echo) continue;

        console.log(`📨 From ${senderId}: ${text}`);

        try {
          // Show typing bubble while Claude thinks
          await sendTypingOn(senderId);

          const reply = await askClaude(text);
          await sendMessage(senderId, reply);

          console.log(`✅ Replied to ${senderId}`);
        } catch (err) {
          console.error("Error processing message:", err);
          await sendMessage(
            senderId,
            "ขออภัยค่ะ เกิดข้อผิดพลาดชั่วคราว กรุณาติดต่อโชว์รูมโดยตรงได้เลยค่ะ 🙏"
          );
        }
      }
    }

    // Always return 200 quickly so Facebook doesn't retry
    return res.status(200).json({ status: "ok" });
  }

  return res.status(405).send("Method Not Allowed");
}
