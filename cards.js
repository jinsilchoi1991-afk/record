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

  // 제목 상자 색: 블로그 = 수익인증 파란 창, 소문내기 = 대표 이미지 바탕(같은 남색)
  const BLUE = "#3367c5";
  const SMN = "#1f2633";   // 복기 탭 소문내기 원씽 카드와 같은 남색(2027-01-02, 전에는 분홍)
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
    const ctx = context(c, SMN);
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

  // 월간 복기 대표 그림(2027-01-02): 그 달 순수익 금액만 크게. 바탕은 1월 목표 카드와 같은 색이고, 목록에서 잘려도 보이게 가운데에 둔다
  function cardMonth(d) {
    const c = canvas();
    const ctx = context(c, d.smn ? SMN : "#2750a8");
    fit(ctx, d.title, 540, 372, 960, 92, 56, 700, "#ffffff", "center");
    fit(ctx, money(d.won, true), 540, 562, 960, 230, 76, 800, "#ffd58a", "center");
    fit(ctx, d.sub || "", 540, 742, 900, 48, 30, 600, "#ffffff", "center");
    return c;
  }

  function cardSmn(d) {
    const c = canvas();
    const ctx = context(c);
    header(ctx, "소문내기 순수익", d.date, SMN);

    // 블로그 카드와 같은 구성(2027-01-01 사용자 지시). 위 막대 = 매출, 아래 막대 = 그 돈이 광고비와 순수익으로 나뉜 것.
    // 손해인 날은 광고비가 더 길고, 모자란 만큼을 위 막대에 빨강으로 잇는다. ad = {click,cpc,db}, 모르는 값은 null
    const net = Number(d.net) || 0;
    const sale = Number(d.sale) || 0;
    const cost = Number(d.cost) || 0;
    const kept = sale > 0 && net > 0 ? Math.round(net / sale * 100) : 0;
    fit(ctx, money(net, true), 64, 218, 952, 122, 54, 800, profitColor(net));
    fit(ctx, kept ? `매출의 ${kept}%가 남음` : "텐핑 매출 − 광고비", 64, 312, 952, 36, 28, 500, "#626a74");

    // 전환율 = DB ÷ 클릭, DB 옆 괄호에 넣는다. 글자는 검정(2027-01-01 사용자 지정). 목표는 초보 2.5%, 고수 10%
    const ad = d.ad || {};
    const rate = ad.click > 0 && ad.db != null ? Math.round(ad.db / ad.click * 1000) / 10 : null;
    const stripH = 46;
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
    const rowH = stats.length ? 92 : 112;
    const top = 492;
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
      const y = 814;
      rounded(ctx, 64, y - 38, 952, 76, 12, "#f4f6f8");
      const pieces = stats.map(([label, v, unit]) => {
        const list = [[label, 500, 32, "#626a74", 14], [`${Math.round(v).toLocaleString("ko-KR")}${unit}`, 700, 38, "#252a30", 0]];
        if (label === "DB" && rate != null) {
          list[1][4] = 10;
          list.push([`(${Number.isInteger(rate) ? rate : rate.toFixed(1)}%)`, 700, 38, "#252a30", 0]);
        }
        return list.map((it) => {
          ctx.font = `${it[1]} ${it[2]}px ${font}`;
          return [...it, ctx.measureText(it[0]).width];
        });
      });
      const used = pieces.flat().reduce((t, it) => t + it[4] + it[5], 0);
      const gap = Math.max(16, (952 - used) / (pieces.length + 1));
      let x = 64 + gap;
      pieces.forEach((list) => {
        list.forEach(([text, weight, size, color, after, w]) => {
          fit(ctx, text, x, y, w + 2, size, 28, weight, color);
          x += w + after;
        });
        x += gap;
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

  // 월간 복기 그림(2027-01-02): 일별·월별 순수익 쌓은 막대. cols = [{x, v:[조각별 원], net}|null], 조각 순서는 parts 와 같다.
  // daily 면 순수익을 선으로 잇고, 월별이면 막대 위에 금액을 적는다
  function cardFlow(d) {
    const c = canvas();
    const ctx = context(c);
    header(ctx, d.title, d.date, d.smn ? SMN : BLUE);
    fit(ctx, d.label, 64, 178, 952, 34, 28, 600, "#626a74");
    fit(ctx, money(d.net, true), 64, 254, 952, 100, 54, 800, profitColor(d.net));
    fit(ctx, d.sub || "", 64, 338, 952, 32, 24, 500, "#626a74");
    fit(ctx, d.sub2 || "", 64, 382, 952, 32, 24, 500, "#626a74");

    const X0 = 150, X1 = 1016, Y0 = 456, Y1 = 906;
    const sums = d.cols.filter(Boolean).map((q) => [q.v.reduce((a, v) => a + Math.max(v, 0), 0), q.v.reduce((a, v) => a + Math.min(v, 0), 0), q.net]);
    let hi = Math.max(1000, d.goal || 0, ...sums.map((s) => Math.max(s[0], s[2])));
    let lo = Math.min(0, ...sums.map((s) => Math.min(s[1], s[2])));
    if (!d.daily) hi *= 1.1;   // 막대 위 금액 자리
    const step = [1000, 2000, 5000, 10000, 20000, 50000, 100000, 200000, 500000, 1e6, 2e6, 5e6, 1e7].find((s) => Math.ceil(hi / s) + Math.ceil(-lo / s) <= 6) || 2e7;
    hi = Math.ceil(hi / step) * step;
    lo = -Math.ceil(-lo / step) * step;
    const Y = (v) => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
    const unit = (v) => v === 0 ? "0" : `${v < 0 ? "–" : ""}${Math.abs(v) >= 10000 ? `${(Math.abs(v) / 10000).toLocaleString("ko-KR")}만` : `${Math.abs(v) / 1000}천`}`;
    for (let v = lo; v <= hi; v += step) {
      ctx.fillStyle = v === 0 ? "#9aa3ad" : "#e8ebef";
      ctx.fillRect(X0, Y(v) - 1, X1 - X0, 2);
      fit(ctx, unit(v), X0 - 14, Y(v), 84, 26, 20, 500, "#727983", "right");
    }

    const n = d.cols.length;
    const w = (X1 - X0) / n;
    const bw = Math.min(64, Math.max(6, w * 0.72));
    const cx = (i) => X0 + w * (i + 0.5);
    const every = d.daily ? 5 : Math.ceil(n / 12);
    d.cols.forEach((q, i) => {
      if (q) {
        let up = 0, down = 0;
        q.v.forEach((v, j) => {
          if (!v) return;
          const a = v > 0 ? up : down;
          const y = Y(Math.max(a, a + v)), h = Math.abs(Y(a) - Y(a + v));
          ctx.fillStyle = d.parts[j][1];
          ctx.fillRect(cx(i) - bw / 2, y, bw, Math.max(h - (a ? 2 : 0), 1));
          if (v > 0) up += v; else down += v;
        });
      }
    });
    if (d.goal) {
      ctx.save();
      ctx.strokeStyle = "#c9372c";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 9]);
      ctx.beginPath();
      ctx.moveTo(X0, Y(d.goal));
      ctx.lineTo(X1, Y(d.goal));
      ctx.stroke();
      ctx.restore();
      fit(ctx, d.goalText, X0 + 6, Y(d.goal) - 22, 400, 26, 22, 600, "#c9372c");
    }
    const INK = d.smn ? "#e0690c" : "#20252b";   // 소문내기는 막대가 남색이라 순수익 선을 주황으로
    if (d.daily) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.beginPath();
      let on = false;
      d.cols.forEach((q, i) => { if (!q) { on = false; return; } if (on) ctx.lineTo(cx(i), Y(q.net)); else ctx.moveTo(cx(i), Y(q.net)); on = true; });
      ctx.stroke();
    }
    d.cols.forEach((q, i) => {
      if (q) {
        ctx.beginPath();
        ctx.arc(cx(i), Y(q.net), d.daily ? 6 : 8, 0, Math.PI * 2);
        ctx.fillStyle = INK;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#ffffff";
        ctx.stroke();
        if (!d.daily) {
          const top = Math.max(q.v.reduce((a, v) => a + Math.max(v, 0), 0), q.net);
          const big = Math.abs(q.net) >= 10000;
          const text = `${q.net < 0 ? "–" : ""}${big ? `${(Math.abs(q.net) / 10000).toFixed(Math.abs(q.net) >= 1e6 ? 0 : 1).replace(/\.0$/, "")}만` : Math.abs(q.net).toLocaleString("ko-KR")}`;
          if (i % every === (n - 1) % every) {
            ctx.lineWidth = 8;
            ctx.strokeStyle = "#ffffff";
            ctx.font = `700 27px ${font}`;
            ctx.textAlign = "center";
            ctx.strokeText(text, cx(i), Y(top) - 26, w * every - 4);
            fit(ctx, text, cx(i), Y(top) - 26, w * every - 4, 27, 20, 700, profitColor(q.net), "center");
          }
        }
      }
      const show = d.daily ? i === 0 || (i + 1) % 5 === 0 : i % every === (n - 1) % every;
      if (show) fit(ctx, d.x[i], cx(i), Y1 + 34, Math.max(w * every - 4, 40), 26, 20, 500, "#727983", "center");
    });

    // 범례
    const keys = [...d.parts.map(([label, color]) => [label, color, false]), [d.netName || "순수익", INK, true]];
    ctx.font = `600 28px ${font}`;
    let size = 28;
    const width = () => { ctx.font = `600 ${size}px ${font}`; return keys.reduce((a, [t]) => a + 36 + ctx.measureText(t).width, 0) + 32 * (keys.length - 1); };
    while (size > 20 && width() > 952) size--;
    let x = 540 - width() / 2;
    keys.forEach(([text, color, dot]) => {
      if (dot) {
        ctx.fillStyle = color;
        ctx.fillRect(x - 2, 1011, 28, 4);
        ctx.beginPath();
        ctx.arc(x + 12, 1013, 8, 0, Math.PI * 2);
        ctx.fill();
      } else rounded(ctx, x, 1001, 24, 24, 6, color);
      ctx.font = `600 ${size}px ${font}`;
      const tw = ctx.measureText(text).width;
      fit(ctx, text, x + 36, 1014, tw + 2, size, 18, 600, "#252a30");
      x += 36 + tw + 32;
    });
    return c;
  }

  Object.assign(window, { cardSale, cardSmn, cardBlog, cardFlow, cardMonth });
})();
