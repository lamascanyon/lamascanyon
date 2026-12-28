<div align="center">
  <img src="public/logo.png" alt="LamasCanyon Logo" width="110" />
  <h1>LamasCanyon</h1>
  <p>
    <strong>🇹🇷 Türkçe</strong> |
    <a href="README.en.md">🇺🇸 English</a> |
    <a href="README.de.md">🇩🇪 Deutsch</a> |
    <a href="README.es.md">🇪🇸 Español</a> |
    <a href="README.fr.md">🇫🇷 Français</a> |
    <a href="README.ru.md">🇷🇺 Русский</a>
  </p>
  <p>
    <strong>Akdeniz'in İncisi Mersin & Erdemli'den ilham alan, Limon ve Yaz temalı taşınabilir Windows localhost stüdyosu.</strong><br />
    <em>Modern, portable Windows localhost development studio — inspired by Erdemli, Mersin.</em>
  </p>

  <p>
    <a href="https://github.com/lamascanyon/lamascanyon/releases">
      <img src="https://img.shields.io/badge/version-v1.6.8-facc15?style=for-the-badge&labelColor=061428" alt="Version v1.6.8" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/license-MIT-06b6d4?style=for-the-badge&labelColor=061428" alt="MIT License" />
    </a>
    <img src="https://img.shields.io/badge/platform-Windows%20x64-0ea5e9?style=for-the-badge&labelColor=061428" alt="Windows x64" />
    <img src="https://img.shields.io/badge/built%20with-Electron%20%2B%20React%20%2B%20TS-6366f1?style=for-the-badge&labelColor=061428" alt="Electron + React + TS" />
  </p>

  <p>
    <a href="https://lamascanyon.github.io/lamascanyon/">Web Sitesi</a> •
    <a href="https://lamascanyon.github.io/lamascanyon/docs/">Dokümantasyon</a> •
    <a href="#-indirme-download">İndir (.exe)</a> •
    <a href="#-lamascanyon-vs-laragon--xampp">Karşılaştırma</a> •
    <a href="#-özellikler">Özellikler</a> •
    <a href="#-geliştirici-kurulumu">Kurulum</a>
  </p>
</div>

---

## 🍋 LamasCanyon Nedir? & Hikayemiz

Adını Mersin’in Erdemli ilçesindeki doğa harikası **Lamas Kanyonu (Kayacı Vadisi)**, Toroslar’daki Yüğlük Dağı’ndan doğan **130 km’lik antik Lamos Nehri** ve dünyaca ünlü coğrafi işaretli **Lamas Limonu**’ndan alan **LamasCanyon**; **Apache, Nginx, çoklu PHP (NTS & TS), MySQL/MariaDB, PostgreSQL, MongoDB, Redis, Memcached ve Mailpit** servislerini yöneten **ömür boyu %100 ücretsiz** ve açık kaynaklı Windows localhost geliştirme stüdyosudur.

> **📜 İsim Hikayemiz — Toroslar'dan Kodlara:** MS 1. ve 2. yüzyıllarda inşa edilen yaklaşık **15 km’lik tarihi Lamas Su Kemerleri**, dağların içine oyulmuş **7 kaya tünelini** aşarak Lamos Nehri’nin suyunu antik *Elaiussa Sebaste* ve *Korikos* kentlerine kesintisiz ulaştırmıştır. Logomuzdaki sarı limon **Lamas Limonu**'nu, turkuaz dalga ise **Limonlu Çayı** ve Akdeniz’i simgeler; **LamasCanyon** da bu antik mühendislik akışını modern geliştiricilerin bilgisayarına taşır.

<p align="center">
  <img src="docs/lamas-kanyonu.jpg" alt="Lamas Kanyonu - Kayacı Vadisi, Erdemli, Mersin" width="680" />
</p>

---

## 📸 Ekran Görüntüleri (Screenshots)

| Servisler & Sürüm Yönetimi | Siteler, *.test & SSL |
| :---: | :---: |
| ![Servisler](docs/screenshots/dashboard.png) | ![Siteler](docs/screenshots/sites.png) |
| **Canlı Görev Yöneticisi (RAM / CPU / PID)** | **Hakkında & Sürüm Notları** |
| ![Görev Yöneticisi](docs/screenshots/task-manager.png) | ![Hakkında](docs/screenshots/about.png) |
| **Pencere Replikası (Modern OnTopReplica)** | |
| ![Pencere Replikası](docs/screenshots/replica.png) | |

---

## ⚔️ LamasCanyon vs Laragon & XAMPP

| Özellik | LamasCanyon | Laragon (v7+) | XAMPP |
| :--- | :---: | :---: | :---: |
| **Ömür Boyu %100 Ücretsiz & Açık Kaynak (MIT)** | ✅ | ❌ (Ticari Lisans) | ✅ |
| **Apache, Nginx, MySQL, Redis, Memcached, Mailpit** | ✅ | ✅ | Kısmi |
| **PostgreSQL & MongoDB Tek Tıkla Kurulum** | ✅ | ❌ (Manuel) | ❌ |
| **Tek Tıkla Resmi PHP Sürümü & phpMyAdmin İndirme** | ✅ | ❌ (Manuel ZIP) | ❌ |
| **Planlı Tam Yedekleme & Tek Tıkla Geri Yükleme** | ✅ | ❌ | ❌ |
| **Canlı Görev Yöneticisi (RAM / CPU / PID)** | ✅ | ❌ | ❌ |
| **Pencere Replikası (Modern OnTopReplica PiP)** | ✅ | ❌ | ❌ |
| **Yönetici Yetkili (UAC) Dolu Port Çözücü** | ✅ | ❌ | ❌ |
| **Görsel `.env` Editörü, Mobil QR & Ngrok Tüneli** | ✅ | Kısmi | ❌ |
| **Uygulama İçi Sessiz Otomatik Güncelleme** | ✅ | ❌ | ❌ |
| **6 Dil Desteği (TR, EN, DE, ES, FR, RU)** | ✅ | Kısmi | ❌ |

---

## 📥 İndirme (Download)

Hazır Windows kurulum (`Setup`) `.exe` dosyasını **[Releases](https://github.com/lamascanyon/lamascanyon/releases/latest)** sayfasından indirebilirsiniz.

> Uygulama açılışında yeni sürüm yayınlandığında otomatik bildirim alırsınız.  
> Free code signing provided by [SignPath.io](https://signpath.io), using a certificate by [SignPath Foundation](https://signpath.org).

---

## ✨ Özellikler

| Modül | Açıklama |
| :--- | :--- |
| **Servis Orkestrasyonu** | Apache, Nginx, PHP FastCGI, MySQL/MariaDB, PostgreSQL, MongoDB, Redis, Memcached ve Mailpit'i tek tıkla başlatma, durdurma ve sistem tepsisi (Tray) yönetimi. |
| **Canlı Görev Yöneticisi** | Uygulama çekirdeği ve tüm aktif sunucu süreçlerinin anlık RAM (MB), CPU ve PID kullanımını izleme, filtreleme ve tek tıkla sonlandırma. |
| **Port Çakışma Çözücü** | Dolu portları (`80`, `3306`, `5432` vb.) tutan işlemi (PID ve uygulama adı) tespit eder ve tek tıkla sonlandırmanızı sağlar. |
| **Çoklu Sürüm & Paket Merkezi** | PHP, Apache, Nginx, MySQL, PostgreSQL, MongoDB, Node.js, Python ve Redis sürümleri arasında anında geçiş; resmi `windows.php.net` PHP sürümlerini, **PostgreSQL 17**, **MongoDB 8**, **phpMyAdmin**, **Adminer**, **Composer**, **Nginx**, **Redis** ve **Mailpit**'i tek tıkla kurma veya özel `.zip`/klasör ekleme. |
| **Otomatik Virtual Host & SSL** | `www/` altındaki projeleri otomatik `*.test` alan adına bağlar, Windows `hosts` dosyasını günceller ve yerel Root CA ile HTTPS sertifikası üretir. |
| **Quick App & `.env` Editörü** | Blank PHP, Laravel, WordPress, Symfony, CodeIgniter, Vite + React, Node Express ve Python Flask projelerini tek tıkla oluşturur; görsel `.env` editörü sunar. |
| **PHP Eklentileri & Xdebug** | `php.ini` limitlerini düzenleme, eklentileri açıp kapatma ve Xdebug'ı (port `9003`) tek tıkla aktif etme. |
| **Veritabanı & Mailpit** | Veritabanı oluşturma/silme, `.sql` dışa/içe aktarma (`mysqldump`), HeidiSQL & `/phpmyadmin` & `/adminer` erişimi ve yerel e-posta yakalayıcı. |
| **Dinamik Terminal & Ngrok** | Seçili sürümleri `PATH`'e ekleyen terminal ve yerel projeleri HTTPS üzerinden dışarıya paylaşan Ngrok tüneli ([dashboard.ngrok.com](https://dashboard.ngrok.com/get-started/your-authtoken) üzerinden ücretsiz Authtoken alıp uygulama içine yapıştırmanız yeterli). |
| **Otomatik Tam Yedekleme & Geri Yükleme** | Günlük, haftalık, aylık veya özel planla tüm MySQL veritabanlarını, `www/` projelerini ve `etc/` ayarlarını `.zip` olarak yedekler ve tek tıkla geri yükler. |
| **Mobil Test QR & Config Editörü** | Yerel Wi-Fi IP'si ile telefon testi için QR kod ve uygulama içi `httpd`/`nginx`/`my.ini`/`php.ini`/`hosts` düzenleyici. |

---

## 📋 Son Sürüm Notları (v1.6.8)

Tüm sürüm geçmişi için [CHANGELOG.md](CHANGELOG.md) dosyasına bakabilirsiniz:
- **Görev Yöneticisi & Kaynak İzleme:** Uygulamanın ve tüm aktif sunucu servislerinin anlık RAM, CPU ve PID kullanımını izleyin, servisleri tek tıkla sonlandırın.
- **PostgreSQL (v17.2) & MongoDB (v8.0.4):** Tek tıkla kurulum, otomatik cluster başlatma (`initdb`), port ayarları ve terminal `PATH` desteği.
- **Python Flask Quick App:** Hazır Python Flask proje şablonu.
- **Sessiz Güncelleme & Hatırlanan Dil:** Uygulama içi güncellemelerde (`/S`) tekrar dil ve kurulum sihirbazı sormadan sessizce günceller ve uygulamayı yeniden başlatır.
- **Dokümantasyon & SEO:** Laragon tarzı [Başlangıç Rehberi](https://lamascanyon.github.io/lamascanyon/docs/), `sitemap.xml`, JSON-LD ve GitHub topluluk şablonları eklendi.

---

## 🛠️ Geliştirici Kurulumu

```bash
git clone https://github.com/lamascanyon/lamascanyon.git
cd lamascanyon
npm install
npm run dev
```

### Derleme ve `.exe` Paketleme

```bash
npm run typecheck
npm run build
npm run dist
```

---

## 🧱 Teknoloji Yığını

- **Masaüstü Çekirdeği:** Electron + TypeScript
- **Arayüz:** React 19, Vite, Tailwind CSS v4, Lucide Icons
- **Modüler Mimari:** `ServiceManager`, `BinaryManager`, `VhostManager`, `SslManager`, `PackageManager`, `PhpIniManager`, `DatabaseManager`, `QuickAppManager`, `TerminalManager`, `TunnelManager`, `UpdateManager`

---

## 👨‍💻 Geliştirici & Yayımcı

**Uğur ARIKAN** — Erdemli, Mersin  
🌐 Web: [https://www.ugurarikan.com.tr](https://www.ugurarikan.com.tr)  
✉️ E-posta: [mektup@ugurarikan.com.tr](mailto:mektup@ugurarikan.com.tr)  
☕ Destek: [Buy me a coffee](https://buymeacoffee.com/ugurarkn)

## 📄 Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır.
