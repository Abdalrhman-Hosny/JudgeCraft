# نشر JudgeCraft على السيرفر (Ubuntu 24.04)

## 1) على جهازك: ارفع الكود على GitHub
```bash
cd judgecraft && git init && git add . && git commit -m "init" && git branch -M main
git remote add origin git@github.com:USER/REPO.git && git push -u origin main
```
تأكد إن `.env` مش في الـ commit (`git status` ميظهروش).

## 2) الدومين
عند مزوّد الدومين اعمل **A record** من الدومين (أو subdomain زي `judge.yourdomain.com`) على عنوان IP السيرفر، وانتظر دقايق.
لو معندكش دومين: استخدم `IP-بشرطات.sslip.io` (مثلاً `203-0-113-5.sslip.io`) وبيشتغل مع HTTPS تلقائي.

## 3) تجهيز السيرفر (مرة واحدة)
```bash
ssh root@SERVER_IP
adduser deploy && usermod -aG sudo deploy
mkdir -p /home/deploy/.ssh && cp ~/.ssh/authorized_keys /home/deploy/.ssh/ && chown -R deploy:deploy /home/deploy/.ssh
# من جهاز تاني افتح ssh deploy@SERVER_IP وتأكد إنه شغال، وبعدين:
sudo sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/; s/^#\?PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config
sudo systemctl restart ssh
sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw enable
curl -fsSL https://get.docker.com | sudo sh && sudo usermod -aG docker deploy   # اخرج وادخل تاني
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
```
(الـ swap مهم لأن الرام 2 جيجا والـ build بياخد رام.)

## 4) النشر
```bash
git clone https://github.com/USER/REPO.git app && cd app     # لو الريبو خاص استخدم deploy key
cp .env.example .env && nano .env
```
في `.env` املأ: `POSTGRES_PASSWORD` و`APP_DB_PASSWORD` (باسوردات طويلة عشوائية، `openssl rand -base64 24`) و`DOMAIN`.
ولحد ما الـ Judge الحقيقي يتركّب، شيل التعليق عن السطرين `JUDGE_MODE=mock` و`ALLOW_MOCK_JUDGE=...` (النتايج وقتها وهمية).
```bash
docker compose --profile app up -d --build
docker compose --profile app logs -f --tail=50      # Ctrl+C للخروج
curl https://DOMAIN/api/v1/health                    # {"ok":true}
```
حسابات تجريبية (باسوردات عشوائية بتطبع مرة واحدة، اكتبها):
```bash
docker compose --profile app run --rm -e NODE_ENV=development api npx tsx scripts/seed-dev.ts
```

## 5) تحديث بعد أي تعديل
```bash
git pull && docker compose --profile app up -d --build
```

## تشخيص
- `docker compose ps` و`docker stats --no-stream` (الرام).
- شهادة HTTPS مش بتتعمل: تأكد إن الـ A record صح (`dig +short DOMAIN`) وإن 80/443 مفتوحين.
