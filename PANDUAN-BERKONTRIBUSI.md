# Peta Warisan Nias — Panduan Berkontribusi

> *English version: [CONTRIBUTOR-GUIDE.md](./CONTRIBUTOR-GUIDE.md)*

Selamat datang! **Peta Warisan Nias** (*Nias Heritage Map*) adalah peta sejarah interaktif **Tanö Niha** (Pulau Nias) berbasis komunitas yang bertujuan memulihkan ejaan asli nama-nama tempat dalam **Li Niha** (`ö`, `ŵ`, `'`), mendokumentasikan desa adat (*banua*) serta perjalanan sejarah, dan menyandingkan catatan kolonial atau literatur sekunder bersama **Wikipedia Li Niha**, teks ***hoho*** asli, **Wikibuku Li Niha**, **Wikimedia Commons**, dan **Arsip Ono Niha**.

**Anda tidak perlu memahami pemrograman atau JSON untuk berkontribusi.** Semua konten cukup ditulis dalam bentuk teks biasa (`.txt`) menggunakan Notepad, TextEdit, Google Docs, Word (disimpan sebagai teks biasa), atau langsung melalui GitHub.

---

## Daftar Isi

1. [Cara Anda Dapat Berkontribusi](#1-cara-anda-dapat-berkontribusi)
2. [Cara Kerja Sistem Templat Teks Biasa](#2-cara-kerja-sistem-templat-teks-biasa)
3. [Langkah demi Langkah: Menulis Kontribusi Pertama](#3-langkah-demi-langkah-menulis-kontribusi-pertama)
4. [Templat & Panduan Kolom](#4-templat--panduan-kolom)
   - [Lapisan Sejarah (`[LAYER]`)](#41-lapisan-sejarah-layer)
   - [Desa atau Situs Warisan (`[PLACE]`)](#42-desa-atau-situs-warisan-place)
   - [Bangunan atau Struktur 3D (`[BUILDING]`)](#43-bangunan-atau-struktur-3d-building)
   - [Peristiwa Linimasa Sejarah (`[TIMELINE]`)](#44-peristiwa-linimasa-sejarah-timeline)
   - [Perjalanan Sejarah (`[ITINERARY]` + `[STOP]`)](#45-perjalanan-sejarah-itinerary--stop)
   - [Tokoh / Personage (`[PERSONAGE]`)](#46-tokoh--personage-personage)
   - [Paket Cerita Lengkap (Satu Berkas untuk Semua)](#47-paket-cerita-lengkap-satu-berkas-untuk-semua)
5. [Tips Penulisan (Ejaan Li Niha, Koordinat, Foto & Sumber)](#5-tips-penulisan-ejaan-li-niha-koordinat-foto--sumber)
6. [Menerjemahkan Konten yang Sudah Ada ke Li Niha (atau ID / EN)](#6-menerjemahkan-konten-yang-sudah-ada-ke-li-niha-atau-id--en)
7. [Mengonversi & Melihat Pratinjau Secara Lokal (Untuk Pengelola & Kontributor dengan Python)](#7-mengonversi--melihat-pratinjau-secara-lokal-untuk-pengelola--kontributor-dengan-python)
8. [Pemecahan Masalah & Pertanyaan Umum (FAQ)](#8-pemecahan-masalah--pertanyaan-umum-faq)

---

## 1. Cara Anda Dapat Berkontribusi

Anda dapat membantu mengembangkan peta ini dengan berbagai cara — pilih yang paling sesuai dengan Anda:

- **Menambahkan desa (*banua*) atau situs sejarah:** Ejaan asli Li Niha, pelafalan, koordinat, ringkasan sejarah, dan catatan pembacaan kritis.
- **Menambahkan bangunan 3D di desa:** *Omo Sebua*, *Omo Hada*, menara bersejarah, pos misi, gereja tua, atau monumen.
- **Membuat Perjalanan Sejarah (*Itinerary*):** Menelusuri catatan perjalanan historis melintasi Nias perhentian demi perhentian (tampil sebagai salah satu item di dalam tab **Lapisan Sejarah**).
- **Menambahkan Tokoh (*Personage*):** Mendokumentasikan pemimpin sejarah, tokoh budaya, ilmuwan, misionaris, dan nama-nama terkenal yang terkait dengan Tanö Niha.
- **Menambahkan Lapisan Sejarah atau Peristiwa Linimasa baru:** Mengelompokkan tempat berdasarkan tema/era atau memperkaya linimasa *Ofanöŵa Ginötö* di bagian atas peta.
- **Menghubungkan sumber primer & foto arsip:** Menautkan situs ke `nia.wikipedia.org`, `nia.wikibooks.org`, `arsip.ononiha.org`, teks *hoho*, dan foto arsip di Wikimedia Commons.
- **Menerjemahkan ke Li Niha (`NIA`), Bahasa Indonesia (`ID`), atau Bahasa Inggris (`EN`):** Menerjemahkan cerita yang sudah ada maupun label antarmuka.

> **Tidak punya Python atau Git di komputer Anda?** Tidak masalah! Cukup salin atau unduh salah satu templat `.txt` dari [`content/templates/`](./content/templates/), isi menggunakan aplikasi teks biasa, lalu kirimkan berkas `.txt` tersebut kepada pengelola proyek (atau unggah lewat GitHub Issue / Pull Request). Pengelola dapat menjalankan satu perintah saja untuk mengonversi dan menerbitkannya.

---

## 2. Cara Kerja Sistem Templat Teks Biasa

Alih-alih mengedit berkas JSON/GeoJSON secara manual, kontributor cukup mengisi format `Label: Isi` dalam berkas teks biasa. Skrip konverter (`scripts/convert_content.py`) akan membaca berkas `.txt` Anda dan otomatis memindahkan setiap bagian ke berkas yang sesuai di dalam folder `data/`:

```text
Berkas teks biasa Anda (.txt)              Berkas data aplikasi (diperbarui otomatis)
─────────────────────────────              ──────────────────────────────────────────
[LAYER]        ──────────────────────────► data/layers.json
[PLACE]        ──────────────────────────► data/places.geojson
[BUILDING]     ──────────────────────────► data/buildings.geojson
[TIMELINE]     ──────────────────────────► data/timeline.json (diurutkan otomatis per tahun)
[ITINERARY] + [STOP] ────────────────────► data/itineraries/<id>.json
                                         └─► data/itineraries/index.json
[PERSONAGE]    ──────────────────────────► data/personages.json
```

Hal-hal teknis yang ditangani otomatis oleh skrip konverter:
- **Koordinat Google Maps langsung bisa ditempel** — tidak perlu menukar urutan lintang dan bujur!
- **Tidak perlu membuat poligon GeoJSON untuk bangunan** — cukup berikan satu titik tengah dan perkiraan ukuran dalam meter.
- **Pengaturan perjalanan otomatis** — mendaftarkan perjalanan ke `index.json`, memberi nomor perhentian, menghubungkan garis rute, dan mengatur sudut kamera 3D standar.
- **Aman untuk diperbarui (tanpa duplikat)** — jika Anda memperbaiki salah ketik di berkas `.txt` lalu menjalankan ulang skrip, data lama akan diperbarui berdasarkan `ID` tanpa membuat entri ganda.

---

## 3. Langkah demi Langkah: Menulis Kontribusi Pertama

1. **Pilih templat** dari folder [`content/templates/`](./content/templates/):
   - `01-history-layer.txt` — Menambahkan Lapisan Sejarah (*History Layer*)
   - `02-place-village.txt` — Menambahkan Desa / Situs Warisan (*Place*)
   - `03-building.txt` — Menambahkan Bangunan / Struktur 3D (*Building*)
   - `04-timeline-event.txt` — Menambahkan Peristiwa Linimasa (*Timeline*)
   - `05-itinerary.txt` — Menambahkan Perjalanan Sejarah beserta Perhentian (*Itinerary*)
   - `06-complete-story-bundle.txt` — Menambahkan cerita lengkap (Lapisan + Desa + Bangunan + Linimasa + Perjalanan + Tokoh) dalam **satu berkas saja**
   - `07-personage.txt` — Menambahkan Tokoh (*Personage*: Pemimpin Sejarah, Tokoh Budaya, Ilmuwan, Misionaris, atau Tokoh Terkenal)
2. **Salin templat** ke folder [`content/submissions/`](./content/submissions/) dan beri nama yang jelas (misalnya: `1865-denninger-gunungsitoli.txt` atau `hiliamaetaniha.txt`).
3. **Isi kolom yang tersedia** dengan editor teks apa saja (Notepad, TextEdit, VS Code, dll.).
   - Baris yang diawali tanda `#` adalah petunjuk/komentar — boleh dibiarkan atau dihapus.
   - Kolom opsional boleh dikosongkan jika datanya belum tersedia.
   - Isi dalam bahasa yang Anda kuasai (`ID`, `NIA`, atau `EN`) — bahasa yang kosong otomatis menampilkan bahasa lain yang tersedia di aplikasi hingga diterjemahkan.
4. **Kirimkan atau konversi:**
   - **Jika Anda hanya menulis teks:** Kirimkan berkas `.txt` kepada pengelola atau unggah ke `content/submissions/` lewat GitHub.
   - **Jika Anda memiliki Python 3:** Jalankan skrip konverter (lihat [Bagian 7](#7-mengonversi--melihat-pratinjau-secara-lokal-untuk-pengelola--kontributor-dengan-python)) dan lihat hasilnya langsung di peramban!

> **Ingin melihat contoh nyata yang sudah jadi?** Buka [`content/examples/1900-ewald-krumm-example.txt`](./content/examples/1900-ewald-krumm-example.txt) untuk melihat perjalanan Ewald Krumm tahun 1900 dalam format teks ini.

---

## 4. Templat & Panduan Kolom

Satu berkas `.txt` dapat berisi **satu** bagian saja atau **banyak** bagian sekaligus (misalnya 5 blok `[PLACE]` dalam satu berkas, atau gabungan `[PLACE]` + `[BUILDING]` + `[ITINERARY]`).

> **Catatan penting:** Judul bagian (`[LAYER]`, `[PLACE]`, `[BUILDING]`, `[TIMELINE]`, `[ITINERARY]`, `[STOP]`, `[PERSONAGE]`) serta nama kolom di sebelah kiri tanda titik dua (`:`) menggunakan format standar bahasa Inggris seperti pada contoh agar dibaca tepat oleh skrip konverter. Isi teks di sebelah kanan tanda titik dua bebas Anda tulis dalam Bahasa Indonesia, Li Niha, maupun Bahasa Inggris.

### 4.1 Lapisan Sejarah (`[LAYER]`)
*Templat: `content/templates/01-history-layer.txt` → memperbarui `data/layers.json`*

```text
[LAYER]
ID: dutch-expeditions-1900s
Era: 1900 – 1914
Color: purple
Visible by Default: yes
Name (EN): Dutch Pacification & Local Resistance
Name (ID): Ekspedisi Belanda & Perlawanan Lokal
Name (NIA):
Description (EN): Military expeditions, fortified banua resistance, and forced relocation of hilltop villages during early 20th-century Dutch expansion.
Description (ID): Ekspedisi militer, perlawanan banua berbenteng, dan pemindahan paksa desa puncak bukit pada awal abad ke-20.
Description (NIA):
Sources:
- arsip | Arsip Ono Niha — Laporan Militer & Administrasi Kolonial | https://arsip.ononiha.org/
```

| Kolom | Wajib? | Keterangan |
|---|---|---|
| `ID` | Opsional | Kode huruf kecil tanpa spasi (otomatis dibuat dari nama jika dikosongkan). |
| `Era` | Dianjurkan | Rentang waktu singkat di bawah judul lapisan (mis. `1865 – 1940`). |
| `Color` | Opsional | Nama warna (`ochre`, `crimson`, `blue`, `teal`, `purple`, `brown`) atau kode heksadesimal (`#6D28D9`). |
| `Visible by Default` | Opsional | `yes` (aktif saat peta dibuka) atau `no` (tersembunyi hingga diaktifkan pengguna). Bawaan: `yes`. |
| `Name (EN / ID / NIA)` | **Ya** (≥1 bahasa) | Nama lapisan yang tampil di bilah samping. |
| `Description (EN / ID / NIA)` | **Ya** (≥1 bahasa) | Penjelasan singkat tentang cakupan lapisan. Boleh lebih dari satu baris. |
| `Sources` | Opsional | Tautan sumber tingkat lapisan (lihat [Bagian 5.4](#54-menautkan-sumber-referensi)). |

---

### 4.2 Desa atau Situs Warisan (`[PLACE]`)
*Templat: `content/templates/02-place-village.txt` → memperbarui `data/places.geojson`*

```text
[PLACE]
ID: hiliamaetaniha
Name (Li Niha): Hiliamaetaniha
Pronunciation: hi-li-a-ma-e-ta-ni-ha
Alternative Names: Hiliamaetaniha (Official ID); Hili Amaetaniha
Type: village
Precision: exact
Coordinates: 0.6258, 97.7685
Layers: ancestral-megaliths, oral-tradition-hoho
Year: 1500
Timeline ID: 1500-megaliths
Nias Wikipedia Title: Hiliamaetaniha
Summary (EN): Historic hilltop banua in South Nias known for its stone-paved courtyard and traditional houses.
Summary (ID): Banua bersejarah di puncak bukit Nias Selatan yang dikenal dengan halaman batu dan rumah adatnya.
Summary (NIA):
Critical Note (EN): Note any common misspelling or colonial misinterpretation here.
Critical Note (ID): Jelaskan kesalahan ejaan atau salah tafsir dalam literatur kolonial di sini.
Critical Note (NIA):
Photos:
- File:Example_Photo.jpg
  Caption (EN): Historical photograph of the village
  Caption (ID): Foto bersejarah desa ini
  Caption (NIA):
Sources:
- wikipedia | Hiliamaetaniha — Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Hiliamaetaniha
- hoho | Teks Hoho Asli — Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Hoho
```

| Kolom | Wajib? | Keterangan |
|---|---|---|
| `ID` | Opsional | Kode huruf kecil tanpa spasi (otomatis dibuat dari `Name (Li Niha)` jika kosong). |
| `Name (Li Niha)` | **Ya** | Ejaan asli Li Niha (`ö`, `ŵ`, `Ŵ`, `'`). |
| `Pronunciation` | Opsional | Panduan pelafalan per suku kata atau IPA (mis. `lɔ-lɔ-wa-ʔu`). |
| `Alternative Names` | Opsional | Ejaan resmi Indonesia & ejaan kolonial, dipisahkan dengan **titik koma (`;`)** agar nama berkoma seperti `Lahusa, Sirombu` tidak terpotong. |
| `Type` | Opsional | `village`, `town`, `historical_site`, `harbor`, atau `monument`. Bawaan: `village`. |
| `Precision` | Opsional | `exact` (terverifikasi), `historical_site` (bekas lokasi historis), atau `approximate` (perkiraan area). |
| `Coordinates` | **Ya** | Tempel langsung dari Google Maps (`0.6258, 97.7685`). |
| `Layers` | Dianjurkan | Daftar ID lapisan dipisahkan koma (lapisan yang ada: `ancestral-megaliths`, `slave-trade-fortified`, `missionary-colonial`, `oral-tradition-hoho`). |
| `Year` / `Timeline ID` | Opsional | Memusatkan Linimasa Sejarah di bagian atas secara otomatis saat tempat ini diklik. |
| `Nias Wikipedia Title` | Opsional | Judul artikel (atau URL lengkap) di `nia.wikipedia.org` untuk menampilkan ringkasan & gambar langsung. |
| `Summary (EN / ID / NIA)` | **Ya** (≥1 bahasa) | Ringkasan sejarah singkat. Boleh beberapa baris. |
| `Critical Note (EN / ID / NIA)` | Opsional | Tampil di kotak sorotan **"Meluruskan Literatur"** (*Amending the Literature*). |
| `Photos` / `Sources` | Opsional | Lihat Bagian [5.3](#53-menambahkan-foto-dari-wikimedia-commons) dan [5.4](#54-menautkan-sumber-referensi). |

---

### 4.3 Bangunan atau Struktur 3D (`[BUILDING]`)
*Templat: `content/templates/03-building.txt` → memperbarui `data/buildings.geojson`*

```text
[BUILDING]
ID: bldg-hiliamaetaniha-omo-sebua
Place ID: hiliamaetaniha
Name (Li Niha): Omo Sebua Hiliamaetaniha
Type: omo_sebua
Status: extant
Height: 20
Color: ochre
Coordinates: 0.6258, 97.7685
Size: 32 x 26
Description (EN): Traditional chief's house overlooking the stone courtyard. Footprint is illustrative pending GPS survey.
Description (ID): Rumah adat bangsawan yang menghadap halaman batu. Denah bersifat ilustratif menunggu survei GPS.
Description (NIA):
```

| Kolom | Wajib? | Keterangan |
|---|---|---|
| `ID` | Opsional | Otomatis dibuat sebagai `bldg-<nama>` jika dikosongkan. |
| `Place ID` | **Ya** | Harus cocok dengan `ID` tempat di `data/places.geojson` (atau di berkas `.txt` yang sama). |
| `Name (Li Niha)` | **Ya** | Nama bangunan yang tampil di tampilan 3D dan panel detail desa. |
| `Type` | Opsional | `omo_sebua`, `omo_hada`, `tower`, `mission_station`, `church`, `fort`, `monument`. |
| `Status` | Opsional | `extant` (masih berdiri — lencana hijau) atau `historical` (sudah tidak berdiri — lencana merah). |
| `Height` | Opsional | Tinggi bangunan 3D dalam meter (`10–15` untuk rumah biasa, `20–28` untuk *Omo Sebua* atau menara). |
| `Color` | Opsional | Nama warna (`ochre`, `crimson`, `dark-red`, `blue`, `teal`) atau kode heksadesimal. |
| `Coordinates` + `Size` | Pilihan mudah | Satu titik tengah + ukuran `lebar x panjang` dalam meter (mis. `32 x 26`). Skrip otomatis membuat poligon 3D persegi panjang! *(Atau kosongkan `Coordinates` untuk menempatkan denah ilustratif tepat di koordinat desa induknya.)* |
| `Footprint` | Pilihan lanjutan | Daftar 3+ titik sudut poligon (satu `- lat, lng` per baris) jika Anda menggambar bentuk persisnya di geojson.io. |
| `Description (EN / ID / NIA)` | **Ya** (≥1 bahasa) | Deskripsi singkat beserta keterangan apakah posisi/denahnya pasti atau ilustratif. |

---

### 4.4 Peristiwa Linimasa Sejarah (`[TIMELINE]`)
*Templat: `content/templates/04-timeline-event.txt` → memperbarui `data/timeline.json`*

```text
[TIMELINE]
ID: 1865-denninger-mission
Year: 1865
Year Label: 1865
Color: blue
Place ID: gunungsitoli
Title (EN): Early Mission Station in Gunungsitoli
Title (ID): Pos Misi Awal di Gunungsitoli
Title (NIA):
Wiki URL: https://nia.wikipedia.org/wiki/Ofan%C3%B6%C5%B5a_Gin%C3%B6t%C3%B6_Nono_Niha
```

- **Diurutkan kronologis secara otomatis:** Anda tidak perlu mencari urutan di dalam berkas JSON — skrip otomatis mengurutkan `data/timeline.json` berdasarkan `Year`.
- **Mendukung tahun Sebelum Masehi (SM / BCE):** Tulis `Year: -12000` atau `Year: 12000 BCE` (atau `12000 SM`), lalu atur `Year Label: ~12.000 SM`.
- **Terhubung ke peta:** Isi `Place ID:` atau `Itinerary ID:` agar mengklik kartu linimasa langsung mengarahkan peta ke desa atau perjalanan tersebut.
- **Tautan khusus per bahasa:** Gunakan `Wiki URL:` untuk satu tautan bersama, atau `Wiki URL (EN):`, `Wiki URL (ID):`, `Wiki URL (NIA):` untuk tautan berbeda pada tiap bahasa.

---

### 4.5 Perjalanan Sejarah (`[ITINERARY]` + `[STOP]`)
*Templat: `content/templates/05-itinerary.txt` → membuat `data/itineraries/<id>.json` dan memperbarui `data/itineraries/index.json`*

Tulis satu bagian `[ITINERARY]`, lalu diikuti sebanyak mungkin blok `[STOP]` sesuai urutan perjalanan:

```text
[ITINERARY]
ID: 1865-denninger-gunungsitoli
Year: 1865
Timeline ID: 1865-denninger
Color: blue
Layers: missionary-colonial
Title (EN): 1865: Early Mission Arrival in Gunungsitoli
Title (ID): 1865: Kedatangan Misi Awal di Gunungsitoli
Title (NIA):
Summary (EN): Overview of the journey shown at the top of the itinerary player.
Summary (ID): Ringkasan perjalanan yang ditampilkan di bagian atas pemutar perjalanan.
Summary (NIA):
Route Note (EN): Route path is illustrative based on 19th-century accounts.
Route Note (ID): Jalur perjalanan bersifat ilustratif berdasarkan catatan abad ke-19.
Route Note (NIA):

[STOP]
Short Label: Gunungsitoli
Place ID: gunungsitoli
Date Label: 1865 · Kedatangan
Title (EN): Arrival at Gunungsitoli
Title (ID): Tiba di Gunungsitoli
Title (NIA):
Narrative (EN): What happened at this stop.
Narrative (ID): Kisah peristiwa yang terjadi di perhentian ini.
Narrative (NIA):
Critical Reading (EN): Compare missionary narratives with local Nias perspectives.
Critical Reading (ID): Bandingkan catatan misi dengan sudut pandang masyarakat Nias.
Critical Reading (NIA):
Sources:
- wikipedia | Kota Gunungsitoli — Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Kota_Gunungsitoli

[STOP]
Short Label: Ombölata
Coordinates: 1.2100, 97.6500
Date Label: 1865 · Kunjungan Pedalaman
Title (EN): Visit to Ombölata
Title (ID): Kunjungan ke Ombölata
Title (NIA):
Narrative (EN): Narrative for the second stop.
Narrative (ID): Narasi untuk perhentian kedua.
Narrative (NIA):
```

Pengaturan otomatis untuk perjalanan sejarah:
- **`Subtitle`:** Otomatis dibuat sebagai `Perhentian 1 → Perhentian 2 → Perhentian 3` jika dikosongkan.
- **`Route`:** Otomatis menghubungkan koordinat tiap `[STOP]` berurutan, kecuali Anda menambahkan daftar titik jalur khusus di bawah `Route:`.
- **`Coordinates` pada `[STOP]`:** Otomatis diambil dari `Place ID` jika dikosongkan!
- **`Camera` pada `[STOP]`:** Otomatis dibingkai secara 3D (lebih dekat jika `Building ID` diisi). Untuk menyesuaikan sudut pandang secara manual, tambahkan `Camera: zoom=16.2, pitch=62, bearing=25`.

---

### 4.6 Tokoh / Personage (`[PERSONAGE]`)
*Templat: `content/templates/07-personage.txt` → memperbarui `data/personages.json`*

Entri yang ditambahkan di sini tampil di tab **Tokoh** (*Personage*) pada bilah samping kiri, dapat disaring menurut kategori, serta terhubung langsung ke lokasi di peta, perjalanan sejarah, linimasa, foto arsip, dan sumber primer:

```text
[PERSONAGE]
ID: w-l-steinhart
Name: W. L. Steinhart
Alternative Names: Willem Leonard Steinhart
Lifespan: 1898 – 1973
Category: scientist
Role (EN): Missionary-Scholar & Recorder of Li Niha Hoho
Role (ID): Peneliti & Perekam Hoho Li Niha
Role (NIA):
Places: gomo, bawomataluo
Itineraries:
Year: 1937
Nias Wikipedia Title:
Bio (EN): Recorded and published extensive Li Niha hoho oral poetry from South Nias and the Batu Islands.
Bio (ID): Merekam dan menerbitkan kumpulan puisi lisan hoho Li Niha dari Nias Selatan dan Kepulauan Batu.
Bio (NIA):
Critical Note (EN): Provides primary Li Niha oral literature for comparing against colonial accounts.
Critical Note (ID): Menyediakan sastra lisan primer Li Niha untuk dibandingkan dengan catatan kolonial.
Critical Note (NIA):
Sources:
- hoho | Hoho — Puisi Lisan di Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Hoho
- arsip | Arsip Ono Niha — Koleksi Hoho Steinhart | https://arsip.ononiha.org/
```

Nilai `Category` standar: `historical-leader` (Pemimpin Sejarah), `cultural-figure` (Tokoh Budaya), `scientist` (Ilmuwan & Peneliti), `missionary` (Misionaris), `notable` (Tokoh Terkenal).

---

### 4.7 Paket Cerita Lengkap (Satu Berkas untuk Semua)
*Templat: `content/templates/06-complete-story-bundle.txt`*

Saat meneliti suatu peristiwa atau perjalanan sejarah, sering kali paling mudah menulis **semuanya dalam satu berkas teks**: `[LAYER]` baru (jika perlu), daftar `[PLACE]`, `[BUILDING]`, peristiwa `[TIMELINE]`, `[ITINERARY]` beserta `[STOP]`-nya, serta profil `[PERSONAGE]` terkait. Skrip konverter memprosesnya sesuai urutan ketergantungan (`LAYER` → `PLACE` → `BUILDING` → `TIMELINE` → `ITINERARY` → `PERSONAGE`), sehingga bangunan, perhentian, dan tokoh dapat langsung merujuk ke desa dan perjalanan baru yang Anda tulis di bagian atas berkas yang sama!

---

## 5. Tips Penulisan (Ejaan Li Niha, Koordinat, Foto & Sumber)

### 5.1 Ejaan Asli Li Niha
- Selalu gunakan huruf khas Li Niha pada `Name (Li Niha)` dan kolom `NIA`:
  - **`ö` / `Ö`** (contoh: `Lölöwa'u`, `Bawömataluo`, `Börönadu`, `Tanö Niha`)
  - **`ŵ` / `Ŵ`** (contoh: `Siŵahumola`, `Ofanöŵa`)
  - **Tanda hamzah / glottal stop `'`** (contoh: `Lölöwa'u`, `Ni'amoni'ö`)
- Sertakan ejaan resmi Indonesia maupun ejaan lama Belanda/Jerman pada kolom `Alternative Names:` (dipisahkan `;`) agar pengguna yang mencari ejaan tersebut tetap menemukan entri Li Niha yang tepat.

### 5.2 Cara Mudah Mendapatkan Koordinat
1. Buka [Google Maps](https://maps.google.com) atau [OpenStreetMap](https://www.openstreetmap.org) lalu perbesar ke desa atau situs di Pulau Nias.
2. **Klik kanan** pada titik lokasi tersebut lalu klik angka koordinatnya (contoh: `0.918591, 97.514732`) untuk menyalin.
3. Tempel langsung setelah `Coordinates:`.
   - Anda **tidak perlu membalik urutan angka**! Karena Pulau Nias berada di sekitar lintang `0.5–1.5` dan bujur `97.1–97.9`, skrip konverter otomatis mengenali urutan Google Maps `(lintang, bujur)` maupun GeoJSON `(bujur, lintang)` dan selalu menyimpannya dalam format GeoJSON yang benar.

### 5.3 Menambahkan Foto dari Wikimedia Commons
Setiap `[PLACE]`, `[BUILDING]`, atau `[STOP]` dapat menampilkan foto arsip dari Wikimedia Commons (aplikasi otomatis memuat pratinjau gambar, tampilan layar penuh, dan kredit lisensi secara langsung).

Tempel nama berkas `File:...` atau URL lengkap halaman foto Wikimedia Commons di bawah `Photos:`:

```text
Photos:
- File:Ewald Krumm's Mission House in Lahusa, West Nias.png
  Caption (EN): Ewald Krumm's mission house in Lahusa (Sirombu, West Nias), c. 1900
  Caption (ID): Rumah misi Ewald Krumm di Lahusa (Sirombu, Nias Barat), sekitar 1900
  Caption (NIA): Omo misi Ewald Krumm ba Lahusa (Sirombu, Nias Barat), ambö töra 1900
```

Atau gunakan format ringkas satu baris:
```text
Photos:
- File:Ewald Krumm's Mission House in Lahusa, West Nias.png | Rumah misi Ewald Krumm di Lahusa, sekitar 1900
```

### 5.4 Menautkan Sumber Referensi
Di bawah `Sources:`, tulis satu sumber per baris dengan format `tipe | Judul Tautan | URL`:

```text
Sources:
- wikipedia | Bawömataluo — Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Baw%C3%B6mataluo
- commons | Foto Bersejarah Bawömataluo — Wikimedia Commons | https://commons.wikimedia.org/wiki/Category:Baw%C3%B6mataluo
- hoho | Hoho — Tradisi Lisan di Wikipedia Li Niha | https://nia.wikipedia.org/wiki/Hoho
- wikibooks | Teks Primer Mentah — Wikibuku Li Niha | https://nia.wikibooks.org/
- arsip | Arsip Ono Niha — Arsitektur & Etnografi Nias Selatan | https://arsip.ononiha.org/
```

| Nilai `tipe` | Warna Lencana | Paling Cocok Untuk |
|---|---|---|
| `wikipedia` | Biru | Artikel di **Wikipedia Li Niha** (`nia.wikipedia.org`) |
| `commons` | Hijau | Foto & kategori di **Wikimedia Commons** (menampilkan gambar kecil otomatis jika menautkan ke `File:`) |
| `hoho` | Hijau kebiruan (*Teal*) | Teks puisi lisan ***hoho*** asli di Wikipedia Li Niha |
| `wikibooks` | Ungu | Teks primer mentah & transkrip di **Wikibuku Li Niha** (`nia.wikibooks.org`) |
| `arsip` | Kuning keemasan (*Ochre*) | Buku digital, laporan kolonial, dan artikel di **Arsip Ono Niha** (`arsip.ononiha.org`) |

*(Tips: Jika Anda tidak menuliskan `tipe`, skrip akan otomatis mendeteksinya dari alamat URL!)*

---

## 6. Menerjemahkan Konten yang Sudah Ada ke Li Niha (atau ID / EN)

Anda dapat mengekspor data aplikasi yang sudah ada ke format teks biasa yang sama, mengisi kolom `NIA` (atau `ID` / `EN`), lalu mengimpornya kembali — tanpa perlu menyentuh JSON sama sekali!

```bash
# Ekspor semua desa/tempat agar penerjemah dapat mengisi bagian Li Niha (NIA)
python3 scripts/convert_content.py export --only places -o content/submissions/terjemahan-tempat.txt

# Ekspor semua lapisan sejarah
python3 scripts/convert_content.py export --only layers -o content/submissions/terjemahan-lapisan.txt

# Ekspor satu perjalanan sejarah tertentu
python3 scripts/convert_content.py export --only itinerary:1900-ewald-krumm -o content/submissions/terjemahan-krumm.txt

# Ekspor semua tokoh (Personage)
python3 scripts/convert_content.py export --only personages -o content/submissions/terjemahan-tokoh.txt

# Ekspor seluruh data menjadi satu berkas teks
python3 scripts/convert_content.py export --only all -o content/submissions/terjemahan-semua.txt
```

Setelah selesai diterjemahkan, impor kembali berkasnya:
```bash
python3 scripts/convert_content.py import content/submissions/terjemahan-tempat.txt
```

*(Untuk menerjemahkan teks tombol dan menu antarmuka aplikasi — seperti "Cari", "Lapisan Sejarah", "Tutup" — edit berkas [`i18n/nia.json`](./i18n/nia.json); lihat panduan di [GUIDE.md Bagian 7](./GUIDE.md#7-translating-the-ui-into-li-niha-i18nniajson).)*

---

## 7. Mengonversi & Melihat Pratinjau Secara Lokal (Untuk Pengelola & Kontributor dengan Python)

Kebutuhan: hanya **Python 3** (tanpa Node.js, tanpa `npm`, tanpa `pip install`).

### Langkah 1 — Uji Coba Pratinjau (`--dry-run`) Tanpa Mengubah Berkas
```bash
python3 scripts/convert_content.py import content/submissions/cerita-saya.txt --dry-run
```
Periksa daftar perubahan serta peringatan yang muncul (misalnya salah ketik nama kolom atau `ID` lapisan/tempat yang belum terdaftar).

### Langkah 2 — Konversi & Pindahkan ke Folder `data/`
```bash
# Mengimpor satu berkas teks
python3 scripts/convert_content.py import content/submissions/cerita-saya.txt

# Atau mengimpor semua berkas .txt/.md di dalam content/submissions/ sekaligus
python3 scripts/convert_content.py import content/submissions/
```

### Langkah 3 — Validasi Seluruh Berkas Data
```bash
python3 scripts/convert_content.py validate
```
Perintah ini memeriksa keabsahan sintaks JSON, rentang koordinat Nias, ketertutupan poligon bangunan, serta semua tautan silang antar lapisan, tempat, bangunan, linimasa, dan perjalanan.

### Langkah 4 — Pratinjau di Peramban
```bash
python3 -m http.server 8080
```
Buka **http://localhost:8080** dan muat ulang penuh (`Ctrl+Shift+R`) untuk memastikan penanda tempat, bangunan 3D, linimasa, foto, dan pemutar perjalanan tampil dengan baik.

### Langkah 5 — Simpan (*Commit*) & Terbitkan
Simpan berkas teks di `content/submissions/` (opsional, berguna sebagai arsip yang mudah ditinjau) bersama berkas JSON/GeoJSON yang diperbarui di `data/`, lalu kirim (*push*) ke cabang `main` atau buka *Pull Request*. GitHub Pages akan otomatis memperbarui situs publik.

---

## 8. Pemecahan Masalah & Pertanyaan Umum (FAQ)

- **Saya tidak sengaja menjalankan skrip konverter dua kali — apakah datanya akan menjadi ganda?**
  Tidak! Setiap bagian dicocokkan berdasarkan `ID`-nya. Menjalankan ulang skrip hanya akan memperbarui entri yang sudah ada.

- **Bolehkah paragraf cerita saya mengandung tanda titik dua (`:`), tanda kutip (`"`), atau tanda petik tunggal (`'`)?**
  Boleh! Berbeda dengan JSON, Anda tidak perlu mengkhawatirkan tanda kutip atau apostrof (seperti `Lölöwa'u` atau `"Bukit Matahari"`), dan tanda titik dua di dalam kalimat ditangani dengan aman.

- **Bagaimana jika saya hanya bisa menulis dalam Bahasa Indonesia (atau hanya Li Niha / hanya Bahasa Inggris)?**
  Isi saja bahasa yang Anda kuasai (misalnya `Summary (ID): ...`) dan biarkan bahasa lainnya kosong. Aplikasi akan otomatis menampilkan teks Anda di semua pilihan bahasa sampai ada kontributor lain yang melengkapi terjemahannya.

- **Mengapa validator menampilkan peringatan `Place 'xyz' references unknown layer '...'`?**
  Pastikan ID lapisan pada kolom `Layers:` cocok dengan salah satu `ID` di [`data/layers.json`](./data/layers.json) (atau buat blok `[LAYER]` baru di dalam berkas `.txt` Anda).

- **Bangunan 3D saya belum terlihat di peta — di mana letaknya?**
  Bangunan 3D muncul saat peta diperbesar (`zoom >= 12`), sedangkan label nama bangunan tampil pada `zoom >= 14.3`. Klik penanda desa terkait lalu tekan tombol **Zoom 3D** pada kartu bangunan di panel kanan.

- **Ingin mengedit JSON/GeoJSON secara langsung?**
  Lihat referensi teknis lengkap di [GUIDE.md](./GUIDE.md).
