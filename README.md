# Мить спокою

[Відкрити платформу](https://myt-spokoiu.vercel.app/)

Дихання, медитація і відновлення уваги. Оберіть картку, тривалість і звук, натисніть «Почати». Історія завершених практик і тема зберігаються у вашому браузері. Форма готує текст локально. Серверної відправки немає. Сайт не замінює професійної допомоги.

## Локальний запуск
У каталозі проєкту запустіть python -m http.server 8000 і відкрийте http://localhost:8000/ або скористайтеся Live Server. Для fetch потрібен HTTP. 

## Файли
- index.html — структура, маршрути за хешем, Open Graph.
- app.js — таймер, Web Audio API, localStorage, форма, анімація GSAP через jsDelivr та Vercel Web Analytics.
- data.json — інструкції та інтервали.
- input.css — джерело Tailwind CSS 4.3.0, style.css — готова збірка. Для зміни стилів встановіть npm install --no-save tailwindcss@4.3.0 @tailwindcss/cli@4.3.0 та виконайте npx @tailwindcss/cli -i input.css -o style.css --minify.
- Перевірки — node --check app.js і node checks.cjs. Для релізів призначено гілку release.
- Ілюстрації створено програмно з допомогою OpenAI Codex.

## Автоматична публікація
GitHub Actions запускає перевірки для кожного push у main. Після успішного виконання publish.yml оновлює release. За цією гілкою стежить Vercel Production.
