---
title: Markdown Görüntüleyici – Tanıtım
yazar: Davud
etiketler: [demo, markdown, eklenti]
---

# 🚀 Markdown Görüntüleyici & Düzenleyici – Tanıtım

Bu dosya eklentinin **tüm özelliklerini** tek sayfada gösterir. Tarayıcıda açın, sol taraftaki **İçindekiler** panelinden bölümler arasında gezinin ve istediğiniz yere tıklayıp *doğrudan düzenlemeye* başlayın.

> [!TIP]
> Araç çubuğunun sağındaki üç düğmeyle **Önizleme**, **Bölünmüş** ve **Kaynak** görünümleri arasında geçiş yapabilirsiniz. `Ctrl+S` ile kaydedersiniz.

## 1. Metin biçimlendirme

Normal metin, **kalın**, *italik*, ***kalın ve italik***, ~~üstü çizili~~, `satır içi kod`, <kbd>Ctrl</kbd> + <kbd>S</kbd> tuşları, <mark>vurgulanmış metin</mark>, H<sub>2</sub>O ve E = mc<sup>2</sup>.

Otomatik bağlantı: https://github.com/awendorr/md-viewer
Normal bağlantı: [GitHub](https://github.com "GitHub ana sayfası")
Referans bağlantı: [Markdown spesifikasyonu][gfm] ve [CommonMark][cm].

[gfm]: https://github.github.com/gfm/ "GitHub Flavored Markdown"
[cm]: https://commonmark.org

Satır sonunda iki boşluk  
yeni satır oluşturur.

## 2. Başlıklar

### Üçüncü seviye başlık
#### Dördüncü seviye başlık
##### Beşinci seviye başlık
###### Altıncı seviye başlık

## 3. Listeler

### Madde işaretli liste

- Meyveler
  - Elma
  - Armut
    - Deveci armudu
- Sebzeler
- Baklagiller

### Numaralı liste

1. Eklentiyi kur
2. Bir `.md` dosyası aç
3. Düzenle
   1. Önizlemede yaz
   2. Ya da kaynak görünümüne geç
4. Kaydet

### Görev listesi

- [x] Markdown'ı güzel göster
- [x] Kod renklendirme
- [x] Tablolar ve diyagramlar
- [ ] Bu kutucuğa tıklayıp işaretle ✔️
- [ ] Dosyaya kaydet

## 4. Alıntılar

> "Basitlik, gelişmişliğin en üst seviyesidir."
>
> — Leonardo da Vinci

> İç içe alıntılar da desteklenir:
>
> > Bu ikinci seviye bir alıntıdır.

## 5. GitHub uyarı kutuları

> [!NOTE]
> Bilinmesi faydalı bilgiler.

> [!TIP]
> İşleri kolaylaştıran ipuçları.

> [!IMPORTANT]
> Amaca ulaşmak için gerekli önemli bilgi.

> [!WARNING]
> Dikkat edilmesi gereken acil durumlar.

> [!CAUTION]
> Bir işlemin olası olumsuz sonuçları.

## 6. Kod blokları

JavaScript:

```javascript
// Fibonacci sayıları
function fibonacci(n) {
  const sonuc = [0, 1];
  for (let i = 2; i < n; i++) {
    sonuc.push(sonuc[i - 1] + sonuc[i - 2]);
  }
  return sonuc;
}
console.log(`İlk 10: ${fibonacci(10).join(', ')}`);
```

Python:

```python
from dataclasses import dataclass

@dataclass
class Kullanici:
    ad: str
    yas: int = 0

    def selamla(self) -> str:
        return f"Merhaba {self.ad}!"

print(Kullanici("Davud", 30).selamla())
```

TypeScript:

```typescript
interface Ayarlar {
  tema: 'github-dark' | 'github-light';
  yaziBoyutu: number;
}

const varsayilan: Ayarlar = { tema: 'github-dark', yaziBoyutu: 16 };
```

Bash:

```bash
#!/usr/bin/env bash
npm ci && npm run build
for tarayici in firefox chrome; do
  echo "Derlendi: dist/$tarayici"
done
```

JSON:

```json
{
  "ad": "md-viewer",
  "surum": "1.0.0",
  "ozellikler": ["mermaid", "katex", "toc"],
  "aktif": true
}
```

SQL:

```sql
SELECT ad, COUNT(*) AS adet
FROM siparisler
WHERE tarih >= '2026-01-01'
GROUP BY ad
ORDER BY adet DESC;
```

CSS:

```css
.markdown-body h1 {
  color: var(--md-heading);
  border-bottom: 1px solid var(--md-border-muted);
}
```

Diff:

```diff
- const tema = 'light';
+ const tema = 'github-dark';
```

Dil belirtilmemiş blok:

```
Düz metin, renklendirme yok.
    Girintiler korunur.
```

## 7. Tablolar

| Özellik | Firefox / Zen | Chromium | Not |
| :------ | :-----------: | :------: | --: |
| Otomatik görüntüleme | ✅ | ✅ | `file://` ve web |
| WYSIWYG düzenleme | ✅ | ✅ | ana mod |
| Dosyaya kaydet | 💾 pencere | ✅ doğrudan | `Ctrl+S` |
| İndir | ✅ | ✅ | web bağlantıları |
| Mermaid | ✅ | ✅ | |
| KaTeX | ✅ | ✅ | MathML |

Hizalama: sol `:---`, orta `:---:`, sağ `---:`. Tabloya tıkladığınızda sağ üstte satır/sütun ekleme araçları çıkar.

| Ürün | Adet | Fiyat (₺) |
| ---- | ---: | --------: |
| Kalem | 3 | 45,00 |
| Defter | 2 | 120,50 |
| **Toplam** | **5** | **165,50** |

## 8. Matematik (KaTeX)

Satır içi formül: $e^{i\pi} + 1 = 0$, ikinci derece denklem kökleri $x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}$.

Blok formül:

$$
\int_{-\infty}^{\infty} e^{-x^2} \, dx = \sqrt{\pi}
$$

$$
\sum_{n=1}^{\infty} \frac{1}{n^2} = \frac{\pi^2}{6}
$$

Matris:

$$
A = \begin{pmatrix} 1 & 2 & 3 \\ 4 & 5 & 6 \\ 7 & 8 & 9 \end{pmatrix}
$$

`math` kod bloğu da formül olarak gösterilir:

```math
f(x) = \lim_{h \to 0} \frac{f(x+h) - f(x)}{h}
```

Formüle çift tıklayarak düzenleyebilirsiniz.

## 9. Mermaid diyagramları

### Akış şeması

```mermaid
flowchart LR
  A[.md dosyasını aç] --> B{Düzenlenecek mi?}
  B -->|Evet| C[Önizlemede yaz]
  B -->|Hayır| D[Oku]
  C --> E[Taslak tarayıcıda saklanır]
  E --> F[Ctrl+S ile kaydet]
```

### Sıralama diyagramı

```mermaid
sequenceDiagram
  participant K as Kullanıcı
  participant E as Eklenti
  participant D as Disk
  K->>E: Dosyayı düzenler
  E->>E: Taslağı saklar
  K->>E: Ctrl+S
  E->>D: Dosyaya yazar
  D-->>K: Kaydedildi ✅
```

### Pasta grafik

```mermaid
pie title Zamanın nereye gidiyor?
  "Kod yazmak" : 45
  "Doküman okumak" : 25
  "Toplantı" : 15
  "Kahve" : 15
```

### Gantt şeması

```mermaid
gantt
  title Yayın planı
  dateFormat YYYY-MM-DD
  section Geliştirme
  Eklenti iskeleti   :done,   a1, 2026-12-01, 5d
  Düzenleyici        :done,   a2, after a1, 7d
  section Yayın
  AMO incelemesi     :active, b1, 2026-12-15, 7d
  Chrome Web Store   :        b2, after b1, 5d
```

### Sınıf diyagramı

```mermaid
classDiagram
  class Uygulama {
    +kaynak: string
    +render()
    +kaydet()
  }
  class Tema {
    +renkler
    +yaziTipleri
  }
  Uygulama --> Tema
```

Diyagramın üzerine gelip kalem simgesine tıklayarak (veya çift tıklayarak) canlı önizlemeli editörde düzenleyebilirsiniz.

## 10. Görseller

![Markdown simgesi](https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Markdown-mark.svg/208px-Markdown-mark.svg.png)

<img src="https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/Markdown-mark.svg/208px-Markdown-mark.svg.png" width="80" alt="Küçük boyutlu görsel">

## 11. Ham HTML

<details>
<summary>Açılır bölüm (tıklayın)</summary>

İçeride **Markdown** da çalışır:

- madde bir
- madde iki

</details>

<div align="center">

Ortalanmış içerik

</div>

## 12. Yatay çizgi

Yukarıdaki metin

---

Aşağıdaki metin

## 13. Kaçış karakterleri

\*Bu yıldızlar italik yapmaz\*, \`bu da kod değil\`, \# bu başlık değil.

## 14. Deneyebilecekleriniz

1. Bir paragrafa tıklayıp yazın; sağ üstteki **Kaydet** düğmesi renklenir.
2. Boş bir satıra `## ` yazın, başlığa dönüşsün.
3. `- [ ] ` yazarak görev maddesi oluşturun.
4. ` ``` ` yazıp **Enter**'a basın, kod bloğu açılsın.
5. ⚙️ simgesinden temayı **Sepya** veya **Dracula** yapın; renkleri tek tek değiştirin.
6. Sayfayı yenileyin: düzenlemeleriniz tarayıcıda saklandığı için kaybolmaz.

---

*Bu tanıtım dosyası [md-viewer](https://github.com/awendorr/md-viewer) deposunda `docs/demo.md` olarak bulunur.*
