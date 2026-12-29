---
name: panggung-tempel
description: Kit animasi puppet cut-out 2D outline tebal di atas latar pseudo-3D kampung Indonesia. Tokoh chibi kepala besar, ekspresi sprite, artikulasi pivot tanpa jari, subtitle karaoke. Engine Node canvas prosedural, render chunk GitHub Actions 20 paralel.
---

# Panggung Tempel

Kit + engine orisinal bikinan sendiri. Semua aset digambar prosedural oleh
`engine/engine.mjs` (vektor canvas), tidak ada aset gambar eksternal, tidak
menyalin aset/teks/identitas kreator mana pun. Gaya umumnya: tokoh cut-out 2D
ber-outline hitam tebal ditempel di atas plate latar pseudo-3D detail.

## Spesifikasi gaya (terkunci)

- Canvas 1080x1920, 30fps. Subtitle zona aman y 62-72%, hindari kanan 18% dan bawah 22% (UI TikTok).
- Kepala 38-48% tinggi tokoh, torso oval, kulit flat, rambut bidang besar +
  highlight putih glossy 2-4 sapuan melengkung, pakaian 1 warna + 1 aksen,
  shading minim, drop-shadow tipis, outline 7-10px ujung membulat.
- Dua rig terpisah, JANGAN dicampur dalam satu tokoh:
  - `stik`: lengan/kaki stik tipis, tangan bulat tanpa jari.
  - `berisi`: lengan tebal, celana bidang penuh/sarung, sepatu oval, bayangan elips kontak lantai.
- Ekspresi: netral, senyum, gigi, kaget, marah, sedih, curiga, malu, lelah,
  tertawa, sakit, bangga. Mulut sprite garis/senyum/O/gigi/lidah/cemberut/
  miring/teriak; mode `talk` mengganti mulut 8-12fps.
- Artikulasi pivot bahu-siku-pinggul-leher, tanpa jari. Tangan sprite:
  bulat/menunjuk/telapak terbuka. Pose: pasif, pinggang, menunjuk, kaget,
  pegang2, miringkan, angkat, kertas, menulis, tendang, duduk, belakang,
  bahu, jalan, lari, jatuh, tepuk, garuk, peluk.
- Gerakan puppet terbatas: pose ditahan 0,6-1,4 dtk mengikuti dialog, bobbing
  idle, lengan masuk ease-out overshoot dari bahu, langkah 2 pose.
- Kamera hard cut wide-medium-close-insert, push-in 100→112% per scene,
  punch-in reaksi di scene close.
- Latar berlapis: langit jauh, bangunan perspektif 1-2 titik (horizon 38-45%),
  furnitur/kendaraan, tokoh, properti foreground, subtitle/efek. Tekstur
  bata/kayu/ubin, papan label generik orisinal, vignette ringan.
- Subtitle sans extra-bold stroke hitam, kata aktif kuning, maks 3 kata, pop scale.
- Audio: dialog dominan, BGM komedi ringan sekitar -24dB di bawah dialog,
  SFX pop/whoosh/ding/thud/ambience lokasi, jeda sebelum punchline.

## Katalog

- Background: lapangan, warung, kandang, panggung, posronda (malam), pasar,
  sekolah, dapur, jalan.
- Properti/hewan: meja, kursi, papan, wadah, kertas, amplop, bola, kerupuk
  gantung, kambing, ayam, kucing, motor, piala, payung, sapu, ember, karung,
  bendera, mic, gerobak.
- Rambut: belah, spiky, bun, keriting, hijab, peci, botak. Atribut: kumis,
  kacamata, sarung, keringat (`sweat`), kalung kambing, kambing makan (`makan`).

## Cara pakai

1. Tulis story module (lihat `examples/kambing-juara-kerupuk.mjs`): array
   `SCENES`, tiap scene `{bg, dur, cam, focus, chars, propsBack, props, words}`.
   Tokoh `{x, y (kaki), s (tinggi px), rig, skin, hair, shirt, accent, pants,
   expr, pose, flip, talk, sweat, tilt}`. Properti `{kind, x, y, s, flip, label, col}`.
2. VO dulu (Speko Puck), durasi scene dibagi proporsional jumlah kata barisnya.
3. Render TIDAK di VM. GitHub Actions 20 job paralel (workflow `render.yml`,
   matrix chunk), repo publik, lalu tarik chunk, concat, mux VO+BGM+SFX,
   finalisasi -14 LUFS, preview 720p crf28 faststart + contact sheet.
4. Cerita selalu bikinan sendiri, suasana Indonesia, background sesuai cerita
   per adegan, backsound beda tiap cerita. Jangan tiru cerita kreator lain.

## Render lokal (hanya untuk cek still/sintaks, bukan produksi)

```bash
npm install
node engine/render.mjs examples/kambing-juara-kerupuk.mjs --info
```

## Lisensi

Kit ini bikinan sendiri untuk produksi Baginda Raja. Bebas dipakai dan
dimonetisasi untuk video sendiri; jangan dijual sebagai kit/engine.
