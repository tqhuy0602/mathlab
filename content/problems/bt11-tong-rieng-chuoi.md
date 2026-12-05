---
slug: bt11-tong-rieng-chuoi
number: 108
title: "Tính và vẽ dãy số hạng cùng 20 tổng riêng của chuỗi hội tụ"
topic: plot2d
level: 2
source: "BT_11.pdf · Bài 7"
tags: [cumsum, plot, hold, legend]
starter: |
  k = 1:20;
  % Tính xk = 1./(k.*(k+1)) và tổng riêng S = cumsum(xk), vẽ cả hai trên cùng hệ trục
  xk = [];
  S = [];
---

## Đề bài
Xét chuỗi hội tụ $\sum_{k=1}^{\infty} \frac{1}{k(k+1)} = 1$. Với `k = 1:20;`:

1. Tính vector 20 số hạng đầu `xk` $= \frac{1}{k(k+1)}$ và vector 20 tổng riêng đầu `S` $= \text{cumsum}(x_k)$.
2. Vẽ trên cùng hệ trục bằng `hold on`: `xk` màu xanh dương nét đứt (`'b--'`) và `S` màu đỏ nét liền (`'r-'`), bật `grid on` và đặt đủ `xlabel`, `ylabel`, `title`, `legend`.

## Kết quả mong đợi
`xk` giảm dần về `0`; `S(20) = 20/21 ≈ 0.9524` tiến sát về `1`; đồ thị gồm 2 đường `'b--'` và `'r-'`.

## Gợi ý 1
Dùng `xk = 1 ./ (k .* (k + 1));` và `S = cumsum(xk);`.

## Gợi ý 2
Vẽ `plot(k, xk, 'b--'); hold on; plot(k, S, 'r-');`.

## Gợi ý 3
```matlab
k = 1:20;
xk = 1 ./ (k .* (k + 1));
S = cumsum(xk);
plot(k, xk, 'b--'); hold on; plot(k, S, 'r-');
grid on; xlabel('k'); ylabel('Gia tri'); title('So hang va tong rieng'); legend('x_k', 'S_k');
```

## Lời giải
```matlab
k = 1:20;
xk = 1 ./ (k .* (k + 1));
S = cumsum(xk);
plot(k, xk, 'b--');
hold on;
plot(k, S, 'r-');
grid on;
xlabel('k');
ylabel('Gia tri');
title('Day so hang va tong rieng cua chuoi');
legend('x_k', 'S_k');
```

**Đáp án:** vì $\frac{1}{k(k+1)} = \frac{1}{k} - \frac{1}{k+1}$, tổng riêng rút gọn đúng bằng $S_N = 1 - \frac{1}{N+1} \to 1$.
