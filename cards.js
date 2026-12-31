/* 수익인증 그림 3장(2027-01-01, 디자인은 지피티). cardSale = 소문내기 매출 대표 이미지, cardSmn = 소문내기 순수익, cardBlog = 블로그 순수익.
   셋 다 1080x1080 canvas 를 돌려준다. 자료는 smn.js·index.html 이 넘긴다. 플러스 초록, 마이너스 빨강은 이번 달 달력과 같은 색 */
(() => {
  const font = '"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif';

  function canvas() {
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1080;
    return c;
  }

  function context(c, background = "#ffffff") {
    const ctx = c.getContext("2d");
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 1080, 1080);
    ctx.textBaseline = "middle";
    return ctx;
  }

  function fit(ctx, text, x, y, maxWidth, size, minSize, weight = 700, color = "#20252b", align = "left") {
    const value = String(text ?? "");
    let fontSize = size;
    ctx.textAlign = align;
    while (fontSize > minSize) {
      ctx.font = `${weight} ${fontSize}px ${font}`;
      if (ctx.measureText(value).width <= maxWidth) break;
      fontSize -= 2;
    }
    ctx.font = `${weight} ${fontSize}px ${font}`;
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, maxWidth);
    return fontSize;
  }

  function rounded(ctx, x, y, w, h, r, color) {
    ctx.fillStyle = color;
    if (typeof ctx.roundRect === "function") {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, r);
      ctx.fill();
    } else {
      ctx.fillRect(x, y, w, h);
    }
  }

  function money(value, signed = false) {
    if (value == null) return "–";
    const n = Math.round(Number(value) || 0);
    if (n === 0) return "0원";
    const abs = Math.abs(n).toLocaleString("ko-KR");
    return `${n < 0 ? "−" : signed ? "+" : ""}${abs}원`;
  }

  function profitColor(value) {
    return value > 0 ? "#1f845a" : value < 0 ? "#c9372c" : "#8b929a";
  }

  // 제목 상자 색: 블로그 = 수익인증 파란 창, 소문내기 = 대표 이미지 바탕(같은 분홍)
  const BLUE = "#3367c5";
  const PINK = "#b23a6c";
  const NAVY = "#223168";   // 텐핑 로고 색

  function header(ctx, title, date, color) {
    ctx.textAlign = "left";
    ctx.font = `700 42px ${font}`;
    rounded(ctx, 64, 52, ctx.measureText(title).width + 52, 80, 14, color);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(title, 90, 93);

    ctx.textAlign = "right";
    ctx.fillStyle = "#727983";
    ctx.font = `500 32px ${font}`;
    ctx.fillText(date || "", 1016, 92, 300);
    ctx.textAlign = "left";
  }

  function drawMetrics(ctx, metrics, topY) {
    const left = 64;
    const right = 1016;
    const gap = 24;
    const cellW = (right - left - gap * 2) / 3;

    metrics.forEach(([label, value], i) => {
      const x = left + i * (cellW + gap);
      ctx.strokeStyle = "#d8dde3";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, topY);
      ctx.lineTo(x + cellW, topY);
      ctx.stroke();

      const n = value == null ? null : Number(value) || 0;
      fit(ctx, label, x + cellW / 2, topY + 42, cellW, 30, 28, 500, "#626a74", "center");
      fit(
        ctx,
        money(n, true),
        x + cellW / 2,
        topY + 98,
        cellW,
        48,
        30,
        750,
        n == null ? "#8b929a" : profitColor(n),
        "center"
      );
    });
  }

  function cardSale(d) {
    const c = canvas();
    const ctx = context(c, PINK);
    const amount = Math.max(0, Math.min(9999999, Math.round(Number(d.won) || 0)));
    const amountText = `${amount.toLocaleString("ko-KR")}원`;

    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 100px ${font}`;
    ctx.fillText("소문내기 매출", 540, 372);

    fit(ctx, amountText, 540, 562, 968, 236, 76, 800, "#ffffff", "center");

    if (d.diff != null) {
      const diff = Math.round(Number(d.diff) || 0);
      const diffText = `전날 대비 ${diff > 0 ? "+" : diff < 0 ? "−" : ""}${Math.abs(diff).toLocaleString("ko-KR")}원`;
      fit(ctx, diffText, 540, 742, 900, 52, 30, 600, "#ffffff", "center");
    }

    return c;
  }

  function cardSmn(d) {
    const c = canvas();
    const ctx = context(c);
    header(ctx, "소문내기 순수익", d.date, PINK);

    // 텐핑 매출 − 광고비 = 순수익 세 띠(2027-01-01 사용자가 고른 8번). 순수익 띠는 플러스 초록, 마이너스 빨강
    const net = Number(d.net) || 0;
    const band = (y, h, bg, label, text, ink, size) => {
      rounded(ctx, 64, y, 952, h, 18, bg);
      fit(ctx, label, 104, y + h / 2, 230, 40, 30, 600, ink);
      fit(ctx, text, 976, y + h / 2, 640, size, 54, 800, ink, "right");
    };
    band(164, 150, NAVY, "텐핑 매출", money(d.sale), "#ffffff", 76);
    fit(ctx, "−", 540, 342, 100, 56, 40, 700, "#8b929a", "center");
    band(370, 150, "#eef1f4", "광고비", money(d.cost), "#626a74", 76);
    fit(ctx, "=", 540, 548, 100, 56, 40, 700, "#8b929a", "center");
    band(576, 264, net ? profitColor(net) : "#6b7480", "순수익", money(net, true), "#ffffff", 124);

    drawMetrics(ctx, [
      ["오늘 부업 총수익", d.day],
      ["이번 달 부업 총수익", d.month],
      ["소문내기 총수익", d.total]
    ], 884);

    return c;
  }

  function cardBlog(d) {
    const c = canvas();
    const ctx = context(c);
    header(ctx, "블로그 순수익", d.date, BLUE);

    const net = Number(d.net) || 0;
    fit(ctx, d.netText || money(net, true), 64, 218, 952, 122, 54, 800, profitColor(net));
    fit(ctx, d.sub || "", 64, 312, 952, 36, 28, 500, "#626a74");

    const items = Array.isArray(d.items) ? d.items.slice(0, 6) : [];
    const stripX = 64;
    const stripY = 396;
    const stripW = 952;
    const stripH = 56;
    const positive = items.map((item) => Math.max(0, Number(item.krw ?? item.v) || 0));
    const positiveTotal = positive.reduce((a, b) => a + b, 0);
    const positiveIndices = positive.map((v, i) => v > 0 ? i : -1).filter((i) => i >= 0);
    const gap = 4;

    if (positiveIndices.length && positiveTotal > 0) {
      const available = stripW - gap * (positiveIndices.length - 1);
      const widths = positiveIndices.map((i) => Math.max(6, available * positive[i] / positiveTotal));
      const widthTotal = widths.reduce((a, b) => a + b, 0);
      const scale = available / widthTotal;
      let x = stripX;

      positiveIndices.forEach((i, j) => {
        const w = widths[j] * scale;
        rounded(ctx, x, stripY, w, stripH, 10, items[i].color || "#8b929a");
        x += w + gap;
      });
    } else {
      rounded(ctx, stripX, stripY, stripW, stripH, 10, "#dce1e6");
    }

    const top = 500;
    const rowH = Math.min(104, 344 / Math.max(1, items.length));
    const size = Math.min(40, Math.max(30, Math.round(rowH * 0.46)));
    items.forEach((item, i) => {
      const y = top + rowH * (i + 0.5);
      const value = Number(item.krw) || 0;
      const pct = item.pct == null ? "" : item.pct < 1 ? "1% 미만" : `${Math.round(item.pct)}%`;
      if (i) {
        ctx.fillStyle = "#eceff3";
        ctx.fillRect(64, y - rowH / 2, 952, 2);
      }
      rounded(ctx, 64, y - 13, 26, 26, 7, item.color || "#8b929a");
      fit(ctx, item.label || "", 108, y, 330, size, 28, 600, "#252a30");
      fit(ctx, money(value, true), 860, y, 240, size, 28, 700, profitColor(value), "right");
      if (item.usd != null) {
        const left = 860 - Math.min(240, ctx.measureText(money(value, true)).width);
        fit(ctx, `${item.usd < 0 ? "−" : ""}$${Math.abs(item.usd).toFixed(2)}`, left - 18, y + 2, 150, 28, 28, 500, "#8b929a", "right");
      }
      fit(ctx, pct, 1016, y, 136, size - 4, 28, 500, "#626a74", "right");
    });

    drawMetrics(ctx, [
      ["오늘 부업 총수익", d.day],
      ["이번 달 부업 총수익", d.month],
      ["이번 달 블로그 순수익", d.blogMonth]
    ], 884);

    return c;
  }

  Object.assign(window, { cardSale, cardSmn, cardBlog });
})();
