---
slug: bt12-chuyen-dong-chat-diem
number: 114
title: "Bài toán vận tốc và gia tốc chất điểm bằng symbolic"
topic: symbolic
level: 2
source: "BT_12.pdf · Bài 9"
tags: [syms, diff, solve, subs, double]
starter: |
  syms t
  s = t^3 - 3*t;
  % Tìm vận tốc v, gia tốc a, gia tốc tại t = 2 (a2) và gia tốc lúc v = 0 với t > 0 (a_v0)
---

## Đề bài
Phương trình chuyển động của một chất điểm là $s(t) = t^3 - 3t$ ($t \ge 0$, đơn vị mét và giây). Dùng symbolic (`syms t`) tìm:

1. Biểu thức vận tốc `v` $= s'(t)$ và gia tốc `a` $= s''(t)$.
2. Giá trị số gia tốc sau 2 giây: `a2` $= a(2)$.
3. Giá trị số gia tốc tại thời điểm $t > 0$ mà vận tốc bằng 0: `a_v0`.

## Kết quả mong đợi
`v = 3t^2 - 3`, `a = 6t`, `a2 = 12`, `a_v0 = 6` (tại $t = 1$).

## Gợi ý 1
Tính `v = diff(s, t); a = diff(v, t);`.

## Gợi ý 2
Giải `ts = solve(v == 0, t);`, chọn nghiệm dương `t_pos = ts(ts > 0);` rồi thế vào `a`.

## Gợi ý 3
```matlab
syms t
s = t^3 - 3*t;
v = diff(s, t); a = diff(v, t);
a2 = double(subs(a, t, 2));
ts = solve(v == 0, t); t_pos = ts(ts > 0);
a_v0 = double(subs(a, t, t_pos(1)));
```

## Lời giải
```matlab
syms t
s = t^3 - 3*t;
v = diff(s, t);
a = diff(v, t);
a2 = double(subs(a, t, 2));
ts = solve(v == 0, t);
t_pos = ts(ts > 0);
a_v0 = double(subs(a, t, t_pos(1)));
```

**Đáp án:** `v = 3t^2 - 3`, `a = 6t`, `a2 = 12` m/s², và tại thời điểm $t = 1$ s (khi $v = 0$) thì `a_v0 = 6` m/s².
