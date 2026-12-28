# LamasCanyon'a Katkıda Bulunma (Contributing)

LamasCanyon açık kaynaklı ve ömür boyu ücretsiz bir projedir. Her türlü katkıya açığız!

## Hızlı Geliştirme Kurulumu

```bash
git clone https://github.com/lamascanyon/lamascanyon.git
cd lamascanyon
npm install
npm run dev
```

## Pull Request Göndermeden Önce

1. Kodun tip güvenliğini ve derlemesini doğrulayın:
   ```bash
   npm run typecheck
   npm run build
   ```
2. Yeni özellikler için mümkünse `src/i18n.ts` içindeki dil anahtarlarını güncelleyin.
3. Kısa ve açıklayıcı bir commit mesajı kullanın (ör. `feat: ...`, `fix: ...`, `docs: ...`).
