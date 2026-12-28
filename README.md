<div align="center">
  <img src="public/logo.png" alt="LamasCanyon Logo" width="110" />
  <h1>LamasCanyon</h1>
  <p>
    <strong>Akdeniz'in İncisi Mersin & Erdemli'den ilham alan, Limon ve Yaz temalı taşınabilir Windows localhost stüdyosu.</strong><br />
    <em>Modern, portable Windows localhost development studio — inspired by Erdemli, Mersin.</em>
  </p>

  <p>
    <a href="https://github.com/lamascanyon/lamascanyon/releases">
      <img src="https://img.shields.io/badge/version-v1.5.7-facc15?style=for-the-badge&labelColor=061428" alt="Version v1.5.7" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/license-MIT-06b6d4?style=for-the-badge&labelColor=061428" alt="MIT License" />
    </a>
    <img src="https://img.shields.io/badge/platform-Windows%20x64-0ea5e9?style=for-the-badge&labelColor=061428" alt="Windows x64" />
    <img src="https://img.shields.io/badge/built%20with-Electron%20%2B%20React%20%2B%20TS-6366f1?style=for-the-badge&labelColor=061428" alt="Electron + React + TS" />
  </p>

  <p>
    <a href="#-indirme-download">İndir (.exe)</a> •
    <a href="#-özellikler">Özellikler</a> •
    <a href="#-geliştirici-kurulumu">Kurulum</a> •
    <a href="#-geliştirici--yayımcı">Hakkında</a>
  </p>
</div>

---

## 🍋 LamasCanyon Nedir?

Adını Erdemli'nin doğal harikası **Lamas Kanyonu**, antik su kemerleri ve dünyaca ünlü coğrafi işaretli **Lamas Limonu**'ndan alan **LamasCanyon**; **Apache, Nginx, çoklu PHP (NTS & TS), MySQL/MariaDB, Redis, Memcached ve Mailpit** servislerini taşınabilir bir `bin/` dizini üzerinden yöneten açık kaynaklı Windows localhost geliştirme stüdyosudur.

---

## 📥 İndirme (Download)

Hazır Windows kurulum (`Setup`) `.exe` dosyasını **[Releases](https://github.com/lamascanyon/lamascanyon/releases/latest)** sayfasından indirebilirsiniz.

> Uygulama açılışında yeni sürüm yayınlandığında otomatik bildirim alırsınız.  
> Free code signing provided by [SignPath.io](https://signpath.io), using a certificate by [SignPath Foundation](https://signpath.org).

---

## ✨ Özellikler

| Modül | Açıklama |
| :--- | :--- |
| **Servis Orkestrasyonu** | Apache, Nginx, PHP FastCGI, MySQL/MariaDB, Redis, Memcached ve Mailpit'i tek tıkla başlatma, durdurma ve sistem tepsisi (Tray) yönetimi. |
| **Port Çakışma Çözücü** | Dolu portları (`80`, `3306` vb.) tutan işlemi (PID ve uygulama adı) tespit eder ve tek tıkla sonlandırmanızı sağlar. |
| **Çoklu Sürüm & Paket Merkezi** | PHP, Apache, Nginx, MySQL, Node.js, Python ve Redis sürümleri arasında anında geçiş; resmi `windows.php.net` PHP sürümlerini, **phpMyAdmin**, **Adminer**, **Composer**, **Nginx**, **Redis** ve **Mailpit**'i tek tıkla kurma. |
| **Otomatik Virtual Host & SSL** | `www/` altındaki projeleri otomatik `*.test` alan adına bağlar, Windows `hosts` dosyasını günceller ve yerel Root CA ile HTTPS sertifikası üretir. |
| **Quick App & `.env` Editörü** | Blank PHP, Laravel, WordPress, Vite + React ve Node Express projelerini tek tıkla oluşturur; her proje için görsel `.env` editörü ve tek tıkla DB/Mailpit ayarı sunar. |
| **PHP Eklentileri & Xdebug** | `php.ini` limitlerini düzenleme, eklentileri açıp kapatma ve Xdebug'ı (port `9003`) tek tıkla aktif etme. |
| **Veritabanı & Mailpit** | Veritabanı oluşturma/silme, `.sql` dışa/içe aktarma (`mysqldump`), HeidiSQL & `/phpmyadmin` & `/adminer` erişimi ve yerel e-posta yakalayıcı. |
| **Dinamik Terminal & Ngrok** | Seçili sürümleri `PATH`'e ekleyen terminal ve yerel projeleri HTTPS üzerinden dışarıya paylaşan Ngrok tüneli ([dashboard.ngrok.com](https://dashboard.ngrok.com/get-started/your-authtoken) üzerinden ücretsiz Authtoken alıp uygulama içine yapıştırmanız yeterli). |
| **Otomatik Tam Yedekleme & Geri Yükleme** | Günlük, haftalık, aylık veya özel planla tüm MySQL veritabanlarını, `www/` projelerini ve `etc/` ayarlarını `.zip` olarak yedekler ve tek tıkla geri yükler. |
| **Mobil Test QR & Config Editörü** | Yerel Wi-Fi IP'si ile telefon testi için QR kod ve uygulama içi `httpd`/`nginx`/`my.ini`/`php.ini`/`hosts` düzenleyici. |

---

## 📋 Son Sürüm Notları (v1.5.7)

Tüm sürüm geçmişi için [CHANGELOG.md](CHANGELOG.md) dosyasına bakabilirsiniz:
- **Planlı Tam Yedekleme & Geri Yükleme:** Veritabanları, projeler ve ayarlar için otomatik `.zip` yedekleme ve tek tıkla geri yükleme.
- **30 Dakikada Bir Güncelleme Kontrolü:** Arka planda otomatik sürüm kontrolü ve uygulama içi UAC uyumlu kurulum.
- **Standart Kurulum (`C:\LamasCanyon`):** Her bilgisayarda aynı dizin yapısı, tek dil seçimli NSIS Setup ve PowerShell UAC Port Çözücü.
- **Mobil QR, Config Editörü & Ngrok Rehberi:** Dahili dosya editörü, mobil test QR kodu ve uygulama içi Ngrok Authtoken kurulumu.
| **Akdeniz Teması** | **Akdeniz Gecesi & Limon Işıltısı** ile **Akdeniz Yazı (Gündüz)** tema desteği. |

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
