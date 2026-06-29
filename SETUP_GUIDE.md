# 🚗 Toyota Messenger Bot — คู่มือติดตั้งทีละขั้น

## สิ่งที่ต้องมีก่อนเริ่ม
- ✅ Vercel account (มีแล้ว)
- ✅ Anthropic API Key (จาก console.anthropic.com)
- ✅ Facebook Page สำหรับโชว์รูม
- ✅ Meta Developer account (ฟรี)

---

## ขั้นที่ 1 — Deploy ขึ้น Vercel

### 1.1 Push code ขึ้น GitHub
```bash
cd toyota-messenger-bot
git init
git add .
git commit -m "Toyota messenger bot"
git remote add origin https://github.com/YOUR_USER/toyota-messenger-bot.git
git push -u origin main
```

### 1.2 Import ใน Vercel Dashboard
1. ไปที่ vercel.com → New Project
2. Import repository ที่สร้างไว้
3. กด Deploy (ยังไม่ต้องตั้ง env ก็ deploy ได้ก่อน)

### 1.3 ตั้ง Environment Variables ใน Vercel
Settings → Environment Variables → เพิ่ม 3 ตัว:

| Key | Value |
|-----|-------|
| `ANTHROPIC_API_KEY` | sk-ant-... (จาก console.anthropic.com) |
| `FB_PAGE_ACCESS_TOKEN` | EAA... (ได้จากขั้นที่ 2) |
| `FB_VERIFY_TOKEN` | toyota_bot_secret_2024 (หรือคำอื่นที่ชอบ) |

จากนั้น Redeploy อีกครั้ง

---

## ขั้นที่ 2 — สร้าง Meta App และเชื่อม Messenger

### 2.1 สร้าง Meta App
1. ไปที่ **developers.facebook.com** → My Apps → Create App
2. เลือก **"Business"** → Next
3. ใส่ชื่อ App เช่น "Toyota Bot"
4. เลือก Business Account ที่เป็นเจ้าของ Page → Create App

### 2.2 เพิ่ม Messenger Product
1. ใน App Dashboard → Add Product → **Messenger** → Set Up
2. ไปที่ **Messenger → Settings**

### 2.3 สร้าง Page Access Token
1. หัวข้อ "Access Tokens" → เลือก Facebook Page ของโชว์รูม
2. กด **Generate Token** → Copy เก็บไว้
3. ใส่ใน Vercel Environment Variables ที่ `FB_PAGE_ACCESS_TOKEN`

### 2.4 ตั้ง Webhook
1. หัวข้อ **Webhooks** → Add Callback URL:
   ```
   https://YOUR-PROJECT.vercel.app/api/webhook
   ```
2. Verify Token: ใส่ค่าเดียวกับ `FB_VERIFY_TOKEN` (เช่น `toyota_bot_secret_2024`)
3. กด **Verify and Save** — ถ้าขึ้น ✅ แปลว่าสำเร็จ

### 2.5 Subscribe Events
ภายใต้ Webhooks → เลือก Page → กด **Add Subscriptions**:
- ✅ `messages`
- ✅ `messaging_postbacks`
- ✅ `message_deliveries` (optional)

---

## ขั้นที่ 3 — ทดสอบ

1. เปิด Facebook Page ของโชว์รูม
2. กด **ส่งข้อความ** (Message)
3. พิมพ์: "สวัสดีครับ อยากถามเรื่อง Fortuner"
4. รอ 2-3 วินาที → AI ควรตอบกลับ

### ถ้าไม่ตอบ — เช็คใน Vercel
- Vercel Dashboard → Project → Logs
- ดู error ที่ Function Logs

---

## ปรับแต่ง System Prompt

เปิดไฟล์ `api/webhook.js` บรรทัด 15-30
แก้ข้อมูลรุ่นรถ ราคา หรือโปรโมชั่นได้ตามต้องการ
จากนั้น git push → Vercel deploy ใหม่อัตโนมัติ

---

## ค่าใช้จ่ายโดยประมาณ

| บริการ | ราคา |
|--------|------|
| Vercel | ฟรี (Hobby plan) |
| Claude API | ~$0.003 ต่อการสนทนา 1 ครั้ง ≈ 0.10 บาท |
| Facebook Messenger API | ฟรี |

**สมมติ 100 ข้อความ/วัน ≈ 10 บาท/วัน**

---

## ติดปัญหา?
- Webhook ไม่ Verify → เช็คว่า `FB_VERIFY_TOKEN` ตรงกันทั้ง 2 ที่
- Bot ไม่ตอบ → เช็ค `FB_PAGE_ACCESS_TOKEN` ว่าถูก Page หรือเปล่า
- Claude Error → เช็ค `ANTHROPIC_API_KEY` และ credit balance
