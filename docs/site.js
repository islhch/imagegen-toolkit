// 标签页与菜单均通过原生元素工作；交互只更新本地 UI，不请求生成服务。
(function () {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"][data-tab]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('[role="tabpanel"][data-panel]'));

  function selectTab(tab, moveFocus) {
    tabs.forEach(function (item) {
      var selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
    });
    panels.forEach(function (panel) {
      var selected = panel.getAttribute('data-panel') === tab.getAttribute('data-tab');
      panel.hidden = !selected;
      panel.classList.toggle('active', selected);
    });
    if (moveFocus) tab.focus();
  }

  tabs.forEach(function (tab, index) {
    tab.addEventListener('click', function () {
      selectTab(tab, false);
      window.history.replaceState(null, '', '#' + tab.id);
    });
    tab.addEventListener('keydown', function (event) {
      var next = index;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = tabs.length - 1;
      else return;
      event.preventDefault();
      selectTab(tabs[next], true);
      window.history.replaceState(null, '', '#' + tabs[next].id);
    });
  });

  // 首页的客户端快捷入口用 hash 标记目标标签，打开文档时同步激活对应面板。
  function selectTabFromHash() {
    var id = window.location.hash.slice(1);
    var linkedTab = tabs.find(function (tab) { return tab.id === id; });
    if (linkedTab) selectTab(linkedTab, false);
  }
  selectTabFromHash();
  window.addEventListener('hashchange', selectTabFromHash);

  var menuButton = document.querySelector('.menu-toggle');
  var mobileNav = document.getElementById('mobile-nav');
  if (menuButton && mobileNav) {
    function closeMenu() {
      mobileNav.hidden = true;
      menuButton.setAttribute('aria-expanded', 'false');
      menuButton.setAttribute('aria-label', '打开导航');
    }
    menuButton.addEventListener('click', function () {
      if (menuButton.getAttribute('aria-expanded') === 'true') closeMenu();
      else {
        menuButton.setAttribute('aria-expanded', 'true');
        menuButton.setAttribute('aria-label', '关闭导航');
        mobileNav.hidden = false;
      }
    });
    mobileNav.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !mobileNav.hidden) {
        closeMenu();
        menuButton.focus();
      }
    });
    // 返回桌面宽度后清理移动菜单，防止第二组导航残留在页面中。
    window.addEventListener('resize', function () {
      if (window.innerWidth > 760) closeMenu();
    });
  }

  // 首页画布只切换 CSS 示意与文案，不触发网络请求或消耗 API 额度。
  var studio = document.querySelector('.studio');
  var demoButtons = Array.prototype.slice.call(document.querySelectorAll('[data-demo]'));
  var prompt = document.getElementById('demo-prompt');
  var artwork = document.querySelector('.artwork');
  var artworkLabels = {
    generate: '深蓝山峦、橙色落日与海面倒影的插画',
    edit: '同一构图的水彩风格插画，粉紫色调',
    compose: '山海插画右侧加入蓝色小球与粉色圆环的合成示意'
  };
  var demoPrompts = {
    generate: '画一张蓝色山海海报，落日、几何构图，留出标题空间。',
    edit: '把 cover.png 改成水彩风，主体不变，光线柔和一些。',
    compose: '把蓝色小球和粉色几何图形放入山海插画，保留原来的背景。'
  };
  demoButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      var mode = button.getAttribute('data-demo');
      demoButtons.forEach(function (item) { item.setAttribute('aria-pressed', String(item === button)); });
      if (studio) studio.setAttribute('data-mode', mode);
      if (prompt) prompt.textContent = demoPrompts[mode];
      if (artwork) artwork.setAttribute('aria-label', artworkLabels[mode]);
    });
  });

  async function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (_) {
        // 浏览器拒绝 Clipboard API 时，继续尝试本地选择复制回退。
      }
    }
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    var copied = document.execCommand('copy');
    textarea.remove();
    if (!copied) throw new Error('copy unavailable');
  }

  Array.prototype.slice.call(document.querySelectorAll('.copy')).forEach(function (button) {
    var original = button.textContent;
    var resetTimer;
    var copying = false;
    button.setAttribute('aria-live', 'polite');
    button.addEventListener('click', async function () {
      var code = button.parentElement && button.parentElement.querySelector('code');
      if (!code || copying) return;
      copying = true;
      window.clearTimeout(resetTimer);
      button.classList.remove('done', 'error');
      try {
        await copyText(code.textContent);
        button.textContent = '已复制';
        button.classList.add('done');
      } catch (_) {
        button.textContent = '无法复制';
        button.classList.add('error');
      }
      copying = false;
      resetTimer = window.setTimeout(function () {
        button.textContent = original;
        button.classList.remove('done', 'error');
      }, 1600);
    });
  });
  // 语法高亮：Prism 以手动模式加载，语言由代码块的 data-language 决定。
  var languageMap = { shell: 'bash', 'claude code': 'bash', json: 'json', url: 'plaintext', text: 'plaintext' };
  Array.prototype.slice.call(document.querySelectorAll('.code')).forEach(function (block) {
    var code = block.querySelector('code');
    if (!code) return;
    var declared = (block.getAttribute('data-language') || '').toLowerCase();
    var language = languageMap[declared] || 'plaintext';
    code.classList.add('language-' + language);
    if (window.Prism && typeof window.Prism.highlightElement === 'function') {
      window.Prism.highlightElement(code);
    }
  });
})();
