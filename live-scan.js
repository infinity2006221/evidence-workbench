(function () {
  "use strict";
  const EN = document.documentElement.lang.toLowerCase().startsWith("en");
  const T = (zh, en) => EN ? en : zh;
  const scriptUrl = new URL(document.currentScript.src);
  const main = document.getElementById("main");
  const state = { files: [], results: null, running: false, error: "", progress: 0, progressText: "" };
  let pdfjsPromise = null;

  const rules = [
    {
      id: "receivables",
      title: [ "应收账款与信用政策", "Receivables and credit policy" ],
      why: [ "检查回款风险、账龄、坏账准备，以及是否通过放宽信用期支持销售。", "Review collection risk, ageing, loss allowances and whether easier credit terms are supporting sales." ],
      pattern: "应收账款[^。；]{0,70}(大幅增长|增长较快|增幅较大|回款风险|坏账风险|逾期|账龄较长|增速高于营业收入)|放宽[^。；]{0,30}信用|延长[^。；]{0,30}(信用期|回款期)|(计提|新增)[^。；]{0,12}坏账准备[^。；]{0,25}(增加|上升|较大)|坏账准备[^。；]{0,18}(同比|较上年|期末)[^。；]{0,20}(增加|上升|增长)",
      advice: [ "查看应收账款前十大对象、账龄、期后回款和信用政策变化。", "Review the top receivables, ageing, subsequent collections and changes in credit terms." ]
    },
    {
      id: "cash_profit",
      title: [ "利润与经营现金流", "Profit versus operating cash flow" ],
      why: [ "寻找账面利润与经营收现不同步、现金流承压或下降的披露。", "Locate disclosure of profit–cash divergence, cash-flow pressure or declining operating cash generation." ],
      pattern: "经营活动产生的现金流量净额(?:同比|较上年同期|为|呈)?[^。；：]{0,14}(下降|减少|为负|低于|降幅)|经营活动产生的现金流量净额[^。；]{0,20}同比下降|现金流[^。；]{0,35}(紧张|承压|缺口|恶化)|净利润[^。；]{0,35}(高于|超过)[^。；]{0,25}经营活动产生的现金流量净额",
      advice: [ "将净利润、经营现金流、应收、存货和应付项目按年度对照。", "Compare net profit, operating cash flow, receivables, inventory and payables over time." ]
    },
    {
      id: "inventory",
      title: [ "存货与跌价风险", "Inventory and write-down risk" ],
      why: [ "识别存货积压、周转放慢、价格下跌或跌价准备相关信息。", "Identify inventory accumulation, slower turnover, price declines or write-down disclosures." ],
      pattern: "存货[^。；]{0,70}(积压|滞销|周转率下降|周转天数增加|跌价风险|减值风险|大幅增加|库存增加)|存货跌价准备[^。；]{0,20}(同比|较上年|期末|本期)[^。；]{0,22}(增加|上升|增长)|(计提|新增)[^。；]{0,12}存货跌价准备[^。；]{0,22}(增加|上升|金额较大)|存货周转天数[^。；]{0,30}(增加|上升)",
      advice: [ "核对存货构成、库龄、可变现净值假设和期后销售价格。", "Check inventory composition, ageing, net-realizable-value assumptions and subsequent selling prices." ]
    },
    {
      id: "impairment",
      title: [ "商誉及长期资产减值", "Goodwill and long-lived asset impairment" ],
      why: [ "检查商誉、固定资产、无形资产或开发支出是否出现减值压力。", "Check impairment pressure on goodwill, fixed assets, intangibles or development expenditure." ],
      pattern: "(商誉|无形资产|固定资产|开发支出)[^。；]{0,20}减值风险|(计提|确认)[^。；]{0,12}(商誉|无形资产|开发支出)减值[^。；]{0,20}(损失|准备)?[^。；]{0,10}[1-9][0-9,.]*(万元|亿元)|开发支出[^。；]{0,25}(减值损失|大额减值)|资产减值损失[^。；]{0,30}(同比)?(增加|扩大|上升)",
      advice: [ "查看减值测试关键假设、折现率、增长率及期后经营表现。", "Review key impairment assumptions, discount rates, growth rates and subsequent performance." ]
    },
    {
      id: "liquidity",
      title: [ "债务与流动性", "Debt and liquidity" ],
      why: [ "寻找偿债压力、短债覆盖不足、融资约束或债务违约措辞。", "Look for repayment pressure, weak short-term coverage, financing constraints or default language." ],
      pattern: "流动性风险[^。；]{0,28}(增加|上升|较大|紧张|承压)|面临[^。；]{0,14}流动性风险|偿债风险[^。；]{0,25}(增加|较大|上升)|短期偿债压力|资产负债率[^。；]{0,25}(上升|较高|偏高)|货币资金[^。；]{0,50}(低于|不足以|无法覆盖)[^。；]{0,30}(短期借款|短期债务)|逾期借款|债务违约|有息负债[^。；]{0,28}(规模较大|增加|较高)",
      advice: [ "核对短期借款、一年内到期债务、货币资金受限情况与经营现金流。", "Check short-term debt, current maturities, restricted cash and operating cash flow." ]
    },
    {
      id: "rd_capitalisation",
      title: [ "研发支出资本化", "Capitalisation of R&D" ],
      why: [ "研发投入与研发费用的差额可能形成资产，需要检查资本化条件和后续摊销。", "The gap between R&D investment and R&D expense may be capitalised and requires scrutiny of criteria and amortisation." ],
      pattern: "研发投入资本化率|本期资本化研发投入|研发支出资本化的金额|资本化研发投入[^。；]{0,25}(占|万元|亿元)|开发支出[^。；]{0,25}(账面余额|余额)[^。；]{0,20}(较高|较大|增加)|开发支出[^。；]{0,20}减值风险",
      advice: [ "检查资本化开始时点、项目进度、同行业政策及未来摊销或减值。", "Check capitalisation start criteria, project progress, peer policies, future amortisation or impairment." ]
    },
    {
      id: "nonrecurring",
      title: [ "非经常性损益与利润质量", "Non-recurring items and earnings quality" ],
      why: [ "识别利润是否较依赖政府补助、资产处置、投资收益或其他一次性项目。", "Identify reliance on grants, asset disposals, investment income or other one-off items." ],
      pattern: "非经常性损益(?:合计)?[^。；]{0,35}(占净利润|占归属于|比例较高|金额较大|影响较大)|扣除非经常性损益后[^。；]{0,45}(亏损|为负|下降|[-−][0-9])|政府补助[^。；]{0,40}(占净利润|占归属于|依赖|较大|较高|主要来源)|归属于上市公司股东的扣除非经常性损益的净利润[^。；]{0,55}(为负|下降|亏损|[-−][0-9])",
      advice: [ "把报告净利润、扣非净利润、政府补助和一次性投资收益逐年对照。", "Compare reported profit, deducted profit, government grants and one-off investment gains over time." ]
    },
    {
      id: "related_party",
      title: [ "关联交易与资金占用", "Related-party transactions and fund occupation" ],
      why: [ "检查非经营性资金往来、违规担保、资金占用或异常关联交易线索。", "Look for non-operating fund transfers, irregular guarantees, fund occupation or unusual related-party dealings." ],
      pattern: "(?<!不)存在[^。；]{0,12}(违规担保|违规对外担保|资金占用)|资金占用[^。；]{0,28}(余额|发生额|未归还|尚未|已偿还)[^。；]{0,12}(万元|亿元|[1-9])|违规担保[^。；]{0,25}(余额|发生额|金额)[^。；]{0,12}(万元|亿元|[1-9])|关联方[^。；]{0,30}非经营性占用[^。；]{0,20}(余额|发生额)[^。；]{0,12}(万元|亿元|[1-9])|关联交易[^。；]{0,45}(大幅增加|频繁|占比较高|显著增加)",
      advice: [ "核对关联方清单、交易定价、资金流向、审议程序和期后余额。", "Check the related-party list, pricing, cash flows, approval procedures and subsequent balances." ]
    },
    {
      id: "concentration",
      title: [ "客户与供应商集中度", "Customer and supplier concentration" ],
      why: [ "前五大客户或供应商占比较高时，经营可能依赖少数交易对手。", "High top-five customer or supplier shares may create dependence on a small number of counterparties." ],
      pattern: "(前五名客户|前五大客户)[^%]{0,100}占[^%]{0,28}(?<![0-9.,])(3[0-9]|[4-9][0-9])(?:\\.[0-9]+)?%|客户集中度[^。；]{0,28}(较高|偏高|较高风险)|(前五名供应商|前五大供应商)[^%]{0,100}占[^%]{0,28}(?<![0-9.,])(3[0-9]|[4-9][0-9])(?:\\.[0-9]+)?%|供应商集中度[^。；]{0,28}(较高|偏高|较高风险)",
      advice: [ "检查前五大客户和供应商占比、关联关系、合作期限与替代性。", "Review top-five shares, related-party links, relationship duration and substitutability." ]
    },
    {
      id: "audit_going_concern",
      title: [ "持续经营、审计意见与内部控制", "Going concern, audit opinion and internal control" ],
      why: [ "非标准审计意见、持续经营重大不确定性或内控重大缺陷属于优先阅读事项。", "Non-standard audit opinions, going-concern uncertainty or material control weaknesses deserve priority reading." ],
      priority: true,
      priorityPattern: "持续经营能力存在重大不确定性|与持续经营相关的重大不确定性|产生重大疑虑(?!的事项或情况是否存在)[^。；]{0,25}重大不确定性|审计意见类型[^。；]{0,15}(无法表示意见|否定意见|(?<!无)保留意见)|出具[^。；]{0,8}(无法表示意见|否定意见|(?<!无)保留意见)|带强调事项段的无保留意见",
      pattern: "持续经营能力存在重大不确定性|与持续经营相关的重大不确定性|产生重大疑虑(?!的事项或情况是否存在)[^。；]{0,25}重大不确定性|审计意见类型[^。；]{0,15}(无法表示意见|否定意见|(?<!无)保留意见)|出具[^。；]{0,8}(无法表示意见|否定意见|(?<!无)保留意见)|带强调事项段的无保留意见",
      advice: [ "阅读审计报告、持续经营评估、管理层应对计划和期后事项。", "Read the audit report, going-concern assessment, management plans and subsequent events." ]
    },
    {
      id: "regulatory_legal",
      title: [ "监管、诉讼与合规", "Regulation, litigation and compliance" ],
      why: [ "立案调查、行政处罚、重大诉讼或风险警示可能显著改变风险判断。", "Investigations, penalties, major litigation or risk warnings may materially change the risk assessment." ],
      priority: true,
      priorityPattern: "被[^。；]{0,12}立案调查|收到[^。；]{0,20}(立案告知书|行政处罚决定书|警示函|监管问询函|年报问询函)|证监会[^。；]{0,18}立案|纪律处分决定书|重大诉讼[^。；]{0,35}(涉案金额|万元|亿元)|重大仲裁[^。；]{0,35}(涉案金额|万元|亿元)|已被实施退市风险警示",
      pattern: "被[^。；]{0,12}立案调查|收到[^。；]{0,20}(立案告知书|行政处罚决定书|警示函|监管问询函|年报问询函)|证监会[^。；]{0,18}立案|纪律处分决定书|重大诉讼[^。；]{0,35}(涉案金额|万元|亿元)|重大仲裁[^。；]{0,35}(涉案金额|万元|亿元)|已被实施退市风险警示",
      advice: [ "查看事件性质、金额、进展、潜在处罚及对财务报表和持续经营的影响。", "Review the nature, amount, progress, potential penalties and effects on the financial statements and going concern." ]
    },
    {
      id: "restatement",
      title: [ "会计政策变更与差错更正", "Accounting changes and restatements" ],
      why: [ "会计差错更正、追溯重述或重大政策变更会降低历史数据直接可比性。", "Error corrections, restatements or major policy changes reduce direct comparability of historical data." ],
      priority: true,
      priorityPattern: "本期发生前期会计差错更正|对前期会计差错[^。；]{0,20}更正|采用追溯重述法|重述以前年度|追溯调整以前年度",
      pattern: "本期发生前期会计差错更正|对前期会计差错[^。；]{0,20}更正|采用追溯重述法|重述以前年度|追溯调整以前年度|前期会计差错更正[^。；]{0,25}(金额|影响)",
      advice: [ "取得更正原因、受影响科目和年度、审计意见及更正后的可比报表。", "Obtain the reason, affected accounts and years, audit conclusion and restated comparatives." ]
    },
    {
      id: "macro_supply",
      title: [ "贸易、供应链与汇率", "Trade, supply chain and foreign exchange" ],
      why: [ "出口管制、贸易摩擦、供应链受限或汇率波动会影响收入、成本和交付。", "Export controls, trade friction, supply constraints or exchange rates may affect revenue, costs and delivery." ],
      pattern: "出口管制|贸易摩擦|国际贸易摩擦|关税[^。；]{0,25}(大幅增加|显著影响|上升)|供应链[^。；]{0,30}(中断|受限|不稳定)|汇率波动[^。；]{0,30}(对公司的|对公司).{0,25}(影响|风险)|境外收入[^。；]{0,45}(下降|占比较高)",
      advice: [ "检查地区收入、供应链集中度、敏感性披露和关税或出口限制进展。", "Review geographic revenue, supply concentration, sensitivity disclosure and trade-policy developments." ]
    },
    {
      id: "technology_capex",
      title: [ "技术迭代与产能投入", "Technology shifts and capacity investment" ],
      why: [ "技术落后、研发不及预期、产能过剩或高额资本开支会放大经营风险。", "Technology gaps, R&D delays, overcapacity or heavy capital spending can amplify operating risk." ],
      pattern: "技术迭代[^。；]{0,30}(较快|加快|风险|淘汰)|研发[^。；]{0,30}(失败|不及预期|未达预期)|产能过剩|在建工程[^。；]{0,25}(减值风险|减值迹象|大额减值)|本期计提[^。；]{0,10}在建工程减值[^。；]{0,15}[1-9][0-9,.]*(万元|亿元)|资本开支[^。；]{0,35}(大幅增加|较高|压力)",
      advice: [ "检查研发管线、产能利用率、在建工程进度、折旧政策和行业供给。", "Review the R&D pipeline, utilisation, construction progress, depreciation policy and industry supply." ]
    }
  ];

  function esc(value) {
    return String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
  }

  function fmtBytes(bytes) {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  }

  function page() {
    main.innerHTML = `
      <section class="page scan-page">
        <div class="scan-hero">
          <div class="scan-intro">
            <span class="scan-badge">${T("在线版实时功能 · 浏览器本地处理", "Live online feature · processed in this browser")}</span>
            <h1>${T("扫描一家新公司", "Scan a new company")}</h1>
            <p>${T("上传年报、季报或招股说明书PDF，系统会在当前浏览器读取文本，并用公开、可解释的规则列出需要继续核查的风险主题与原文位置。", "Upload annual, quarterly or listing-report PDFs. The system reads the text in this browser and uses transparent, explainable rules to list risk topics and source locations for further review.")}</p>
            <p>${T("这里是实时“初步风险线索筛查”，不是自动认定风险或造假；预置的大模型证据卡仍是独立功能。", "This is a live preliminary risk-signal screen, not a finding of risk or fraud. The precomputed LLM evidence cards remain a separate function.")}</p>
          </div>
          <div class="scan-upload">
            <h2>${T("选择PDF文件", "Choose PDF files")}</h2>
            <label class="scan-picker" id="scanPicker">
              <input id="scanFileInput" type="file" accept=".pdf,application/pdf" multiple>
              <span>${T("点击选择，或将PDF拖到这里", "Click to choose, or drop PDF files here")}</span>
            </label>
            <div class="scan-file-list" id="scanFileList">${fileListHtml()}</div>
            <div class="scan-actions">
              <button class="btn btn-primary" type="button" id="scanStart" ${state.files.length && !state.running ? "" : "disabled"}>${state.running ? T("正在扫描…", "Scanning…") : T("开始扫描", "Start scan")}</button>
              <button class="btn btn-outline" type="button" id="scanClear">${T("清空", "Clear")}</button>
            </div>
            <p>${T("文件不会上传到服务器。支持可复制文字的PDF；扫描图片型PDF需要OCR，本工具暂不支持。", "Files are not uploaded to a server. Works with text-based PDFs; image-only scans require OCR, which is not included.")}</p>
          </div>
        </div>
        ${state.error ? `<div class="scan-error">${esc(state.error)}</div>` : ""}
        ${state.running || state.progressText ? progressHtml() : ""}
        ${state.results ? resultsHtml() : emptyHtml()}
      </section>`;
    bind();
  }

  function emptyHtml() {
    return `<div class="scan-empty"><strong>${T("尚未开始扫描", "No scan yet")}</strong><br>${T("先选择一个或多个PDF，再点击“开始扫描”。扫描完成后，每个风险主题都会显示是否找到关键词证据、原文片段、页码和下一步建议。", "Choose one or more PDFs, then click Start scan. Each risk topic will show whether keyword evidence was found, source excerpts, page numbers and suggested next steps.")}</div>`;
  }

  function fileListHtml() {
    if (!state.files.length) return `<span>${T("未选择文件", "No file selected")}</span>`;
    return state.files.map(f => `<span class="scan-file-pill">${esc(f.name)} · ${fmtBytes(f.size)}</span>`).join("");
  }

  function progressHtml() {
    return `<div class="scan-progress"><div class="scan-progress-head"><span>${esc(state.progressText || T("准备扫描…", "Preparing…"))}</span><span>${Math.round(state.progress)}%</span></div><div class="scan-progress-track"><div class="scan-progress-fill" style="width:${state.progress}%"></div></div></div>`;
  }

  function updateProgress(text, percent) {
    state.progressText = text;
    state.progress = percent;
    const head = main.querySelector(".scan-progress-head span:first-child");
    const pct = main.querySelector(".scan-progress-head span:last-child");
    const fill = main.querySelector(".scan-progress-fill");
    const wrap = main.querySelector(".scan-progress");
    if (!wrap) {
      const pageEl = main.querySelector(".scan-page");
      if (pageEl) pageEl.insertAdjacentHTML("beforeend", progressHtml());
    } else {
      if (head) head.textContent = text;
      if (pct) pct.textContent = `${Math.round(percent)}%`;
      if (fill) fill.style.width = `${percent}%`;
    }
  }

  function resultsHtml() {
    const r = state.results;
    const hitTopics = r.topics.filter(t => t.status !== "quiet").length;
    const priorities = r.topics.filter(t => t.status === "priority").length;
    const cards = r.topics.map(topic => topicHtml(topic)).join("");
    const warnings = [];
    if (r.totalChars < 500) warnings.push(T("提取到的文字很少：文件可能是扫描图片型PDF，需要先OCR；当前结果不足以筛查。", "Very little text was extracted: this may be an image-only PDF requiring OCR; the current result is insufficient."));
    if (r.errors.length) warnings.push(...r.errors);
    return `
      <div class="scan-summary">
        <div class="scan-stat"><strong>${r.files.length}</strong><span>${T("份文件", "files")}</span></div>
        <div class="scan-stat"><strong>${r.pages}</strong><span>${T("页可读PDF", "readable PDF pages")}</span></div>
        <div class="scan-stat"><strong>${r.totalChars.toLocaleString()}</strong><span>${T("个提取字符", "extracted characters")}</span></div>
        <div class="scan-stat"><strong>${hitTopics}</strong><span>${T("个主题出现线索", "topics with signals")}</span></div>
      </div>
      ${warnings.map(w => `<div class="scan-notice scan-warning">${esc(w)}</div>`).join("")}
      <div class="scan-notice">${T(`共识别 ${priorities} 个优先阅读主题。没有命中关键词只表示本次规则未发现线索，不等于不存在风险；原文片段保留报告原始语言，所有结果必须回到原文核实。`, `${priorities} priority-reading topic(s) were identified. No keyword hit means this rule found no signal in this run, not that risk is absent. Source excerpts remain in the report's original language; verify every result against the original report.`)}</div>
      <div class="scan-section-head"><h2>${T("初步风险线索", "Preliminary risk signals")}</h2><p>${T("按风险主题陈列 · 不是风险评分", "Organized by risk topic · not a risk score")}</p></div>
      <div class="scan-grid">${cards}</div>
      <div class="scan-actions" style="margin-top:1rem"><button class="btn btn-primary" type="button" id="scanExport">${T("导出初筛摘要", "Export scan summary")}</button></div>`;
  }

  function topicHtml(topic) {
    const status = topic.status;
    const label = status === "priority" ? T("优先阅读", "Priority review") : status === "evidence" ? T("发现线索", "Evidence found") : status === "insufficient" ? T("文字不足", "Insufficient text") : T("未命中关键词", "No keyword hit");
    const cls = status === "quiet" ? " quiet" : status === "insufficient" ? " insufficient" : "";
    const snippets = topic.snippets.length ? `<div class="scan-snippets">${topic.snippets.map(s => `<blockquote class="scan-snippet"><cite>${esc(s.file)} · ${T("第", "p.")} ${s.page}${T("页", "")}</cite><span data-no-translate>${esc(s.text)}</span></blockquote>`).join("")}</div>` : "";
    const advice = status !== "quiet" ? `<p><strong>${T("建议下一步：", "Next step: ")}</strong>${esc(T(...topic.advice))}</p>` : "";
    return `<article class="scan-topic${cls}"><div class="scan-topic-top"><h3>${esc(T(...topic.title))}</h3><span class="scan-status${cls}">${label}</span></div><p>${esc(T(...topic.why))}</p>${snippets}${advice}</article>`;
  }

  function bind() {
    const input = document.getElementById("scanFileInput");
    const picker = document.getElementById("scanPicker");
    input?.addEventListener("change", () => { state.files = Array.from(input.files || []).filter(f => f.type === "application/pdf" || /\.pdf$/i.test(f.name)); state.results = null; state.error = ""; state.progressText = ""; state.progress = 0; page(); });
    picker?.addEventListener("dragover", e => { e.preventDefault(); picker.classList.add("dragging"); });
    picker?.addEventListener("dragleave", () => picker.classList.remove("dragging"));
    picker?.addEventListener("drop", e => { e.preventDefault(); picker.classList.remove("dragging"); state.files = Array.from(e.dataTransfer?.files || []).filter(f => f.type === "application/pdf" || /\.pdf$/i.test(f.name)); state.results = null; state.error = ""; state.progressText = ""; state.progress = 0; page(); });
    document.getElementById("scanStart")?.addEventListener("click", runScan);
    document.getElementById("scanClear")?.addEventListener("click", () => { if (state.running) return; if (state.files.length || state.results) { if (!window.confirm(T("清空已选文件和扫描结果？", "Clear selected files and scan results?"))) return; } state.files = []; state.results = null; state.error = ""; state.progress = 0; state.progressText = ""; page(); });
    document.getElementById("scanExport")?.addEventListener("click", exportSummary);
  }

  async function loadPdfJs() {
    if (!pdfjsPromise) {
      pdfjsPromise = import(new URL("vendor/pdf.min.mjs", scriptUrl).href).then(pdfjs => {
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("vendor/pdf.worker.min.mjs", scriptUrl).href;
        return pdfjs;
      });
    }
    return pdfjsPromise;
  }

  async function extractPageText(page) {
    const content = await page.getTextContent();
    return content.items.map(item => item.str || "").join(" ");
  }

  async function runScan() {
    if (state.running || !state.files.length) return;
    state.running = true; state.results = null; state.error = ""; state.progress = 1; state.progressText = T("正在准备PDF解析器…", "Loading PDF parser…"); page();
    try {
      const pdfjs = await loadPdfJs();
      const topics = rules.map(rule => ({ ...rule, status: "quiet", snippets: [], priorityHit: false }));
      const docResults = [];
      let totalPages = 0, totalChars = 0, completed = 0;
      const estimatedPages = Math.max(state.files.length, state.files.reduce((n, f) => n + Math.min(500, Math.ceil(f.size / 18000)), 0));
      const errors = [];
      for (const file of state.files) {
        try {
          updateProgress(T(`正在读取 ${file.name}…`, `Reading ${file.name}…`), Math.min(95, 3 + completed / estimatedPages * 88)); await new Promise(r => setTimeout(r, 0));
          const data = new Uint8Array(await file.arrayBuffer());
          const pdf = await pdfjs.getDocument({ data }).promise;
          let chars = 0;
          for (let pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
            const pdfPage = await pdf.getPage(pageNo);
            const text = (await extractPageText(pdfPage)).replace(/\s+/g, " ").trim();
            const compact = text.replace(/\s+/g, "");
            chars += compact.length;
            if (compact) {
              for (const topic of topics) {
                if (topic.priority && topic.priorityPattern && new RegExp(topic.priorityPattern).test(compact)) topic.priorityHit = true;
                if (topic.snippets.length >= 3) continue;
                const regex = new RegExp(topic.pattern, "g");
                let match;
                while ((match = regex.exec(compact)) && topic.snippets.length < 3) {
                  const snippet = match[0].slice(0, Math.min(190, match[0].length));
                  const dup = topic.snippets.some(s => s.file === file.name && s.page === pageNo && s.text === snippet);
                  if (!dup) topic.snippets.push({ file: file.name, page: pageNo, text: snippet + (match[0].length > snippet.length ? "…" : "") });
                  if (match[0].length === 0) regex.lastIndex++;
                }
              }
            }
            completed++;
            totalPages++;
            updateProgress(T(`已读取 ${completed} 页…`, `Read ${completed} page(s)…`), Math.min(96, 3 + completed / estimatedPages * 88));
            if (completed % 4 === 0) await new Promise(r => setTimeout(r, 0));
          }
          totalChars += chars;
          docResults.push({ name: file.name, pages: pdf.numPages, chars });
        } catch (err) {
          errors.push(T(`无法读取 ${file.name}：${err?.message || "格式错误或文件受保护"}`, `Could not read ${file.name}: ${err?.message || "invalid or protected file"}`));
        }
      }
      for (const topic of topics) {
        if (!totalChars) topic.status = "insufficient";
        else if (topic.snippets.length) topic.status = topic.priorityHit ? "priority" : "evidence";
        else topic.status = "quiet";
      }
      state.results = { files: docResults, pages: totalPages, totalChars, topics, errors };
      state.progress = 100; state.progressText = T("扫描完成", "Scan complete");
    } catch (err) {
      state.error = T(`实时扫描初始化失败：${err?.message || err}。请刷新页面后重试；离线版保留原有证据卡功能。`, `Live scanner could not start: ${err?.message || err}. Refresh the page and retry; the offline version retains the original evidence-card functions.`);
    } finally {
      state.running = false; page();
    }
  }

  function exportSummary() {
    if (!state.results) return;
    const r = state.results;
    const lines = EN ? [
      "EVIDENCE WORKBENCH — PRELIMINARY RISK-SCAN SUMMARY", "",
      `Files scanned: ${r.files.length}`, `Readable pages: ${r.pages}`, `Extracted characters: ${r.totalChars}`,
      "Method: browser-side PDF text extraction plus transparent keyword/rule screening.", "", "LIMITATION: preliminary triage only; no OCR, no semantic LLM inference during this scan, no audit conclusion.", ""
    ] : [
      "叙述—数字证据工作台｜新公司初步风险线索扫描摘要", "",
      `扫描文件：${r.files.length}份`, `可读页数：${r.pages}`, `提取字符：${r.totalChars}`,
      "方法：浏览器本地提取PDF文字，再使用公开、可解释的关键词与规则筛查。", "", "局限：仅用于初步线索筛查；不包含OCR，不在本次扫描中实时调用大模型，也不构成审计结论。", ""
    ];
    for (const t of r.topics) {
      const status = t.status === "priority" ? T("优先阅读", "Priority review") : t.status === "evidence" ? T("发现线索", "Evidence found") : t.status === "insufficient" ? T("文字不足", "Insufficient text") : T("未命中关键词", "No keyword hit");
      lines.push(`【${T(...t.title)}】 ${status}`);
      if (t.snippets.length) for (const s of t.snippets) lines.push(`- ${s.file} p.${s.page}: ${s.text}`);
      if (t.status !== "quiet") lines.push(`${T("建议", "Next step")}: ${T(...t.advice)}`);
      lines.push("");
    }
    if (r.errors.length) lines.push(...r.errors);
    const blob = new Blob(["\ufeff" + lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = EN ? "Preliminary_Risk_Scan_Summary.txt" : "新公司初步风险扫描摘要.txt"; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  window.LiveScanner = { render: page };
  if (new URLSearchParams(location.search).get("page") === "scan") page();
})();
