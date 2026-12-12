# Markdown Viewer & Editor

Tarayıcıda açtığınız `.md` dosyalarını GitHub görünümünde gösteren ve **doğrudan önizleme üzerinde düzenlemenizi** sağlayan bir tarayıcı eklentisi. Öncelikli hedef **Zen Browser / Firefox**; Chrome, Edge, Brave, Vivaldi, Opera gibi **Chromium tabanlı** tarayıcılarda da çalışır.

*English summary at the bottom.*

## Özellikler

- **Otomatik açılış:** `.md`, `.markdown`, `.mdown`, `.mkd` uzantılı yerel dosyalar (`file://`) ve web bağlantıları (ör. `raw.githubusercontent.com`) açıldığında otomatik olarak güzel görünümde açılır. GitHub'ın kendi HTML sayfalarına dokunulmaz.
- **WYSIWYG düzenleme (ana mod):** Önizlemenin üzerine doğrudan yazarsınız. Araç çubuğu: kalın, italik, üstü çizili, satır içi kod, başlıklar, listeler, görev listesi, alıntı, bağlantı, görsel, tablo, kod bloğu, matematik, Mermaid diyagramı, yatay çizgi, geri al/yinele.
  - Markdown kısayolları: satır başında `# `, `## `, `- `, `1. `, `> `, `[ ] ` yazınca biçim otomatik uygulanır; ` ``` ` + Enter kod bloğu, `---` + Enter yatay çizgi açar.
  - Markdown metin yapıştırınca biçimlenmiş olarak eklenir.
  - Tablo, kod, diyagram ve formül üzerine gelince küçük bir araç kutusu çıkar (satır/sütun ekle-sil, dil seç, kaynağı kopyala, düzenle).
  - **Dokunmadığınız bölümler bayt bayt korunur:** yalnızca değiştirdiğiniz blok yeniden Markdown'a çevrilir, dosyanın geri kalanı yeniden biçimlendirilmez.
- **Kaynak görünümü:** Araç çubuğundaki üç düğmeyle *Önizleme*, *Bölünmüş (kaynak + önizleme, senkron kaydırma)* ve *Yalnızca kaynak* arasında geçiş yapılır. Her iki tarafta da düzenleme yapılabilir. Varsayılan görünüm ayarlardan seçilir.
- **Kaydetme:**
  - Düzenlemeler **otomatik olarak tarayıcıda saklanır** (dosya başına taslak). Sayfayı yeniden açtığınızda kaldığınız yerden devam edersiniz; orijinal dosya bu arada değiştiyse uyarı verilir.
  - **Dosyaya kaydet** (yerel dosyalarda, `Ctrl+S`): Chromium'da ilk seferde dosyayı bir kez seçersiniz, sonraki kayıtlar doğrudan aynı dosyaya yazılır. Firefox/Zen'de dosyanın üzerine doğrudan yazmaya izin veren bir API olmadığından aynı dosya adıyla "Farklı kaydet" penceresi açılır.
  - **İndir** (web bağlantılarında, `Ctrl+S`; yerel dosyalarda `Ctrl+Shift+S`): Düzenlenmiş hali İndirilenler klasörüne iner.
- **Tam Markdown desteği:** GFM tabloları (hizalama dahil), görev listeleri, üstü çizili, otomatik bağlantılar, 190+ dilde **kod renklendirme** (highlight.js), **KaTeX** matematik (`$...$`, `$$...$$`, ` ```math `), **Mermaid** diyagramları, GitHub tarzı uyarı kutuları (`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), YAML front matter, ham HTML (`<details>`, `<kbd>` …), başlık bağlantıları ve **içindekiler** paneli (aktif bölüm vurgulanır).
- **Görünüm ayarları:** Varsayılan tema **GitHub Koyu** ve GitHub yazı tipleri. Hazır temalar: GitHub Koyu, GitHub Açık, GitHub Koyu (Soluk), Sepya, Solarized Açık/Koyu, Nord, Dracula. **Her renk tek tek** (metin, arka plan, bağlantı, kod, tablo, uyarılar, kod renklendirme token'ları …), gövde/başlık/kod yazı tipleri, yazı boyutu, satır yüksekliği, kod boyutu, içerik genişliği ve **özel CSS** ayarlanabilir. Ayarlar dışa/içe aktarılabilir.
- **Dil:** Türkçe ve İngilizce arayüz (otomatik veya elle seçim).
- **Gizlilik:** Hiçbir veri toplanmaz veya gönderilmez, uzak kod yüklenmez; tüm kütüphaneler eklentinin içindedir. Bkz. [PRIVACY.md](PRIVACY.md).
- **Tanıtım:** Tüm özellikleri gösteren örnek dosya: [docs/demo.md](docs/demo.md).
- **Ek:** Araç çubuğu düğmesinden **Yeni Markdown belgesi** açılabilir (boş düzenleyici; dosya açma/kaydetme ile).

## Kurulum

### Mağazadan
Firefox Add-ons (AMO) ve Chrome Web Store'a yükleme adımları [docs/STORE.md](docs/STORE.md) dosyasında.

### Elle kurulum (geliştirici)

Önce derleyin (Node.js 20+ gerekir):

```bash
npm ci
npm run build      # dist/firefox ve dist/chrome klasörlerini üretir
npm run package    # web-ext-artifacts/ altında mağazaya hazır zip'ler
```

**Zen / Firefox:**
1. `about:debugging#/runtime/this-firefox` adresini açın.
2. **Geçici Eklenti Yükle…** → `dist/firefox/manifest.json` dosyasını seçin. (Geçici eklentiler tarayıcı kapanınca kaldırılır. Kalıcı kurulum için eklentiyi AMO'ya yükleyip imzalatın; "listelenmemiş" yükleme de olur, imzalı `.xpi` dosyasını sürükleyip bırakarak kurarsınız.)
3. İlk açılışta ayarlar sayfası gelir; "İzin ver" düğmesi görünüyorsa tıklayın (eklentinin `.md` sayfalarını okuyabilmesi için gerekli).

**Chrome / Edge / Brave / Vivaldi:**
1. `chrome://extensions` adresini açın, sağ üstten **Geliştirici modu**nu açın.
2. **Paketlenmemiş öğe yükle** → `dist/chrome` klasörünü seçin.
3. Eklentinin **Ayrıntılar** sayfasında **Dosya URL'lerine erişime izin ver** seçeneğini açın (yerel `.md` dosyaları için şart).

## Firefox / Zen: `.md` dosyaları açılmak yerine iniyor

Güncel Firefox sürümleri (128+) `text/markdown` dosyalarını düz metin olarak gösterir ve eklenti bunları otomatik açar. Linux'ta sistem MIME ayarları nedeniyle Firefox yerel `.md` dosyalarını hâlâ indirmeye çalışıyorsa:

```bash
echo 'type=text/plain exts=md,mkd,mkdn,mdwn,mdown,markdown desc="Markdown document"' >> ~/.mime.types
```

Ardından tarayıcıyı yeniden başlatın. (Snap/Flatpak kurulumlarında dosyayı uygulamanın kendi klasörüne koyup `about:config` içinde `helpers.private_mime_types_file` değerini o dosyaya yönlendirin.)

## Kullanım ipuçları

| Kısayol | İşlem |
| --- | --- |
| `Ctrl+S` | Dosyaya kaydet (yerel) / İndir (web) |
| `Ctrl+Shift+S` | İndir |
| `Ctrl+K` | Bağlantı ekle/düzenle |
| `Ctrl+B`, `Ctrl+I` | Kalın, italik |
| `Ctrl+Z`, `Ctrl+Y` | Geri al, yinele |
| `Ctrl+tık` | Düzenleme modunda bağlantıyı aç |
| `Tab` / `Shift+Tab` | Listede girinti, tabloda sonraki/önceki hücre, kodda iki boşluk |
| Çift tık | Formül / diyagramı düzenle |
| `Ctrl+O` | (Düzenleyici sayfasında) dosya aç |

Kalem düğmesi düzenlemeyi kapatıp salt okunur moda geçer. Saklanan taslakları ayarlar sayfasındaki **Saklanan taslaklar** bölümünden görebilir ve silebilirsiniz.

## Geliştirme

```
src/
  content.js            .md sayfalarını algılar ve uygulamayı başlatır
  background.js         CSS ekleme ve indirme işlemleri
  lib/app.js            görüntüleyici/düzenleyici arayüzü
  lib/render.js         Markdown → HTML (marked, highlight.js, KaTeX, DOMPurify)
  lib/serialize.js      Düzenlenen HTML → Markdown (Turndown + blok bazlı koruma)
  lib/themes.js         temalar ve renk değişkenleri
  lib/settings*.js      ayarlar ve ayar paneli
  pages/                düzenleyici, ayarlar ve açılır pencere sayfaları
  styles/viewer.css     tüm stiller (CSS değişkenleriyle)
scripts/                build, paketleme, ikon ve dil dosyası betikleri
test/                   Chromium'da uçtan uca test (Playwright)
```

- Arayüz metinleri `scripts/locales.py` içinde tutulur; `python3 scripts/locales.py` ile `_locales/*/messages.json` yeniden üretilir.
- Test: `npm run build && npm test` (Playwright ve Chromium gerekir).
- Firefox doğrulaması: `npm run lint:firefox` (addons-linter).

---

## English

**Markdown Viewer & Editor** renders Markdown files opened in the browser (local `file://` files and web links such as raw.githubusercontent.com) with GitHub styling and lets you edit them in place.

- WYSIWYG editing on the rendered view (main mode), plus split and source modes. Untouched blocks keep their original Markdown byte for byte.
- Edits are stored in the browser automatically. **Save to file** for local files (Chromium writes straight back to the file after you pick it once; Firefox opens a Save dialog) and **Download** for web files.
- GFM tables, task lists, syntax highlighting, KaTeX math, Mermaid diagrams, GitHub alerts, front matter, table of contents.
- Themes (GitHub Dark by default, with GitHub fonts) and a panel to customize every color, the fonts, sizes, width and custom CSS.
- Turkish and English UI. No data collection, no remote code.

Build: `npm ci && npm run build`, then load `dist/firefox/manifest.json` from `about:debugging` (Firefox/Zen) or `dist/chrome` as an unpacked extension (Chromium; enable *Allow access to file URLs*). `npm run package` creates store-ready zips. See [docs/STORE.md](docs/STORE.md).

License: MIT. Third-party libraries: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
