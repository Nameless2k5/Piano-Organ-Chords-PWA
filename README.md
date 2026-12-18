# Hợp Âm Studio — Piano & Organ Chords PWA

Ứng dụng web tiến bộ (PWA) học hợp âm Piano và Organ từ cơ bản đến nâng cao (Level 0 – Level 5), hoạt động mượt trên điện thoại, máy tính bảng và máy tính để bàn, hỗ trợ ngoại tuyến và kết nối đàn MIDI vật lý.

## Tính năng chính

- **Lộ trình 6 cấp độ (Level 0 – Level 5)**:
  - **Level 0**: Làm quen bàn phím, quãng 8, số ngón tay, số La Mã & bài kiểm tra nhận diện nốt tốc độ (60s).
  - **Level 1**: Hợp âm 3 cơ bản (Major, Minor, Dim, Aug) & 12 giọng phổ biến.
  - **Level 2**: Đảo hợp âm (Đảo 1, Đảo 2), voice leading tối thiểu (`C -> G/B -> Am -> F`), vòng `ii–V–I`.
  - **Level 3**: Hợp âm 7 (`Maj7`, `m7`, `7`, `m7b5`, `dim7`) & chức năng hòa âm.
  - **Level 4**: Hợp âm mở rộng (`9`, `11`, `13`, `sus2/sus4`, `add9`, slash chords) & kỹ thuật đệm Organ (Ballad, Pop, Nhà thờ).
  - **Level 5**: Altered chords (`#5`, `b5`, `#9`, `b9`), Secondary Dominants, Tritone Substitution, Modal Interchange & Reharmonize.
- **Hai chế độ nhạc cụ tách biệt**:
  - **Piano**: Âm vang tự nhiên, bàn đạp Sustain (`Space`), độ vang Reverb và chế độ Rải nốt (Arpeggio).
  - **Organ**: Giữ âm liên tục, 5 kiểu tiếng Organ (`Organ Jazz ấm`, `Organ Ballad êm`, `Organ Pop sáng`, `Organ Nhà thờ`, `Organ Sôi động`), thanh **Độ mở âm (Swell)** và hiệu ứng **Độ rung (Rotary)**.
- **Bàn phím SVG đa chạm & Web MIDI**: Hỗ trợ `touch-action: none`, phím tắt PC (`Z–M`, `Q–I`), chế độ giữ phím chuột và kết nối đàn MIDI qua USB/Bluetooth.
- **Từ điển hợp âm, Ôn tập ngắt quãng (SRS) & Progression Lab**: Tra cứu nhanh, tự động đưa hợp âm sai vào hàng đợi ôn tập SM-2, tạo vòng hợp âm, Transpose, đổi nhịp (`4/4`, `3/4`, `6/8`), lưu IndexedDB và xuất `.mid` / `.json`.

## Kiến trúc

- `src/theory/`: Logic nhạc lý thuần TypeScript (`tonal`), thế đảo, chấm điểm và xuất file MIDI.
- `src/audio/`: Web Audio API tổng hợp Piano/Organ và Sequencer lookahead.
- `src/midi/`: Tích hợp Web MIDI API.
- `src/storage/`: Lưu trữ IndexedDB (`idb`) và thuật toán SM-2 SRS.
- `src/data/`: Giáo trình Level 0–5 và mẫu vòng hợp âm.
- `src/components/`: Giao diện React + Tailwind CSS + bàn phím SVG.

## Chạy cục bộ

```bash
npm install
npm run dev
npm test -- --run
npm run build
```
