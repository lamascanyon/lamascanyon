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
    <strong>Linux &amp; Windows Sunucu Dünyası Tek Stüdyoda!</strong><br />
    <em>Apache, Nginx ve IIS Express (.aspx / .NET Core) ile devrim niteliğinde hibrit Windows localhost stüdyosu — Erdemli, Mersin.</em>
  </p>

  <p>
    <a href="https://github.com/lamascanyon/lamascanyon/releases">
      <img src="https://img.shields.io/badge/version-v2.2.4-facc15?style=for-the-badge&labelColor=061428" alt="Version v2.2.4" />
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

> ### ⚡ Piyasada Bir İlk: Linux + Windows Sunucu Tek Pencerede!
> Çoğu yerel sunucu aracı (Laragon, XAMPP, WAMP) yalnızca PHP yığınını çalıştırır. **LamasCanyon**, hem **Linux/Açık Kaynak yığınını** (`Apache 2.4`, `Nginx 1.26`, `PHP 8.x`, `MariaDB / MySQL`, `PostgreSQL 17`, `MongoDB 8`, `Redis`, `Python Flask`) hem de **Windows Sunucu yığınını** (`IIS Express 10.0`, klasik `ASP.NET .aspx`, `web.config`, `ASP.NET Core .NET`) **aynı arayüzde ve aynı `*.test` alan adlarıyla** çalıştıran devrim niteliğinde hibrit bir geliştirme stüdyosudur!

## 🍋 LamasCanyon Nedir? & Hikayemiz

Adını Mersin’in Erdemli ilçesindeki doğa harikası **Lamas Kanyonu (Kayacı Vadisi)**, Toroslar’daki Yüğlük Dağı’ndan doğan **130 km’lik antik Lamos Nehri** ve dünyaca ünlü coğrafi işaretli **Lamas Limonu**’ndan alan **LamasCanyon**; klasik Linux yığınını (**Apache, Nginx, çoklu PHP, MySQL/MariaDB, PostgreSQL, MongoDB, Redis, Memcached, Mailpit**) ve **Windows Sunucu (IIS Express 10, ASP.NET `.aspx`, `.NET Core`)** teknolojilerini **tek pencerede birleştiren devrim niteliğinde, ömür boyu %100 ücretsiz** açık kaynaklı geliştirme stüdyosudur.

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
| **Mini Mod + Tam Stüdyo Modu & 6 Sekmeli Sade Arayüz** | ✅ | Kısmi (Yalnızca Mini) | ❌ |
| **Linux + Windows Bir Arada (Apache + Nginx + IIS Express `.aspx` / `.NET`)** | ✅ | ❌ | ❌ |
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
| **Hibrit Servis Orkestrasyonu (Linux + Windows)** | Apache, Nginx, **IIS Express 10 (`.aspx` / `.NET Core`)**, PHP FastCGI, MySQL/MariaDB, PostgreSQL 17, MongoDB 8, Redis, Memcached ve Mailpit'i tek tıkla başlatma, durdurma ve sistem tepsisi (Tray) yönetimi. |
| **Pencere Replikası (Modern OnTopReplica)** | İstediğiniz açık pencereyi veya ekranı her zaman üstte (`Ctrl+T`), saydam (`%25–%100`), bölge kırpmalı + kayıtlı bölgeli, 4 köşeye yaslanabilen (`↖ ↗ ↙ ↘`), çift tıkla tam ekran (`Esc`), kompakt (`Ctrl+H`), tıklama geçirgen (`Ctrl+G`) ve panoya anlık görüntü (`📸`) kopyalayan canlı önizleme penceresine dönüştürme. |
| **Canlı Görev Yöneticisi (`Private RAM`)** | Uygulama çekirdeği ve yalnızca LamasCanyon'un başlattığı aktif sunucu süreçlerinin gerçek özel bellek (`privateBytes`), CPU ve PID kullanımını izleme, filtreleme ve tek tıkla sonlandırma. |
| **Port Çakışma Çözücü** | Dolu portları (`80`, `3306`, `5432`, `27017` vb.) tutan işlemi (PID ve uygulama adı) tespit eder ve yönetici yetkisiyle (UAC) tek tıkla sonlandırır. |
| **Çoklu Sürüm & Paket Merkezi** | PHP, Apache, Nginx, MySQL, PostgreSQL, MongoDB, Node.js, Python ve Redis sürümleri arasında anında geçiş; resmi `windows.php.net` PHP sürümlerini, **PostgreSQL 17**, **MongoDB 8**, **phpMyAdmin 5 & 6 (PHP 8.4/8.5)**, **Adminer**, **Composer**, **Nginx**, **Redis** ve **Mailpit**'i tek tıkla kurma veya özel `.zip`/klasör ekleme. |
| **Otomatik Virtual Host, Laragon Tarzı HTTPS/SSL & Proje Silme** | `C:\LamasCanyon\www` altındaki projeleri otomatik `*.test` alan adına bağlar, Windows `hosts` dosyasını günceller, **LamasCanyon Root CA** ile hem `localhost` hem `*.test` için **Apache & Nginx HTTPS (`443`)** sertifikalarını otomatik üretir ve tek tıkla proje dosyaları + veritabanı + vhost temizliği yapar. |
| **Quick App & Görsel `.env` Editörü** | Blank PHP, Laravel, WordPress, Symfony, CodeIgniter 4, Tailwind HTML, Vite + React, Node Express ve Python Flask projelerini tek tıkla oluşturur; her proje için görsel `.env` editörü sunar. |
| **PHP Eklentileri & Xdebug** | `php.ini` limitlerini düzenleme, eklentileri açıp kapatma ve Xdebug'ı (port `9003`) tek tıkla aktif etme. |
| **Veritabanı & Mailpit** | Veritabanı oluşturma/silme, `.sql` dışa/içe aktarma (`mysqldump`), HeidiSQL & `/phpmyadmin` & `/adminer` erişimi ve yerel e-posta yakalayıcı (`1025` / `8025`). |
| **Yerleşik Cmder Terminal, Loglar & Ngrok** | Kurulumla gelen **Cmder (`v1.3.26`)** konsol emülatörü (ve seçili PHP, Node, MySQL, Composer, Git sürümleriyle dinamik `PATH`), harici log görüntüleyici ve yerel projeleri HTTPS üzerinden paylaşan Ngrok tüneli. |
| **Otomatik Tam Yedekleme & Geri Yükleme** | Günlük, haftalık, aylık veya özel planla tüm veritabanlarını, `www/` projelerini ve `etc/` ayarlarını `.zip` olarak yedekler ve tek tıkla geri yükler. |
| **Mobil Test QR & Config Editörü** | Yerel Wi-Fi IP'si ile telefon testi için QR kod ve uygulama içi `httpd`/`nginx`/`my.ini`/`php.ini`/`hosts` düzenleyici. |
| **Akıllı Güncelleyici & Duyuru Sistemi** | Sol menüde kalıcı indirme yüzdesi (`%`), GitHub API `HTTP 403` yedek yönlendirmesi, uzaktan duyuru banner'ı (`announcements.json`), hatırlanan kurulum dili, **Fabrika Ayarlarına Sıfırlama** ve iz bırakmayan **Temiz Kaldırma (Uninstaller)**. |
| **Pastel Akdeniz Teması & 6 Dil** | Göz yormayan **Akdeniz Gecesi & Akdeniz Yazı** pastel temaları, renkli tepsi durum noktası ve 6 dil (`TR`, `EN`, `DE`, `ES`, `FR`, `RU`) desteği. |

---

## 📋 Son Sürüm Notları (v2.2.4)

Tüm sürüm geçmişi için [CHANGELOG.md](CHANGELOG.md) dosyasına bakabilirsiniz:
- **Otomatik Laragon Tarzı HTTPS / SSL (`v2.2.4`):** `LamasCanyon Root CA` (X.509 v3 CA) ve `localhost` + `*.test` + `127.0.0.1` SAN sertifikaları açılışta ve **Apache / Nginx** başlatılmadan önce otomatik üretilir; **Nginx HTTPS (`listen 443 ssl`)** desteği eklendi.
- **Yerleşik Cmder Terminal (`v2.1.4`):** **Cmder v1.3.26** (`cmder_mini.zip`) kurulum paketine dahil edildi; **Terminal** butonu doğrudan Cmder'ı dinamik `PATH` ortamıyla açar.
- **Mini Mod & Tam Stüdyo Modu (`v2.1.0–v2.1.1`):** Tek tıkla `520×320` kompakt kontrol paneli (**Mini Mod**) ve 6 sekmeli **Tam Stüdyo Modu** arasında geçiş.
- **Global Windows `PATH` & Xdebug Koruması (`v2.0.0`):** Tek tıkla Windows kullanıcı `PATH`'ine ekleme ve Xdebug port `9000` çakışma koruması.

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
