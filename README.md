# CLICKRETINA Poker — Powered by LAUNCHIGO

Multiplayer poker for friends. Room banao, link bhejo, koi bhi phone/laptop se join kare — koi account nahi chahiye.

**Games:** Texas Hold'em (No-Limit / Pot-Limit / Fixed-Limit), PLO, PLO-5, Omaha Hi-Lo 8, Short Deck 6+, Mixed rotation
**Table:** 2 / 6 / 8 seats · buy-in & add-on · ledger + "kisko kitna dena hai" · action timer · bots
**Fun:** chat + bubbles · throw balloon / rose / kiss / tomato / egg / gun / bomb / cheers / clap · background music + sound effects
**Fair play:** game server pe chalta hai — har player ko sirf apne cards milte hain, deck kisi ke browser mein nahi jaata.

No npm packages. Only Node.js 18+.

---

## 1. Apne laptop pe chalao (2 minute)

```bash
node server.js
```
Browser mein kholo: http://localhost:3000
Same Wi-Fi wale friends: `http://<aapke-laptop-ka-IP>:3000`

## 2. Internet pe live karo — Render (free, recommended)

1. **GitHub** pe naya repository banao (e.g. `clickretina-poker`) aur is folder ki saari files upload karo
   (`server.js`, `package.json`, `render.yaml`, `README.md`, aur `public/` folder — `index.html`, `engine.js`).
2. **https://render.com** pe sign up (GitHub se) → **New → Web Service** → apna repo choose karo.
3. Settings:
   - Runtime: **Node**
   - Build command: `echo ok`
   - Start command: `node server.js`
   - Instance type: **Free**
4. **Deploy** dabao. 1–2 minute mein link milega, jaise `https://clickretina-poker.onrender.com`
5. Wahi link friends ko bhejo. Game ke andar **Invite** button WhatsApp link bhi bana deta hai (`…/?room=ABCDE`).

> Free plan: 15 min koi na khele toh server so jaata hai; agli baar link kholne pe ~1 minute lagta hai jaagne mein.
> Server restart / naya deploy hone pe chalte rooms reset ho jaate hain (ledger bhi) — game khatam karke deploy karo.
> Paid "Starter" plan pe server hamesha jaga rehta hai.

### Server ko jaga ke rakho (cron-job.org — free)
Free Render server 15 min khali rehne pe so jaata hai. Use jagaaye rakhne ke liye:
1. **https://cron-job.org** pe free account banao.
2. **Create cronjob** → URL: `https://<aapka-app>.onrender.com/health`
3. Schedule: **Every 10 minutes** → Save.

Render har mahine 750 free ghante deta hai — ek server poore mahine chale toh bhi 744 ghante hi lagte hain.
(Render isse officially pasand nahi karta; agar kabhi dikkat aaye toh Starter plan $7/month lo.)
Agar server so bhi gaya ho, game khulte hi "Server jag raha hai… Xs" dikhata hai aur jagte hi room apne aap ban/join ho jaata hai.

**Apna domain** (e.g. `poker.launchigo.com`): Render → Settings → Custom Domains.

## 3. Doosre options
- **Railway / Fly.io / koi bhi VPS:** `node server.js` chalao, `PORT` env variable support hai. WebSocket path: `/ws`.
- **Laptop se turant share (bina deploy):** `node server.js` chala ke, doosre terminal mein
  `cloudflared tunnel --url http://localhost:3000` — jo https link mile wo bhejo (laptop on rehna chahiye).

## Files
| File | Kaam |
|---|---|
| `server.js` | Web server + WebSocket rooms (no dependencies) |
| `public/engine.js` | Poker rules engine + room logic (server aur practice mode dono use karte hain) |
| `public/index.html` | Poora game interface, sounds, music, chat, effects |

## Room admin
Jo room banata hai wo admin (★) hai: Deal / Pause, game & blinds badalna, bots add, player remove, ₹ rate.
Admin chala jaaye toh admin apne aap table pe baithe kisi online player ko mil jaata hai.
