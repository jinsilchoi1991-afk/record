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
    const value = String(text ?? "").replace(/−/g, "–");   // 화면 글꼴에 "−"(U+2212)가 없어 가늘게 나온다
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

  // 아랫줄: 오늘 부업 총수익 하나, 옆에 작게 블로그와 소문내기(2027-01-01 사용자 지시). day = {b,s,all}, 모르는 값은 null
  function drawDay(ctx, day) {
    ctx.fillStyle = "#d8dde3";
    ctx.fillRect(64, 878, 952, 2);
    const color = (v) => v == null ? "#8b929a" : profitColor(v);
    fit(ctx, "오늘 부업 총수익", 64, 922, 520, 34, 28, 600, "#626a74");
    fit(ctx, money(day.all, true), 64, 990, 520, 80, 48, 800, color(day.all));
    [["블로그", day.b], ["소문내기", day.s]].forEach(([label, v], i) => {
      const y = 938 + i * 54;
      fit(ctx, label, 640, y, 130, 32, 28, 500, "#626a74");
      fit(ctx, v == null ? "미입력" : money(v, true), 1016, y, 236, 38, 28, 700, color(v), "right");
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

    // 블로그 카드와 같은 구성(2027-01-01 사용자 지시). 위 막대 = 매출, 아래 막대 = 그 돈이 광고비와 순수익으로 나뉜 것.
    // 손해인 날은 광고비가 더 길고, 모자란 만큼을 위 막대에 빨강으로 잇는다. ad = {click,cpc,db}, 모르는 값은 null
    const net = Number(d.net) || 0;
    const sale = Number(d.sale) || 0;
    const cost = Number(d.cost) || 0;
    const kept = sale > 0 && net > 0 ? Math.round(net / sale * 100) : 0;
    fit(ctx, money(net, true), 64, 218, 952, 122, 54, 800, profitColor(net));
    fit(ctx, kept ? `매출의 ${kept}%가 남음` : "텐핑 매출 − 광고비", 64, 312, 952, 36, 28, 500, "#626a74");

    // 전환율 = DB ÷ 클릭. 목표는 초보 2.5%, 고수 10%(2027-01-01 사용자 지정)
    const ad = d.ad || {};
    const rate = ad.click > 0 && ad.db != null ? Math.round(ad.db / ad.click * 1000) / 10 : null;
    const stripH = rate == null ? 46 : 40;
    const GRAY = "#b4bcc9";
    const strip = (y, parts) => {
      const list = parts.filter(([v]) => v > 0);
      const total = list.reduce((t, [v]) => t + v, 0);
      if (!total) return rounded(ctx, 64, y, 952, stripH, 10, "#dce1e6");
      const room = 952 - 4 * (list.length - 1);
      const w = list.map(([v]) => Math.max(8, room * v / total));
      const scale = room / w.reduce((t, v) => t + v, 0);
      let x = 64;
      list.forEach(([, color], i) => {
        rounded(ctx, x, y, w[i] * scale, stripH, 10, color);
        x += w[i] * scale + 4;
      });
    };
    strip(368, [[sale, NAVY], [-net, "#c9372c"]]);
    strip(368 + stripH + 8, [[cost, GRAY], [net, "#1f845a"]]);

    const stats = [["클릭", ad.click, "번"], ["클릭당", ad.cpc, "원"], ["DB", ad.db, "건"]].filter(([, v]) => v != null);
    const pct = (v) => sale > 0 && v > 0 ? `${Math.round(v / sale * 100)}%` : "";
    const rows = [
      ["텐핑 매출", NAVY, money(sale), NAVY, ""],
      ["광고비", GRAY, money(-cost), "#626a74", pct(cost)],
      ["순수익", net < 0 ? "#c9372c" : "#1f845a", money(net, true), profitColor(net), pct(net)]
    ];
    const rowH = rate != null ? 72 : stats.length ? 92 : 112;
    const top = rate != null ? 468 : 492;
    rows.forEach(([label, box, text, ink, share], i) => {
      const y = top + rowH * (i + 0.5);
      if (i) {
        ctx.fillStyle = "#eceff3";
        ctx.fillRect(64, y - rowH / 2, 952, 2);
      }
      rounded(ctx, 64, y - 13, 26, 26, 7, box);
      fit(ctx, label, 108, y, 330, 40, 28, 600, "#252a30");
      fit(ctx, text, 860, y, 400, 40, 28, 700, ink, "right");
      fit(ctx, share, 1016, y, 136, 36, 28, 500, "#626a74", "right");
    });
    if (stats.length) {
      const y = rate == null ? 814 : 734;
      rounded(ctx, 64, y - 38, 952, rate == null ? 76 : 166, 12, "#f4f6f8");
      const cell = 952 / stats.length;
      stats.forEach(([label, v, unit], i) => {
        const text = `${Math.round(v).toLocaleString("ko-KR")}${unit}`;
        ctx.font = `500 32px ${font}`;
        const lw = ctx.measureText(label).width + 14;
        ctx.font = `700 38px ${font}`;
        const x = 64 + cell * (i + 0.5) - (lw + ctx.measureText(text).width) / 2;
        fit(ctx, label, x, y + 1, 160, 32, 28, 500, "#626a74");
        fit(ctx, text, x + lw, y, cell - lw - 16, 38, 28, 700, "#252a30");
      });
    }

    if (rate != null) {
      const goals = [[2.5, "초보"], [10, "고수"]];
      const color = rate >= 10 ? "#1f845a" : rate >= 2.5 ? NAVY : "#c9372c";
      const left = 372;
      const width = 612;
      const at = (v) => left + width * Math.min(1, v / 12.5);
      fit(ctx, "전환율", 96, 802, 110, 34, 28, 600, "#252a30");
      fit(ctx, `${rate >= 100 ? Math.round(rate) : rate.toFixed(1)}%`, 344, 802, 140, 44, 30, 800, color, "right");
      rounded(ctx, left, 791, width, 22, 11, "#dce1e6");
      if (rate > 0) rounded(ctx, left, 791, Math.max(22, at(rate) - left), 22, 11, color);
      goals.forEach(([v, name]) => {
        ctx.fillStyle = "#252a30";
        ctx.fillRect(at(v) - 2, 782, 4, 40);
        fit(ctx, `${name} ${v}%`, at(v), 842, 200, 28, 26, 600, rate >= v ? "#1f845a" : "#626a74", "center");
      });
    }

    drawDay(ctx, d.day);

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

    drawDay(ctx, d.day);

    return c;
  }

  Object.assign(window, { cardSale, cardSmn, cardBlog });
})();
