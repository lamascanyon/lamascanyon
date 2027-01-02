import type { Lang } from './i18n';
import { getActiveCustomXsValue } from './customI18n';

export type MultiLang = Record<Lang, string>;

export function L(lang: Lang, m: MultiLang): string {
  const custom = getActiveCustomXsValue(m.en);
  if (custom) return custom;
  return m[lang] || m.en;
}

export function getSavedLang(): Lang {
  const saved = localStorage.getItem('lamas-lang') as Lang | null;
  if (saved && ['tr', 'en', 'de', 'es', 'fr', 'ru'].includes(saved)) return saved;
  const sys = (navigator.language || 'en').slice(0, 2).toLowerCase() as Lang;
  return ['tr', 'en', 'de', 'es', 'fr', 'ru'].includes(sys) ? sys : 'en';
}

export const XS = {
  // Shell / App.tsx
  ready: { tr: 'Hazır', en: 'Ready', de: 'Bereit', es: 'Listo', fr: 'Prêt', ru: 'Готово' },
  expandMenu: { tr: 'Menüyü Genişlet', en: 'Expand Sidebar', de: 'Menü erweitern', es: 'Expandir menú', fr: 'Déplier le menu', ru: 'Развернуть меню' },
  collapseMenu: { tr: 'Menüyü Daralt', en: 'Collapse Sidebar', de: 'Menü einklappen', es: 'Contraer menú', fr: 'Réduire le menu', ru: 'Свернуть меню' },
  cmdPaletteTitle: { tr: 'Hızlı Komut Paleti (Ctrl+K)', en: 'Quick Command Palette (Ctrl+K)', de: 'Befehlspalette (Strg+K)', es: 'Paleta de comandos (Ctrl+K)', fr: 'Palette de commandes (Ctrl+K)', ru: 'Палитра команд (Ctrl+K)' },
  cmdBtn: { tr: 'Komut', en: 'Command', de: 'Befehl', es: 'Comando', fr: 'Commande', ru: 'Команда' },
  miniModeTip: { tr: 'Mini Mod (Kompakt Panel)', en: 'Mini Mode (Compact Panel)', de: 'Mini-Modus (Kompakt)', es: 'Modo Mini (Compacto)', fr: 'Mode Mini (Compact)', ru: 'Мини-режим (Компакт)' },
  fullStudioTip: { tr: 'Tam Stüdyo Moduna Dön', en: 'Back to Full Studio', de: 'Zum Voll-Studio', es: 'Volver al Estudio completo', fr: 'Retour au Studio complet', ru: 'Полный режим студии' },
  minimizeTip: { tr: 'Simge Durumuna Küçült', en: 'Minimize', de: 'Minimieren', es: 'Minimizar', fr: 'Réduire', ru: 'Свернуть' },
  maximizeTip: { tr: 'Ekranı Kapla', en: 'Maximize', de: 'Maximieren', es: 'Maximizar', fr: 'Agrandir', ru: 'Развернуть' },
  restoreTip: { tr: 'Önceki Boyut', en: 'Restore Size', de: 'Wiederherstellen', es: 'Restaurar', fr: 'Restaurer', ru: 'Восстановить' },
  closeTip: { tr: 'Kapat', en: 'Close', de: 'Schließen', es: 'Cerrar', fr: 'Fermer', ru: 'Закрыть' },
  resizeMenuTip: { tr: 'Menü genişliğini sürükleyerek ayarla', en: 'Drag to resize sidebar', de: 'Ziehen zum Ändern der Breite', es: 'Arrastra para ajustar el ancho', fr: 'Glisser pour redimensionner', ru: 'Потяните для изменения ширины' },
  downloadBtn: { tr: 'İndir', en: 'Download', de: 'Laden', es: 'Descargar', fr: 'Télécharger', ru: 'Скачать' },
  updateErr: { tr: 'Güncelleme hatası', en: 'Update error', de: 'Update-Fehler', es: 'Error de actualización', fr: 'Erreur de mise à jour', ru: 'Ошибка обновления' },
  manualDownload: { tr: 'Manuel İndir', en: 'Manual Download', de: 'Manuell laden', es: 'Descarga manual', fr: 'Téléchargement manuel', ru: 'Скачать вручную' },
  updateNow: { tr: 'Şimdi Güncelle', en: 'Update Now', de: 'Jetzt aktualisieren', es: 'Actualizar ahora', fr: 'Mettre à jour', ru: 'Обновить сейчас' },
  updateShort: { tr: 'Güncelle', en: 'Update', de: 'Update', es: 'Actualizar', fr: 'Mettre à jour', ru: 'Обновить' },
  themeTip: { tr: 'Tema: Sistem (Windows) / Akdeniz Gecesi / Akdeniz Yazı', en: 'Theme: System (Windows) / Mediterranean Night / Summer', de: 'Design: System / Nacht / Sommer', es: 'Tema: Sistema / Noche / Verano', fr: 'Thème : Système / Nuit / Été', ru: 'Тема: Система / Ночь / Лето' },
  factoryResetToast: { tr: 'Tüm ayarlar fabrika varsayılanlarına sıfırlandı.', en: 'All settings reset to factory defaults.', de: 'Alle Einstellungen zurückgesetzt.', es: 'Ajustes restablecidos de fábrica.', fr: 'Paramètres réinitialisés.', ru: 'Настройки сброшены по умолчанию.' },
  bundledInstalledToast: { tr: 'Yerleşik servisler C:\\LamasCanyon\\bin altına kuruldu.', en: 'Built-in services installed to C:\\LamasCanyon\\bin.', de: 'Integrierte Dienste unter C:\\LamasCanyon\\bin installiert.', es: 'Servicios integrados instalados en C:\\LamasCanyon\\bin.', fr: 'Services intégrés installés dans C:\\LamasCanyon\\bin.', ru: 'Встроенные сервисы установлены в C:\\LamasCanyon\\bin.' },
  siteDeletedToast: { tr: 'projesi, dosyaları ve veritabanı silindi; servisler durduruldu.', en: 'project, files, and database deleted; services stopped.', de: 'Projekt, Dateien & DB gelöscht; Dienste gestoppt.', es: 'proyecto, archivos y BD eliminados; servicios detenidos.', fr: 'projet, fichiers et BDD supprimés ; services arrêtés.', ru: 'проект, файлы и БД удалены; сервисы остановлены.' },

  // Command Palette
  cmdPlaceholder: { tr: 'Komut, proje (*.test), sekme veya PHP sürümü ara...', en: 'Search command, project (*.test), tab, or PHP version...', de: 'Befehl, Projekt (*.test), Tab oder PHP-Version suchen...', es: 'Buscar comando, proyecto (*.test), pestaña o PHP...', fr: 'Rechercher une commande, projet (*.test), onglet ou PHP...', ru: 'Поиск команды, проекта (*.test), вкладки или PHP...' },
  cmdEmpty: { tr: 'Eşleşen komut bulunamadı.', en: 'No matching command found.', de: 'Kein passender Befehl gefunden.', es: 'No se encontraron comandos.', fr: 'Aucune commande trouvée.', ru: 'Команды не найдены.' },
  cmdStartAllSub: { tr: 'Apache/Nginx, PHP, MySQL & Mailpit', en: 'Apache/Nginx, PHP, MySQL & Mailpit', de: 'Apache/Nginx, PHP, MySQL & Mailpit', es: 'Apache/Nginx, PHP, MySQL & Mailpit', fr: 'Apache/Nginx, PHP, MySQL & Mailpit', ru: 'Apache/Nginx, PHP, MySQL и Mailpit' },
  cmdStopAllSub: { tr: 'Çalışan tüm sunucu süreçlerini durdur', en: 'Stop all running server processes', de: 'Alle laufenden Serverprozesse stoppen', es: 'Detener todos los procesos del servidor', fr: 'Arrêter tous les serveurs actifs', ru: 'Остановить все процессы серверов' },
  cmdTermTitle: { tr: 'Cmder Terminal Aç', en: 'Open Cmder Terminal', de: 'Cmder-Terminal öffnen', es: 'Abrir terminal Cmder', fr: 'Ouvrir le terminal Cmder', ru: 'Открыть терминал Cmder' },
  cmdRootTitle: { tr: 'Root (www) Klasörünü Aç', en: 'Open Root (www) Folder', de: 'Root-Ordner (www) öffnen', es: 'Abrir carpeta Root (www)', fr: 'Ouvrir le dossier Root (www)', ru: 'Открыть папку Root (www)' },
  cmdSwitchFull: { tr: 'Tam Stüdyo Moduna Geç', en: 'Switch to Full Studio Mode', de: 'Zum Voll-Studio wechseln', es: 'Cambiar a Estudio completo', fr: 'Passer en mode Studio complet', ru: 'Перейти в полный режим' },
  cmdSwitchMini: { tr: 'Mini Moda Geç (520×320)', en: 'Switch to Mini Mode (520×320)', de: 'Zum Mini-Modus wechseln (520×320)', es: 'Cambiar a Modo Mini (520×320)', fr: 'Passer en mode Mini (520×320)', ru: 'Перейти в мини-режим (520×320)' },
  cmdSslTitle: { tr: 'SSL Root CA Güvenilir Yap', en: 'Trust SSL Root CA', de: 'SSL Root CA vertrauen', es: 'Confiar en SSL Root CA', fr: 'Approuver SSL Root CA', ru: 'Доверять SSL Root CA' },
  cmdSslSub: { tr: 'HTTPS yeşil kilit için Windows kök sertifikası', en: 'Windows root certificate for HTTPS padlock', de: 'Windows-Stammzertifikat für HTTPS', es: 'Certificado raíz de Windows para HTTPS', fr: 'Certificat racine Windows pour HTTPS', ru: 'Корневой сертификат Windows для HTTPS' },
  cmdSyncSub: { tr: '*.test alan adlarını güncelle', en: 'Update *.test virtual hosts', de: '*.test-Domains aktualisieren', es: 'Actualizar dominios *.test', fr: 'Mettre à jour les domaines *.test', ru: 'Обновить домены *.test' },
  cmdCheckUpd: { tr: 'Güncellemeleri Kontrol Et', en: 'Check for Updates', de: 'Nach Updates suchen', es: 'Buscar actualizaciones', fr: 'Vérifier les mises à jour', ru: 'Проверить обновления' },
  cmdPhpSwitch: { tr: 'Geçiş Yap', en: 'Switch', de: 'Wechseln', es: 'Cambiar', fr: 'Basculer', ru: 'Переключить' },
  cmdOpen: { tr: 'Aç', en: 'Open', de: 'Öffnen', es: 'Abrir', fr: 'Ouvrir', ru: 'Открыть' },
  cmdOpenVsCode: { tr: "VS Code'da Aç", en: 'Open in VS Code', de: 'In VS Code öffnen', es: 'Abrir en VS Code', fr: 'Ouvrir dans VS Code', ru: 'Открыть в VS Code' },

  // Dashboard
  quickProjects: { tr: 'Hızlı Projeler (*.test)', en: 'Quick Projects (*.test)', de: 'Schnellprojekte (*.test)', es: 'Proyectos rápidos (*.test)', fr: 'Projets rapides (*.test)', ru: 'Быстрые проекты (*.test)' },
  projectCount: { tr: 'proje', en: 'projects', de: 'Projekte', es: 'proyectos', fr: 'projets', ru: 'проектов' },
  openInVsCodeTip: { tr: 'VS Code ile Aç', en: 'Open in VS Code', de: 'In VS Code öffnen', es: 'Abrir en VS Code', fr: 'Ouvrir dans VS Code', ru: 'Открыть в VS Code' },
  openInCmderTip: { tr: 'Cmder Terminalde Aç', en: 'Open in Cmder Terminal', de: 'In Cmder öffnen', es: 'Abrir en Cmder', fr: 'Ouvrir dans Cmder', ru: 'Открыть в Cmder' },
  chooseFolder: { tr: 'Klasör Seç', en: 'Choose Folder', de: 'Ordner wählen', es: 'Elegir carpeta', fr: 'Choisir un dossier', ru: 'Выбрать папку' },
  chooseZip: { tr: '.zip Seç', en: 'Choose .zip', de: '.zip wählen', es: 'Elegir .zip', fr: 'Choisir un .zip', ru: 'Выбрать .zip' },

  // PhpView
  bundledReady: { tr: 'Yerleşik Servisler Kurulu', en: 'Built-in Services Installed', de: 'Integrierte Dienste installiert', es: 'Servicios integrados instalados', fr: 'Services intégrés installés', ru: 'Встроенные сервисы установлены' },
  installBundledBtn: { tr: 'Yerleşik Servisleri Kur (PHP + Nginx + MySQL)', en: 'Install Built-in Services (PHP + Nginx + MySQL)', de: 'Integrierte Dienste installieren (PHP + Nginx + MySQL)', es: 'Instalar servicios integrados (PHP + Nginx + MySQL)', fr: 'Installer les services intégrés (PHP + Nginx + MySQL)', ru: 'Установить встроенные сервисы (PHP + Nginx + MySQL)' },
  bundledInstalledMsg: { tr: 'Yerleşik servisler (PHP, Nginx, MySQL 8.4, Composer, Mailpit, phpMyAdmin 6) kuruldu.', en: 'Built-in services (PHP, Nginx, MySQL 8.4, Composer, Mailpit, phpMyAdmin 6) installed.', de: 'Integrierte Dienste installiert.', es: 'Servicios integrados instalados.', fr: 'Services intégrés installés.', ru: 'Встроенные сервисы установлены.' },
  phpInstalledMsg: { tr: 'PHP kuruldu', en: 'PHP installed', de: 'PHP installiert', es: 'PHP instalado', fr: 'PHP installé', ru: 'PHP установлен' },
  xdebugToggledOn: { tr: 'Xdebug açıldı (port 9003).', en: 'Xdebug enabled (port 9003).', de: 'Xdebug aktiviert (Port 9003).', es: 'Xdebug activado (puerto 9003).', fr: 'Xdebug activé (port 9003).', ru: 'Xdebug включён (порт 9003).' },
  xdebugToggledOff: { tr: 'Xdebug kapatıldı (port 9003).', en: 'Xdebug disabled (port 9003).', de: 'Xdebug deaktiviert (Port 9003).', es: 'Xdebug desactivado (puerto 9003).', fr: 'Xdebug désactivé (port 9003).', ru: 'Xdebug отключён (порт 9003).' },

  // TerminalLogsView
  exitCode: { tr: 'Çıkış kodu', en: 'Exit code', de: 'Exit-Code', es: 'Código de salida', fr: 'Code de sortie', ru: 'Код выхода' },
  noLogsYet: { tr: 'Henüz log kaydı yok.', en: 'No log entries yet.', de: 'Noch keine Log-Einträge.', es: 'Aún no hay registros.', fr: 'Aucune entrée de journal.', ru: 'Записей лога пока нет.' },

  // AboutView
  docsLabel: { tr: 'Dokümantasyon', en: 'Documentation', de: 'Dokumentation', es: 'Documentación', fr: 'Documentation', ru: 'Документация' },
  webDbStack: { tr: 'Web & Veritabanı Yığını', en: 'Web & Database Stack', de: 'Web- & Datenbank-Stack', es: 'Stack Web y Bases de Datos', fr: 'Stack Web & Bases de données', ru: 'Веб- и БД-стек' },
  devToolsLabel: { tr: 'Geliştirici Araçları', en: 'Developer Tools', de: 'Entwicklerwerkzeuge', es: 'Herramientas de desarrollo', fr: 'Outils de développement', ru: 'Инструменты разработчика' },
  turkeyLabel: { tr: 'Erdemli, Mersin — Türkiye', en: 'Erdemli, Mersin — Turkey', de: 'Erdemli, Mersin — Türkei', es: 'Erdemli, Mersin — Turquía', fr: 'Erdemli, Mersin — Turquie', ru: 'Эрдемли, Мерсин — Турция' },

  // TaskManagerView
  tmTitle: { tr: 'Görev Yöneticisi & Kaynak Kullanımı', en: 'Task Manager & Resource Monitor', de: 'Task-Manager & Ressourcen', es: 'Administrador de tareas y recursos', fr: 'Gestionnaire de tâches et ressources', ru: 'Диспетчер задач и ресурсов' },
  tmSub: { tr: 'Yalnızca LamasCanyon arayüzü ve başlattığı sunucu servislerinin gerçek özel bellek (Private RAM) ve CPU kullanımı.', en: 'Real unshared memory (Private RAM) and CPU usage of LamasCanyon and its managed server processes.', de: 'Echter Private-RAM- und CPU-Verbrauch von LamasCanyon und seinen Diensten.', es: 'Uso real de memoria (Private RAM) y CPU de LamasCanyon y sus servicios.', fr: 'Mémoire privée réelle (Private RAM) et CPU de LamasCanyon et ses services.', ru: 'Реальное использование памяти (Private RAM) и ЦП LamasCanyon и его сервисов.' },
  tmLive: { tr: 'Canlı (3s)', en: 'Live (3s)', de: 'Live (3s)', es: 'En vivo (3s)', fr: 'En direct (3s)', ru: 'Онлайн (3с)' },
  tmPaused: { tr: 'Duraklatıldı', en: 'Paused', de: 'Pausiert', es: 'Pausado', fr: 'En pause', ru: 'Пауза' },
  tmRefresh: { tr: 'Yenile', en: 'Refresh', de: 'Aktualisieren', es: 'Actualizar', fr: 'Actualiser', ru: 'Обновить' },
  tmTotalRam: { tr: 'LamasCanyon Toplam RAM', en: 'LamasCanyon Total RAM', de: 'LamasCanyon Gesamt-RAM', es: 'RAM total de LamasCanyon', fr: 'RAM totale LamasCanyon', ru: 'Всего RAM LamasCanyon' },
  tmSysShare: { tr: 'Sistem belleğinin %{pct}’i', en: '{pct}% of system memory', de: '{pct}% des Systemspeichers', es: '{pct}% de la memoria del sistema', fr: '{pct}% de la mémoire système', ru: '{pct}% системной памяти' },
  tmCpuTitle: { tr: 'Uygulama CPU Kullanımı', en: 'App CPU Usage', de: 'App-CPU-Auslastung', es: 'Uso de CPU de la app', fr: 'Utilisation CPU', ru: 'Нагрузка ЦП' },
  tmCores: { tr: 'Çekirdek', en: 'Cores', de: 'Kerne', es: 'Núcleos', fr: 'Cœurs', ru: 'Ядер' },
  tmActiveProcs: { tr: 'Aktif Süreçler', en: 'Active Processes', de: 'Aktive Prozesse', es: 'Procesos activos', fr: 'Processus actifs', ru: 'Активные процессы' },
  tmSysMem: { tr: 'Sistem Belleği (PC)', en: 'System Memory (PC)', de: 'Systemspeicher (PC)', es: 'Memoria del sistema (PC)', fr: 'Mémoire système (PC)', ru: 'Системная память (ПК)' },
  tmInUse: { tr: '%{pct} kullanımda', en: '{pct}% in use', de: '{pct}% belegt', es: '{pct}% en uso', fr: '{pct}% utilisé', ru: '{pct}% занято' },
  tmAll: { tr: 'Tümü', en: 'All', de: 'Alle', es: 'Todos', fr: 'Tous', ru: 'Все' },
  tmServices: { tr: 'Sunucu Servisleri', en: 'Server Services', de: 'Serverdienste', es: 'Servicios de servidor', fr: 'Services serveur', ru: 'Сервисы сервера' },
  tmAppUi: { tr: 'LamasCanyon Arayüz', en: 'LamasCanyon UI', de: 'LamasCanyon UI', es: 'Interfaz LamasCanyon', fr: 'Interface LamasCanyon', ru: 'Интерфейс LamasCanyon' },
  tmSort: { tr: 'Sırala:', en: 'Sort:', de: 'Sortieren:', es: 'Ordenar:', fr: 'Trier :', ru: 'Сортировка:' },
  tmSortMem: { tr: 'RAM (Yüksekten Düşüğe)', en: 'RAM (High to Low)', de: 'RAM (Absteigend)', es: 'RAM (Mayor a menor)', fr: 'RAM (Décroissant)', ru: 'RAM (по убыванию)' },
  tmSortCpu: { tr: 'CPU Süresi', en: 'CPU Time', de: 'CPU-Zeit', es: 'Tiempo de CPU', fr: 'Temps CPU', ru: 'Время ЦП' },
  tmSortPid: { tr: 'PID Numarası', en: 'PID Number', de: 'PID-Nummer', es: 'Número PID', fr: 'Numéro PID', ru: 'Номер PID' },
  tmColProc: { tr: 'İşlem / Servis', en: 'Process / Service', de: 'Prozess / Dienst', es: 'Proceso / Servicio', fr: 'Processus / Service', ru: 'Процесс / Сервис' },
  tmColCat: { tr: 'Kategori', en: 'Category', de: 'Kategorie', es: 'Categoría', fr: 'Catégorie', ru: 'Категория' },
  tmColRam: { tr: 'RAM Kullanımı', en: 'RAM Usage', de: 'RAM-Nutzung', es: 'Uso de RAM', fr: 'Utilisation RAM', ru: 'Память RAM' },
  tmColAct: { tr: 'İşlem', en: 'Action', de: 'Aktion', es: 'Acción', fr: 'Action', ru: 'Действие' },
  tmStop: { tr: 'Sonlandır', en: 'Stop', de: 'Beenden', es: 'Detener', fr: 'Arrêter', ru: 'Остановить' },
  tmCore: { tr: 'Çekirdek', en: 'Core', de: 'Kern', es: 'Núcleo', fr: 'Noyau', ru: 'Ядро' },
  tmEmpty: { tr: 'Aktif işlem bulunamadı.', en: 'No active processes found.', de: 'Keine aktiven Prozesse.', es: 'No hay procesos activos.', fr: 'Aucun processus actif.', ru: 'Активные процессы не найдены.' },
  tmSvcBadge: { tr: 'Servis', en: 'Service', de: 'Dienst', es: 'Servicio', fr: 'Service', ru: 'Сервис' },
  tmAppBadge: { tr: 'Uygulama', en: 'App', de: 'App', es: 'App', fr: 'App', ru: 'Приложение' },

  // ReplicaView
  repTitle: { tr: 'Pencere Replikası (Modern OnTopReplica)', en: 'Window Replica (Modern OnTopReplica)', de: 'Fenster-Replik (OnTopReplica)', es: 'Réplica de ventana (OnTopReplica)', fr: 'Réplique de fenêtre (OnTopReplica)', ru: 'Реплика окна (OnTopReplica)' },
  repSub: { tr: 'İstediğiniz açık pencereyi veya ekranı her zaman üstte kalan, saydam, kırpılabilir ve tıklama geçirgen canlı önizleme penceresine dönüştürün.', en: 'Float any open window or screen always-on-top with opacity, cropping, and click-through.', de: 'Halten Sie jedes Fenster oder jeden Bildschirm transparent und zuschneidbar im Vordergrund.', es: 'Mantén cualquier ventana o pantalla siempre visible, transparente y recortable.', fr: 'Gardez toute fenêtre ou écran toujours au premier plan avec transparence et recadrage.', ru: 'Закрепите любое окно или экран поверх всех окон с прозрачностью и обрезкой.' },
  repCloseAll: { tr: 'Tümünü Kapat', en: 'Close All', de: 'Alle schließen', es: 'Cerrar todo', fr: 'Tout fermer', ru: 'Закрыть все' },
  repRefresh: { tr: 'Pencereleri Yenile', en: 'Refresh Windows', de: 'Fenster aktualisieren', es: 'Actualizar ventanas', fr: 'Actualiser les fenêtres', ru: 'Обновить окна' },
  repSearch: { tr: 'Açık pencere veya ekran ara (ör. Chrome, VS Code, Terminal)...', en: 'Search open window or screen (e.g. Chrome, VS Code, Terminal)...', de: 'Fenster oder Bildschirm suchen...', es: 'Buscar ventana o pantalla...', fr: 'Rechercher une fenêtre ou un écran...', ru: 'Поиск окна или экрана...' },
  repTopMost: { tr: 'Her Zaman Üstte Başlat', en: 'Start Always-on-Top', de: 'Immer im Vordergrund starten', es: 'Iniciar siempre visible', fr: 'Toujours au premier plan', ru: 'Запускать поверх всех окон' },
  repOpacity: { tr: 'Saydamlık', en: 'Opacity', de: 'Transparenz', es: 'Opacidad', fr: 'Opacité', ru: 'Прозрачность' },
  repScreen: { tr: 'Ekran', en: 'Screen', de: 'Bildschirm', es: 'Pantalla', fr: 'Écran', ru: 'Экран' },
  repWindow: { tr: 'Pencere', en: 'Window', de: 'Fenster', es: 'Ventana', fr: 'Fenêtre', ru: 'Окно' },
  repOpenBtn: { tr: 'Replikayı Aç', en: 'Open Replica', de: 'Replik öffnen', es: 'Abrir réplica', fr: 'Ouvrir la réplique', ru: 'Открыть реплику' },
  repEmpty: { tr: 'Eşleşen açık pencere bulunamadı. Yenile butonuna tıklayarak tekrar tarayabilirsiniz.', en: 'No matching open windows found. Click Refresh to scan again.', de: 'Keine passenden Fenster gefunden.', es: 'No se encontraron ventanas.', fr: 'Aucune fenêtre correspondante.', ru: 'Подходящие окна не найдены.' },

  // SettingsView
  cfgEditorTab: { tr: 'Config Editörü', en: 'Config Editor', de: 'Config-Editor', es: 'Editor de Config', fr: 'Éditeur Config', ru: 'Редактор конфигов' },
  accentLabel: { tr: 'Vurgu Rengi (Accent)', en: 'Accent Color', de: 'Akzentfarbe', es: 'Color de acento', fr: 'Couleur d’accent', ru: 'Акцентный цвет' },
  accentLemon: { tr: 'Lamas Limonu', en: 'Lamas Lemon', de: 'Lamas Zitrone', es: 'Limón Lamas', fr: 'Citron Lamas', ru: 'Лимон Ламас' },
  accentSky: { tr: 'Turkuaz', en: 'Turquoise', de: 'Türkis', es: 'Turquesa', fr: 'Turquoise', ru: 'Бирюзовый' },
  accentEmerald: { tr: 'Zümrüt', en: 'Emerald', de: 'Smaragd', es: 'Esmeralda', fr: 'Émeraude', ru: 'Изумрудный' },
  accentViolet: { tr: 'Lavanta', en: 'Lavender', de: 'Lavendel', es: 'Lavanda', fr: 'Lavande', ru: 'Лаванда' },
  pathDesc: { tr: 'PHP, Composer, MySQL, Node ve Python araçlarını tüm terminallerde kullanın.', en: 'Use PHP, Composer, MySQL, Node, and Python tools in all terminals.', de: 'PHP, Composer, MySQL, Node und Python in allen Terminals nutzen.', es: 'Usa PHP, Composer, MySQL, Node y Python en cualquier terminal.', fr: 'Utilisez PHP, Composer, MySQL, Node et Python dans tous les terminaux.', ru: 'Используйте PHP, Composer, MySQL, Node и Python в любом терминале.' },
  pathAdd: { tr: "Windows PATH'e Ekle", en: 'Add to Windows PATH', de: 'Zum Windows PATH hinzufügen', es: 'Añadir a Windows PATH', fr: 'Ajouter au PATH Windows', ru: 'Добавить в Windows PATH' },
  pathRemove: { tr: "PATH'ten Kaldır", en: 'Remove from PATH', de: 'Aus PATH entfernen', es: 'Quitar de PATH', fr: 'Retirer du PATH', ru: 'Удалить из PATH' },
  resetTitle: { tr: 'Tüm Ayarları Sıfırla (Fabrika Ayarları)', en: 'Reset All Settings (Factory Defaults)', de: 'Auf Werkseinstellungen zurücksetzen', es: 'Restablecer todos los ajustes', fr: 'Réinitialiser tous les paramètres', ru: 'Сбросить все настройки' },
  resetDesc: { tr: 'Uygulama ilk kez kurulmuş gibi tüm ayarları, portları, servis tercihlerini ve tanıtım turunu sıfırlar.', en: 'Resets all settings, ports, service preferences, and onboarding tour to initial defaults.', de: 'Setzt alle Einstellungen, Ports und das Onboarding zurück.', es: 'Restablece puertos, preferencias y el tour inicial.', fr: 'Réinitialise tous les ports, préférences et la visite guidée.', ru: 'Сбрасывает все настройки, порты и начальный тур.' },
  resetBtn: { tr: 'Tüm Ayarları Sıfırla', en: 'Reset All Settings', de: 'Alles zurücksetzen', es: 'Restablecer todo', fr: 'Tout réinitialiser', ru: 'Сбросить всё' },
  resetConfirmTitle: { tr: 'Tüm Ayarları Sıfırlamak İstediğinize Emin Misiniz?', en: 'Are You Sure You Want to Reset All Settings?', de: 'Wirklich alle Einstellungen zurücksetzen?', es: '¿Seguro que deseas restablecer todo?', fr: 'Voulez-vous vraiment tout réinitialiser ?', ru: 'Вы уверены, что хотите сбросить настройки?' },
  resetConfirmLead: { tr: 'Bu işlem geri alınamaz. Devam ettiğinizde:', en: 'This action cannot be undone. When you continue:', de: 'Dieser Vorgang kann nicht rückgängig gemacht werden:', es: 'Esta acción no se puede deshacer. Al continuar:', fr: 'Cette action est irréversible. En continuant :', ru: 'Это действие необратимо. При продолжении:' },
  resetBullet1: { tr: 'Çalışan tüm sunucu servisleri durdurulur.', en: 'All running server services are stopped.', de: 'Alle laufenden Dienste werden gestoppt.', es: 'Se detienen todos los servicios en ejecución.', fr: 'Tous les serveurs actifs sont arrêtés.', ru: 'Все запущенные серверы будут остановлены.' },
  resetBullet2: { tr: 'Portlar, aktif sürüm seçimleri, otomatik yedekleme planları, dil ve tema tercihleri sıfırlanır.', en: 'Ports, active versions, backup schedules, language, and theme preferences are reset.', de: 'Ports, aktive Versionen, Backup-Pläne, Sprache und Design werden zurückgesetzt.', es: 'Se restablecen puertos, versiones, copias, idioma y tema.', fr: 'Ports, versions, sauvegardes, langue et thème sont réinitialisés.', ru: 'Сбрасываются порты, версии, бэкапы, язык и тема.' },
  resetBullet3: { tr: 'Oluşturulmuş Apache/Nginx/SSL yapılandırmaları temizlenir ve ilk kurulum tanıtım turu yeniden başlatılır.', en: 'Generated Apache/Nginx/SSL configs are cleared and the onboarding tour restarts.', de: 'Generierte Apache/Nginx/SSL-Configs werden bereinigt.', es: 'Se limpian las configs Apache/Nginx/SSL y se reinicia el tour.', fr: 'Les configs Apache/Nginx/SSL générées sont nettoyées.', ru: 'Очищаются конфиги Apache/Nginx/SSL и перезапускается тур.' },
  resetBullet4: { tr: 'C:\\LamasCanyon\\www altındaki projeleriniz ve veritabanı dosyalarınız korunur.', en: 'Your projects under C:\\LamasCanyon\\www and database files are preserved.', de: 'Projekte unter C:\\LamasCanyon\\www und Datenbanken bleiben erhalten.', es: 'Tus proyectos en C:\\LamasCanyon\\www y bases de datos se conservan.', fr: 'Vos projets dans C:\\LamasCanyon\\www et vos bases sont conservés.', ru: 'Ваши проекты в C:\\LamasCanyon\\www и базы данных сохраняются.' },
  cancel: { tr: 'İptal', en: 'Cancel', de: 'Abbrechen', es: 'Cancelar', fr: 'Annuler', ru: 'Отмена' },
  resetting: { tr: 'Sıfırlanıyor...', en: 'Resetting...', de: 'Wird zurückgesetzt...', es: 'Restableciendo...', fr: 'Réinitialisation...', ru: 'Сброс...' },
  resetConfirmBtn: { tr: 'Evet, Tüm Ayarları Sıfırla', en: 'Yes, Reset All Settings', de: 'Ja, alles zurücksetzen', es: 'Sí, restablecer todo', fr: 'Oui, tout réinitialiser', ru: 'Да, сбросить все настройки' },

  // SitesView
  caTrustedMsg: { tr: 'Root CA Windows güvenilir kök sertifikalarına eklendi.', en: 'Root CA added to Windows Trusted Root Certificates.', de: 'Root CA zu vertrauenswürdigen Zertifikaten hinzugefügt.', es: 'Root CA añadido a los certificados de confianza de Windows.', fr: 'Root CA ajouté aux certificats de confiance Windows.', ru: 'Корневой сертификат добавлен в доверенные.' },
  ngrokStarting: { tr: 'Başlatılıyor...', en: 'Starting...', de: 'Wird gestartet...', es: 'Iniciando...', fr: 'Démarrage...', ru: 'Запуск...' },
  copied: { tr: 'Kopyalandı', en: 'Copied', de: 'Kopiert', es: 'Copiado', fr: 'Copié', ru: 'Скопировано' },
  copy: { tr: 'Kopyala', en: 'Copy', de: 'Kopieren', es: 'Copiar', fr: 'Copier', ru: 'Копировать' },
  closeTunnel: { tr: 'Tüneli Kapat', en: 'Stop Tunnel', de: 'Tunnel schließen', es: 'Cerrar túnel', fr: 'Fermer le tunnel', ru: 'Закрыть туннель' },
  ngrokGuideTitle: { tr: 'Ngrok Nasıl Kullanılır? (Tek Seferlik):', en: 'How to Use Ngrok? (One-Time Setup):', de: 'Ngrok einrichten (einmalig):', es: '¿Cómo usar Ngrok? (Una vez):', fr: 'Comment utiliser Ngrok ? (Une fois) :', ru: 'Как настроить Ngrok (один раз):' },
  ngrokPlaceholder: { tr: 'Ngrok Authtoken yapıştırın...', en: 'Paste Ngrok Authtoken...', de: 'Ngrok Authtoken einfügen...', es: 'Pega tu Authtoken de Ngrok...', fr: 'Collez votre Authtoken Ngrok...', ru: 'Вставьте Ngrok Authtoken...' },
  ngrokSavedMsg: { tr: 'Authtoken kaydedildi! Tekrar paylaş butonuna basın.', en: 'Authtoken saved! Click Share again.', de: 'Authtoken gespeichert! Erneut auf Teilen klicken.', es: '¡Authtoken guardado! Pulsa Compartir otra vez.', fr: 'Authtoken enregistré ! Cliquez à nouveau sur Partager.', ru: 'Токен сохранён! Нажмите Поделиться снова.' },
  openInBrowserTip: { tr: 'Tarayıcıda Aç', en: 'Open in Browser', de: 'Im Browser öffnen', es: 'Abrir en navegador', fr: 'Ouvrir dans le navigateur', ru: 'Открыть в браузере' },
  openFolderTip: { tr: 'Klasörü Aç', en: 'Open Folder', de: 'Ordner öffnen', es: 'Abrir carpeta', fr: 'Ouvrir le dossier', ru: 'Открыть папку' },
  editEnvTip: { tr: '.env Düzenle', en: 'Edit .env', de: '.env bearbeiten', es: 'Editar .env', fr: 'Éditer .env', ru: 'Редактировать .env' },
  shareNgrokTip: { tr: 'Ngrok ile Paylaş', en: 'Share with Ngrok', de: 'Mit Ngrok teilen', es: 'Compartir con Ngrok', fr: 'Partager via Ngrok', ru: 'Поделиться через Ngrok' },
  envEditorTitle: { tr: '.env Düzenleyici', en: '.env Editor', de: '.env-Editor', es: 'Editor .env', fr: 'Éditeur .env', ru: 'Редактор .env' },
  applyLamasEnv: { tr: 'LamasCanyon Ayarlarını Uygula (DB & Mailpit)', en: 'Apply LamasCanyon Settings (DB & Mailpit)', de: 'LamasCanyon-Einstellungen anwenden (DB & Mailpit)', es: 'Aplicar ajustes de LamasCanyon (BD y Mailpit)', fr: 'Appliquer les réglages LamasCanyon (BDD & Mailpit)', ru: 'Применить настройки LamasCanyon (БД и Mailpit)' },
  quickAppTitle: { tr: 'Yeni Proje Oluştur (Quick App)', en: 'Create New Project (Quick App)', de: 'Neues Projekt erstellen (Quick App)', es: 'Crear nuevo proyecto (Quick App)', fr: 'Créer un projet (Quick App)', ru: 'Создать проект (Quick App)' },
  quickAppSub: { tr: 'Şablonu kurar, veritabanını açar ve sanal konak ayarlar.', en: 'Installs template, creates database, and configures virtual host.', de: 'Installiert Vorlage, erstellt Datenbank & Virtual Host.', es: 'Instala plantilla, crea BD y configura virtual host.', fr: 'Installe le modèle, crée la BDD et le Virtual Host.', ru: 'Устанавливает шаблон, создаёт БД и Virtual Host.' },
  projectName: { tr: 'Proje Adı', en: 'Project Name', de: 'Projektname', es: 'Nombre del proyecto', fr: 'Nom du projet', ru: 'Имя проекта' },
  chooseTemplate: { tr: 'Şablon Seçimi', en: 'Choose Template', de: 'Vorlage wählen', es: 'Elegir plantilla', fr: 'Choisir un modèle', ru: 'Выбрать шаблон' },
  autoCreateDb: { tr: 'MySQL çalışıyorsa aynı isimle otomatik veritabanı oluştur', en: 'Auto-create database with same name if MySQL is running', de: 'Datenbank automatisch erstellen, falls MySQL läuft', es: 'Crear base de datos automáticamente si MySQL está activo', fr: 'Créer la BDD automatiquement si MySQL est actif', ru: 'Автоматически создать БД, если запущен MySQL' },
  projectCreated: { tr: 'Proje oluşturuldu', en: 'Project created', de: 'Projekt erstellt', es: 'Proyecto creado', fr: 'Projet créé', ru: 'Проект создан' },
  creating: { tr: 'Oluşturuluyor...', en: 'Creating...', de: 'Wird erstellt...', es: 'Creando...', fr: 'Création...', ru: 'Создание...' },
  createProjectBtn: { tr: 'Projeyi Oluştur', en: 'Create Project', de: 'Projekt erstellen', es: 'Crear proyecto', fr: 'Créer le projet', ru: 'Создать проект' },
  qrHint: { tr: 'Telefonunuzla aynı Wi-Fi ağındayken kamerayı okutarak test edebilirsiniz.', en: 'Scan with your phone camera on the same Wi-Fi network to test.', de: 'Im selben WLAN mit der Handy-Kamera scannen und testen.', es: 'Escanea con tu móvil en la misma red Wi-Fi para probar.', fr: 'Scannez avec votre mobile sur le même Wi-Fi pour tester.', ru: 'Отсканируйте камерой телефона в той же сети Wi-Fi.' },
  deleteProjTitle: { tr: 'Projeyi Kalıcı Olarak Sil', en: 'Permanently Delete Project', de: 'Projekt dauerhaft löschen', es: 'Eliminar proyecto permanentemente', fr: 'Supprimer définitivement le projet', ru: 'Удалить проект навсегда' },
  deleteProjB1: { tr: '• Çalışan tüm sunucu servisleri durdurulacaktır.', en: '• All running server services will be stopped.', de: '• Alle laufenden Dienste werden gestoppt.', es: '• Se detendrán todos los servicios en ejecución.', fr: '• Tous les services actifs seront arrêtés.', ru: '• Все запущенные серверы будут остановлены.' },
  deleteProjB2: { tr: 'klasöründeki tüm proje dosyaları silinecektir.', en: 'project files will be permanently deleted.', de: 'Projektdateien werden gelöscht.', es: 'se eliminarán todos los archivos.', fr: 'tous les fichiers seront supprimés.', ru: 'все файлы проекта будут удалены.' },
  deleteProjB3: { tr: 'Projeye ait veritabanı silinecektir:', en: 'Associated database will be dropped:', de: 'Zugehörige Datenbank wird gelöscht:', es: 'Se eliminará la base de datos:', fr: 'La base de données associée sera supprimée :', ru: 'Связанная база данных будет удалена:' },
  deleteProjB4: { tr: '• Sanal sunucu (vhost) ve hosts kayıtları temizlenecektir.', en: '• Virtual host and Windows hosts entries will be cleaned.', de: '• Virtual Host & hosts-Einträge werden bereinigt.', es: '• Se limpiarán los registros vhost y hosts.', fr: '• Les entrées vhost et hosts seront nettoyées.', ru: '• Записи vhost и hosts будут очищены.' },

  // ToolsView
  backupSaved: { tr: 'Yedek alındı', en: 'Backup saved', de: 'Backup gespeichert', es: 'Copia guardada', fr: 'Sauvegarde créée', ru: 'Резервная копия создана' },
  importedTo: { tr: 'içine aktarıldı', en: 'imported into', de: 'importiert in', es: 'importado en', fr: 'importé dans', ru: 'импортировано в' },
  querySuccess: { tr: '(Sorgu başarıyla çalıştırıldı)', en: '(Query executed successfully)', de: '(Abfrage erfolgreich ausgeführt)', es: '(Consulta ejecutada con éxito)', fr: '(Requête exécutée avec succès)', ru: '(Запрос выполнен успешно)' },
  backupRestored: { tr: 'Yedek geri yüklendi', en: 'Backup restored', de: 'Backup wiederhergestellt', es: 'Copia restaurada', fr: 'Sauvegarde restaurée', ru: 'Резервная копия восстановлена' },
  restoreBackupTip: { tr: 'Bu Yedeğe Dön (Geri Yükle)', en: 'Restore This Backup', de: 'Dieses Backup wiederherstellen', es: 'Restaurar esta copia', fr: 'Restaurer cette sauvegarde', ru: 'Восстановить эту копию' },
  restoreBtn: { tr: 'Geri Yükle', en: 'Restore', de: 'Wiederherstellen', es: 'Restaurar', fr: 'Restaurer', ru: 'Восстановить' },
  openHeidiSql: { tr: 'HeidiSQL Aç', en: 'Open HeidiSQL', de: 'HeidiSQL öffnen', es: 'Abrir HeidiSQL', fr: 'Ouvrir HeidiSQL', ru: 'Открыть HeidiSQL' },
  mysqlConnErr: { tr: 'MySQL bağlantısı kurulamadı (servisin çalıştığından emin olun)', en: 'Could not connect to MySQL (make sure service is running)', de: 'MySQL-Verbindung fehlgeschlagen (Dienst prüfen)', es: 'No se pudo conectar a MySQL (verifica el servicio)', fr: 'Connexion MySQL impossible (vérifiez le service)', ru: 'Не удалось подключиться к MySQL (проверьте сервис)' },
  exportSqlTip: { tr: 'SQL Dışa Aktar (Export)', en: 'Export SQL', de: 'SQL exportieren', es: 'Exportar SQL', fr: 'Exporter SQL', ru: 'Экспорт SQL' },
  importSqlTip: { tr: 'SQL İçe Aktar (Import)', en: 'Import SQL', de: 'SQL importieren', es: 'Importar SQL', fr: 'Importer SQL', ru: 'Импорт SQL' },
  dropDbTip: { tr: 'Veritabanını Sil', en: 'Drop Database', de: 'Datenbank löschen', es: 'Eliminar base de datos', fr: 'Supprimer la BDD', ru: 'Удалить БД' },

  // ReplicaOverlayWindow
  ovOpacity: { tr: 'Saydamlık', en: 'Opacity', de: 'Transparenz', es: 'Opacidad', fr: 'Opacité', ru: 'Прозрачность' },
  ovTopMost: { tr: 'Her Zaman Üstte (Ctrl+T)', en: 'Always on Top (Ctrl+T)', de: 'Immer im Vordergrund (Strg+T)', es: 'Siempre visible (Ctrl+T)', fr: 'Toujours au premier plan (Ctrl+T)', ru: 'Поверх всех окон (Ctrl+T)' },
  ovCrop: { tr: 'Bölge Kırp', en: 'Crop Region', de: 'Bereich zuschneiden', es: 'Recortar región', fr: 'Recadrer la zone', ru: 'Обрезать область' },
  ovSaveRegion: { tr: 'Bölgeyi Kaydet', en: 'Save Region', de: 'Bereich speichern', es: 'Guardar región', fr: 'Enregistrer la zone', ru: 'Сохранить область' },
  ovResetCrop: { tr: 'Kırpmayı Sıfırla', en: 'Reset Crop', de: 'Zuschnitt zurücksetzen', es: 'Restablecer recorte', fr: 'Réinitialiser le recadrage', ru: 'Сбросить обрезку' },
  ovClickThrough: { tr: 'Tıklama Geçirgenliği (Ctrl+G)', en: 'Click-Through (Ctrl+G)', de: 'Klick-Durchlässigkeit (Strg+G)', es: 'Clic transparente (Ctrl+G)', fr: 'Clic traversant (Ctrl+G)', ru: 'Сквозной клик (Ctrl+G)' },
  ovSnapshot: { tr: 'Anlık Görüntü Kopyala', en: 'Copy Snapshot', de: 'Schnappschuss kopieren', es: 'Copiar captura', fr: 'Copier la capture', ru: 'Копировать снимок' },
  ovFocusTarget: { tr: 'Hedef Pencereyi Öne Getir', en: 'Focus Target Window', de: 'Zielfenster fokussieren', es: 'Enfocar ventana objetivo', fr: 'Activer la fenêtre cible', ru: 'Перейти к окну' },
  ovCompact: { tr: 'Çerçevesiz / Kompakt Mod (Ctrl+H)', en: 'Borderless / Compact (Ctrl+H)', de: 'Kompakt-Modus (Strg+H)', es: 'Modo compacto (Ctrl+H)', fr: 'Mode compact (Ctrl+H)', ru: 'Компактный режим (Ctrl+H)' },
  ovExtras: { tr: 'Boyut, Köşe Yaslama & Kayıtlı Bölgeler', en: 'Size, Corner Snap & Saved Regions', de: 'Größe, Ecken & Gespeicherte Bereiche', es: 'Tamaño, esquinas y regiones', fr: 'Taille, coins et zones enregistrées', ru: 'Размер, углы и области' },
  ovCorner: { tr: 'Köşe:', en: 'Corner:', de: 'Ecke:', es: 'Esquina:', fr: 'Coin :', ru: 'Угол:' },
  ovSize: { tr: 'Boyut:', en: 'Size:', de: 'Größe:', es: 'Tamaño:', fr: 'Taille :', ru: 'Размер:' },
  ovSavedRegs: { tr: 'Kayıtlı Bölgeler:', en: 'Saved Regions:', de: 'Gespeicherte Bereiche:', es: 'Regiones guardadas:', fr: 'Zones enregistrées :', ru: 'Сохранённые области:' },
  ovLiveFrame: { tr: 'Canlı Kare Modu', en: 'Live Frame Mode', de: 'Live-Frame-Modus', es: 'Modo cuadro en vivo', fr: 'Mode image en direct', ru: 'Режим живых кадров' },
  ovScreenMode: { tr: '⚡ 60 FPS Ekran Modu', en: '⚡ 60 FPS Screen Mode', de: '⚡ 60 FPS Bildschirm', es: '⚡ Modo Pantalla 60 FPS', fr: '⚡ Mode Écran 60 FPS', ru: '⚡ Экран 60 FPS' },
  ovCropGuide: { tr: 'Kırpmak istediğiniz alanı sürükleyip seçin (ESC ile iptal)', en: 'Drag to select crop area (ESC to cancel)', de: 'Bereich zum Zuschneiden ziehen (ESC zum Abbrechen)', es: 'Arrastra para recortar (ESC para cancelar)', fr: 'Glissez pour recadrer (ESC pour annuler)', ru: 'Выделите область (ESC для отмены)' },
  ovCopied: { tr: 'Panoya kopyalandı ✓', en: 'Copied to clipboard ✓', de: 'In Zwischenablage kopiert ✓', es: 'Copiado al portapapeles ✓', fr: 'Copié dans le presse-papiers ✓', ru: 'Скопировано в буфер ✓' },
  ovCapErr: { tr: 'Pencere yakalanamadı', en: 'Could not capture window', de: 'Fenster konnte nicht erfasst werden', es: 'No se pudo capturar la ventana', fr: 'Impossible de capturer la fenêtre', ru: 'Не удалось захватить окно' },
  ovCapHint: { tr: 'Oyun/uygulama tam ekran, simge durumunda veya Yönetici (Admin) yetkisiyle çalışıyorsa Windows pencere yakalamayı engelleyebilir.', en: 'Windows may block capture if the app is exclusive fullscreen, minimized, or running as Administrator.', de: 'Windows blockiert ggf. Vollbild-, minimierte oder Admin-Fenster.', es: 'Windows puede bloquear ventanas en pantalla completa, minimizadas o como Administrador.', fr: 'Windows peut bloquer les fenêtres plein écran, réduites ou en mode Administrateur.', ru: 'Windows может блокировать полноэкранные, свёрнутые или запущенные от имени администратора окна.' },
  ovScreenBtn: { tr: 'Ekranı Yakala & Kırp', en: 'Capture Screen & Crop', de: 'Bildschirm erfassen & zuschneiden', es: 'Capturar pantalla y recortar', fr: 'Capturer l’écran et recadrer', ru: 'Захватить экран и обрезать' },
  ovRetryBtn: { tr: 'Tekrar Dene', en: 'Retry', de: 'Erneut versuchen', es: 'Reintentar', fr: 'Réessayer', ru: 'Повторить' },
} as const;
