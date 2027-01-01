window.__ModuleLoader__.load({
  id: "dsh-agent-ops",
  factory: (require) => {
    var module = { exports: {} };
    var exports = module.exports;
    var react = require("react");

    var name = "dsh-agent-ops";
    var inject = ["slots"];
    var PANEL_ID = "coding-monitor";
    // 直接使用 DSH 的 --dsw-alias-* 设计变量：宿主切主题时颜色自动跟随，
    // 不需要在插件里判断深浅。
    var HOST = {
      panel: "var(--dsw-alias-bg-layer-1, rgba(18,25,39,0.62))",
      panelStrong: "var(--dsw-alias-bg-layer-2, rgba(10,14,22,0.9))",
      border: "var(--dsw-alias-border-l2, rgba(126,155,196,0.22))",
      borderSoft: "var(--dsw-alias-border-l1, rgba(126,155,196,0.12))",
      text: "var(--dsw-alias-label-primary, #e6edf7)",
      dim: "var(--dsw-alias-label-secondary, #93a7c2)",
      faint: "var(--dsw-alias-label-tertiary, #7c8ba1)",
      cyan: "var(--dsw-alias-state-business-primary, #35e0ff)",
      violet: "var(--dsw-alias-state-done-primary, #9d7bff)",
      amber: "var(--dsw-alias-state-warn-primary, #ffb340)",
      rose: "var(--dsw-alias-state-error-primary, #ff5c7a)",
      emerald: "var(--dsw-alias-state-success-primary, #3ee6a1)",
      tint: function (c) { return c; }
    };

    var DARK = {
      bg: "transparent", panel: "rgba(18,25,39,0.62)", panelStrong: "rgba(10,14,22,0.9)",
      border: "rgba(126,155,196,0.22)", borderSoft: "rgba(126,155,196,0.12)",
      text: "#e6edf7", dim: "#93a7c2", faint: "#7c8ba1",
      cyan: "#35e0ff", violet: "#9d7bff", amber: "#ffb340", rose: "#ff5c7a", emerald: "#3ee6a1",
      tint: function (c) { return c; }
    };
    var LIGHT = {
      bg: "transparent", panel: "rgba(255,255,255,0.92)", panelStrong: "rgba(248,250,252,0.98)",
      border: "rgba(15,35,70,0.14)", borderSoft: "rgba(15,35,70,0.08)",
      text: "#101c30", dim: "#46586f", faint: "#7c8ba1",
      cyan: "#0891b2", violet: "#7c3aed", amber: "#b45309", rose: "#e11d48", emerald: "#047857",
      tint: function (c) { return c; }
    };

    function palette(mode) {
      var m = mode || "auto";
      if (m === "auto") return HOST;          // 跟随 DSH（推荐）
      return m === "light" ? LIGHT : DARK;    // 手动强制时才用自带色板
    }

    function fmt(n) {
      if (n == null) return "—";
      if (n < 1000) return String(n);
      if (n < 1e6) return (n / 1000).toFixed(n < 1e4 ? 1 : 0) + "k";
      return (n / 1e6).toFixed(2) + "M";
    }

    function rel(ts) {
      if (!ts) return "—";
      var d = Math.max(0, Math.round((Date.now() - ts) / 1000));
      if (d < 5) return "刚刚";
      if (d < 60) return d + "s前";
      if (d < 3600) return Math.floor(d / 60) + "m前";
      if (d < 86400) return Math.floor(d / 3600) + "h前";
      return Math.floor(d / 86400) + "d前";
    }

    function dur(ms) {
      if (!ms) return "—";
      var s = Math.round(ms / 1000);
      if (s < 60) return s + "s";
      var m = Math.floor(s / 60);
      if (m < 60) return m + "m";
      return Math.floor(m / 60) + "h" + (m % 60) + "m";
    }

    function hhmm(ts) {
      if (!ts) return "—";
      var d = new Date(ts);
      return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
    }

    function statusColor(s, P) {
      if (s.status === "working") return P.cyan;
      if (s.status === "needs_input") return P.amber;
      if (s.status === "awaiting") return P.violet;
      return P.faint;
    }

    function Icon(props) {
      var size = (props && props.size) || 16;
      return react.createElement(
        "svg",
        { width: size, height: size, viewBox: "0 0 100 100", fill: "none", "aria-hidden": true },
        react.createElement("polygon", { points: "50,6 91,29 91,74 50,97 9,74 9,29", stroke: "currentColor", strokeWidth: 7, opacity: 0.9 }),
        react.createElement("circle", { cx: 50, cy: 50, r: 10, fill: "currentColor" })
      );
    }

    function Kpi(props) {
      var S = props.S;
      return react.createElement("div", { style: S.kpi },
        react.createElement("div", { style: S.kpiLabel }, props.label),
        react.createElement("div", { style: Object.assign({}, S.kpiValue, { color: props.color || S.P.text }) }, props.value),
        react.createElement("div", { style: S.kpiSub }, props.sub || "")
      );
    }

    function Ring(props) {
      var P = props.P, pct = props.pct, color = props.color;
      var r = 14, c = 2 * Math.PI * r;
      var dash = (c * Math.min(100, Math.max(0, pct)) / 100).toFixed(1);
      return react.createElement("div", { style: { position: "relative", width: 38, height: 38, flex: "none" } },
        react.createElement("svg", { width: 38, height: 38, viewBox: "0 0 38 38", style: { transform: "rotate(-90deg)" } },
          react.createElement("circle", { cx: 19, cy: 19, r: r, fill: "none", stroke: P.borderSoft, strokeWidth: 2.5 }),
          react.createElement("circle", { cx: 19, cy: 19, r: r, fill: "none", stroke: color, strokeWidth: 2.5, strokeLinecap: "round", strokeDasharray: dash + " " + (c - dash).toFixed(1) })
        ),
        react.createElement("div", { style: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: P.dim, fontFamily: "ui-monospace, monospace" } }, Math.round(pct) + "%")
      );
    }

    function Card(props) {
      var s = props.session, S = props.S, P = S.P;
      var accent = statusColor(s, P);
      var tok = s.tokens || {};
      var prompt = tok.prompt || ((tok.input || 0) + (tok.cacheWrite || 0) + (tok.cacheRead || 0));
      var hit = tok.hit != null ? tok.hit : (prompt ? (tok.cacheRead || 0) / prompt : 0);
      var confirming = props.confirming;

      var children = [
        react.createElement("div", { key: "head", style: S.cardHead },
          react.createElement("span", { style: Object.assign({}, S.providerBadge, { color: ({claude:"#c2765a",cursor:"#2586be",codex:P.emerald,gemini:P.violet})[s.provider] || P.dim }) }, (s.provider==="cursor"?"GROK / CURSOR":(s.provider || "").toUpperCase())),

          react.createElement("span", {style:S.sourceChip}, s.source),
          react.createElement("span", {
            style: Object.assign({}, S.statusPill, { color: accent, borderColor: accent })
          }, react.createElement("span", { style: { width: 6, height: 6, borderRadius: "50%", background: accent, display: "inline-block", marginRight: 6 } }), s.statusText || s.status)
        ),
        react.createElement("div", { key: "title", style: S.cardTitleRow },
          react.createElement("span", { style: S.cardTitle, title: s.sessionName || s.projectName }, s.sessionName || s.projectName || "未知项目"),
          s.sessionName && s.sessionName !== s.projectName
            ? react.createElement("span", { key: "proj", style: Object.assign({}, S.sourceChip, { flex: "0 1 auto", maxWidth:"34%", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }), title: s.projectName }, s.projectName)
            : null,
        )
      ];


      if (s.live) {
        children.push(react.createElement("div", { key:"activity", style:S.doingRow },
          react.createElement("span", { style:S.doingText }, s.statusHint)));
      }
      if(tok.unavailable) {
        children.push(react.createElement("div",{key:"usage",style:S.tokenRow},
          react.createElement("span",{style:{fontSize:11,color:P.dim}},"Token 用量未提供"),
          s.context && s.context.window ? react.createElement(Ring,{P:P,pct:s.context.pct,color:accent}) : null))
      } else {
        children.push(react.createElement("div", { key: "tokens", style: S.tokenRow },
          react.createElement("div", { style: S.tokenGroup },
            react.createElement("div", { style: { display: "flex", flexDirection: "column" } },
              react.createElement("span", { style: Object.assign({}, S.tokenValue, { color: P.cyan }) }, fmt(prompt)),
              react.createElement("span", { style: S.tokenLabel }, "输入")),
            react.createElement("div", { style: { display: "flex", flexDirection: "column" } },
              react.createElement("span", { style: Object.assign({}, S.tokenValue, { color: P.amber }) }, fmt(tok.output)),
              react.createElement("span", { style: S.tokenLabel }, "输出")),
            react.createElement("div", { style: { display: "flex", flexDirection: "column" } },
              react.createElement("span", { style: Object.assign({}, S.tokenValue, { color: P.violet }) }, Math.round(hit * 100) + "%"),
              react.createElement("span", { style: S.tokenLabel }, "缓存命中"))
          ),
          s.context && react.createElement(Ring, { P: P, pct: s.context.pct || 0, color: accent })
        ));
      }

      var meta = [];
      if(s.turns) meta.push(react.createElement("span", { key: "t" }, "TURN ", react.createElement("b", { style: { color: P.dim, fontWeight: 500 } }, String(s.turns || 0))));
      meta.push(react.createElement("span", { key: "l" }, s.live && s.source === "CLI" ? "SEEN " : "LAST ", react.createElement("b", { style: { color: P.dim, fontWeight: 500 } }, rel(s.lastEventAt || s.startedAt))));

      if (s.tools) meta.push(react.createElement("span", {key:"tools"}, "本轮工具 " + s.tools));
      if (!s.live) meta.push(react.createElement("button", {
        key:"hide", title:"暂时隐藏，有新活动时自动恢复",
        onClick:function(e){e.stopPropagation(); props.onDismiss(s.id);},
        style:{marginLeft:"auto",color:confirming?P.amber:P.faint,background:"transparent",border:0,padding:"1px 3px",fontSize:10,cursor:"pointer"}
      },confirming?"确认隐藏":"隐藏"));
      children.push(react.createElement("div", { key: "meta", style: S.metaRow }, meta));
      var accentBorder = s.status === "needs_input" ? "rgba(255,179,64,0.55)" : P.border;
      return react.createElement("div", {
        role: "button", tabIndex: 0,
        onKeyDown: function (event) {
          if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            props.onSelect(s.id);
          }
        },
        onClick: function () { props.onSelect(s.id); },
        style: {
          border: "1px solid " + accentBorder,
          borderTop: "2px solid " + accent,
          borderRadius: 12,
          padding: "10px 12px 8px",
          background: P.panel,
          display: "flex",
          flexDirection: "column",
          gap: 0,
          minWidth: 0,
          cursor: "pointer",
          boxShadow: s.status === "needs_input" ? "0 0 22px rgba(255,179,64,0.16)" : "none"
        }
      }, children);
    }

    function Detail(props) {
      var s = props.session, S = props.S, P = S.P;
      var tok = s.tokens || {};
      var prompt = tok.prompt || ((tok.input || 0) + (tok.cacheWrite || 0) + (tok.cacheRead || 0));
      var hit = tok.hit != null ? tok.hit : (prompt ? (tok.cacheRead || 0) / prompt : 0);
      var total = Math.max(tok.total || 0, prompt + (tok.output || 0), 1);
      var ctxUsed = (s.context && s.context.used) || 0;
      var ctxWin = (s.context && s.context.window) || 0;

      function bar(label, val, color) {
        return react.createElement("div", { key: label, style: { display: "flex", alignItems: "center", gap: 9, marginBottom: 6 } },
          react.createElement("span", { style: { width: 52, flex: "none", fontSize: 9.5, color: P.faint, fontFamily: "ui-monospace, monospace" } }, label),
          react.createElement("span", { style: { flex: 1, height: 5, borderRadius: 4, background: P.borderSoft, overflow: "hidden" } },
            react.createElement("span", { style: { display: "block", height: "100%", width: Math.min(100, (val / total) * 100) + "%", background: color } })),
          react.createElement("span", { style: { width: 62, textAlign: "right", flex: "none", fontSize: 10.5, color: P.text, fontFamily: "ui-monospace, monospace" } }, fmt(val))
        );
      }

      var blocks = [];
      var kvRows = [

        ["来源", s.source], ["Agent", s.provider === "cursor" ? "Grok / Cursor" : s.provider],
        ["分组", s.projectName], ["状态", s.statusText],
        ["开始观察", hhmm(s.startedAt)], ["已观察", dur(s.elapsedMs)],
        ["观察到的回合", s.turns || "—"], ["本轮工具", s.tools ?? "—"]
      ].map(function (kv, i) {
        var label = react.createElement("span", { key: "k", style: { fontSize: 9, color: P.faint, fontFamily: "ui-monospace, monospace", letterSpacing: 1 } }, kv[0]);
        var value = react.createElement("span", { key: "v", style: { fontSize: 11.5, color: P.text, fontFamily: "ui-monospace, monospace", wordBreak: "break-all" } }, String(kv[1]));
        return react.createElement("div", { key: "kv" + i, style: { display: "flex", flexDirection: "column", gap: 2 } }, [label, value]);
      });

      blocks.push(react.createElement("div", { key: "meta", style: S.detailGrid }, kvRows));

      blocks.push(react.createElement("div", { key: "why", style: { border: "1px solid " + P.border, borderRadius: 9, padding: "10px 12px", background: P.panelStrong, fontSize: 12, color: P.dim, lineHeight: 1.7 } },
        s.statusHint || s.statusText,

      ));
      if (tok.unavailable) {
        blocks.push(react.createElement("div",{key:"usage",style:S.sectionTitle},"Token 用量未提供",
          s.context && s.context.window ? " · 上下文 "+fmt(ctxUsed)+" / "+fmt(ctxWin) : ""))
      } else {
      blocks.push(react.createElement("div", { key: "tok" },
        react.createElement("div", { style: S.sectionTitle }, "TOKENS"),
        bar("输入", prompt, P.cyan),
        bar("输出", tok.output || 0, P.amber),
        bar("缓存读", tok.cacheRead || 0, P.violet),
        react.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, marginTop: 8, fontSize: 10.5, color: P.dim, fontFamily: "ui-monospace, monospace" } },
          react.createElement("span", null, "新输入 ", react.createElement("b", { style: { color: P.text, fontWeight: 500 } }, fmt(tok.input || 0)),

            " · 写缓存 " + fmt(tok.cacheWrite || 0) + " · 命中 " + Math.round(hit * 100) + "%"),
          react.createElement("span", null, "上下文 ", react.createElement("b", { style: { color: P.text, fontWeight: 500 } }, ctxWin ? fmt(ctxUsed) + " / " + fmt(ctxWin) : "未上报"))
        ),
      ));
      }

      return react.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 14 } }, blocks);
    }

    function Panel() {
      var useState = react.useState, useEffect = react.useEffect;
      var st = useState({ data: null, error: null });
      var data = st[0].data, error = st[0].error, setState = st[1];
      var er = useState(null);
      var actionError = er[0], setError = er[1];
      var f = useState("all");
      var filter = f[0], setFilter = f[1];
      var pr = useState(null);
      var project = pr[0], setProject = pr[1];
      var se = useState(null);
      var selected = se[0], setSelected = se[1];
      var cf = useState(null);
      var confirming = cf[0], setConfirming = cf[1];
      var bs = useState("");
      var busy = bs[0], setBusy = bs[1];

      var [themeMode, setThemeMode] = useState("auto");
      var P = palette(themeMode);
      var latest = react.useRef(0);
      var pending = react.useRef(false);
      var running = react.useRef(null);

      async function request(action, id) {
        var poll = action === "snapshot";
        if (pending.current && poll) return;
        var serial = ++latest.current;
        pending.current = true;
        if (running.current) running.current.abort();
        var controller = new AbortController();
        running.current = controller;
        var timeout = setTimeout(function () { controller.abort(); }, 8000);
        if (!poll) setBusy(action);
        try {
          var url = new URL("coding-monitor/dashboard", document.baseURI);
          if (url.origin !== location.origin) throw Error();
          url.searchParams.set("action", action === "refresh" ? "snapshot" : action);
          if (id) url.searchParams.set("id", id);
          var res = await fetch(url.href, {
            method: "POST", mode: "same-origin", credentials: "same-origin",
            redirect: "error", cache: "no-store", referrerPolicy: "no-referrer",
            headers: { "X-Coding-Monitor": "1" }, signal: controller.signal
          });
          if (!res.ok) throw Error();
          var next = await res.json();
          if (serial !== latest.current) return;
          setState({data: next, error: null});
          if (!poll) setError(null);
          if (!next.enabled) {
            setSelected(null); setConfirming(null); setFilter("all"); setProject(null);
          } else {
            setProject(function (active) {
              return next.projects.some(function (item) { return item.id === active; }) ? active : null;
            });
          }
        } catch {
          if (serial !== latest.current) return;
          if (poll || action === "refresh") setState({data:null,error:"请检查 DSH 插件和当前账户权限"});
          else setError("操作未确认，请刷新后再试");
        } finally {
          clearTimeout(timeout);
          if (serial === latest.current) {
            pending.current = false;
            running.current = null;
            setBusy("");
          }
        }
      }

      useEffect(function () {
        function poll() { if (!document.hidden) request("snapshot"); }
        poll();
        var timer = setInterval(poll, 2500);
        document.addEventListener("visibilitychange", poll);
        return function () {
          ++latest.current;
          pending.current = false;
          if (running.current) running.current.abort();
          clearInterval(timer);
          document.removeEventListener("visibilitychange", poll);
        };
      }, []);

      function update(action, id) {
        if (!busy) request(action, id);
      }
      var d = data || {enabled: false};
      var S = makeStyles(P);
      var tt = (d.totals && d.totals.tokens) || {};
      var totPrompt = tt.prompt || ((tt.input || 0) + (tt.cacheWrite || 0) + (tt.cacheRead || 0));
      var totOutput = tt.output || 0;
      var totHit = totPrompt ? (tt.cacheRead || 0) / totPrompt : 0;
      var header = react.createElement("div", { style: S.header },
        react.createElement("div", { style: S.brandRow },
          react.createElement("span", { style: { color: P.cyan, display: "inline-flex" } }, react.createElement(Icon, { size: 16 })),
          react.createElement("span", { style: S.brand }, "Coding监控"),
          react.createElement("span", { style: S.brandSub }, "本机编码 CLI")
        ),

        react.createElement(Kpi, {S:S, label:"LIVE", value:String(d.totals?.live || 0),
          sub:(d.totals?.sessions || 0) + " 张卡片 · " + (d.totals?.idle || 0) + " 空闲", color:P.cyan}),
        react.createElement(Kpi, { S: S, label: "RUNNING", value: String((d.totals && d.totals.working) || 0), sub: "正在干活", color: P.emerald }),
        react.createElement(Kpi, { S: S, label: "NEEDS YOU", value: String((d.totals && d.totals.waiting) || 0), sub: "等待确认", color: P.amber }),
        react.createElement(Kpi, {
          S: S,
          label: "TOKENS",
          value: !d.totals?.reported ? "—" : fmt(totPrompt + totOutput),
          sub: !d.totals?.reported ? "暂无用量记录" : "入 " + fmt(totPrompt) + " · 出 " + fmt(totOutput) + (totHit ? " · 命中 " + Math.round(totHit * 100) + "%" : ""),
          color: P.violet
        }),
        react.createElement("div", { style: S.headerRight },

          d.enabled ? react.createElement("button", {
            onClick: function () { update(d.local ? "local-off" : "local-on"); },
            title:"可选，仅按短进程名识别 macOS 当前用户的交互式 CLI",
            disabled: !!busy, style:S.pill
          }, d.local ? "本机 CLI 已开启" : "检测本机 CLI") : null,
          react.createElement("button", {
            disabled: !!busy || !data,
            onClick:function () { update(d.enabled ? "stop" : "start"); },
            style:Object.assign({}, S.pill, {color:d.enabled ? P.emerald : P.amber})
          }, d.enabled ? "● 监控中 · 停止并清空" : "○ 开启监控"),
          react.createElement("button", {
            onClick:function () { setThemeMode(themeMode === "auto" ? "dark" : themeMode === "dark" ? "light" : "auto"); },
            style:S.pill
          }, themeMode === "auto" ? "跟随 DSH" : themeMode === "dark" ? "深色" : "浅色"),
          react.createElement("button", {onClick:function () { update("refresh"); }, disabled:!!busy, style:S.pill}, busy === "refresh" ? "刷新中…" : "刷新")
        )
      );
      if (!data || !d.enabled) {
        return react.createElement("div", {style:{padding:16,height:"100%",overflow:"auto"}}, header,
          react.createElement("div", {style:S.offBox},
            react.createElement("strong", {style:{color:P.text}}, error || (data ? "监控已关闭" : "正在连接 DSH…")),
            react.createElement("p", {style:{color:P.dim,fontSize:13,lineHeight:1.8}},
              actionError || "仅统计开启后收到的状态与用量。可另行开启 macOS 本机 CLI 检测，停止后清空记录。"),
            data && react.createElement("button", {onClick:function () { update("start"); }, disabled:!!busy, style:S.onBtn}, "开启监控")
          ));
      }
      var notice = [];
      if (d.scanUnavailable) notice.push("本机进程检测不可用，仅显示 DSH 上报");
      if (d.totals.waiting) notice.push(d.totals.waiting + " 个会话待确认，请回到 DSH 原会话处理");
      var alertBar = notice.length ? react.createElement("div", {style:S.alertWarn}, notice.join(" · ")) : null;
      var projList = (d.projects || []).map(function (p) {
        var active = project === p.id;
        var state = p.stats.waiting ? "waiting" : (p.stats.working ? "working" : (p.stats.live ? "idle" : "done"));
        var barColor = state === "waiting" ? P.amber : (state === "working" ? P.cyan : (state === "idle" ? P.violet : P.faint));
        return react.createElement("div", {
          key: p.id,
          onClick: function () { setProject(active ? null : p.id); },
          style: {
            border: "1px solid " + (active ? P.cyan : "transparent"),
            borderLeft: "2px solid " + barColor,
            background: active ? P.panel : "transparent",
            borderRadius: 9,
            padding: "8px 10px",
            cursor: "pointer",
            marginBottom: 5
          }
        },
          react.createElement("div", { style: { fontSize: 12.5, fontWeight: 600, color: P.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, p.name),
          react.createElement("div", { style: { fontSize: 9.5, color: P.faint, fontFamily: "ui-monospace, monospace", marginTop: 3, display: "flex", gap: 8 } },
            react.createElement("span", null, (p.stats.live || 0) + " live"),
            p.stats.waiting ? react.createElement("span", { style: { color: P.amber } }, p.stats.waiting + " 待确认") : null,
            react.createElement("span", { style: { marginLeft: "auto" } }, p.stats.reported || p.stats.tokens ? fmt(p.stats.tokens) : "—")
          ),
          (function () {
            var names = (d.sessions || []).filter(function (x) { return x.projectId === p.id && x.sessionName; }).map(function (x) { return x.sessionName; });
            if (!names.length) return null;
            return react.createElement("div", { style: { fontSize: 10, color: P.dim, marginTop: 4, lineHeight: 1.5, wordBreak: "break-word" } }, Array.from(new Set(names)).join(" · "));
          })()
        );
      });

      var rail = react.createElement("div", { style: S.rail },
        react.createElement("div", { style: S.railTitle },
          react.createElement("span", null, "PROJECTS"),
          react.createElement("span", null, String((d.projects || []).length))
        ),
        react.createElement("div", {
          onClick: function () { setProject(null); },
          style: { border: "1px solid " + (project ? "transparent" : P.cyan), borderRadius: 9, padding: "8px 10px", cursor: "pointer", marginBottom: 6, background: project ? "transparent" : P.panel }
        },
          react.createElement("div", { style: { fontSize: 12.5, fontWeight: 600, color: P.text } }, "全部项目"),
          react.createElement("div", { style: { fontSize: 9.5, color: P.faint, fontFamily: "ui-monospace, monospace", marginTop: 3 } }, (d.sessions || []).length + " 个会话")
        ),
        projList
      );

      var chips = [["all", "全部"], ["claude", "CLAUDE"], ["cursor", "GROK / CURSOR"], ["codex","CODEX"], ["gemini","GEMINI"]].map(function (c) {
        var on = filter === c[0];
        var n = c[0] === "all" ? (d.sessions || []).length
          : (d.sessions || []).filter(function (s) { return s.provider === c[0]; }).length;
        return react.createElement("div", {
          key: c[0],
          onClick: function () { setFilter(c[0]); },
          style: {
            fontFamily: "ui-monospace, monospace", fontSize: 10.5, padding: "5px 11px", borderRadius: 999, cursor: "pointer",
            color: on ? "#fff" : P.dim,
            background: on ? P.cyan : "transparent",
            border: "1px solid " + (on ? P.cyan : P.border)
          }
        }, c[1] + "  " + n);
      });

      var sessions = (d.sessions || []).filter(function (s) {
        if (project && s.projectId !== project) return false;
        if (filter !== "all" && s.provider !== filter) return false;
        return true;
      });

      var cards = sessions.map(function (s) {
        return react.createElement(Card, {
          key: s.id,
          session: s,
          S: S,

          confirming: confirming === s.id,
          onSelect: function (id) { setSelected(function (current) { return current === id ? null : id; }); },
          onDismiss: function (id) {
            if (confirming !== id) {
              setConfirming(id);
              setTimeout(function () { setConfirming(function (cur) { return cur === id ? null : cur; }); }, 6000);
              return;
            }
            setConfirming(null);

            update("hide", id);
          }
        });
      });

      var main = react.createElement("div", { style: { display: "flex", flex: "1 1 0%", flexDirection: "column", gap: 10, minWidth: 0, minHeight: 0, overflowY: "auto", paddingRight: 3 } },
        react.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap:"wrap" } },
          chips,
          react.createElement("div", { style: { marginLeft: "auto", fontSize: 9.5, color: P.faint, fontFamily: "ui-monospace, monospace" } },

            "本次监控 · 今日活跃 · 2.5 秒刷新")
        ),
        actionError
          ? react.createElement("div", { style: S.alertWarn, onClick: function () { setError(null); } },
              "✕ " + actionError + "（点击关闭）")
          : null,
        alertBar,
        cards.length
          ? react.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, max(300px, 45%)), 1fr))", gap: 10, flex: "none", alignItems: "stretch" } }, cards)

          : react.createElement("div", { style: S.empty },
              d.sessions.length ? "没有匹配的会话" : "等待新的 DSH 上报。也可点上方「检测本机 CLI」查看独立进程。")
      );
      var selSession = sessions.find(function (x) { return x.id === selected; });
      var drawer = selSession
        ? react.createElement("div", { style: S.drawer },
            react.createElement("div", { style: S.drawerHead },
              react.createElement("span", { style: S.cardTitle }, selSession.sessionName || selSession.projectName),
              react.createElement("button", { onClick: function () { setSelected(null); }, style: S.closeBtn }, "✕")
            ),
            react.createElement("div", { style: S.drawerBody },

              react.createElement(Detail, {session:selSession,S:S})
            )
          )
        : null;

      return react.createElement("div", {
        style: { height: "100%", display: "flex", flexDirection: "column", boxSizing: "border-box", padding: "6px 14px 14px", overflow: "hidden", background: themeMode === "light" ? "#fafafa" : themeMode === "dark" ? "#0d1422" : "transparent", color:P.text }
      },
        header,
        react.createElement("div", { style: { flex: 1, display: "flex", gap: 14, minHeight: 0 } },
          rail,
          main,
          drawer
        )
      );
    }

    function makeStyles(P) {
      return {
        P: P,
        header: { display: "flex", alignItems: "center", gap: 10, padding: "6px 0 12px", flexWrap: "wrap" },
        brandRow: { display: "flex", alignItems: "baseline", gap: 8, marginRight: 6 },
        brand: { fontFamily: "ui-monospace, monospace", fontSize: 13, fontWeight: 700, letterSpacing: 1.5, color: P.text },
        brandSub: { fontSize: 10, color: P.faint },
        headerRight: { display: "flex", gap: 8, marginLeft: "auto" },
        pill: { fontFamily: "ui-monospace, monospace", fontSize: 10, padding: "4px 10px", borderRadius: 999, cursor: "pointer", background: "transparent", color: P.dim, border: "1px solid " + P.border },
        kpi: { minWidth: 85, padding: "6px 11px 7px", border: "1px solid " + P.border, borderRadius: 9, background: P.panel },
        kpiLabel: { fontSize: 8.5, letterSpacing: 1.2, color: P.faint, fontFamily: "ui-monospace, monospace", whiteSpace: "nowrap" },
        kpiValue: { fontFamily: "ui-monospace, monospace", fontSize: 17, fontWeight: 700, lineHeight: 1.2 },
        kpiSub: { fontSize: 8.5, color: P.faint, fontFamily: "ui-monospace, monospace", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 120 },
        rail: { width: "min(180px, 22%)", flex: "none", overflowY: "auto", paddingRight: 4 },
        railTitle: { display: "flex", justifyContent: "space-between", fontFamily: "ui-monospace, monospace", fontSize: 9, letterSpacing: 1.4, color: P.faint, padding: "2px 2px 8px" },
        cardHead: { display: "flex", alignItems: "center", gap: 6, marginBottom: 6 },
        providerBadge: { fontFamily: "ui-monospace, monospace", fontSize: 8.5, letterSpacing: 1.2, padding: "2px 6px", borderRadius: 4, border: "1px solid " + P.border },
        sourceChip: { fontFamily: "ui-monospace, monospace", fontSize: 8.5, color: P.faint, border: "1px dashed " + P.border, borderRadius: 4, padding: "1px 5px" },
        statusPill: { marginLeft: "auto", fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 999, border: "1px solid currentColor", whiteSpace: "nowrap" },
        cardTitleRow: { display: "flex", alignItems: "baseline", gap: 8, minWidth: 0 },
        cardTitle: { fontSize: 14, fontWeight: 700, color: P.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
        doingRow: { display: "flex", gap: 6, marginTop: 5, fontFamily: "ui-monospace, monospace", fontSize: 11, minWidth: 0 },
        doingText: { color: P.dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", minWidth: 0 },
        tokenRow: { display: "flex", alignItems: "flex-end", gap: 12, marginTop: 7, paddingTop: 6, borderTop: "1px solid " + P.borderSoft },
        tokenGroup: { display: "flex", flex: 1, justifyContent:"space-between", maxWidth:260, gap: 12, fontFamily: "ui-monospace, monospace" },
        tokenValue: { fontSize: 12.5, fontVariantNumeric: "tabular-nums" },
        tokenLabel: { fontSize: 8.5, letterSpacing: 1, color: P.faint },
        metaRow: { display: "flex", alignItems:"center", overflowWrap:"anywhere", gap: 8, flexWrap: "wrap", marginTop: 6, fontFamily: "ui-monospace, monospace", fontSize: 9, color: P.faint },
        alertWarn: { border: "1px solid rgba(255,179,64,0.45)", borderRadius: 9, padding: "8px 12px", background: "rgba(255,179,64,0.1)", fontFamily: "ui-monospace, monospace", fontSize: 10.5, color: P.amber },
        empty: { border: "1px dashed " + P.border, borderRadius: 12, padding: "40px 20px", textAlign: "center", color: P.faint, fontSize: 12 },
        offBox: { border: "1px dashed " + P.border, borderRadius: 14, padding: "50px 24px", textAlign: "center", marginTop: 20 },
        onBtn: { marginTop: 16, padding: "8px 18px", borderRadius: 8, border: "none", cursor: "pointer", background: P.cyan, color: "#fff", fontSize: 12 },
        drawer: { width: "min(330px, 38%)", flex: "none", borderLeft: "1px solid " + P.border, paddingLeft: 12, overflowY: "auto" },
        drawerHead: { display: "flex", alignItems: "center", gap: 8, paddingBottom: 10, borderBottom: "1px solid " + P.border, marginBottom: 12 },
        closeBtn: { marginLeft: "auto", width: 22, height: 22, borderRadius: 6, cursor: "pointer", background: "transparent", color: P.dim, border: "1px solid " + P.border },
        drawerBody: { paddingBottom: 20 },
        detailGrid: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
        sectionTitle: { fontFamily: "ui-monospace, monospace", fontSize: 9, letterSpacing: 1.4, color: P.faint, marginBottom: 8 }
      };
    }


    function apply(ctx) {
      ctx.slots.register(
        {name:"sidebar.panellist", id:PANEL_ID, order:6, label:function () { return "Coding 监控"; }},
        function (owner) { return react.createElement(Icon, {size:owner?.size || 16}); }
      );
      ctx.slots.register({name:"main", key:PANEL_ID}, function () { return react.createElement(Panel); });
    }
    exports.name = name;
    exports.inject = inject;
    exports.apply = apply;
    exports.REQUIRED_PRIMITIVES = [];
    exports.missingPrimitives = function () { return []; };
    return module.exports;
  }
});
