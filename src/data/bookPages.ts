// 由 npm run book 從 scripts/book.json 產生，不要手改。
// 頁面內容用解鎖事件加密，看原始碼看不到日期和內容。
export interface SealedPage { id: string; hint: string; event: string; check: string; data: string }

export const BOOK_PAGES: SealedPage[] = [
  {
    "id": "p01",
    "hint": "一份寫著「受理」的公文，是一切的開始。",
    "event": "hunt1",
    "check": "85ed0ed4e11794de42f05a29b5c20b5ce80afb7422912286b1b26d062f30ae35",
    "data": "8imrVCXFJ7lMQ+RIe1Ftc+PD+ZyNlA/Pr37NKMxTGPJ2f1lLof2pEz8TjIC2ONo4nSkv/6SPqkrdoA+BfDGHiPPmYuDMUxrdHDeujeoVt9LP1FNdlAzuVZYXAld1RP/DaR/CQ4RekGQIsL6JYyjICdnj3davbipbEG5+yG41p4cmnfBjSnLQinzuOetGjC2qNFYnyKFmI3mveHH8l6DHEBGaHnfjT/wznNeX2a6oalxvxSfMAvQB4gd5vnZpu1ZAR2tjNi7jHv3VARdlBaEA8dkMm1wcH/jXUHpfUuR3OscWVg=="
  },
  {
    "id": "p06",
    "hint": "家裡有一台會加熱的小設備。",
    "event": "airfryer",
    "check": "c9b697371a42eae6210eb9ef5ab6c83b13e1ff5ca1827a8920a6527adb23ef82",
    "data": "QCAWyjNXxR8xE4f9fHJSAZULX0GtPhLZAYQIhmh0HLCWrSujkLAwtqYZiLn3IGObByrEyYKguPcJalZcSLiWUvDzvHzi6sJI2gscR0lC7cLP4LWu5/eqw+KV6BHhiYUD/gvqRgMDFtmRiNUEFC67gVSklq1OgMoe2THnJUldwJn136Re834JRS6q94NIEqS8VqRWlaSORX4Sov2Dg7ikGY+ej8cdPxJBc5rRLInXPfpdV/g0HOuH3o77AhRWqQ=="
  },
  {
    "id": "p05",
    "hint": "有人把字寫反了，還堅持沒錯。",
    "event": "hunt7",
    "check": "389eee1d01eb7d9bfa494772ecd719a407d6fae17065b206c2a215b8c46bc2dd",
    "data": "WCzDmQEzp8/l8uxeVGgxxAysHUvUv2/aYvZfxSziVuq3BebnyBXJI/+z87i/PgDi2K+rSSB7L+geJYoBx8/qCdGU6Kh4BfDoVwW+PML9Pg9Zb4I3fs5MCVc/z1lnzZeJB4SV5b9ZXxAlKz4nFLt6t8C4nZpODsL1nwMKbqRdYtzIx3FkmsVBrud4orI5A9OBHLgazEsookQAB46NhfAaD37CU7B4tDNkKz1r1DquPPcrNAtQh1KbhjXZTKxxQBZQcsscLcOf7CTdog=="
  },
  {
    "id": "p07",
    "hint": "衣服的顏色藏著數字。",
    "event": "hunt3",
    "check": "ee1d01f3e7970039db26645ccc4b9f5c36175cad0ff80930b72e1281dc173c19",
    "data": "+hIuRkkTLT9g23gW08dCXuoYIIkwEMTpifYp1Hk5krdP1yb4F2f9zmZ6jgtHedCOyHs+4AJ1s0IW/FhQ+kZCVITvptq5SLYTc1v2bdAq/VGTcOzOhsU4u38YBWWLfq51Ejei4Q25sqIlloDMRxj/yp5WKrtBTtOxJkWuTMfqtzLEePmsk0NCylRNBgtKIu+GgC3blPqb4ej0r4ynfVU22kKNLHIn5Ej4hDZGQ19La0XU03+hk5F1GPLk4l8t6Q=="
  },
  {
    "id": "p08",
    "hint": "一盆硬幣，一枚都不能少。",
    "event": "hunt4",
    "check": "439127ce384feea32a1523d2533c458c212744db11faadb52bb436387c695044",
    "data": "9/qslKh2o427YTMy6wZ1Giqii0zhsH5WLHuAreoZhi6udAPPHtwj0NXSzQTxGaCR+Vqkkg1vE/iOF/hDtb0WMwmswDXZXbRtu7Dq/20mB5sI5fRbalJwjnpH2mVz79mR9dFy0Ng5M937sj8i9+mHerYBBBwjbiAyq8TaTg1bfzgoAolr/j1JqjEJOejIb+b1a//AcYqXm1mtvtva6CGXpvnz46PRbCXntwrbk4AskFXbdFqsxPUVEdH0Jw=="
  },
  {
    "id": "p02",
    "hint": "一台只會說「啟用碼錯誤」的機器。",
    "event": "decoderlock",
    "check": "35772fb6353a2fe4409c29cf9d9700bd4ed61ccff947dc9de20f1821e2834f0e",
    "data": "b/e2ZMUtpK4nxLbqDOTGtSmRkaGcYthSmroRIzB/n+UEIu+3adBym2zs28kNSJd8/IaPR48DO8oateHDElnpB6AdBPMb0yX05aU8XT+HK9jsVpmzKPJhhbxEMtNixdIrWgHhUjgA1DPMpJwoFrx0TVqFM4+TiJSERHptMYUwxWhC4H0FReyxIv9zIZhcX8bRrWrAh8xpaWNC/amfit/wwBn/+Zyw3KR86LzoeHVjlTaAhFOfFcqCQi3xRXZX8l5hBpnV5g=="
  },
  {
    "id": "p10",
    "hint": "燈全亮的那一刻，所有人都轉過頭。",
    "event": "endingB",
    "check": "58798d17e20c0b7e3e20ada0b99b786fb0b97e78d8e08c9fcf5be6c020c61fcc",
    "data": "4qyOSY64KUhp5JtM5Cnev0HLBhcZEkhM7NAA6BoqDbJDk+wOTZSlsrx//e/61Z+ORs/8g9gMrJbbhqURmejeu2gR5R+qJiYpBKZGJ6vKcdatm425X5GSP4jpDtJjiev9KBB20DwfNtXkTDQh46TJyK79+uub6RpNNrO/oAIK67s/X4mELxTZcGXuIbFMfLPFCtnyq4IJtcutEqHqH+6/U8pO9ZWNdLWGaOL6N2BgbHkR9mtMII4PKOj5HiRoiG+ml8hxIJRAdiwI5j/+5iGskAeHxg=="
  },
  {
    "id": "p09",
    "hint": "一扇需要四位數的門。",
    "event": "bossdoor",
    "check": "cfc8dd68ec56fd7193bfff2c9a9e63da1607285696031aecfb8c2ad9b6dced47",
    "data": "SUJlIz5rbPcIhUQ4y+JxW5EXxpO7/2h8i6VdMT6Y9WTBX6QxtZbRhhgQE3ZoVjXYIw4pNa//VTzRmCQBqsLYD1Fp5YvFylqlG2+7sndoZIy3V840KCDA0u5vGEZqFApQ9tJukzwdwc7XvoRIrtv8X/B7+bzgHpAXCPUluJeGpSncX6fstyDS13Uy61tWMi13Wf4BSMsEwGJllQCdrR88aNd5dJFlOA6Zlxyt1oikEicUi1qmulkE72WXVfzpRO1oaWu9F58Gz9qOl5sR0A=="
  },
  {
    "id": "p04",
    "hint": "數字只有 0 和 1 的那一週。",
    "event": "hunt2",
    "check": "fbf8a78c0eb0136e2454d4f0e1e5a6ed54544c3a6d2f4e5d92a3c417c2c4b132",
    "data": "L5wSDh2w+xXalQB+K0UGei1vdbz/0TG8mLk0SrmiSJmsDE430U2DSZBJAsoAj+kRGnElw3E4ED5z61eNhaZkag9hbBl1k5pJbAn/g5tjgu6SvIiMKxxdwSllxlvjjBqpfp9dwo4TJ7BhVr9zBs9HAGDATqjrzLueX8jiwgNbEhVEXNhsjhm52zEOrYoCFmJMIEW4rdy5lgqM47ZTWhiMHrQZaZKYBiUiYvFhzPeJcZx9z4OB6/MD"
  },
  {
    "id": "p03",
    "hint": "有人學會了開燈。",
    "event": "ch1",
    "check": "e931a1fb0a5c129ed4a18b0628cc2dfcf87e66a6efd6a9619888a2a6a3dad455",
    "data": "vbDD7XtYQq+O28UrLiWFIMaDJIku8Gvty3hUUsE0GOU/zK4a7yg214EwgKQ4LdBYKQJymhhyh9b91VO7oZz3cWyPLEfOspWDfdcubq/5tkqeJeQpuV6hOSnvL9y9ParHJFw4SuahMjVbq869veOmOPVoHUdeGL4sBBTtLGKMbl5EQFamchrQeBm1xBzhiYHCrKqWLFaBOTujBLrD+ieMFK2tQZD2zzMRsmmnPSghJ+H80lf/iAZONb18N5FDKamaf8RH3xYhJ+9xBDnZHkh6nbbO4EWIGA=="
  }
];

export const BOOK_FINAL = {
  "event": "trueEnding",
  "check": "78db7b8213955e3ca74b28b9568c2687cc5d3027b33a96340646e212bb3fdb1b",
  "data": "w2uQRAUVKm5i/PdMniGbYtWa7Qo43mvP6Rg7tRECUcXvrqCphrajbqA9Etl5dLNRzCe9fMK8t3Mo9avz8gc9O9DyClCYDMAg9mGzMRJMkvFUXsj8BhSut6BG3tW1f+UQ+sTDtgTIWb30WiWflQIYytNnnB5kp+ia81hVqWRuGWswkTEud1JNpSarqobtzJ01fFeDTOXyJY3vZUhEYI/e7p4C6PBibLGlIV+yWiGyE22COHda4Lf9p5CcQpAmp+54D3hEqYlklt8rtiOhmOVEfaw13TP+5Q=="
};
