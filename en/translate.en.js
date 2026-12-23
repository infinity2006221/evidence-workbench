(function () {
  "use strict";
  const dict = window.I18N_EN || {};
  const dynamic = {
    "读取保存记录失败。本次可以使用系统，但刷新后记录可能无法保留。": "Could not read saved records. The system remains usable, but new records may not persist after refresh.",
    "保存失败：浏览器不允许本地存储，或存储空间已满。请先导出或检查浏览器设置。": "Save failed: the browser blocked local storage or storage is full. Export first or check browser settings.",
    "这是教学演练的虚构材料，没有真实原文可跳转。": "This is fictional teaching material and has no official report to open.",
    "保存失败：请先点击一个复核判断。": "Save failed: select a judgment first.",
    "保存失败：请从下拉框选择一个理由。": "Save failed: select a reason from the list.",
    "保存失败：选择“其他理由”后，请填写补充说明。": "Save failed: provide a note when “Other reason” is selected.",
    "保存成功。您的判断只保存在当前浏览器，不会上传到网络。": "Saved. Your judgment is stored only in this browser and is not uploaded.",
    "导出成功：核查摘要已交给浏览器下载。": "Export complete: your browser has received the review summary.",
    "导出失败：浏览器未允许下载，请检查下载权限。": "Export failed: the browser blocked the download. Check download permission.",
    "清除当前公司的复核记录": "Clear current-company review records",
    "确认清除": "Clear records",
    "已清除当前公司的复核记录。": "Current-company review records cleared.",
    "清除全部复核记录": "Clear all review records",
    "将删除所有真实案例和演练案例中保存的人工判断。原始证据卡和公开资料不会删除。此操作不能撤销。": "This deletes every human judgment saved for real and teaching cases. Evidence cards and public documents are not deleted. This cannot be undone.",
    "确认全部清除": "Clear all",
    "已清除全部人工复核记录。": "All human review records cleared.",
    "重置虚构教学数据": "Reset fictional teaching data",
    "将删除虚构教学演练中保存的判断和修改，并恢复系统原来的虚构示例。不会影响任何真实公司记录。": "This deletes saved judgments and changes for the fictional exercise and restores the original example. Real-company records are not affected.",
    "确认重置": "Reset exercise",
    "虚构教学演练已重置。": "Fictional teaching exercise reset.",
    "已跳过教学。以后可点击右上角“使用说明”重新打开。": "Tutorial skipped. Open “User guide” at the upper right to view it again.",
    "重要：全部为虚构教学数据。": "Important: all figures are fictional teaching data.",
    "数据来源：公司公开披露文件；详细出处见各证据卡。": "Sources: official public company filings; detailed references appear in each evidence card.",
    "提示：本摘要只记录证据与人工判断，不构成审计、法律或投资结论。": "Note: this summary records evidence and human judgment only. It is not an audit, legal or investment conclusion.",
    "—": "—",
    "尚未保存": "Not saved",
    "全部为虚构": "All fictional"
  };

  const squash = value => String(value ?? "").replace(/\s+/g, " ").trim();

  function tr(value) {
    const normalized = squash(value);
    if (!normalized) return normalized;
    if (Object.prototype.hasOwnProperty.call(dict, normalized)) return dict[normalized];
    if (Object.prototype.hasOwnProperty.call(dynamic, normalized)) return dynamic[normalized];
    let match;
    if ((match = normalized.match(/^显示 (\d+) \/ (\d+) 张$/))) return `Showing ${match[1]} of ${match[2]} cards`;
    if ((match = normalized.match(/^已保存：(.+)$/))) return `Saved: ${tr(match[1])}`;
    if ((match = normalized.match(/^上次保存：(.*?) · (.*?) · (.*)$/))) return `Last saved: ${match[1]} · ${tr(match[2])} · ${tr(match[3])}`;
    if ((match = normalized.match(/^将删除您在“(.+)”中保存的全部人工判断。原始证据卡不会删除。此操作不能撤销。$/))) return `This deletes all human judgments saved for ${tr(match[1])}. The original evidence cards are not deleted. This cannot be undone.`;
    if ((match = normalized.match(/^【(.+?)】(.+)$/))) return `[${match[1]}] ${tr(match[2])}`;
    if ((match = normalized.match(/^证据状态：(.+)$/))) return `Evidence status: ${tr(match[1])}`;
    if ((match = normalized.match(/^人工判断：(.+)$/))) return `Human judgment: ${tr(match[1])}`;
    if ((match = normalized.match(/^理由：(.+)$/))) return `Reason: ${tr(match[1])}`;
    if ((match = normalized.match(/^补充：(.+)$/))) return `Note: ${match[1]}`;
    return normalized;
  }

  function translateTextNode(node) {
    if (node.parentElement && node.parentElement.closest("[data-no-translate]")) return;
    const raw = node.nodeValue;
    if (!/[\u3400-\u9fff]/.test(raw)) return;
    const leading = /^\s/.test(raw) ? " " : "";
    const trailing = /\s$/.test(raw) ? " " : "";
    const translated = tr(raw);
    if (translated !== squash(raw) && !/[\u3400-\u9fff]/.test(translated)) node.nodeValue = leading + translated + trailing;
  }

  function translateTree(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) { translateTextNode(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
    if (root.nodeType === Node.ELEMENT_NODE && /^(SCRIPT|STYLE|NOSCRIPT)$/.test(root.tagName)) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateTextNode(node);
    if (root.nodeType === Node.ELEMENT_NODE) {
      root.querySelectorAll("[placeholder],[title],[aria-label]").forEach(el => {
        ["placeholder", "title", "aria-label"].forEach(attr => {
          if (el.hasAttribute(attr)) {
            const val = el.getAttribute(attr);
            if (/[\u3400-\u9fff]/.test(val)) el.setAttribute(attr, tr(val));
          }
        });
      });
    }
  }

  document.documentElement.lang = "en";
  document.title = "Evidence Workbench | Public Disclosure Evidence Organizer";
  const desc = document.querySelector('meta[name="description"]');
  if (desc) desc.content = "Narrative–Number Evidence Workbench: management statements, accounting figures, calculations and official public filings.";
  const skip = document.querySelector(".skip-link");
  if (skip) skip.textContent = "Skip to main content";

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      if (mutation.type === "characterData") translateTextNode(mutation.target);
      else mutation.addedNodes.forEach(translateTree);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  translateTree(document.body);

  // Translate exported text and make the downloaded filename English.
  const NativeBlob = window.Blob;
  function translateExport(text) {
    const lines = String(text).replace(/^\ufeff/, "").split(/\r?\n/);
    const out = lines.map(line => {
      if (!line.trim()) return line;
      let m;
      if ((m = line.match(/^(.+?)｜核查摘要$/))) return `${tr(m[1])} | Review summary`;
      if ((m = line.match(/^公司：(.+?)（(.+?)）$/))) return `Company: ${tr(m[1])} (${m[2]})`;
      if ((m = line.match(/^导出时间：(.+)$/))) return `Exported: ${m[1]}`;
      if (line === "人工判断：尚未保存") return "Human judgment: Not saved";
      return tr(line);
    });
    return "\ufeff" + out.join("\r\n");
  }
  function TranslatedBlob(parts, options) {
    const opts = options || {};
    if (String(opts.type || "").includes("text/plain")) {
      parts = parts.map(part => typeof part === "string" ? translateExport(part) : part);
    }
    return new NativeBlob(parts, options);
  }
  TranslatedBlob.prototype = NativeBlob.prototype;
  window.Blob = TranslatedBlob;

  const nativeClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && this.download.includes("证据核查摘要")) {
      const company = this.download.split("_")[0];
      this.download = `${tr(company).replace(/[^A-Za-z0-9]+/g, "_")}_Evidence_Review_Summary.txt`;
    }
    return nativeClick.apply(this, arguments);
  };
})();
