(function () {
  "use strict";

  const DATA = window.WORKBENCH_DATA;
  const STORAGE_KEY = "evidence-workbench-records-v1";
  const TUTORIAL_KEY = "evidence-workbench-tutorial-v1";
  const state = {
    page: "home",
    companyId: "changxin",
    theme: "全部",
    cardId: null,
    keyword: "",
    keywordOpen: false,
    guideTopic: "start",
    decisionDraft: {}
  };

  const main = document.getElementById("main");
  const toastWrap = document.getElementById("toastWrap");
  const tutorialBackdrop = document.getElementById("tutorialBackdrop");
  const confirmBackdrop = document.getElementById("confirmBackdrop");
  let confirmResolver = null;

  const decisionOptions = ["审阅通过", "需要补充材料", "保留意见", "尚未判断"];
  const reasonOptions = [
    "原文和数字能够对应",
    "存在需要解释的差异",
    "证据尚不充分",
    "口径或期间还需核实",
    "该事项不适用",
    "其他理由"
  ];

  // 每个计算依次说明：算什么、怎样解读、与上方证据的关系。
  const calcGuides = {
    CX01: [
      ["衡量每确认1元营业收入，当期实际收到多少销售现金。", "大于1表示当期销售收现高于确认收入，通常说明回款表现较好；同时要留意税费、票据和预收款的影响。", "把“收入大幅增长”与销售现金流入放在一起，检验增长是否只是账面收入。"],
      ["看期末尚未收回的应收账款占前三季度累计收入的比例。", "比例较低说明收入大部分没有沉淀为期末应收账款；但占比低不等于没有信用风险，还要看账龄和客户结构。", "与1.03倍收现比相互补充：一个看现金收到了多少，一个看收入还有多少留在应收款里。"]
    ],
    CX02: [
      ["计算合并净利润中有多少归属于母公司普通股股东。", "比例越低，意味着合并利润中由少数股东分享的部分越大，计算每股价值时不能把全部合并利润都给母公司股东。", "解释为何上面的归母净利润1,320.40亿元低于净利润合计1,965.32亿元。"],
      ["衡量账面利润转成经营现金的程度。", "大于1表示经营现金高于合并净利润，利润有现金支持；现金流也会受折旧、营运资金和税费时点影响。", "为“高利润是否变成现金”提供直接参照，与本卡上方经营现金流和利润数据对应。"],
      ["看经营现金在支付购建长期资产后还剩多少，是未计营运资金等项目前的简化口径。", "为正表示当期经营现金覆盖资本开支；它不等于可自由分红现金，也不能替代完整自由现金流。", "把利润和现金流继续追到再投资，提醒使用者高盈利仍需持续买设备、建产能。"]
    ],
    CX03: [
      ["计算计入当期利润表的研发费用比上年同期增长多少。", "它反映当期费用化研发投入的增速，不等于研发投入总额增速。", "与上方“研发投入合计增长73.03%”对照，找出两者为何不同。"],
      ["把利润表研发费用和新增开发支出资产相加，核对是否等于披露的研发投入合计。", "能够勾稽说明研发投入中一部分当期费用化，另一部分形成开发支出资产；是否恰当仍需看资本化条件。", "把上方三项数字一一对上，直接解释“总投入增长73%而研发费用增长36%”的差额来源。"]
    ],
    XH01: [
      ["用归母净利润减去年报列出的归母非经常性损益，观察剩余利润大致是多少。", "结果为负说明账面归母净利润主要不是由所列非经常性损益之外的部分贡献；这是近似呈现，应以年报扣非指标为准。", "把上方“归母净利润为正、非经常性损益更高”的对应关系量化。"],
      ["比较利润总额、净利润、归母净利润和所得税费用的方向与规模。", "所得税下降可以使净利润降幅小于利润总额降幅；归母与合并口径还要看少数股东。", "解释为何利润总额下降32.52%，归母净利润却能上升4.45%，提示不能只看最后一行利润。"]
    ],
    XH02: [
      ["把第一、第二、第三季度经营现金流相加，看第四季度之前累计表现。", "前三季度合计为负，说明全年转正高度依赖第四季度；可能是季节性回款，也可能有年末集中确认因素。", "与上方全年正现金流对照，避免年度汇总数掩盖季度分布。"],
      ["用全年经营现金流减归母净利润，看现金比账面利润多多少。", "差额反映利润与现金的偏离方向，但折旧、应收应付和税费时点都会影响，不能直接解释为利润质量好坏。", "与上方全年及季度现金流一起判断：现金虽高于利润，但来源集中在第四季度。"]
    ],
    XH03: [
      ["比较报刊及广告业务收入与营业成本的同比方向，再联系毛利率下降。", "常见经营解释是成本上升导致毛利下降；但公司同时披露编辑费、制作费由销售费用改列成本，列报调整也会压低毛利率。", "把上方收入、成本、毛利率三项放在同一因果链中，并提醒区分真实经营变化与列报变化。"]
    ],
    GX01: [
      ["把管理层文字中的销量方向与同一份年报产销量表的销量方向并排比较。", "文字称销量减少，表格却显示销售量增长11.03%，两者方向相反；收入仍下降说明价格、结构或统计口径可能在起作用。", "这是本卡最核心的矛盾对照，提示索要分产品销量和口径说明，不能直接认定造假。"]
    ],
    GX02: [
      ["衡量每1元账面归母净利润对应多少经营现金净流入。", "约0.60元说明账面利润尚未等额转化为经营现金，差额可能来自应收、存货、应付、税费或收益归属。", "把上方归母净利润与经营现金流联系起来，解释为何收入下降、毛利率改善时仍要关注现金。"],
      ["计算账面归母净利润高于经营现金的绝对差额。", "2.66亿元是本年需要解释的现金缺口规模；若能收回前期应收或增加应付，未来可能反向改善。", "与59.5%的比率是同一件事的两种表达：一个看比例，一个看金额。"]
    ],
    DEMO01: [
      ["比较虚构本年收入130万元与上年100万元。", "虚构收入增长30%，供教学对比。", "虚构教学：建立收入扩张的背景。"],
      ["比较虚构销售收现95万元与上年90万元。", "收现只增长5.56%，明显慢于收入30%。", "虚构教学：检验收入增长是否有同步现金支持。"],
      ["比较虚构期末应收45万元与年初25万元。", "应收增长80%，快于收入和收现。", "虚构教学：与收现慢共同提示需要追问赊销政策；全部为虚构，不可引用。"]
    ]
  };

  // 多期或多项目证据的轻量可视化。金额均为亿元，增长率均为百分数（毛利率变动为百分点）。
  const visualCards = {
    CX01: { title: "收入与销售收现：本期对上期", unit: "亿元", labels: ["营业收入", "销售收现"], series: [{ name: "2026前三季度", values: [2690.24, 2773.86], tone: "sage" }, { name: "上年同期", values: [320.84, 343.79], tone: "sand" }], insight: "本期收入与收现同步大幅上升，收现略高于收入。" },
    CX02: { title: "利润归属、经营现金与资本开支", unit: "亿元", labels: ["归母净利润", "少数股东损益", "经营现金流", "购建长期资产"], series: [{ name: "2026前三季度", values: [1320.40, 644.92, 2547.51, 369.98], tone: "sage" }], insight: "合并利润并非全部归母公司股东；经营现金还要覆盖长期资产投入。" },
    CX03: { title: "研发投入合计的内部构成", unit: "亿元", labels: ["研发投入合计", "研发费用", "开发支出增加"], series: [{ name: "2026前三季度", values: [110.71, 87.31, 23.40], tone: "sand" }], insight: "87.31＋23.40≈110.71亿元，费用与资本化部分共同构成研发投入。" },
    XH01: { title: "归母利润、非经常性损益与扣除后余额", unit: "亿元", labels: ["归母净利润", "非经常性损益", "扣除后余额"], series: [{ name: "2025年", values: [0.4226, 0.5856, -0.1630], tone: "rose" }], insight: "所列非经常性损益高于归母净利润，扣除后余额约为负。" },
    XH02: { title: "经营现金流在四个季度的分布", unit: "亿元", labels: ["第一季度", "第二季度", "第三季度", "第四季度"], series: [{ name: "2025年", values: [-0.7126, 0.4364, -0.0705, 1.9361], tone: "sage" }], insight: "前三季度合计为负，全年转正主要依靠第四季度。" },
    XH03: { title: "报刊及广告业务同比变化", unit: "%", labels: ["营业收入", "营业成本"], series: [{ name: "同比变化", values: [-30.64, 30.87], tone: "rose" }], insight: "收入下降而成本上升；其中还包含费用改列成本的会计列报影响。" },
    GX01: { title: "产销量表同比变化", unit: "%", labels: ["销售量", "生产量", "库存量"], series: [{ name: "同比变化", values: [11.03, 12.24, 25.04], tone: "sand" }], insight: "表格三项均为增长，与文字“主要产品销量减少”的方向相反，需核对口径。" },
    GX02: { title: "收入、成本与经营现金同比变化", unit: "%", labels: ["营业收入", "营业成本", "经营现金流"], series: [{ name: "同比变化", values: [-23.92, -25.70, -26.97], tone: "rose" }], insight: "成本降幅大于收入，支持毛利率改善；经营现金降幅也较大。" },
    DEMO01: { title: "虚构教学：本年与上年", unit: "万元", labels: ["营业收入", "销售收现", "应收账款"], series: [{ name: "虚构本年", values: [130, 95, 45], tone: "rose" }, { name: "虚构上年", values: [100, 90, 25], tone: "sand" }], insight: "全部为虚构数据：收入增长快于收现，应收账款增长更快。" }
  };

  function esc(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function safeReadRecords() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (error) {
      showToast("读取保存记录失败。本次可以使用系统，但刷新后记录可能无法保留。", "error");
      return {};
    }
  }

  function safeWriteRecords(records) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
      return true;
    } catch (error) {
      showToast("保存失败：浏览器不允许本地存储，或存储空间已满。请先导出或检查浏览器设置。", "error");
      return false;
    }
  }

  let records = safeReadRecords();

  function showToast(message, type = "success") {
    const node = document.createElement("div");
    node.className = `toast ${type}`;
    node.textContent = message;
    toastWrap.appendChild(node);
    window.setTimeout(() => node.remove(), 3600);
  }

  function companyById(id) {
    return DATA.companies.find(c => c.id === id) || DATA.companies[0];
  }

  function currentCompany() {
    return companyById(state.companyId);
  }

  function currentCard(company) {
    return company.cards.find(c => c.id === state.cardId) || company.cards[0] || null;
  }

  function recordKey(companyId, cardId) {
    return `${companyId}:${cardId}`;
  }

  function getRecord(companyId, cardId) {
    return records[recordKey(companyId, cardId)] || null;
  }

  function sourceUrl(doc, page) {
    if (!doc.url) return "";
    return `${doc.url}#page=${page}`;
  }

  function openSource(docId, page) {
    const company = currentCompany();
    const doc = company.documents[docId];
    if (!doc || !doc.url) {
      showToast("这是教学演练的虚构材料，没有真实原文可跳转。", "error");
      return;
    }
    window.open(sourceUrl(doc, page), "_blank", "noopener,noreferrer");
  }

  function showTutorial() {
    tutorialBackdrop.classList.remove("hidden");
    document.getElementById("startTutorial").focus();
  }

  function hideTutorial(markSeen = true) {
    tutorialBackdrop.classList.add("hidden");
    if (markSeen) {
      try { localStorage.setItem(TUTORIAL_KEY, "seen"); } catch (error) { /* 保存成功与否不影响跳过 */ }
    }
  }

  function askConfirm(title, text, buttonText = "确认") {
    return new Promise(resolve => {
      confirmResolver = resolve;
      document.getElementById("confirmTitle").textContent = title;
      document.getElementById("confirmText").textContent = text;
      document.getElementById("confirmOk").textContent = buttonText;
      confirmBackdrop.classList.remove("hidden");
      document.getElementById("confirmCancel").focus();
    });
  }

  function closeConfirm(result) {
    confirmBackdrop.classList.add("hidden");
    if (confirmResolver) {
      const resolver = confirmResolver;
      confirmResolver = null;
      resolver(result);
    }
  }

  function navigate(page) {
    state.page = page;
    if (page !== "workbench") {
      state.keywordOpen = false;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    render();
  }

  function openCompany(companyId) {
    state.companyId = companyId;
    state.theme = "全部";
    state.keyword = "";
    state.keywordOpen = false;
    state.cardId = companyById(companyId).cards[0]?.id || null;
    state.page = "workbench";
    window.scrollTo({ top: 0, behavior: "smooth" });
    render();
  }

  function helpStrip(text, page) {
    return `<div class="page-help"><div><strong>本页怎么用</strong><p>${esc(text)}</p></div><button class="btn btn-outline btn-sm" type="button" data-action="open-help" data-topic="${esc(page)}">查看本页说明</button></div>`;
  }

  function renderHome() {
    const realCompanies = DATA.companies.filter(c => !c.fictitious);
    main.innerHTML = `
      <section class="page home-page">
        <div class="hero">
          <div>
            <span class="eyebrow">人机协同 · 证据整理原型</span>
            <h1>让说法与数字<br><em>一一对应</em>，把判断留给人</h1>
            <p class="lead">工作台把管理层文字、相关会计数字、计算过程和正式披露出处放在同一张证据卡中。它不替您认定风险，更不替您判断造假。</p>
            <div class="hero-actions">
              <button class="btn btn-primary" type="button" data-action="start-workbench">开始核查证据</button>
              <button class="btn btn-outline" type="button" data-action="go-compare">先看传统与智能方式对照</button>
            </div>
          </div>
          <aside class="hero-figure" aria-label="工作流程">
            <h2>一张证据卡怎样形成</h2>
            <div class="flow-row"><span class="flow-num">1</span><div><strong>摘录管理层说法</strong><small>保留原句、报告名称和页码</small></div></div>
            <div class="flow-row"><span class="flow-num">2</span><div><strong>寻找相关会计数字</strong><small>标明期间、单位与口径</small></div></div>
            <div class="flow-row"><span class="flow-num">3</span><div><strong>展示计算与可能解释</strong><small>计算由确定性程序核对</small></div></div>
            <div class="flow-row"><span class="flow-num">4</span><div><strong>回到原文并保存人工判断</strong><small>人工智能只给建议，不代替责任</small></div></div>
          </aside>
        </div>

        <div class="principles" aria-label="三项原则">
          <article class="principle"><b>客观陈列</b><p>说法是原文，数字可复算，颜色只表示证据状态，不表示公司好坏。</p></article>
          <article class="principle"><b>优先点击</b><p>公司、主题、原文、人工判断均可点击选择。只有选择“其他理由”时才建议打字。</p></article>
          <article class="principle"><b>责任清晰</b><p>紫色虚线框是人工智能建议；“认可、补充、保留”由使用者决定并保存。</p></article>
        </div>

        <div class="section-head">
          <div><span class="eyebrow">真实案例与教学演练</span><h2>选择一家公司</h2></div>
          <p>3家真实公司均使用公开正式披露；另有1个全程标明的虚构教学演练，帮助第一次使用者练习。</p>
        </div>
        <div class="company-grid">
          ${DATA.companies.map(company => `
            <button class="company-card ${company.fictitious ? "demo" : ""}" type="button" data-company="${esc(company.id)}">
              <span class="tag">${esc(company.tagline)}</span>
              ${!company.fictitious ? `<span class="mini-count">${company.cards.length} 张证据卡</span>` : `<span class="mini-count">全部虚构</span>`}
              <h3>${esc(company.name)}</h3>
              <div class="code">${esc(company.code)}</div>
              <p>${esc(company.industry)}</p>
            </button>`).join("")}
        </div>

        <div class="section-head">
          <div><span class="eyebrow">已载入的公开材料</span><h2>原始语料规模</h2></div>
          <p>系统预置经过人工核验的公开文件和已保存的人工智能提取结果；运行页面时不需要联网调用模型。</p>
        </div>
        <div class="metric-grid">
          <div class="metric"><strong>${realCompanies.length}</strong><span>真实公司案例</span></div>
          <div class="metric"><strong>${DATA.meta.corpusPages}</strong><span>原始文件页数</span></div>
          <div class="metric"><strong>约${Math.round(DATA.meta.corpusCharacters / 10000)}万</strong><span>提取文本字符</span></div>
          <div class="metric"><strong>${DATA.meta.blindCards}</strong><span>盲测独立证据卡</span></div>
        </div>
        <div class="honesty-note"><strong>系统边界：</strong>当前版本是可离线运行的课程原型。新公司需要按同样流程在开发阶段完成提取、人工核验后再载入；页面不承诺现场上传任意文件就会自动生成可靠结论。</div>
      </section>`;
  }

  function renderWorkbench() {
    const company = currentCompany();
    if (!state.cardId && company.cards[0]) state.cardId = company.cards[0].id;
    main.innerHTML = `
      <section class="page">
        ${helpStrip("先点击公司和主题，再点击左侧一张证据卡。右侧可以打开正式报告原文、查看计算并保存您的判断。", "workbench")}
        <div class="workbench-toolbar">
          <div class="company-tabs" aria-label="选择公司">
            ${DATA.companies.map(c => `<button type="button" class="company-tab ${c.id === company.id ? "active" : ""} ${c.fictitious ? "demo-tab" : ""}" data-company="${esc(c.id)}">${esc(c.name)}<small>${esc(c.fictitious ? "虚构演练" : c.code)}</small></button>`).join("")}
          </div>
        </div>
        <div class="company-summary">
          <div><h2>${esc(company.name)} <small style="font-weight:500;color:var(--muted)">${esc(company.code)}</small></h2><p>${esc(company.industry)}</p></div>
          <div class="summary-actions">
            ${company.website ? `<a class="official-site" href="${esc(company.website)}" target="_blank" rel="noopener noreferrer">${esc(company.websiteLabel || "访问公司官网")}<span aria-hidden="true">↗</span></a>` : ""}
            <button class="btn btn-ghost btn-sm" type="button" data-action="show-company-facts">查看材料说明</button>
          </div>
        </div>
        ${company.fictitious ? `<div class="fictitious-banner">教学演练｜以下名称、说法、数字和结论全部为虚构，不得引用到真实作业或投资判断。</div>` : ""}
        <div id="companyFacts" class="bar-panel hidden">
          <table class="compare-table" style="min-width:560px">
            <tbody>${company.facts.map(row => `<tr><td style="width:130px">${esc(row[0])}</td><td>${esc(row[1])}</td></tr>`).join("")}</tbody>
          </table>
        </div>
        <div class="theme-row" aria-label="选择证据主题">
          ${["全部", ...company.themes].map(theme => `<button type="button" class="theme-chip ${state.theme === theme ? "active" : ""}" data-theme="${esc(theme)}">${esc(theme)}</button>`).join("")}
          <button class="btn btn-ghost btn-sm" type="button" data-action="toggle-keyword">按原文关键词筛选（可选）</button>
        </div>
        <div class="optional-search ${state.keywordOpen ? "visible" : ""}" style="margin:.65rem 0">
          <label for="keywordInput" style="font-size:.8rem;color:var(--muted)">关键词：</label>
          <input id="keywordInput" type="search" value="${esc(state.keyword)}" placeholder="只有需要时才输入，例如：现金流">
          <button class="btn btn-outline btn-sm" type="button" data-action="apply-keyword">筛选</button>
          <button class="btn btn-ghost btn-sm" type="button" data-action="clear-keyword">清除</button>
        </div>
        <div class="workspace-grid">
          <aside class="card-list-panel" aria-label="证据卡列表">
            <div class="list-caption"><span>点击查看证据卡</span><span id="resultCount"></span></div>
            <div id="evidenceList"></div>
          </aside>
          <section class="detail-panel" id="detailPanel" aria-live="polite"></section>
        </div>
        <div class="workbench-toolbar" style="margin-top:1rem">
          <div style="display:flex;gap:.55rem;flex-wrap:wrap">
            <button class="btn btn-outline btn-sm" type="button" data-action="export-current">导出当前公司核查摘要</button>
            <button class="btn btn-soft-danger btn-sm" type="button" data-action="clear-current">清除当前公司复核记录</button>
          </div>
          ${company.fictitious ? `<button class="btn btn-soft-danger btn-sm" type="button" data-action="reset-demo">重置虚构教学数据</button>` : `<button class="btn btn-soft-danger btn-sm" type="button" data-action="clear-all">清除全部复核记录</button>`}
        </div>
      </section>`;
    bindWorkbench();
    updateEvidenceList();
  }

  function filteredCards(company) {
    const kw = state.keyword.trim().toLowerCase();
    return company.cards.filter(card => {
      const themeMatch = state.theme === "全部" || card.theme === state.theme;
      if (!themeMatch) return false;
      if (!kw) return true;
      const hay = JSON.stringify(card).toLowerCase();
      return hay.includes(kw);
    });
  }

  function updateEvidenceList() {
    const company = currentCompany();
    const cards = filteredCards(company);
    const list = document.getElementById("evidenceList");
    const count = document.getElementById("resultCount");
    if (!list) return;
    count.textContent = `显示 ${cards.length} / ${company.cards.length} 张`;
    if (!cards.length) {
      list.innerHTML = `<div class="empty-state"><strong>没有符合条件的证据卡</strong><p>请点击“全部”主题，或清除关键词。</p></div>`;
      document.getElementById("detailPanel").innerHTML = `<div class="empty-state"><strong>请调整筛选条件</strong><p>系统没有显示证据卡，是因为当前筛选没有结果。</p></div>`;
      return;
    }
    if (!cards.some(c => c.id === state.cardId)) state.cardId = cards[0].id;
    list.innerHTML = cards.map(card => {
      const rec = getRecord(company.id, card.id);
      return `<button type="button" class="evidence-list-item ${card.id === state.cardId ? "active" : ""}" data-card="${esc(card.id)}">
        <span class="status-dot ${esc(card.status)}" aria-hidden="true"></span>
        <span><small>${esc(card.id)} · ${esc(card.theme)}</small><h3>${esc(card.title)}</h3>${rec ? `<span class="review-pill">已保存：${esc(rec.decision)}</span>` : `<small>尚未保存人工判断</small>`}</span>
      </button>`;
    }).join("");
    list.querySelectorAll("[data-card]").forEach(btn => btn.addEventListener("click", () => {
      state.cardId = btn.dataset.card;
      updateEvidenceList();
      document.getElementById("detailPanel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    renderCardDetail(cards.find(c => c.id === state.cardId));
  }

  function renderVisual(card) {
    const spec = visualCards[card.id];
    if (!spec) return "";
    const allValues = spec.series.flatMap(s => s.values);
    const maxAbs = Math.max(...allValues.map(v => Math.abs(v)), 1);
    const hasNegative = allValues.some(v => v < 0);
    const fmt = v => {
      if (spec.unit === "%") return `${v > 0 ? "+" : ""}${v.toFixed(2)}%`;
      const digits = Math.abs(v) >= 100 ? 1 : 2;
      return `${v > 0 && hasNegative ? "+" : ""}${v.toFixed(digits)}`;
    };
    return `<div class="visual-panel">
      <div class="visual-head"><div><span class="eyebrow">证据可视化</span><h4>${esc(spec.title)}</h4></div><span class="visual-unit">单位：${esc(spec.unit)}</span></div>
      ${spec.series.length > 1 ? `<div class="visual-legend">${spec.series.map((s, i) => `<span><i class="legend-dot ${s.tone}"></i>${esc(s.name)}</span>`).join("")}</div>` : ""}
      <div class="visual-plot ${hasNegative ? "dual-sign" : ""}" role="img" aria-label="${esc(spec.title)}">
        ${hasNegative ? `<div class="zero-line"></div>` : ""}
        ${spec.labels.map((label, i) => `<div class="visual-group">
          <div class="visual-bars">
            ${spec.series.map(s => {
              const v = s.values[i];
              const ratio = Math.abs(v) / maxAbs;
              const h = hasNegative ? ratio * 38 : ratio * 72;
              const pos = v < 0 ? `top:50%;height:${h}%;` : `bottom:${hasNegative ? "50%" : "0"};height:${h}%;`;
              const labelPos = v < 0 ? `top:calc(50% + ${h}% + 4px);` : `bottom:calc(${hasNegative ? "50%" : "0"} + ${h}% + 4px);`;
              return `<div class="visual-column ${s.tone}"><span class="visual-value" style="${labelPos}">${esc(fmt(v))}</span><span class="visual-bar ${v < 0 ? "negative" : "positive"}" style="${pos}"></span></div>`;
            }).join("")}
          </div>
          <span class="visual-label">${esc(label)}</span>
        </div>`).join("")}
      </div>
      <p class="visual-insight"><strong>怎样看：</strong>${esc(spec.insight)}</p>
    </div>`;
  }

  function renderCardDetail(card) {
    const panel = document.getElementById("detailPanel");
    if (!panel || !card) return;
    const company = currentCompany();
    const existing = getRecord(company.id, card.id);
    const draft = state.decisionDraft[recordKey(company.id, card.id)] || {
      decision: existing?.decision || "",
      reason: existing?.reason || "",
      note: existing?.note || ""
    };
    const claimDoc = company.documents[card.claimSource.doc];
    const guides = calcGuides[card.id] || [];
    const visualHtml = renderVisual(card);
    panel.innerHTML = `
      <header class="detail-head">
        <div class="kicker">
          <span class="status-badge ${esc(card.status)}">${esc(card.statusLabel)}</span>
          <span class="eyebrow">${esc(card.id)} · ${esc(card.theme)}</span>
          ${company.fictitious ? `<span class="status-badge grey">虚构教学数据</span>` : ""}
        </div>
        <h2>${esc(card.title)}</h2>
        <p>${esc(company.name)} · 本卡仅陈列证据，不输出公司风险评分。</p>
      </header>
      <div class="detail-body">
        <section class="detail-section">
          <h3><span class="num">1</span>管理层说法与对应证据</h3>
          <p class="pair-intro">左边是管理层怎样解释，右边是与这段解释有关的会计数字。点击任意数字右侧的页码，可直接打开带颜色标注的对应原文页。</p>
          <div class="evidence-pair">
            <div class="claim-pane">
              <div class="pane-title"><span>管理层怎么说</span><small>${esc(claimDoc.short)} · 第${card.claimSource.page}页</small></div>
              <blockquote class="claim-box">“${esc(card.claim)}”<cite>${esc(claimDoc.short)}，第${card.claimSource.page}页，${esc(card.claimSource.name)}。卡片为便于阅读概括说法；下方保留披露摘录。</cite></blockquote>
              <div class="quote-label">披露原文摘录</div>
              <div class="quote-excerpt">${esc(card.claimSource.quote)}</div>
              <button type="button" class="source-link secondary" data-source="${esc(card.claimSource.doc)}" data-page="${card.claimSource.page}">${claimDoc.url ? `打开${claimDoc.annotated ? "标注" : ""}原文第${card.claimSource.page}页` : "虚构原文无外部链接"}</button>
            </div>
            <div class="facts-pane">
              <div class="pane-title"><span>会计数字怎样对应</span><small>${claimDoc.annotated ? "原文数字已用暖金色标注" : "教学演练 · 全部虚构"}</small></div>
              <div class="evidence-grid">
                ${card.evidence.map((item, i) => `<article class="fact">
                  <div class="fact-label"><span class="fact-match">对应 ${String(i + 1).padStart(2, "0")}</span>${esc(item.label)}${company.documents[item.doc].url ? `<button type="button" class="inline-source" data-source="${esc(item.doc)}" data-page="${item.page}">${company.documents[item.doc].annotated ? "标注" : "原文"}第${item.page}页</button>` : ""}</div>
                  <strong class="fact-value">${esc(item.value)}</strong>
                  <div class="fact-note">${esc(item.note)}</div>
                </article>`).join("")}
              </div>
            </div>
          </div>
        </section>
        <section class="detail-section">
          <h3><span class="num">2</span>这些数字怎样计算、有什么参考意义</h3>
          <p class="pair-intro">每个计算先写清“算什么”，再解释“怎么看”，最后说明它与上方哪组说法和数字有关。</p>
          <div class="calc-list">
            ${card.calculations.map((item, i) => {
              const guide = guides[i] || [item.note, "请结合原始上下文理解该计算。", "该计算用于把上方相关数字转换成更便于比较的关系。"];
              return `<article class="calc-card">
                <div class="calc-top"><span class="calc-tag">计算 ${String(i + 1).padStart(2, "0")}</span><div><strong>${esc(item.label)}</strong><span class="calc-expression">${esc(item.formula)}</span></div><span class="calc-result">${esc(item.result)}</span></div>
                <div class="calc-guide">
                  <div><b>计算的是什么</b><p>${esc(guide[0])}</p></div>
                  <div><b>结果怎样参考</b><p>${esc(guide[1])}</p></div>
                  <div><b>与上方证据的关系</b><p>${esc(guide[2])}</p></div>
                </div>
                ${item.note ? `<p class="calc-note"><strong>口径提醒：</strong>${esc(item.note)}</p>` : ""}
              </article>`;
            }).join("")}
          </div>
          ${visualHtml}
        </section>
        <section class="detail-section">
          <h3><span class="num">3</span>如何综合理解这些证据</h3>
          <p class="assessment">${esc(card.assessment)}</p>
        </section>
        <section class="detail-section">
          <h3><span class="num">4</span>后续核查建议</h3>
          <div class="ai-box">
            <ul>${card.suggestions.map(s => `<li>${esc(s)}</li>`).join("")}</ul>
          </div>
        </section>
        <section class="detail-section">
          <h3><span class="num">5</span>我的复核判断</h3>
          <div class="review-box">
            <div class="decision-buttons" role="group" aria-label="选择判断">
              ${decisionOptions.map(d => `<button type="button" class="decision-btn ${draft.decision === d ? "active" : ""}" data-decision="${esc(d)}">${esc(d)}</button>`).join("")}
            </div>
            <div class="review-fields">
              <label style="font-size:.8rem;color:var(--muted)">选择理由
                <select id="reviewReason" aria-label="选择理由">
                  <option value="">请选择理由</option>
                  ${reasonOptions.map(r => `<option value="${esc(r)}" ${draft.reason === r ? "selected" : ""}>${esc(r)}</option>`).join("")}
                </select>
              </label>
              <div id="noteWrap" class="${draft.reason === "其他理由" || draft.note ? "" : "hidden"}">
                <label style="font-size:.8rem;color:var(--muted)">补充说明（仅选择“其他理由”时建议填写）
                  <textarea id="reviewNote" placeholder="请简要说明您的判断依据">${esc(draft.note)}</textarea>
                </label>
              </div>
            </div>
            <div class="review-save-row">
              <span class="save-state">${existing ? `上次保存：${esc(existing.updatedAt)} · ${esc(existing.decision)} · ${esc(existing.reason)}` : "本卡尚未保存人工判断"}</span>
              <button class="btn btn-teal btn-sm" type="button" data-action="save-review">保存我的判断</button>
            </div>
          </div>
        </section>
        <section class="detail-section">
          <h3><span class="num">6</span>原始文件入口</h3>
          <div class="source-strip">
            ${Object.entries(company.documents).filter(([,doc]) => doc.url).map(([id,doc]) => `<button type="button" class="source-link" data-source="${esc(id)}" data-page="1">${esc(doc.short)} · ${esc(doc.date)}${doc.annotated ? " · 标注副本" : ""}</button>${doc.officialUrl && doc.annotated ? `<a class="source-link secondary" href="${esc(doc.officialUrl)}" target="_blank" rel="noopener noreferrer">官方原件</a>` : ""}`).join("")}
          </div>
          <p class="source-note">标注副本以正式公开披露文件为基础，仅用暖金色底色标出本卡引用的数字与原文位置；彩色标注是系统添加，不属于官方原件。在线查看需网络，离线包内同样包含标注副本。</p>
        </section>
      </div>`;
    panel.querySelectorAll("[data-source]").forEach(btn => btn.addEventListener("click", () => openSource(btn.dataset.source, Number(btn.dataset.page || 1))));
    panel.querySelectorAll("[data-decision]").forEach(btn => btn.addEventListener("click", () => {
      draft.decision = btn.dataset.decision;
      state.decisionDraft[recordKey(company.id, card.id)] = draft;
      panel.querySelectorAll("[data-decision]").forEach(b => b.classList.toggle("active", b === btn));
    }));
    const reason = panel.querySelector("#reviewReason");
    const note = panel.querySelector("#reviewNote");
    const noteWrap = panel.querySelector("#noteWrap");
    reason.addEventListener("change", () => {
      draft.reason = reason.value;
      state.decisionDraft[recordKey(company.id, card.id)] = draft;
      noteWrap.classList.toggle("hidden", !(draft.reason === "其他理由" || draft.note));
      if (draft.reason === "其他理由") note.focus();
    });
    note.addEventListener("input", () => {
      draft.note = note.value;
      state.decisionDraft[recordKey(company.id, card.id)] = draft;
    });
    panel.querySelector('[data-action="save-review"]').addEventListener("click", () => saveReview(company.id, card.id, draft));
  }

  function saveReview(companyId, cardId, draft) {
    if (!draft.decision) {
      showToast("保存失败：请先点击一个复核判断。", "error");
      return;
    }
    if (!draft.reason) {
      showToast("保存失败：请从下拉框选择一个理由。", "error");
      return;
    }
    if (draft.reason === "其他理由" && !draft.note.trim()) {
      showToast("保存失败：选择“其他理由”后，请填写补充说明。", "error");
      return;
    }
    records[recordKey(companyId, cardId)] = {
      companyId, cardId,
      decision: draft.decision,
      reason: draft.reason,
      note: draft.note.trim(),
      updatedAt: new Date().toLocaleString("zh-CN", { hour12: false })
    };
    if (safeWriteRecords(records)) {
      showToast("保存成功。您的判断只保存在当前浏览器，不会上传到网络。", "success");
      updateEvidenceList();
    }
  }

  function bindWorkbench() {
    main.querySelectorAll("[data-company]").forEach(btn => btn.addEventListener("click", () => openCompany(btn.dataset.company)));
    main.querySelectorAll("[data-theme]").forEach(btn => btn.addEventListener("click", () => {
      state.theme = btn.dataset.theme;
      state.keyword = "";
      renderWorkbench();
    }));
    const facts = main.querySelector('[data-action="show-company-facts"]');
    facts?.addEventListener("click", () => document.getElementById("companyFacts")?.classList.toggle("hidden"));
    main.querySelector('[data-action="toggle-keyword"]')?.addEventListener("click", () => {
      state.keywordOpen = !state.keywordOpen;
      renderWorkbench();
      if (state.keywordOpen) document.getElementById("keywordInput")?.focus();
    });
    main.querySelector('[data-action="apply-keyword"]')?.addEventListener("click", () => {
      state.keyword = document.getElementById("keywordInput")?.value || "";
      updateEvidenceList();
    });
    main.querySelector("#keywordInput")?.addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        state.keyword = event.target.value;
        updateEvidenceList();
      }
    });
    main.querySelector('[data-action="clear-keyword"]')?.addEventListener("click", () => {
      state.keyword = ""; state.keywordOpen = false; renderWorkbench();
    });
    main.querySelector('[data-action="export-current"]')?.addEventListener("click", exportCurrent);
    main.querySelector('[data-action="clear-current"]')?.addEventListener("click", clearCurrent);
    main.querySelector('[data-action="clear-all"]')?.addEventListener("click", clearAll);
    main.querySelector('[data-action="reset-demo"]')?.addEventListener("click", resetDemo);
    main.querySelectorAll('[data-action="open-help"]').forEach(btn => btn.addEventListener("click", () => {
      state.guideTopic = btn.dataset.topic === "compare" ? "compare" : btn.dataset.topic === "workbench" ? "check" : btn.dataset.topic;
      navigate("guide");
    }));
  }

  function summaryText(company) {
    const lines = [
      `${DATA.meta.title}｜核查摘要`,
      `公司：${company.name}（${company.code}）`,
      `导出时间：${new Date().toLocaleString("zh-CN", { hour12: false })}`,
      company.fictitious ? "重要：全部为虚构教学数据。" : "数据来源：公司公开披露文件；详细出处见各证据卡。",
      ""
    ];
    company.cards.forEach(card => {
      const rec = getRecord(company.id, card.id);
      lines.push(`【${card.id}】${card.title}`);
      lines.push(`证据状态：${card.statusLabel}`);
      lines.push(`人工判断：${rec ? rec.decision : "尚未保存"}`);
      lines.push(`理由：${rec ? rec.reason : "—"}`);
      if (rec?.note) lines.push(`补充：${rec.note}`);
      lines.push(`提示：本摘要只记录证据与人工判断，不构成审计、法律或投资结论。`, "");
    });
    return "\ufeff" + lines.join("\r\n");
  }

  function exportCurrent() {
    try {
      const company = currentCompany();
      const blob = new Blob([summaryText(company)], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${company.name}_证据核查摘要.txt`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("导出成功：核查摘要已交给浏览器下载。", "success");
    } catch (error) {
      showToast("导出失败：浏览器未允许下载，请检查下载权限。", "error");
    }
  }

  async function clearCurrent() {
    const company = currentCompany();
    const ok = await askConfirm("清除当前公司的复核记录", `将删除您在“${company.name}”中保存的全部人工判断。原始证据卡不会删除。此操作不能撤销。`, "确认清除");
    if (!ok) return;
    Object.keys(records).forEach(key => { if (key.startsWith(`${company.id}:`)) delete records[key]; });
    if (safeWriteRecords(records)) {
      state.decisionDraft = {};
      showToast("已清除当前公司的复核记录。", "success");
      updateEvidenceList();
    }
  }

  async function clearAll() {
    const ok = await askConfirm("清除全部复核记录", "将删除所有真实案例和演练案例中保存的人工判断。原始证据卡和公开资料不会删除。此操作不能撤销。", "确认全部清除");
    if (!ok) return;
    records = {};
    if (safeWriteRecords(records)) {
      state.decisionDraft = {};
      showToast("已清除全部人工复核记录。", "success");
      render();
    }
  }

  async function resetDemo() {
    const ok = await askConfirm("重置虚构教学数据", "将删除虚构教学演练中保存的判断和修改，并恢复系统原来的虚构示例。不会影响任何真实公司记录。", "确认重置");
    if (!ok) return;
    Object.keys(records).forEach(key => { if (key.startsWith("demo:")) delete records[key]; });
    Object.keys(state.decisionDraft).forEach(key => { if (key.startsWith("demo:")) delete state.decisionDraft[key]; });
    if (safeWriteRecords(records)) {
      showToast("虚构教学演练已重置。", "success");
      render();
    }
  }

  function renderCompare() {
    const rows = [
      ["最先做的事", "打开年报，用关键词寻找，逐段阅读并判断是否相关", "批量解析正式文件，提取候选说法并定位相关页"],
      ["数字处理", "人工复制、统一单位、输入表格并计算公式", "从原文摘录数值，确定性程序计算增长率、差额与比例"],
      ["证据对应", "原文、数字和笔记分散在不同文件或工作表", "一张证据卡集中呈现原文、数字、计算、可能解释与建议"],
      ["回到出处", "记住文件名和页码，再手工打开定位", "每项事实附页码按钮，点击直接打开公开原件对应页"],
      ["人工工作重心", "查找到记录的全过程都要人工操作", "重点审核摘录是否正确、证据是否充分并作最终判断"],
      ["主要风险", "耗时、遗漏、复制或公式错误", "可能漏提、误关联或忽略口径；必须依靠回链原文和人工复核"],
      ["最终结论", "由使用者作出", "仍由使用者作出；系统不给公司贴造假标签"]
    ];
    main.innerHTML = `
      <section class="page">
        ${helpStrip("本页用同一套材料说明两种工作方式的差别。柱形表示覆盖或工作量，不表示公司风险。", "compare")}
        <div class="compare-intro">
          <div><span class="eyebrow" style="color:#9ddbd2">传统人工查读与智能辅助证据整理</span><h1>变化不在替人作结论，而在证据怎样被找到、连接和核对</h1><p>传统方法并非无效，它擅长专业判断；困难在于大量重复查找、跨文件对应和记录出处。系统把这一部分变成可点击、可追溯的证据卡。</p></div>
          <div class="big-number"><strong>${DATA.meta.corpusPages}页</strong><span>已载入原始披露文件总页数；预计算模型结果后，本地网页只做检索、展示、计算核对与保存。</span></div>
        </div>
        <div class="metric-grid">
          <div class="metric"><strong>${DATA.meta.blindCards}张</strong><span>先保存的人工智能盲测证据卡</span></div>
          <div class="metric"><strong>3家</strong><span>真实案例：长鑫科技、新华传媒、广信股份</span></div>
          <div class="metric"><strong>100%</strong><span>真实证据卡均附可点击的原文页入口（网络可用时）</span></div>
          <div class="metric"><strong>0分</strong><span>系统不给公司打“造假风险分”</span></div>
        </div>
        <div class="section-head"><div><span class="eyebrow">工作过程对照</span><h2>同样一项说法，两种方式分别怎么做</h2></div></div>
        <div class="compare-table-wrap">
          <table class="compare-table">
            <thead><tr><th style="width:18%">比较维度</th><th>传统人工查读</th><th>本系统的人工智能辅助证据整理</th></tr></thead>
            <tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>
        <div class="section-head"><div><span class="eyebrow">规模与计时</span><h2>机器实测与人工工作量的差别</h2></div><p>计时只记录本次制作会话中文件批量解析的工具耗时，不包含模型思考等待、研究者阅读和人工复核，不能外推为所有人的平均节省时间。</p></div>
        <div class="bar-panel">
          <div class="bar-row"><strong>长鑫：招股书＋季报</strong><div class="bar-track"><div class="bar-fill" style="width:100%"></div></div><span class="bar-val">423页</span></div>
          <div class="bar-row"><strong>新华传媒：年报＋问询回复</strong><div class="bar-track"><div class="bar-fill" style="width:59.8%"></div></div><span class="bar-val">253页</span></div>
          <div class="bar-row"><strong>广信股份：年报＋问询回复</strong><div class="bar-track"><div class="bar-fill" style="width:65.0%"></div></div><span class="bar-val">275页</span></div>
          <p class="source-note">传统人工若要逐页通读近千页正式披露，工作量很大；本系统预置的是经过原文回链核验的证据卡，而不是声称每一页都已被模型完全理解。</p>
        </div>
        <div class="compare-table-wrap">
          <table class="compare-table">
            <thead><tr><th>材料批次</th><th>规模</th><th>机器批量解析实测</th><th>计时口径</th></tr></thead>
            <tbody>${DATA.benchmark.machineTiming.map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
          </table>
        </div>
        <div class="section-head"><div><span class="eyebrow">监管问询回溯对照</span><h2>独立证据卡覆盖了多少真实监管问题</h2></div><p>覆盖以监管回复中的“大问题”主题为单位。只能说明本次小样本盲测，不能代表系统发现全部疑点的能力。</p></div>
        <div class="bar-panel">
          ${DATA.benchmark.rows.map(row => row.company === "长鑫科技" ? `<div class="bar-row"><strong>长鑫科技</strong><div class="bar-track"><div class="bar-fill" style="width:0%"></div></div><span class="bar-val">无基准</span></div>` : `<div class="bar-row"><strong>${esc(row.company)} 直接覆盖</strong><div class="bar-track"><div class="bar-fill" style="width:${row.company === "广信股份" ? 25 : 0}%"></div></div><span class="bar-val">${esc(row.direct)}</span></div><div class="bar-row"><strong>${esc(row.company)} 部分关联</strong><div class="bar-track"><div class="bar-fill gold" style="width:${row.company === "广信股份" ? 25 : 0}%"></div></div><span class="bar-val">${esc(row.partial)}</span></div>`).join("")}
        </div>
        <div class="compare-table-wrap">
          <table class="compare-table">
            <thead><tr><th>公司</th><th>独立证据卡</th><th>直接覆盖</th><th>部分关联</th><th>解释</th></tr></thead>
            <tbody>${DATA.benchmark.rows.map(row => `<tr><td>${esc(row.company)}</td><td>${row.blindCards}张</td><td>${esc(row.direct)}</td><td>${esc(row.partial)}</td><td>${esc(row.note)}</td></tr>`).join("")}</tbody>
          </table>
        </div>
        <p class="honesty-note" style="margin-top:1rem"><strong>怎样理解“没有命中”：</strong>新华传媒的独立证据卡关注利润结构、季度现金流和报刊广告，没有覆盖监管后来问到的投资性房地产、应收款和投资理财。这提醒我们：系统适合帮助人看见证据、减少整理成本，不能把“未发现问题”当成“公司没有问题”。</p>
      </section>`;
  }

  function renderGuide() {
    const topics = [
      ["start", "开始使用"], ["check", "核查与保存"], ["colors", "颜色与标记"], ["errors", "常见错误"], ["compare", "传统与智能对照"], ["reset", "重置与导出"]
    ];
    const topic = state.guideTopic;
    let content = "";
    if (topic === "start") {
      content = `<h1>使用说明：第一次进入</h1><p class="lead">本系统优先点击操作。除按关键词筛选、选择“其他理由”后的补充说明之外，不需要打字。</p>${DATA.help.steps.map((s,i)=>`<div class="guide-step"><span>${i+1}</span><div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div></div>`).join("")}<h2>重新打开教学提示</h2><p>首次进入时显示三步教学。点击“跳过”或“知道了”后不再自动弹出；以后可点击页面右上角“使用说明”，或刷新后从本页重新阅读。</p>`;
    } else if (topic === "check") {
      content = `<h1>按任务查看：核查一家公司</h1><div class="guide-step"><span>1</span><div><h3>在首页点击公司卡片，或在工作台顶部的按钮中切换公司</h3><p>公司名、股票代码、行业和材料范围会随选择改变。教学演练使用紫色虚线标识。</p></div></div><div class="guide-step"><span>2</span><div><h3>点击主题按钮</h3><p>“全部”显示全部卡；点击某一主题只显示相关证据。想按原文词语查找时，才点击“按原文关键词筛选”。</p></div></div><div class="guide-step"><span>3</span><div><h3>点击左侧证据卡</h3><p>右侧按“说法原文—相关数字—可复算关系—证据解读—人工智能建议—人工判断—原始文件”展示。</p></div></div><div class="guide-step"><span>4</span><div><h3>点击页码，打开正式报告</h3><p>链接会尝试打开公开原件并定位到PDF对应页。核对时同时看卡片摘录和原文上下文；链接失败时到巨潮资讯按公司代码和报告标题搜索。</p></div></div><div class="guide-step"><span>5</span><div><h3>点击判断与理由，再点击“保存我的判断”</h3><p>保存成功或失败都会提示。记录只存在当前浏览器，不会上传到任何服务器。</p></div></div>`;
    } else if (topic === "colors") {
      content = `<h1>颜色、徽标与虚构数据标记</h1><p class="lead">颜色表示证据怎样对应，不表示公司好坏。系统没有“红色舞弊风险”评分。</p><div class="color-key">${DATA.help.colors.map((c,i)=>{const cls=["teal","gold","grey","purple","red"][i]; return `<div class="color-item"><span class="swatch ${cls}"></span><div><strong>${esc(c.name)}：${esc(c.meaning.split("。")[0])}</strong><p>${esc(c.meaning)}</p></div></div>`;}).join("")}</div><h2>虚构数据怎样识别</h2><p>虚构演练公司卡片使用紫色虚线、名称带“演示”、顶部持续显示“全部为虚构”横幅，所有证据卡还带“虚构教学数据”徽标。虚构演练没有任何真实外部链接，不能计入论文实证结果。</p>`;
    } else if (topic === "errors") {
      content = `<h1>常见错误与正确做法</h1><p class="lead">这些错误比点错按钮更需要避免，因为它们会改变对证据的理解。</p><ol class="warning-list">${DATA.help.errors.map(e=>`<li>${esc(e)}</li>`).join("")}</ol><h2>怎么看计时</h2><p>机器批量解析很快，但人工智能生成证据卡、人工阅读和复核也需要时间。对照页把机器解析用时与完整工作流程分开说明，不把“页面打开快”写成“全部工作只需几秒”。</p>`;
    } else if (topic === "compare") {
      content = `<h1>按任务查看：传统方法与智能辅助对照</h1><p class="lead">论文核心是比较工作方式，而不是宣称系统自动判断一家公司有问题。</p><ol class="warning-list"><li><strong>传统人工：</strong>打开报告，检索与阅读，复制数字，手工计算，再记录页码与判断。</li><li><strong>智能整理：</strong>先把文件转成可检索文本，由大模型辅助提取候选说法和证据，再由确定性程序计算，最后形成可点击证据卡。</li><li><strong>人工复核：</strong>核对页码、单位、期间、口径和原文上下文，决定证据是否充分。</li></ol><p>点击顶部“对照结果”可查看三种真实公司材料规模、机器解析实测、过程差别和监管问题覆盖率。覆盖率不高正是需要保留的局限性。</p>`;
    } else {
      content = `<h1>保存、导出、重置与失败处理</h1><h2>保存人工判断</h2><p>点击判断和理由后保存。成功时页面右下角出现“保存成功”提示，证据列表也显示已保存标签；失败时会用红色提示说明可能原因。</p><h2>浏览器本地存储</h2><p>判断记录保存在当前浏览器。换浏览器、清除浏览数据或使用无痕模式可能看不到原记录。重要判断请先用“导出当前公司核查摘要”保存文本。</p><h2>会清除内容的操作</h2><ol class="warning-list"><li>“清除当前公司复核记录”：删除当前公司已保存判断，保留原始证据卡。</li><li>“清除全部复核记录”：删除所有公司的人工判断。</li><li>“重置虚构教学数据”：只重置虚构演练的保存状态，不影响真实公司记录。</li></ol><p>三个操作都会先弹出确认窗口；点击取消不会改变内容。</p><h2>常见失败</h2><p><strong>原文打不开：</strong>检查网络，或到巨潮资讯搜索同一公告；卡片中的摘录仍可核对。<br><strong>保存失败：</strong>检查浏览器是否禁用本地存储或磁盘空间是否已满。<br><strong>导出失败：</strong>浏览器可能拦截了下载，请允许下载后重试。</p>`;
    }
    main.innerHTML = `
      <section class="page">
        ${helpStrip("说明书按任务组织。点击左侧目录切换主题；每页顶部右上角也能随时打开本说明。", "guide")}
        <div class="guide-layout">
          <nav class="guide-nav" aria-label="说明主题">${topics.map(([id,name])=>`<button type="button" class="${id===topic?"active":""}" data-guide="${id}">${name}</button>`).join("")}</nav>
          <article class="guide-content">${content}</article>
        </div>
      </section>`;
    main.querySelectorAll("[data-guide]").forEach(btn => btn.addEventListener("click", () => { state.guideTopic = btn.dataset.guide; renderGuide(); }));
  }

  function render() {
    document.querySelectorAll(".nav-item").forEach(btn => btn.classList.toggle("active", btn.dataset.page === state.page));
    if (state.page === "home") renderHome();
    else if (state.page === "workbench") renderWorkbench();
    else if (state.page === "compare") renderCompare();
    else if (state.page === "guide") renderGuide();
    bindCommon();
  }

  function bindCommon() {
    main.querySelectorAll("[data-action]").forEach(btn => {
      if (btn.dataset.action === "start-workbench") btn.addEventListener("click", () => navigate("workbench"));
      if (btn.dataset.action === "go-compare") btn.addEventListener("click", () => navigate("compare"));
    });
    main.querySelectorAll("[data-company]").forEach(btn => {
      if (state.page === "home") btn.addEventListener("click", () => openCompany(btn.dataset.company));
    });
  }

  document.querySelectorAll(".nav-item").forEach(btn => btn.addEventListener("click", () => navigate(btn.dataset.page)));
  document.getElementById("brandHome").addEventListener("click", () => navigate("home"));
  document.getElementById("openHelp").addEventListener("click", () => { state.guideTopic = "start"; navigate("guide"); });
  document.getElementById("closeTutorial").addEventListener("click", () => hideTutorial(true));
  document.getElementById("skipTutorial").addEventListener("click", () => { hideTutorial(true); showToast("已跳过教学。以后可点击右上角“使用说明”重新打开。", "success"); });
  document.getElementById("startTutorial").addEventListener("click", () => { hideTutorial(true); state.guideTopic = "start"; navigate("guide"); });
  document.getElementById("confirmCancel").addEventListener("click", () => closeConfirm(false));
  document.getElementById("confirmOk").addEventListener("click", () => closeConfirm(true));
  confirmBackdrop.addEventListener("click", event => { if (event.target === confirmBackdrop) closeConfirm(false); });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !confirmBackdrop.classList.contains("hidden")) closeConfirm(false);
    else if (event.key === "Escape" && !tutorialBackdrop.classList.contains("hidden")) hideTutorial(true);
  });

  const query = new URLSearchParams(window.location.search);
  const linkedCompany = query.get("company");
  if (linkedCompany && DATA.companies.some(c => c.id === linkedCompany)) {
    state.companyId = linkedCompany;
    state.cardId = query.get("card") || companyById(linkedCompany).cards[0]?.id || null;
  }
  const linkedPage = query.get("page");
  if (["home", "workbench", "compare", "guide"].includes(linkedPage)) state.page = linkedPage;
  if (query.get("guide")) state.guideTopic = query.get("guide");
  render();
  let tutorialSeen = false;
  try { tutorialSeen = localStorage.getItem(TUTORIAL_KEY) === "seen"; } catch (error) { tutorialSeen = false; }
  if (query.get("skipintro") === "1") tutorialSeen = true;
  if (!tutorialSeen) window.setTimeout(showTutorial, 350);
})();
