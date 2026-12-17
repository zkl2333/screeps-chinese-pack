
// ==UserScript==
// @name         screeps-chinese-pack
// @namespace    https://github.com/zkl2333/screeps-chinese-pack
// @version      1.9.4
// @description  用于汉化 screeps.com 网站的油猴脚本
// @author       zkl2333
// @homepageURL  https://github.com/zkl2333/screeps-chinese-pack
// @supportURL   https://github.com/zkl2333/screeps-chinese-pack/issues
// @downloadURL  https://raw.githubusercontent.com/zkl2333/screeps-chinese-pack/dist/dist/main.js
// @updateURL    https://raw.githubusercontent.com/zkl2333/screeps-chinese-pack/dist/dist/main.js
// @match        https://screeps.com/*
// @compatible   chrome
// @compatible   edge
// @compatible   firefox
// @grant        none
// @license      MIT
// ==/UserScript==

(function () {
    'use strict';

    /**
     * 要被翻译的语种
     *
     * 当 TranslationContent 中包含 selector 属性时，该设置将失效（因为翻译源由 selector 选择器指定了）
     */
    const TRANSLATE_FROM = 'en-US';
    /**
     * 要翻译到的语种
     */
    const TRANSLATE_TO = 'zh-CN';
    /**
     * 中文文档的域名
     */
    const DOCUMENT_CN = 'https://screeps-cn.gitee.io';

    /**
     * 判断一个节点是否为 HTMLElement
     *
     * @param el 要判断的节点
     */
    const isHTMLElement = function (el) {
        return el.nodeType === Node.ELEMENT_NODE;
    };
    /**
     * 判断一个节点是否为 Text
     *
     * @param el 要判断的节点
     */
    const isText = function (el) {
        return el.nodeType === Node.TEXT_NODE;
    };
    /**
     * 去除 hash 中的 query 字符串
     * @param hash 可能包含 query 的 hash
     */
    const getNoQueryHash = function (hash) {
        return hash.split('?')[0];
    };
    /**
     * 判断一个节点是否被禁止翻译
     *
     * 会顺着 dom 树一直往上找，遇到设置有 stopTranslateSearch 属性的祖先节点的话就禁止翻译
     *
     * @param el 要进行判断的节点
     * @returns 是否为被禁止翻译的节点
     */
    const isExceptElement = function (el) {
        if (el.stopTranslateSearch)
            return true;
        if (el.parentNode)
            return isExceptElement(el.parentNode);
        return false;
    };
    /**
     * 将一个 html 元素及其子元素设置为禁止翻译
     *
     * @param selector 禁止翻译的 css 选择器
     */
    const dontTranslate = function (selector) {
        return {
            'selector': selector,
            'reuse': true,
            'ingnoreRepeatedCheck': true,
            'zh-CN': (el) => el.stopTranslateSearch = true
        };
    };
    /**
     * 去掉字符串两端的空白字符
     *
     * @param str 要修剪的字符串
     */
    const trim = function (str) {
        return str.replace(/(^\s*)|(\s*$)/g, '');
    };
    /**
     * 多行翻译
     *
     * 当一个 css 选择器会选中多个元素时，就可以使用该函数快速生成一个翻译源
     * 会根据传入的数据源的键值对进行翻译
     *
     * @param contents 多行翻译源
     */
    const translateMultiple = function (contents) {
        return (el) => {
            const newContent = contents[trim(el.innerHTML)];
            if (newContent !== undefined)
                el.innerHTML = newContent;
        };
    };

    /**
     * 实际的存储对象
     *
     * 脚本执行时访问的翻译源都保存在这里
     */
    const currentPageContent = {
        hash: undefined,
        content: [],
        queryContent: []
    };
    /**
     * 当前使用的所有翻译数据来源
     * 可以通过 updateSource 指定和更新
     */
    let allPageContent = [];
    /**
     * HTML 元素内容缓存
     *
     * 会缓存上次翻译后的内容，如果下次获取元素发现没有变化就不会执行翻译
     */
    const contentCache = new Map();
    /**
     * 获取当前的翻译源文本
     *
     * @return 当前使用的翻译源 [ 普通翻译对象，包含选择器的翻译对象 ]
     */
    const getContent = function () {
        return currentPageContent;
    };
    /**
     * 更新翻译内容
     *
     * @param newContent 新的翻译内容
     */
    const updateContent = function (newContent) {
        // 遍历所有键尝试更新
        Object.keys(newContent).forEach(key => {
            // 如果没有值或者当前数据源不包含该键就不更新
            if (!newContent[key] || !(key in currentPageContent))
                return;
            currentPageContent[key] = newContent[key];
        });
    };
    /**
     * 尝试更新翻译源文本
     *
     * 会去检查 hash 是否匹配，当 hash 变更（切换到了新页面）时会重新从 allPageContent 里选择翻译源
     *
     * @param hash 要进行翻译源匹配的 hash 值
     * @param allSource 当前使用的所有翻译源
     * @returns 更新后的翻译源
     */
    const updateSource = function (hash, allSource) {
        if (allSource)
            allPageContent = allSource;
        const currentHash = getNoQueryHash(hash);
        // 没有变更就不进行搜索
        if (currentHash === currentPageContent.hash)
            return currentPageContent;
        const newContent = [];
        const newQueryContent = [];
        // 找到所有匹配的翻译源
        for (const page of allPageContent) {
            const matched = page.hashs.find(pageHash => {
                // 如果 hash 为空的话就精确匹配，不然太多了
                if (currentHash === '')
                    return currentHash === pageHash;
                // 有 hash 的话就进行首匹配
                if (pageHash !== '')
                    return currentHash.startsWith(pageHash);
                return false;
            });
            if (matched === undefined)
                continue;
            // 根据是否由 selector 分开存储
            page.content.forEach(content => {
                if (content.selector)
                    newQueryContent.push(content);
                else
                    newContent.push(content);
            });
        }
        // 更新当前存储
        currentPageContent.hash = currentHash;
        currentPageContent.content = newContent;
        currentPageContent.queryContent = newQueryContent;
        // 页面切换了，清空缓存
        contentCache.clear();
        return currentPageContent;
    };

    const textWrites = new WeakMap();
    const updateTextContent = function (text, content) {
        if (text.data === content)
            return;
        textWrites.set(text, content);
        text.data = content;
    };
    const isOwnTextMutation = function (mutation) {
        if (mutation.type !== 'characterData' || !(mutation.target instanceof Text))
            return false;
        const expectedContent = textWrites.get(mutation.target);
        if (expectedContent === undefined)
            return false;
        if (expectedContent !== mutation.target.data) {
            textWrites.delete(mutation.target);
            return false;
        }
        return true;
    };

    const protectObservers = new WeakMap();
    const reportTranslationError = function (target, error) {
        console.warn(`[screeps-chinese-pack] 翻译 ${target} 失败`, error);
    };
    /**
     * 递归获取该元素下所有包含内容的 text 元素
     *
     * @param el 要进行查询的 html 节点
     * @return 包含内容的 text 元素数组
     */
    const getContentElement = function (el) {
        if (isHTMLElement(el)) {
            // 该元素被禁止翻译了就跳过
            if (el.stopTranslateSearch)
                return [];
            const contentElement = [];
            // 遍历所有子节点递归拿到内容节点
            for (let i = 0; i < el.childNodes.length; i += 1) {
                const children = el.childNodes[i];
                if (children.nodeType === Node.TEXT_NODE) {
                    // Text 节点中有很多只有换行符或者空格的，这里将其剔除掉
                    // 正则含义：包含除“换行”“回车”“空格”以外的其他字符
                    if (!/[^(\n|\r| )]/g.test(children.wholeText))
                        continue;
                    contentElement.push(children);
                }
                // 元素节点的话就递归继续获取（不会搜索 script 标签）
                else if (isHTMLElement(children) && children.nodeName !== 'SCRIPT') {
                    contentElement.push(...getContentElement(children));
                }
            }
            return contentElement;
        }
        // 如果是文本节点的话就直接返回
        if (isText(el))
            return [el];
        return [];
    };
    /**
     * 使用对应的翻译内容更新 html 元素
     *
     * @param el 要更新的元素
     * @param content 要更新的翻译内容
     */
    const updateElement = function (el, content) {
        const newContent = content[TRANSLATE_TO];
        if (typeof newContent === 'string')
            el.innerHTML = newContent;
        else if (typeof newContent === 'function')
            newContent(el);
        return el.innerHTML;
    };
    /**
     * 使用对应的翻译内容更新 html 元素
     *
     * @param el 要更新的元素
     * @param content 要更新的翻译内容
     *
     * @returns 翻译后的内容，若未翻译则为 undefined
     */
    const updateProtectElement = function (el, content) {
        const newContent = content[TRANSLATE_TO];
        // 是替身节点的话就不执行任何操作
        if (el.isStandNode)
            return '';
        el.style.display = 'none';
        // 创建替身并进行基础设置
        const newEl = el.cloneNode(true);
        newEl.style.display = null;
        newEl.isStandNode = true;
        // 翻译替身
        if (typeof newContent === 'string')
            newEl.innerHTML = newContent;
        else if (typeof newContent === 'function')
            newContent(newEl);
        // 更新替身
        if (el.standNode)
            el.parentElement.replaceChild(newEl, el.standNode);
        else
            el.parentElement.appendChild(newEl);
        el.standNode = newEl;
        // 由于某些节点可能会存在 class 变化的问题
        // （比如 map 界面中房间介绍的储量，会通过加入临时的 class 来实现 in-out 效果，但是这些临时 class 会一直在替身节点身上，导致样式有问题）
        // 所以这里开启一个监听，以保证替身节点的样式一致
        const previousObserver = protectObservers.get(el);
        if (previousObserver)
            previousObserver.disconnect();
        const observer = new MutationObserver(() => {
            if (!el.isConnected) {
                observer.disconnect();
                protectObservers.delete(el);
                return;
            }
            if (el.standNode)
                el.standNode.className = el.className;
        });
        observer.observe(el, { attributes: true });
        protectObservers.set(el, observer);
        // 受保护节点会一直返回翻译前的内容
        return el.innerHTML;
    };
    /**
     * 使用对应的翻译内容更新 text 元素
     *
     * @param el 要更新的文本节点
     * @param content 要更新的翻译内容
     */
    const updateText = function (el, content) {
        const newContent = content[TRANSLATE_TO];
        if (typeof newContent === 'string')
            updateTextContent(el, newContent);
        else if (typeof newContent === 'function') {
            const newText = newContent(el.data);
            updateTextContent(el, newText);
        }
    };
    /**
     * 翻译所有带选择器的内容
     *
     * @param el 要翻译的 html 元素
     * @param allQueryContents 所有包含选择器的翻译项
     */
    const translateQueryContent = function (allQueryContents) {
        // 翻译所有有选择器的元素
        return allQueryContents.filter(content => {
            let targetElements;
            try {
                targetElements = document.body.querySelectorAll(content.selector);
            }
            catch (error) {
                reportTranslationError(`selector ${content.selector}`, error);
                return false;
            }
            if (targetElements.length === 0)
                return true;
            // 执行翻译
            targetElements.forEach((element, index) => {
                if (!isHTMLElement(element) || isExceptElement(element))
                    return;
                if (content.protect && element.isStandNode)
                    return;
                try {
                    // 没有跳过检查的就从缓存里读出之前的内容进行检查
                    if (!content.ingnoreRepeatedCheck) {
                        const cacheKey = content.selector + index;
                        // 如果元素的内容没有发生变更，就不执行更新
                        const preContent = contentCache.get(cacheKey);
                        if (preContent !== undefined && preContent === element.innerHTML)
                            return;
                        const newContent = content.protect ?
                            updateProtectElement(element, content) :
                            updateElement(element, content);
                        // 更新缓存
                        contentCache.set(cacheKey, newContent);
                        return;
                    }
                    // 不然就直接进行更新
                    if (content.protect)
                        updateProtectElement(element, content);
                    else
                        updateElement(element, content);
                }
                catch (error) {
                    reportTranslationError(`selector ${content.selector}`, error);
                }
            });
            return content.reuse;
        });
    };
    /**
     * 翻译所有不带 css 选择器的内容
     *
     * 会遍历取出 el 下的待翻译文本（Text 对象），然后和翻译项进行文本对比，若对比完全匹配则进行翻译
     * **注意**，会自动移除待对比文本前后的空白字符
     *
     * @param el 要翻译的 html 元素
     * @param allContents 所有不带选择器的翻译内容
     */
    const translateNormalContent = function (el, allContents) {
        if (isExceptElement(el))
            return allContents;
        // 取出所有待翻译元素
        const needTranslateText = getContentElement(el);
        // 遍历所有节点进行翻译
        needTranslateText.forEach(text => {
            // 这个文本有可能在之前已经被翻译了（被从其父节点上剔除），所以这里不再进行无效翻译
            if (!text.parentElement)
                return;
            const originContent = text.data;
            // 找到符合的翻译内容，并保存其索引
            let translationIndex;
            const currentTranslation = allContents.find((content, index) => {
                const matchContent = content[TRANSLATE_FROM];
                const targetContent = trim(originContent);
                // 使用字符串匹配
                if (typeof matchContent === 'string') {
                    if (matchContent !== targetContent)
                        return false;
                }
                // 不然就使用正则进行匹配
                else if (!matchContent.test(targetContent))
                    return false;
                translationIndex = index;
                return true;
            });
            // 没找到就下一个
            if (!currentTranslation) {
                // console.warn(`文本 ${originContent} 未翻译`)
                return;
            }
            try {
                // 更新文本，如果没指定重用的话就将其移除
                updateText(text, currentTranslation);
                if (!currentTranslation.reuse)
                    allContents.splice(translationIndex, 1);
            }
            catch (error) {
                reportTranslationError(`文本 ${originContent}`, error);
            }
        });
        return allContents;
    };
    /**
     * 翻译指定节点
     *
     * 会使用当前数据源递归翻译其子元素
     * 该方法会修改 全局存储 currentPageContent 的内容（会将完成翻译的内容从 content 取出以提高性能，除非该 content 指定了 reuse）
     *
     * @param changedNode 发生变更的节点
     */
    const translate = function (changedNode) {
        const { content: allContents, queryContent: allQueryContents } = getContent();
        // 有选择器的内容每次变更只会被翻译一次
        const nextSearchdQueryContents = translateQueryContent(allQueryContents);
        updateContent({ queryContent: nextSearchdQueryContents });
        // 文本内容每个都会被执行翻译
        for (const node of changedNode) {
            const nextSearchContents = translateNormalContent(node, allContents);
            // 把没有使用或者启用了重用的翻译内容更新回数据源
            updateContent({ content: nextSearchContents });
        }
    };

    /**
     * 翻译的大致流程是：发现路由变化 > 重新加载翻译源，发现 html 元素变化 > 重新翻译内容
     *
     * 实现的方式有两种：
     * 1. 监听 onHashChange 事件，触发时加载翻译源，再用 MutationObserver 单独监听元素变化
     * 2. 使用 MutationObserver 监听元素变化，变化之前检查路由是否有变更，有的话重载翻译源
     *
     * 第一种方法无法保证先加载翻译源再重新翻译内容，就会出现翻译内容时还是用的之前的翻译源
     * 为了解决这个问题就需要再加载翻译源后再全量翻译一次，而这些翻译内容很多都是和 MutationObserver 里的翻译是重复的，造成了性能浪费，故弃用。
     * 下面则为第二种方法的实现。
     */
    const reportError = function (error) {
        console.warn('[screeps-chinese-pack] 翻译脚本发生异常', error);
    };
    /**
     * 设置该插件所需的回调
     *
     * @param callbacks 要触发的回调
     */
    function listener (callbacks) {
        const observer = new MutationObserver(getMutationCallback(callbacks));
        const onHashChange = function () {
            if (updateHash(callbacks))
                safelyChangeElements(callbacks.onElementChange, [document.body]);
        };
        // 启动监听
        observer.observe(document.body, {
            childList: true,
            characterData: true,
            subtree: true
        });
        window.addEventListener('hashchange', onHashChange);
        const disconnect = observer.disconnect.bind(observer);
        observer.disconnect = function () {
            window.removeEventListener('hashchange', onHashChange);
            disconnect();
        };
        return observer;
    }
    /**
     * 包装回调
     *
     * MutationObserver 接受回调的入参不是单纯的 html 元素数组
     * 这里将其格式化后再执行业务回调
     *
     * @param callback 要触发的实际回调
     */
    const getMutationCallback = function ({ onHashChange, onElementChange }) {
        // 同一渲染帧内可能收到多批 DOM 变更；合并后统一翻译，避免阻塞主线程。
        let pendingNodes = [];
        let frameId;
        const flush = function () {
            frameId = undefined;
            // 取出并清空队列，避免翻译过程产生的新变更与本次混在一起
            const changedNodes = [...new Set(pendingNodes)].filter(node => node.isConnected);
            pendingNodes = [];
            if (changedNodes.length <= 0)
                return;
            try {
                updateHash({ onHashChange, onElementChange });
                safelyChangeElements(onElementChange, changedNodes);
            }
            catch (error) {
                reportError(error);
            }
        };
        return function (mutationsList) {
            // 获取发生变更的节点
            try {
                const changedNodes = [].concat(...mutationsList.map(mutation => {
                    if (isOwnTextMutation(mutation))
                        return [];
                    if (isExceptElement(mutation.target))
                        return [];
                    if (mutation.type === 'childList') {
                        if (mutation.addedNodes.length > 0)
                            return [...mutation.addedNodes];
                    }
                    // 是节点内容变更的话就直接返回变更的节点
                    else if (mutation.type === 'characterData') {
                        return [mutation.target];
                    }
                    return [];
                }));
                // 如果没有发生变化的节点，就不需要翻译
                if (changedNodes.length <= 0)
                    return;
                pendingNodes.push(...changedNodes);
                if (frameId === undefined)
                    frameId = requestAnimationFrame(flush);
            }
            catch (error) {
                reportError(error);
            }
        };
    };
    const updateHash = function ({ onHashChange }) {
        const { hash } = getContent();
        const newHash = getNoQueryHash(document.location.hash);
        if (hash === newHash)
            return true;
        try {
            onHashChange(document.location.hash);
            updateContent({ hash: newHash });
            return true;
        }
        catch (error) {
            reportError(error);
            return false;
        }
    };
    const safelyChangeElements = function (onElementChange, nodes) {
        try {
            onElementChange(nodes);
        }
        catch (error) {
            reportError(error);
        }
    };

    const MONTH_NAMES = {
        January: '1 月',
        February: '2 月',
        March: '3 月',
        April: '4 月',
        May: '5 月',
        June: '6 月',
        July: '7 月',
        August: '8 月',
        September: '9 月',
        October: '10 月',
        November: '11 月',
        December: '12 月'
    };
    /**
     * 将 "No rank in August 2026" 译为 "2026 年 8 月暂无排名"
     */
    const translateNoRank = function (text) {
        const matched = text.match(/^No rank in ([A-Za-z]+) (\d{4})$/);
        if (!matched)
            return text.replace('No rank in ', '暂无排名：');
        const month = MONTH_NAMES[matched[1]] || matched[1];
        return `${matched[2]} 年 ${month}暂无排名`;
    };
    /**
     * 中间横排的信息一览
     */
    const OVERVIEW_HEADER = {
        'Control<br>points': '控制点数',
        'Energy<br>harvested': '能量采集量',
        'Energy<br>on construct': '建造消耗的能量',
        'Energy<br>on creeps': '生产 creep 消耗的能量',
        'Creeps<br>produced': '生产的 creep 数',
        'Creeps<br>lost': '损失的 creep 数',
        'Power<br>processed': 'Power 处理量'
    };
    /**
     * 图表右上角的下拉框选项
     */
    const GRAPH_SELECT_LIST = {
        'Power processed': 'Power 处理量',
        'Control points': '控制点数',
        'Energy harvested': '能量采集量',
        'Energy spent on construction': '建造消耗的能量',
        'Energy spent on creeps': '生产 creep 消耗的能量',
        'Creeps produced': '生产的 creep 数',
        'Creeps lost': '损失的 creep 数'
    };
    /**
     * 获取翻译总览数据统计
     */
    const getOverviewHeaderContent = function () {
        return {
            'selector': '.profile-stat-title',
            'zh-CN': translateMultiple(OVERVIEW_HEADER),
            'reuse': true
        };
    };
    const content = {
        hashs: ['#!/overview'],
        content: [
            { 'en-US': 'Overview', 'zh-CN': '总览' },
            { 'en-US': 'Global Control Level', 'zh-CN': '全局控制等级' },
            { 'en-US': 'Global Power Level', 'zh-CN': '全局 Power 等级' },
            { 'en-US': 'Manage Power Creeps', 'zh-CN': '管理 Power Creep' },
            { 'en-US': 'Stats Period', 'zh-CN': '统计时长', 'reuse': true },
            { 'en-US': 'Room', 'zh-CN': '房间', 'reuse': true },
            { 'en-US': /Rooms: \d+/, 'zh-CN': (text) => text.replace('Rooms:', '房间数：'), 'reuse': true },
            { 'en-US': 'Rooms:', 'zh-CN': '房间数：', 'reuse': true },
            {
                'en-US': /^No rank in .+$/,
                'zh-CN': (text) => translateNoRank(text),
                'reuse': true
            },
            {
                'en-US': /\d+ room on shard\d+/,
                'zh-CN': (text) => text.replace(/(\d+) room on (shard\d+)/, '$1 个房间，位于 $2'),
                'reuse': true
            },
            { 'en-US': /Graph(:|)/, 'zh-CN': '图表', 'reuse': true },
            { 'en-US': 'Owner:', 'zh-CN': '所有者：' },
            { 'en-US': 'View leaderboard', 'zh-CN': '查看排行榜', 'reuse': true },
            { 'en-US': 'Construction points', 'zh-CN': '建造点数', 'reuse': true },
            { 'en-US': 'Normalize by tick duration', 'zh-CN': '按 tick 时长归一化', 'reuse': true },
            { 'en-US': 'Loading replay...', 'zh-CN': '正在加载回放……', 'reuse': true },
            { 'en-US': 'Replay not found', 'zh-CN': '未找到回放', 'reuse': true },
            getOverviewHeaderContent(),
            // 翻译下拉框当前选中值
            {
                'selector': 'button > span.toggle-text.ng-scope > span',
                'zh-CN': translateMultiple(GRAPH_SELECT_LIST),
                'reuse': true
            },
            // 翻译下拉框选项
            {
                'selector': 'a.ng-binding.ng-scope',
                'zh-CN': translateMultiple(GRAPH_SELECT_LIST),
                'reuse': true
            },
            // 点开房间后的图表
            {
                'selector': 'div.graph-item label',
                'zh-CN': translateMultiple(GRAPH_SELECT_LIST),
                'reuse': true
            }
        ]
    };

    const content$1 = {
        hashs: ['#!/'],
        content: [
            // 阻止翻译右上角的 CPU 及内存使用量
            dontTranslate('.cpu > .sysbar-title > strong'),
            dontTranslate('.mem > div.sysbar-title > strong'),
            { 'en-US': 'Persistent world:', 'zh-CN': '永恒世界：', 'reuse': true },
            { 'en-US': 'Overview', 'zh-CN': '总览', 'reuse': true },
            { 'en-US': 'World', 'zh-CN': '世界', 'reuse': true },
            { 'en-US': 'Market', 'zh-CN': '市场', 'reuse': true },
            { 'en-US': 'Inventory', 'zh-CN': '库存', 'reuse': true },
            { 'en-US': 'Switch to', 'zh-CN': '切换至', 'reuse': true },
            { 'en-US': 'Season world', 'zh-CN': '赛季世界', 'reuse': true },
            { 'en-US': 'Switch to Season world', 'zh-CN': '切换至赛季世界', 'reuse': true },
            { 'en-US': 'Arena', 'zh-CN': '竞技场', 'reuse': true },
            { 'en-US': 'Documentation', 'zh-CN': '文档', 'reuse': true },
            { 'en-US': 'Training', 'zh-CN': '练习', 'reuse': true },
            { 'en-US': 'Public Test Realm', 'zh-CN': '公共测试服务器', 'reuse': true },
            { 'en-US': 'Seasons Overview', 'zh-CN': '赛季总览', 'reuse': true },
            { 'en-US': 'Simulation', 'zh-CN': '模拟器', 'reuse': true },
            { 'en-US': 'Tutorial', 'zh-CN': '教程', 'reuse': true },
            { 'en-US': 'Messages', 'zh-CN': '消息', 'reuse': true },
            { 'en-US': 'Chat', 'zh-CN': '聊天', 'reuse': true },
            { 'en-US': 'News', 'zh-CN': '新闻', 'reuse': true },
            { 'en-US': 'Discord', 'zh-CN': 'Discord', 'reuse': true },
            { 'en-US': 'Reddit', 'zh-CN': 'Reddit', 'reuse': true },
            { 'en-US': 'Facebook', 'zh-CN': 'Facebook', 'reuse': true },
            { 'en-US': 'Other resources', 'zh-CN': '其他资源', 'reuse': true },
            { 'en-US': 'Report a problem', 'zh-CN': '问题上报', 'reuse': true },
            { 'en-US': 'Blog', 'zh-CN': '博客', 'reuse': true },
            { 'en-US': 'Forum', 'zh-CN': '论坛', 'reuse': true },
            { 'en-US': 'Terms of Service', 'zh-CN': '服务条款', 'reuse': true },
            { 'en-US': 'Privacy policy', 'zh-CN': '隐私政策', 'reuse': true },
            { 'en-US': 'Privacy Policy', 'zh-CN': '隐私政策', 'reuse': true },
            { 'en-US': 'SALE!', 'zh-CN': '促销！', 'reuse': true },
            { 'en-US': 'NEW!', 'zh-CN': '新品！', 'reuse': true },
            { 'en-US': 'Item Shop', 'zh-CN': '物品商店', 'reuse': true },
            { 'en-US': '1 hour', 'zh-CN': '1 小时', 'reuse': true },
            { 'en-US': '24 hours', 'zh-CN': '24 小时', 'reuse': true },
            { 'en-US': '7 days', 'zh-CN': '7 天', 'reuse': true },
            { 'en-US': 'Respawn', 'zh-CN': '重生', 'reuse': true },
            { 'en-US': 'View profile', 'zh-CN': '查看资料', 'reuse': true },
            { 'en-US': 'Manage account', 'zh-CN': '账户管理', 'reuse': true },
            { 'en-US': 'Sign out', 'zh-CN': '登出', 'reuse': true },
            { 'en-US': 'New update is available', 'zh-CN': '有可用的更新' },
            { 'en-US': 'RELOAD', 'zh-CN': '重新加载' },
            { 'en-US': 'Your CPU is limited', 'zh-CN': '您的 CPU 受限' },
            { 'en-US': 'Unlock your CPU here', 'zh-CN': '在此解锁 CPU', 'reuse': true },
            { 'en-US': 'Order a subscription here', 'zh-CN': '点此购买一个订阅 ' },
            // 登陆弹窗
            { 'en-US': 'Sign In', 'zh-CN': '登录', 'reuse': true },
            { 'en-US': 'E-mail or username', 'zh-CN': '邮箱或用户名', 'reuse': true },
            { 'en-US': 'Password', 'zh-CN': '密码', 'reuse': true },
            { 'en-US': 'SIGN IN', 'zh-CN': '登录', 'reuse': true },
            { 'en-US': 'OR', 'zh-CN': '或', 'reuse': true },
            { 'en-US': 'I forgot my password', 'zh-CN': '我忘记密码了', 'reuse': true },
            { 'en-US': 'Create a new account', 'zh-CN': '创建一个新账户', 'reuse': true },
            { 'en-US': 'Account credentials are invalid', 'zh-CN': '账号验证失败', 'reuse': true },
            // 右上角登陆按钮
            { 'en-US': 'Sign in', 'zh-CN': '登录 ', 'reuse': true },
            { 'en-US': 'or register', 'zh-CN': '或注册', 'reuse': true },
            { 'en-US': 'Global Control Level has been increased!', 'zh-CN': '全局控制等级（GCL）已提升！' },
            { 'en-US': 'You can control', 'zh-CN': '您现在可以控制 ' },
            { 'en-US': /\d+ rooms/, 'zh-CN': (text) => text.replace('rooms', '个房间') },
            { 'en-US': 'now.', 'zh-CN': '了。' },
            // 阻止翻译左侧边栏头部的赛季服倒计时
            {
                'selector': 'app-time-left',
                /**
                 * 因为这个元素会因为未知原因销毁重建一次，导致单纯通过 dontTranslate 设置的禁止翻译被清掉了
                 * 所以这里加个延迟，等元素重建完成后再添加禁止翻译
                 */
                'zh-CN': () => setTimeout(() => {
                    const el = document.body.querySelector('app-time-left');
                    el.stopTranslateSearch = true;
                }, 1000)
            },
            // 重生确认框
            {
                'en-US': 'All your buildings and creeps will become unowned so that you\n        can reset your spawn in any vacant room on the map.',
                'zh-CN': '您将失去所有的建筑和 creep，然后您就可以在地图上的任意无主房间重新放置母巢。',
                'reuse': true
            },
            { 'en-US': 'Learn more', 'zh-CN': '了解更多', 'reuse': true },
            { 'en-US': 'Note:', 'zh-CN': '注意：', 'reuse': true },
            {
                'en-US': 'you will NOT be able to spawn again in the same\n        room within 3 days since the initial spawn placement!',
                'zh-CN': '在放置第一个母巢之后的三天内，您将无法再次重生在相同房间中。',
                'reuse': true
            },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            // ===== 全局通用（2026-08 从 build.min.js 补充）=====
            // 时间显示
            { 'en-US': /^Just now$/, 'zh-CN': '刚刚', 'reuse': true },
            {
                'en-US': /^Today at /,
                'zh-CN': (text) => text.replace('Today at ', '今天 '),
                'reuse': true
            },
            {
                'en-US': /^Yesterday at /,
                'zh-CN': (text) => text.replace('Yesterday at ', '昨天 '),
                'reuse': true
            },
            {
                'en-US': /^(\d+) minute(s?) ago$/,
                'zh-CN': (text) => text.replace(/(\d+) minute(s?) ago/, '$1 分钟前'),
                'reuse': true
            },
            {
                'en-US': /^(\d+) hour(s?) ago$/,
                'zh-CN': (text) => text.replace(/(\d+) hour(s?) ago/, '$1 小时前'),
                'reuse': true
            },
            // 服务器维护
            { 'en-US': 'The server is under maintenance. Please reload the page.', 'zh-CN': '服务器正在维护中，请重新加载页面。', 'reuse': true },
            { 'en-US': 'The server is under maintenance. Please restart.', 'zh-CN': '服务器正在维护中，请重新启动。', 'reuse': true },
            { 'en-US': 'Under construction', 'zh-CN': '建设中', 'reuse': true },
            { 'en-US': 'Unknown error', 'zh-CN': '未知错误', 'reuse': true },
            // Steam / 激活码
            { 'en-US': 'An error occured while logging into your Steam account. Please restart Steam and try again.', 'zh-CN': '登录 Steam 账户时发生错误，请重启 Steam 后重试。', 'reuse': true },
            { 'en-US': 'Activation code is invalid', 'zh-CN': '激活码无效', 'reuse': true },
            // 订阅 / 论坛
            { 'en-US': 'Do you want to cancel your subscription?', 'zh-CN': '确定要取消您的订阅吗？', 'reuse': true },
            { 'en-US': 'Posting on the forums is only allowed for users with an active subscription due to a large amount of spam. We are very sorry.', 'zh-CN': '由于垃圾信息泛滥，只有活跃订阅用户才能在论坛发帖。非常抱歉。', 'reuse': true },
            { 'en-US': 'You must set an email in your account settings to post on the forums.', 'zh-CN': '要在论坛发帖，您必须在账户设置中绑定邮箱。', 'reuse': true },
            // 其他
            { 'en-US': 'In Development', 'zh-CN': '开发中', 'reuse': true },
            { 'en-US': 'The game is not launched yet. Please try again on August 12', 'zh-CN': '游戏尚未上线，请于 8 月 12 日再试。', 'reuse': true },
            // 顶栏 / 系统栏
            { 'en-US': 'Mem:', 'zh-CN': '内存：', 'reuse': true },
            { 'en-US': 'Your CPU is disabled!', 'zh-CN': '您的 CPU 已关闭！', 'reuse': true },
            { 'en-US': 'Manage CPU', 'zh-CN': '管理 CPU', 'reuse': true },
            { 'en-US': 'New subscription available!', 'zh-CN': '新订阅方式现已推出！', 'reuse': true },
            { 'en-US': 'Back to main realm', 'zh-CN': '返回正式服', 'reuse': true },
            { 'en-US': 'Main menu', 'zh-CN': '主菜单', 'reuse': true },
            { 'en-US': 'Less than a day', 'zh-CN': '不足 1 天', 'reuse': true },
            { 'en-US': 'You have 1 day', 'zh-CN': '剩余 1 天', 'reuse': true },
            {
                'en-US': /^You have \d+ days$/,
                'zh-CN': (text) => text.replace('You have ', '剩余 ').replace(' days', ' 天'),
                'reuse': true
            },
            { 'en-US': '(CTRL+SHIFT+R)', 'zh-CN': '（CTRL+SHIFT+R）', 'reuse': true },
            { 'en-US': 'New update is available, please restart.', 'zh-CN': '有可用更新，请重启。', 'reuse': true },
            {
                'en-US': 'This is the Public Test Realm. This server is intended for testing purposes only.',
                'zh-CN': '这是公共测试服务器，仅供测试使用。',
                'reuse': true
            },
            { 'en-US': 'Name', 'zh-CN': '名称', 'reuse': true },
            { 'en-US': 'Email', 'zh-CN': '邮箱', 'reuse': true },
            { 'en-US': 'Yes', 'zh-CN': '是', 'reuse': true },
            { 'en-US': 'No', 'zh-CN': '否', 'reuse': true },
            // 订阅转换 / Steam
            {
                'en-US': 'You already have an active subscription. Would you like to convert this credits coupon into subscription time? The conversion will be done based on 90 credits/day rate.',
                'zh-CN': '您已有有效订阅。是否要将此点数兑换券转换为订阅时长？兑换比例为每天 90 点。',
                'reuse': true
            },
            {
                'en-US': 'You still have CPU Credits to spend. To activate your subscription under the new model, please convert your Credits into subscription days.',
                'zh-CN': '您仍有 CPU 点数未使用。要按新模式激活订阅，请先将点数转换为订阅天数。',
                'reuse': true
            },
            {
                'en-US': 'The server is currently under maintenance. Please try again later.',
                'zh-CN': '服务器正在维护中，请稍后再试。',
                'reuse': true
            },
            {
                'en-US': 'An error occurred while connecting to the server. Please try again later.',
                'zh-CN': '连接服务器时发生错误，请稍后再试。',
                'reuse': true
            },
            {
                'en-US': 'Connection cannot be established. Please check your network settings and try again.',
                'zh-CN': '无法建立连接，请检查网络设置后重试。',
                'reuse': true
            },
            {
                'en-US': 'Your client version is incompatible with this server version.',
                'zh-CN': '您的客户端版本与此服务器版本不兼容。',
                'reuse': true
            },
            { 'en-US': 'Unlock CPU in PTR activated', 'zh-CN': '公共测试服 CPU 解锁已激活', 'reuse': true },
            { 'en-US': 'Your Global Power Level has been upgraded!', 'zh-CN': '您的全局 Power 等级已提升！', 'reuse': true },
            {
                'en-US': /^No rank in .+$/,
                'zh-CN': (text) => translateNoRank(text),
                'reuse': true
            },
            // Steam / 社区私服菜单
            { 'en-US': 'Community servers', 'zh-CN': '社区服务器', 'reuse': true },
            { 'en-US': 'Private server', 'zh-CN': '私服', 'reuse': true },
            { 'en-US': 'Save server', 'zh-CN': '保存服务器', 'reuse': true },
            { 'en-US': 'Open status page', 'zh-CN': '打开状态页', 'reuse': true },
            { 'en-US': 'Connect', 'zh-CN': '连接', 'reuse': true },
            {
                'selector': 'input[placeholder="Server name"]',
                'zh-CN': (el) => el.setAttribute('placeholder', '服务器名称'),
                'reuse': true
            },
            {
                'en-US': 'The password for this server is incorrect. Access denied.',
                'zh-CN': '该服务器密码不正确，访问被拒绝。',
                'reuse': true
            },
            {
                'selector': 'section, .__servers-list, app-nw-menu',
                'zh-CN': (el) => {
                    if (!el.innerHTML.includes('server to be added to this list'))
                        return;
                    el.innerHTML = el.innerHTML.replace(/Do you want your server to be added to this list\?\s*<a([^>]*)>Read more<\/a>/, '是否希望将您的服务器加入此列表？<a$1>了解更多</a>');
                },
                'reuse': true,
                'ingnoreRepeatedCheck': true
            },
            { 'en-US': 'subscription token', 'zh-CN': '订阅令牌', 'reuse': true },
            { 'en-US': 'Subscription token', 'zh-CN': '订阅令牌', 'reuse': true }
        ]
    };

    const content$2 = {
        hashs: ['#!/sim'],
        content: [
            { 'en-US': 'Simulation mode', 'zh-CN': '模拟模式' },
            {
                'en-US': 'In this mode your script runs not on the server, but locally on your machine, so that you can pause and debug it.',
                'zh-CN': '该模式下，您的脚本将在本地机器而不是服务器上运行。因此，您可以暂停并调试脚本。'
            },
            { 'en-US': 'Tutorial', 'zh-CN': '教程', 'reuse': true },
            {
                'en-US': 'Learn basic game concepts step by step.',
                'zh-CN': '逐步了解游戏中的基本概念。'
            },
            { 'en-US': 'Training', 'zh-CN': '练习' },
            // 练习的文本介绍里有个换行，很气
            {
                'selector': 'div:nth-child(4) > a > section',
                'zh-CN': '在一个预定义布局的虚拟房间中实践您的代码。',
                'reuse': true
            },
            { 'en-US': 'Custom', 'zh-CN': '自定义' },
            {
                'en-US': 'Modify the landscape, create any objects, and test your scripts playing for two virtual players at once.',
                'zh-CN': '修改地形、创建任意对象，并同时操控两个虚拟玩家来测试您的脚本。'
            },
            {
                'en-US': 'Your script will be saved, but your simulation progress will be lost! Are you sure?',
                'zh-CN': '您的脚本将会保存，但是您的模拟进度将会丢失！确定要退出吗？',
                'reuse': true
            },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            { 'en-US': 'OK', 'zh-CN': '确定', 'reuse': true }
        ]
    };

    var resources = {
    	energy: {
    		en: "Energy",
    		zhHans: "能量",
    		category: "base"
    	},
    	power: {
    		en: "Power",
    		zhHans: "Power",
    		category: "base"
    	},
    	ops: {
    		en: "Ops",
    		zhHans: "Ops",
    		category: "base"
    	},
    	H: {
    		en: "Hydrogen (H)",
    		zhHans: "氢 (Hydrogen)",
    		shortZh: "氢",
    		category: "mineral"
    	},
    	O: {
    		en: "Oxygen (O)",
    		zhHans: "氧 (Oxygen)",
    		shortZh: "氧",
    		category: "mineral"
    	},
    	U: {
    		en: "Utrium (U)",
    		zhHans: "Utrium (U)",
    		shortZh: "Utrium",
    		category: "mineral"
    	},
    	L: {
    		en: "Lemergium (L)",
    		zhHans: "Lemergium (L)",
    		shortZh: "Lemergium",
    		category: "mineral"
    	},
    	K: {
    		en: "Keanium (K)",
    		zhHans: "Keanium (K)",
    		shortZh: "Keanium",
    		category: "mineral"
    	},
    	Z: {
    		en: "Zynthium (Z)",
    		zhHans: "Zynthium (Z)",
    		shortZh: "Zynthium",
    		category: "mineral"
    	},
    	X: {
    		en: "Catalyst (X)",
    		zhHans: "催化剂 (Catalyst)",
    		shortZh: "催化剂",
    		category: "mineral"
    	},
    	G: {
    		en: "Ghodium (G)",
    		zhHans: "Ghodium (G)",
    		shortZh: "Ghodium",
    		category: "mineral"
    	},
    	token: {
    		en: "Subscription Token",
    		zhHans: "Subscription Token",
    		shortZh: "Token",
    		category: "account"
    	},
    	pixel: {
    		en: "Pixel",
    		zhHans: "Pixel",
    		category: "account"
    	},
    	cpuUnlock: {
    		en: "CPU Unlock",
    		zhHans: "CPU 解锁卡",
    		shortZh: "CPU 解锁",
    		category: "account"
    	},
    	accessKey: {
    		en: "Access Key",
    		zhHans: "Access Key",
    		category: "account"
    	},
    	OH: {
    		en: "Hydroxide (OH)",
    		zhHans: "氢氧根 (OH)",
    		shortZh: "OH",
    		category: "compound"
    	},
    	ZK: {
    		en: "Zynthium Keanite (ZK)",
    		zhHans: "ZK 合剂 (Zynthium Keanite)",
    		shortZh: "ZK",
    		category: "compound"
    	},
    	UL: {
    		en: "Utrium Lemergite (UL)",
    		zhHans: "UL 合剂 (Utrium Lemergite)",
    		shortZh: "UL",
    		category: "compound"
    	},
    	UH: {
    		en: "T1 Attack Boost",
    		zhHans: "T1 攻击强化",
    		shortZh: "T1 攻击",
    		category: "compound"
    	},
    	UO: {
    		en: "T1 Harvest Boost",
    		zhHans: "T1 采集强化",
    		shortZh: "T1 采集",
    		category: "compound"
    	},
    	KH: {
    		en: "T1 Carry Boost",
    		zhHans: "T1 运载强化",
    		shortZh: "T1 运载",
    		category: "compound"
    	},
    	KO: {
    		en: "T1 Ranged Boost",
    		zhHans: "T1 远程强化",
    		shortZh: "T1 远程",
    		category: "compound"
    	},
    	LH: {
    		en: "T1 Build/Repair Boost",
    		zhHans: "T1 建造/维修强化",
    		shortZh: "T1 建造",
    		category: "compound"
    	},
    	LO: {
    		en: "T1 Heal Boost",
    		zhHans: "T1 治疗强化",
    		shortZh: "T1 治疗",
    		category: "compound"
    	},
    	ZH: {
    		en: "T1 Dismantle Boost",
    		zhHans: "T1 拆除强化",
    		shortZh: "T1 拆除",
    		category: "compound"
    	},
    	ZO: {
    		en: "T1 Move Boost",
    		zhHans: "T1 移动强化",
    		shortZh: "T1 移动",
    		category: "compound"
    	},
    	GH: {
    		en: "T1 Upgrade Boost",
    		zhHans: "T1 升级强化",
    		shortZh: "T1 升级",
    		category: "compound"
    	},
    	GO: {
    		en: "T1 Tough Boost",
    		zhHans: "T1 减伤强化",
    		shortZh: "T1 减伤",
    		category: "compound"
    	},
    	UH2O: {
    		en: "T2 Attack Boost",
    		zhHans: "T2 攻击强化",
    		shortZh: "T2 攻击",
    		category: "compound"
    	},
    	UHO2: {
    		en: "T2 Harvest Boost",
    		zhHans: "T2 采集强化",
    		shortZh: "T2 采集",
    		category: "compound"
    	},
    	KH2O: {
    		en: "T2 Carry Boost",
    		zhHans: "T2 运载强化",
    		shortZh: "T2 运载",
    		category: "compound"
    	},
    	KHO2: {
    		en: "T2 Ranged Boost",
    		zhHans: "T2 远程强化",
    		shortZh: "T2 远程",
    		category: "compound"
    	},
    	LH2O: {
    		en: "T2 Build/Repair Boost",
    		zhHans: "T2 建造/维修强化",
    		shortZh: "T2 建造",
    		category: "compound"
    	},
    	LHO2: {
    		en: "T2 Heal Boost",
    		zhHans: "T2 治疗强化",
    		shortZh: "T2 治疗",
    		category: "compound"
    	},
    	ZH2O: {
    		en: "T2 Dismantle Boost",
    		zhHans: "T2 拆除强化",
    		shortZh: "T2 拆除",
    		category: "compound"
    	},
    	ZHO2: {
    		en: "T2 Move Boost",
    		zhHans: "T2 移动强化",
    		shortZh: "T2 移动",
    		category: "compound"
    	},
    	GH2O: {
    		en: "T2 Upgrade Boost",
    		zhHans: "T2 升级强化",
    		shortZh: "T2 升级",
    		category: "compound"
    	},
    	GHO2: {
    		en: "T2 Tough Boost",
    		zhHans: "T2 减伤强化",
    		shortZh: "T2 减伤",
    		category: "compound"
    	},
    	XUH2O: {
    		en: "T3 Attack Boost",
    		zhHans: "T3 攻击强化",
    		shortZh: "T3 攻击",
    		category: "compound"
    	},
    	XUHO2: {
    		en: "T3 Harvest Boost",
    		zhHans: "T3 采集强化",
    		shortZh: "T3 采集",
    		category: "compound"
    	},
    	XKH2O: {
    		en: "T3 Carry Boost",
    		zhHans: "T3 运载强化",
    		shortZh: "T3 运载",
    		category: "compound"
    	},
    	XKHO2: {
    		en: "T3 Ranged Boost",
    		zhHans: "T3 远程强化",
    		shortZh: "T3 远程",
    		category: "compound"
    	},
    	XLH2O: {
    		en: "T3 Build/Repair Boost",
    		zhHans: "T3 建造/维修强化",
    		shortZh: "T3 建造",
    		category: "compound"
    	},
    	XLHO2: {
    		en: "T3 Heal Boost",
    		zhHans: "T3 治疗强化",
    		shortZh: "T3 治疗",
    		category: "compound"
    	},
    	XZH2O: {
    		en: "T3 Dismantle Boost",
    		zhHans: "T3 拆除强化",
    		shortZh: "T3 拆除",
    		category: "compound"
    	},
    	XZHO2: {
    		en: "T3 Move Boost",
    		zhHans: "T3 移动强化",
    		shortZh: "T3 移动",
    		category: "compound"
    	},
    	XGH2O: {
    		en: "T3 Upgrade Boost",
    		zhHans: "T3 升级强化",
    		shortZh: "T3 升级",
    		category: "compound"
    	},
    	XGHO2: {
    		en: "T3 Tough Boost",
    		zhHans: "T3 减伤强化",
    		shortZh: "T3 减伤",
    		category: "compound"
    	},
    	utrium_bar: {
    		en: "Utrium Bar",
    		zhHans: "压缩 U 棒 (Utrium Bar)",
    		shortZh: "压缩 U",
    		category: "compressed"
    	},
    	lemergium_bar: {
    		en: "Lemergium Bar",
    		zhHans: "压缩 L 棒 (Lemergium Bar)",
    		shortZh: "压缩 L",
    		category: "compressed"
    	},
    	zynthium_bar: {
    		en: "Zynthium Bar",
    		zhHans: "压缩 Z 棒 (Zynthium Bar)",
    		shortZh: "压缩 Z",
    		category: "compressed"
    	},
    	keanium_bar: {
    		en: "Keanium Bar",
    		zhHans: "压缩 K 棒 (Keanium Bar)",
    		shortZh: "压缩 K",
    		category: "compressed"
    	},
    	ghodium_melt: {
    		en: "Ghodium Melt",
    		zhHans: "熔融 G (Ghodium Melt)",
    		shortZh: "熔融 G",
    		category: "compressed"
    	},
    	oxidant: {
    		en: "Oxidant",
    		zhHans: "氧化剂",
    		category: "compressed"
    	},
    	reductant: {
    		en: "Reductant",
    		zhHans: "还原剂",
    		category: "compressed"
    	},
    	purifier: {
    		en: "Purifier",
    		zhHans: "提纯剂",
    		category: "compressed"
    	},
    	battery: {
    		en: "Battery",
    		zhHans: "电池",
    		category: "compressed"
    	},
    	metal: {
    		en: "Metal",
    		zhHans: "金属 (Metal)",
    		shortZh: "金属",
    		category: "deposit"
    	},
    	biomass: {
    		en: "Biomass",
    		zhHans: "生物质 (Biomass)",
    		shortZh: "生物质",
    		category: "deposit"
    	},
    	silicon: {
    		en: "Silicon",
    		zhHans: "硅 (Silicon)",
    		shortZh: "硅",
    		category: "deposit"
    	},
    	mist: {
    		en: "Mist",
    		zhHans: "薄雾 (Mist)",
    		shortZh: "薄雾",
    		category: "deposit"
    	},
    	composite: {
    		en: "Composite",
    		zhHans: "复合材料",
    		category: "commodity"
    	},
    	crystal: {
    		en: "Crystal",
    		zhHans: "晶体",
    		category: "commodity"
    	},
    	liquid: {
    		en: "Liquid",
    		zhHans: "液态核心",
    		category: "commodity"
    	},
    	wire: {
    		en: "Wire",
    		zhHans: "导线 (Wire)",
    		shortZh: "导线",
    		category: "commodity"
    	},
    	"switch": {
    		en: "Switch",
    		zhHans: "开关 (Switch)",
    		shortZh: "开关",
    		category: "commodity"
    	},
    	transistor: {
    		en: "Transistor",
    		zhHans: "晶体管",
    		category: "commodity"
    	},
    	microchip: {
    		en: "Microchip",
    		zhHans: "微芯片",
    		category: "commodity"
    	},
    	circuit: {
    		en: "Circuit",
    		zhHans: "电路板",
    		category: "commodity"
    	},
    	device: {
    		en: "Device",
    		zhHans: "精密设备",
    		category: "commodity"
    	},
    	alloy: {
    		en: "Alloy",
    		zhHans: "合金 (Alloy)",
    		shortZh: "合金",
    		category: "commodity"
    	},
    	tube: {
    		en: "Tube",
    		zhHans: "导管 (Tube)",
    		shortZh: "导管",
    		category: "commodity"
    	},
    	fixtures: {
    		en: "Fixtures",
    		zhHans: "固定件 (Fixtures)",
    		shortZh: "固定件",
    		category: "commodity"
    	},
    	frame: {
    		en: "Frame",
    		zhHans: "框架 (Frame)",
    		shortZh: "框架",
    		category: "commodity"
    	},
    	hydraulics: {
    		en: "Hydraulics",
    		zhHans: "液压件",
    		category: "commodity"
    	},
    	machine: {
    		en: "Machine",
    		zhHans: "机械装置",
    		category: "commodity"
    	},
    	cell: {
    		en: "Cell",
    		zhHans: "细胞 (Cell)",
    		shortZh: "细胞",
    		category: "commodity"
    	},
    	phlegm: {
    		en: "Phlegm",
    		zhHans: "黏液 (Phlegm)",
    		shortZh: "黏液",
    		category: "commodity"
    	},
    	tissue: {
    		en: "Tissue",
    		zhHans: "组织 (Tissue)",
    		shortZh: "组织",
    		category: "commodity"
    	},
    	muscle: {
    		en: "Muscle",
    		zhHans: "肌肉 (Muscle)",
    		shortZh: "肌肉",
    		category: "commodity"
    	},
    	organoid: {
    		en: "Organoid",
    		zhHans: "类器官",
    		category: "commodity"
    	},
    	organism: {
    		en: "Organism",
    		zhHans: "有机体",
    		category: "commodity"
    	},
    	condensate: {
    		en: "Condensate",
    		zhHans: "冷凝液",
    		category: "commodity"
    	},
    	concentrate: {
    		en: "Concentrate",
    		zhHans: "浓缩液",
    		category: "commodity"
    	},
    	extract: {
    		en: "Extract",
    		zhHans: "萃取液",
    		category: "commodity"
    	},
    	spirit: {
    		en: "Spirit",
    		zhHans: "精粹 (Spirit)",
    		shortZh: "精粹",
    		category: "commodity"
    	},
    	emanation: {
    		en: "Emanation",
    		zhHans: "流溢 (Emanation)",
    		shortZh: "流溢",
    		category: "commodity"
    	},
    	essence: {
    		en: "Essence",
    		zhHans: "本源 (Essence)",
    		shortZh: "本源",
    		category: "commodity"
    	}
    };
    var structures = {
    	spawn: {
    		en: "Spawn",
    		zhHans: "母巢",
    		category: "structure"
    	},
    	extension: {
    		en: "Extension",
    		zhHans: "扩展",
    		category: "structure"
    	},
    	road: {
    		en: "Road",
    		zhHans: "道路",
    		category: "structure"
    	},
    	container: {
    		en: "Container",
    		zhHans: "容器",
    		category: "structure"
    	},
    	storage: {
    		en: "Storage",
    		zhHans: "仓库",
    		category: "structure"
    	},
    	tower: {
    		en: "Tower",
    		zhHans: "塔",
    		category: "structure"
    	},
    	rampart: {
    		en: "Rampart",
    		zhHans: "城墙",
    		category: "structure"
    	},
    	constructedWall: {
    		en: "Constructed Wall",
    		zhHans: "建筑墙壁",
    		category: "structure"
    	},
    	link: {
    		en: "Link",
    		zhHans: "Link",
    		category: "structure"
    	},
    	extractor: {
    		en: "Extractor",
    		zhHans: "矿机",
    		category: "structure"
    	},
    	lab: {
    		en: "Lab",
    		zhHans: "实验室",
    		category: "structure"
    	},
    	terminal: {
    		en: "Terminal",
    		zhHans: "终端",
    		category: "structure"
    	},
    	observer: {
    		en: "Observer",
    		zhHans: "观察者",
    		category: "structure"
    	},
    	factory: {
    		en: "Factory",
    		zhHans: "工厂",
    		category: "structure"
    	},
    	powerSpawn: {
    		en: "Power Spawn",
    		zhHans: "Power Spawn",
    		category: "structure"
    	},
    	nuker: {
    		en: "Nuker",
    		zhHans: "核弹发射井",
    		category: "structure"
    	},
    	controller: {
    		en: "Controller",
    		zhHans: "控制器",
    		category: "natural"
    	},
    	source: {
    		en: "Source",
    		zhHans: "能量源",
    		category: "natural"
    	},
    	mineral: {
    		en: "Mineral",
    		zhHans: "矿物",
    		category: "natural"
    	},
    	deposit: {
    		en: "Deposit",
    		zhHans: "沉积物",
    		category: "natural"
    	},
    	powerBank: {
    		en: "Power Bank",
    		zhHans: "Power Bank",
    		category: "natural"
    	},
    	portal: {
    		en: "Portal",
    		zhHans: "传送门",
    		category: "natural"
    	},
    	keeperLair: {
    		en: "Keeper Lair",
    		zhHans: "守卫巢穴",
    		category: "npc"
    	},
    	invaderCore: {
    		en: "Invader Core",
    		zhHans: "入侵核心",
    		category: "npc"
    	},
    	terminalNode: {
    		en: "Terminal Node",
    		zhHans: "终端节点",
    		category: "roomObject"
    	},
    	nuke: {
    		en: "Nuke",
    		zhHans: "核弹",
    		category: "roomObject"
    	},
    	constructionSite: {
    		en: "Construction Site",
    		zhHans: "建筑工地",
    		shortZh: "工地",
    		category: "roomObject"
    	},
    	tombstone: {
    		en: "Tombstone",
    		zhHans: "墓碑",
    		category: "roomObject"
    	},
    	ruin: {
    		en: "Ruin",
    		zhHans: "废墟",
    		category: "roomObject"
    	},
    	flag: {
    		en: "Flag",
    		zhHans: "旗帜",
    		category: "roomObject"
    	},
    	creep: {
    		en: "Creep",
    		zhHans: "creep",
    		category: "roomObject"
    	},
    	powerCreep: {
    		en: "Power Creep",
    		zhHans: "Power Creep",
    		category: "roomObject"
    	},
    	energy: {
    		en: "Dropped Energy",
    		zhHans: "掉落能量",
    		category: "roomObject"
    	},
    	resource: {
    		en: "Dropped Resource",
    		zhHans: "掉落资源",
    		category: "roomObject"
    	}
    };
    var powers = {
    	operator: {
    		en: "Operator",
    		zhHans: "操作员",
    		category: "class"
    	},
    	PWR_GENERATE_OPS: {
    		id: 1,
    		en: "Generate Ops",
    		zhHans: "生成 ops",
    		category: "economy"
    	},
    	PWR_OPERATE_SPAWN: {
    		id: 2,
    		en: "Operate Spawn",
    		zhHans: "强化母巢",
    		category: "economy"
    	},
    	PWR_OPERATE_TOWER: {
    		id: 3,
    		en: "Operate Tower",
    		zhHans: "强化塔",
    		category: "defense"
    	},
    	PWR_OPERATE_STORAGE: {
    		id: 4,
    		en: "Operate Storage",
    		zhHans: "扩容仓库",
    		category: "logistics"
    	},
    	PWR_OPERATE_LAB: {
    		id: 5,
    		en: "Operate Lab",
    		zhHans: "加速实验室",
    		category: "economy"
    	},
    	PWR_OPERATE_EXTENSION: {
    		id: 6,
    		en: "Operate Extension",
    		zhHans: "充能扩展",
    		category: "logistics"
    	},
    	PWR_OPERATE_OBSERVER: {
    		id: 7,
    		en: "Operate Observer",
    		zhHans: "强化观察者",
    		category: "logistics"
    	},
    	PWR_OPERATE_TERMINAL: {
    		id: 8,
    		en: "Operate Terminal",
    		zhHans: "强化终端",
    		category: "logistics"
    	},
    	PWR_DISRUPT_SPAWN: {
    		id: 9,
    		en: "Disrupt Spawn",
    		zhHans: "干扰敌方母巢",
    		category: "offense"
    	},
    	PWR_DISRUPT_TOWER: {
    		id: 10,
    		en: "Disrupt Tower",
    		zhHans: "干扰敌方塔",
    		category: "offense"
    	},
    	PWR_DISRUPT_SOURCE: {
    		id: 11,
    		en: "Disrupt Source",
    		zhHans: "冻结能量源",
    		category: "offense"
    	},
    	PWR_SHIELD: {
    		id: 12,
    		en: "Shield",
    		zhHans: "能量护盾",
    		category: "defense"
    	},
    	PWR_REGEN_SOURCE: {
    		id: 13,
    		en: "Regen Source",
    		zhHans: "能量源再生",
    		category: "economy"
    	},
    	PWR_REGEN_MINERAL: {
    		id: 14,
    		en: "Regen Mineral",
    		zhHans: "矿物再生",
    		category: "economy"
    	},
    	PWR_DISRUPT_TERMINAL: {
    		id: 15,
    		en: "Disrupt Terminal",
    		zhHans: "封锁敌方终端",
    		category: "offense"
    	},
    	PWR_OPERATE_POWER: {
    		id: 16,
    		en: "Operate Power",
    		zhHans: "强化 Power Spawn",
    		category: "economy"
    	},
    	PWR_FORTIFY: {
    		id: 17,
    		en: "Fortify",
    		zhHans: "绝对加固",
    		category: "defense"
    	},
    	PWR_OPERATE_CONTROLLER: {
    		id: 18,
    		en: "Operate Controller",
    		zhHans: "强化控制器",
    		category: "economy"
    	},
    	PWR_OPERATE_FACTORY: {
    		id: 19,
    		en: "Operate Factory",
    		zhHans: "赋能工厂",
    		category: "economy"
    	}
    };
    var terms = {
    	shard: {
    		en: "Shard",
    		zhHans: "Shard"
    	},
    	cpu: {
    		en: "CPU",
    		zhHans: "CPU"
    	},
    	bucket: {
    		en: "Bucket",
    		zhHans: "CPU Bucket",
    		shortZh: "桶"
    	},
    	gcl: {
    		en: "Global Control Level (GCL)",
    		zhHans: "全局控制等级 (GCL)",
    		shortZh: "GCL"
    	},
    	gpl: {
    		en: "Global Power Level (GPL)",
    		zhHans: "全局 Power 等级 (GPL)",
    		shortZh: "GPL"
    	},
    	rcl: {
    		en: "Room Control Level (RCL)",
    		zhHans: "控制器等级 (RCL)",
    		shortZh: "RCL"
    	},
    	credits: {
    		en: "Credits",
    		zhHans: "信用点"
    	},
    	ttl: {
    		en: "Time to Live (TTL)",
    		zhHans: "剩余寿命",
    		shortZh: "TTL"
    	},
    	safeMode: {
    		en: "Safe Mode",
    		zhHans: "安全模式"
    	},
    	segment: {
    		en: "Segment",
    		zhHans: "存储段 (Segment)",
    		shortZh: "Segment"
    	},
    	room: {
    		en: "Room",
    		zhHans: "房间"
    	},
    	creep: {
    		en: "Creep",
    		zhHans: "creep"
    	},
    	powerCreep: {
    		en: "Power Creep",
    		zhHans: "Power Creep"
    	},
    	flag: {
    		en: "Flag",
    		zhHans: "旗帜"
    	},
    	constructionSite: {
    		en: "Construction Site",
    		zhHans: "建筑工地",
    		shortZh: "工地"
    	},
    	tick: {
    		en: "Tick",
    		zhHans: "Tick"
    	},
    	memory: {
    		en: "Memory",
    		zhHans: "内存 (Memory)",
    		shortZh: "Memory"
    	},
    	bodyPart: {
    		en: "Body Part",
    		zhHans: "身体部件",
    		shortZh: "部件"
    	},
    	fatigue: {
    		en: "Fatigue",
    		zhHans: "疲劳"
    	},
    	hits: {
    		en: "Hits",
    		zhHans: "耐久",
    		shortZh: "血量"
    	},
    	highway: {
    		en: "Highway",
    		zhHans: "高速公路"
    	},
    	sourceKeeperRoom: {
    		en: "Keeper Room (SK)",
    		zhHans: "守卫房 (SK)",
    		shortZh: "SK"
    	},
    	centerPortal: {
    		en: "Center Portal",
    		zhHans: "中心传送门"
    	},
    	noviceArea: {
    		en: "Novice Area",
    		zhHans: "新手区"
    	},
    	respawnArea: {
    		en: "Respawn Area",
    		zhHans: "重生区"
    	},
    	stronghold: {
    		en: "Stronghold",
    		zhHans: "要塞"
    	},
    	terrainPlain: {
    		en: "Plain",
    		zhHans: "平地"
    	},
    	terrainSwamp: {
    		en: "Swamp",
    		zhHans: "沼泽"
    	},
    	terrainWall: {
    		en: "Natural Wall",
    		zhHans: "天然墙壁",
    		shortZh: "自然墙"
    	},
    	reservation: {
    		en: "Reservation",
    		zhHans: "预订"
    	},
    	roomVisual: {
    		en: "RoomVisual",
    		zhHans: "房间视觉效果 (RoomVisual)",
    		shortZh: "RoomVisual"
    	},
    	mapVisual: {
    		en: "Map Visuals",
    		zhHans: "地图视觉效果",
    		shortZh: "MapVisual"
    	},
    	boost: {
    		en: "Boost",
    		zhHans: "强化"
    	},
    	marketFee: {
    		en: "Order Fee",
    		zhHans: "挂单手续费",
    		shortZh: "手续费"
    	},
    	freight: {
    		en: "Freight",
    		zhHans: "能量路费",
    		shortZh: "路费"
    	}
    };
    var glossary = {
    	resources: resources,
    	structures: structures,
    	powers: powers,
    	terms: terms
    };

    var resources$1 = glossary.resources;
    var structures$1 = glossary.structures;

    /**
     * 在房间面板中与资源/普通文案冲突，不作为通用建筑 code 匹配的键：
     * - energy：Store 与房间面板中是基础资源「能量」，而非 Dropped Energy
     * - resource：room.ts 中保留为「资源」（view-popup 与侧栏 heading 均有使用）
     */
    const SKIP_STRUCTURE_CODES = new Set(['energy', 'resource']);
    /**
     * 会污染全局普通文本的资源短码（单字母矿物由 category === 'mineral' 排除）
     */
    const UNSAFE_RESOURCE_CODES = new Set(['energy', 'power', 'ops', 'token', 'pixel']);
    const toTranslationContents = function (entries) {
        return Array.from(entries, ([from, to]) => ({
            'en-US': from,
            'zh-CN': to,
            'reuse': true
        }));
    };
    /**
     * 去掉词条中面向双语对照的尾部英文括号标注，保留网页端简洁译名
     */
    const formatResourceZh = function (entry) {
        return entry.zhHans.replace(/\s*\([^)]+\)$/, '');
    };
    /**
     * 从 screeps-glossary 派生建筑与房间对象词条（包含 code、英文名及网页端特例别名）
     */
    const getStructureTranslations = function () {
        const entries = new Map();
        Object.entries(structures$1).forEach(([code, entry]) => {
            if (!entry)
                return;
            if (!SKIP_STRUCTURE_CODES.has(code) && !entries.has(code)) {
                entries.set(code, entry.zhHans);
            }
            if (!entries.has(entry.en)) {
                entries.set(entry.en, entry.zhHans);
            }
        });
        // 网页端侧栏与面板使用的特例展示名
        if (!entries.has('Room Controller'))
            entries.set('Room Controller', '房间控制器');
        if (!entries.has('Source Keeper Lair')) {
            entries.set('Source Keeper Lair', structures$1.keeperLair.zhHans);
        }
        return toTranslationContents(entries);
    };
    /**
     * 从 screeps-glossary 派生市场与房间容器资源/商品词条（避开单字母矿码与短通用词）
     */
    const getResourceTranslations = function () {
        const entries = new Map();
        Object.entries(resources$1).forEach(([code, entry]) => {
            if (!entry)
                return;
            const zh = formatResourceZh(entry);
            if (!entries.has(entry.en)) {
                entries.set(entry.en, zh);
            }
            if (entry.category === 'mineral') {
                const mineralName = entry.en.replace(/\s*\([A-Z]\)$/, '');
                if (!entries.has(mineralName))
                    entries.set(mineralName, zh);
                return;
            }
            if (!UNSAFE_RESOURCE_CODES.has(code) && !entries.has(code)) {
                entries.set(code, zh);
            }
        });
        return toTranslationContents(entries);
    };

    const TIP_CONTENT = {
        'Inscreasing the <code>reusePath</code> option in the <code>Creep.moveTo</code> method helps saving CPU.': '提高 <code>Creep.moveTo</code> 方法中的 <code>reusePath</code> 参数有助于节省 CPU。',
        'Set up a grunt task to write scripts on your local machine and commit them to Screeps.': '设置一个 grunt（或者 rollup）任务来在本地编辑您的代码并将其提交到 Screeps。',
        'Each game action has a constant cost of 0.2 CPU.': '每个会影响游戏世界的动作都有 0.2 CPU 的固定成本。',
        'Towers can aim at any object in a room even through walls and obstacles.': '塔可以透过墙和障碍物瞄准同房间中的任何对象。',
        'Power banks appear only in neutral rooms that divide living sectors on the map.': 'Power Bank 只会出现在地图上分隔各个活跃分区的中立过道房间中。',
        'Modular architecture of a script will allow easy testing of individual functions in the simulator.': '脚本的模块化架构使得您可以在模拟器中轻松测试单个函数。',
        'Test various game scenarios in the simulator in order to be prepared for surprises.': '在模拟器中测试各种游戏场景，以应对随时可能发生的意外。',
        'Sources in neutral rooms have reduced capacity. Reserve or claim the room to restore it to full capacity.': '中立房间中能量源的容量较低。预订（reserve）或占领（claim）房间可以使其恢复到最大容量。',
        'To save your CPU, use less creeps of a larger size.': '生成数量更少、身体部件更多的 creep 来节省您的 CPU。',
        'Spawn extensions capacity increases on room levels 7 and 8.': 'RCL7 和 RCL8 将提升扩展的容量。',
        'Use towers to set up automatic defense of your room.': '使用塔来建立您房间的自动防御。',
        'If CPU limit raises, your script will execute only partially.': '如果运算量超过 CPU 限制，未执行的脚本将会被强行终止。',
        'Walking over swamps is 5 times slower compared to plain land.': '在沼泽上行走比平原慢 5 倍。',
        'Use loop architecture to save CPU on the logic you do not have to run each tick.': '可以把不需要每个 tick 都运行的逻辑放在 loop 之外执行。',
        'A tower’s effectiveness depends on the distance to the target.': '塔的工作效率取决于该塔到目标的距离。',
        'You can create any objects in the simulator to test your script.': '您可以在模拟器中创建任何对象来测试脚本。',
        'Unless you use up your CPU limit each tick, it is stored for future use.': '除非您每 tick 都用光了您的 CPU，不然没有用掉的部分会被存起来以备后续使用。',
        'Your CPU Limit depends on your Global Control Level.': '您的 CPU 上限取决于您的全局控制等级（GCL）。',
        'You can use more CPU than your CPU limit allows in short bursts.': '您的 CPU 使用量可以在短时间内超过您的 CPU 上限。（“短时间”取决于 CPU 桶中的余额）',
        'Energy in a storage can not be used to spawn creeps. Transfer it to a spawn or extensions instead.': '仓库里储存的能量不能直接用来孵化 creep，要先将能量转移到一个母巢或扩展中。',
        'The more body parts of one type a creep has, the greater its productivity.': '一个 creep 拥有的同类型身体部件越多，该类型对应的工作效率就越高。',
        'More spawns in a room allows building more creeps at a time.': '一个房间中存在的母巢越多，能同时孵化的 creep 也就越多。',
        'The more spawn extensions in a room, the more energy you can spend on building one creep.': '一个房间中的母巢和扩展越多，可以用来孵化单个 creep 的能量也就越多。',
        'You can address from your script only those rooms that contain your creeps or structures.': '只有房间中存在您的 creep 或者建筑时，您的代码才可以访问到它。',
        'Ramparts can be built not just on empty squares but on existing structures too.': '城墙不仅可以在空旷的地块上建造，还可以建造在已有的建筑上。',
        'Ramparts and walls initially have 1 hit point. Repair them after construction.': '城墙和墙最初仅有 1 点生命值（hit），记得在建造好后及时进行维修（repair）。',
        'It is too costly and senseless to maintain an army of military creeps in the peacetime.': '在和平时期维持一支由战斗 creep 组成的军队代价太高且毫无意义。',
        'Links can pass energy to other links at any point inside the same room.': 'link 可以将能量传递到同一房间内任何位置的其他 link。',
        'A good way to save CPU is caching often-used paths.': '缓存常用路径是节省 CPU 的好方法。',
        'While not destroyed, a rampart protects a creep or building on its square from any type of attack.': '只要一个城墙没有被摧毁，它就可以保护同地块上的 creep 或者建筑免受任何形式的攻击。',
        'The game is fully recorded, so you can see replay of any room for the past several days.': '游戏已经被完整录制，所以您可以随时回放过去几天发生的事情。',
        'The more small objects in the Memory, the more CPU spent on its parsing.': 'Memory 中的小对象越多，解析它们所消耗的 CPU 就越多。',
        'Use try/catch blocks in right places to avoid a complete halt of your script due to errors.': '在适当的位置使用 try/catch 代码块，以避免由异常导致的脚本崩溃。',
        'Respawning in a chosen room would automatically destroy all structures except walls and roads.': '在选定的房间重生会自动摧毁房间内除墙和道路以外的所有建筑。',
        'Creeps can miss each other if they walk towards each other simultaneously or follow step by step.': '两个相邻的 creep 如果同时相向移动，或者前后紧跟着移动，可能会彼此错过。',
        'If you want to play from scratch, you can always Respawn in a new room.': '如果您想从头开始玩，您可以随时在一个新房间里重生。',
        'You can output HTML content to the console, like links to rooms.': '您可以将 HTML 内容输出到控制台，例如一个跳转到指定房间的超链接。',
        'You can have as many rooms under your control as your Global Control Level.': '您可以控制的房间数与全局控制等级（GCL）一样多。',
        'You can apply <code>transfer</code> and <code>heal</code> to another player’s creep, and <code>transfer,</code> <code>build</code> and <code>repair</code> to others’ structures.': '您可以 <code>transfer</code> 和 <code>heal</code> 另一个玩家的 creep，以及 <code>transfer</code>、<code>build</code> 和 <code>repair</code> 其他玩家的建筑。',
        '<code>require</code> spends CPU depending on the size and complexity of the module loaded.': '<code>require</code> 所花费的 CPU 取决于要加载模块的大小及复杂度。',
        'Spawn extensions do not have to be placed near spawns, their range is the whole room.': '扩展不用放在母巢的边上，它们的有效范围是整个房间。',
        'You can speed up downgrading of hostile room controller by using <code>Creep.attackController</code> on it.': '您可以通过使用 <code>Creep.attackController</code> 方法来加速敌对房间控制器的降级。',
        'To output an object content into the console, use <code>JSON.stringify</code>.': '要将对象内容输出到控制台，请使用 <code>JSON.stringify</code>。',
        'Build roads to save on <code>MOVE</code> body parts of your creeps.': '建造道路可以让您的 creep 使用更少的 <code>MOVE</code> 部件。',
        'Always try to control as many rooms as your GCL allows. It will allow your colony to develop at the maximum speed.': '始终尝试控制 GCL 所允许的房间数量，这将可以使您的殖民地以最大的速率发展。',
        'A resource abandoned on the ground eventually vanishes.': '丢弃在地面上的资源最终将会消失。',
        'A creep can execute some commands simultaneously in one tick, for example <code>move</code>+<code>build</code>+<code>dropEnergy</code>.': '一个 creep 可以在同 tick 内同时执行多个不冲突命令，例如 <code>move</code>+<code>build</code>+<code>dropEnergy</code>。',
        'Walls, roads, and containers don’t belong to any player, so they should be searched with the help of <code>FIND_STRUCTURES</code>, not <code>FIND_MY_STRUCTURES</code>.': '墙、道路和容器不属于任何玩家，所以搜索它们需要使用 <code>FIND_STRUCTURES</code> 而不是 <code>FIND_MY_STRUCTURES</code> 常量。',
        'The <code>RANGED_ATTACK</code> body part is 3 times weaker than <code>ATTACK</code> and 2 times costlier at that.': '<code>RANGED_ATTACK</code> 身体部件的相对伤害是 <code>ATTACK</code> 部件的 1/3，但是其造价却是 <code>ATTACK</code> 的两倍。',
        'Use <code>Room.energyAvailable</code> and <code>Room.energyCapacityAvailable</code> to determine how much energy all the spawns and extensions in the room contain.': '使用 <code>Room.energyAvailable</code> 和 <code>Room.energyCapacityAvailable</code> 来确定房间中所有母巢和扩展包含多少能量及能量上限是多少。',
        'Observers allow to get the <code>Room</code> object for the rooms that have no objects of yours.': '观察器可以让您获取那些没有己方 creep 或建筑的房间所对应的 <code>Room</code> 对象。',
        'To control a room continuously, you need to upgrade your controller from time to time.': '想要持续控制一个房间，您需要经常升级您的房间控制器。',
        'The <code>Game.notify</code> function automatically groups identical messages using the specified interval.': '<code>Game.notify</code> 会按照指定的时间间隔自动合并相同的消息。',
        'Dead body parts have weight and generate fatigue as well.': '失效的身体部件仍有重量，也会产生疲劳。',
        'Use branches to test and debug your temporary code and also do backups.': '使用分支（branch）来测试和调试您的临时代码，并记得时刻进行备份。',
        'There is a keyword <code>debugger</code> in the simulator that stops your script in the browser.': '模拟器中有一个关键字 <code>debugger</code>，可以用于在浏览器中暂停脚本。',
        'Roads wear out as they are used, so don’t forget to repair them.': '道路（road）在使用中会逐渐磨损，因此请不要忘记对其进行修复（repair）。',
        'You can build and repair roads and containers in any rooms, even neutral ones.': '您可以在任何房间，哪怕是中立房间中建造和维修道路和容器。',
        'To prevent other players from seizing a neutral room you want, use <code>Creep.reserveController</code>.': '使用 <code>Creep.reserveController</code> 可以防止其他玩家占领您想要的中立房间。',
        'Creeps cannot move faster than 1 square per tick.': 'creep 的速度上限是 1 格/tick。',
        'Send emails to yourself with the function <code>Game.notify</code> to be aware of everything happening in the game.': '您可以通过使用 <code>Game.notify</code> 方法向自己发送电子邮件，以了解游戏中发生的一切。',
        'The <code>console.log</code> function of the simulator displays a live expandable object in the browser console.': '<code>console.log</code> 方法（在模拟器中）将在浏览器的控制台中同步显示可展开的 object 对象。',
        'Every creep dies after 1500 ticks, however you can prolong its life using the <code>Spawn.renewCreep</code> method.': '每个 creep 都会在 1500 tick 后死亡，然而您可以通过对其调用 <code>Spawn.renewCreep</code> 方法来延长它的寿命。',
        'The creep memory is saved upon death, so clear <code>Memory.creeps.*</code> to prevent overflowing.': 'creep 死亡后其内存依旧存在，所以请清除 <code>Memory.creeps.*</code> 以避免内存溢出。',
        'A creep with an <code>ATTACK</code> part automatically strikes back at every attacker by <code>ATTACK</code>.': '拥有 <code>ATTACK</code> 部件的 creep 会使用 <code>ATTACK</code> 自动反击每个攻击者。',
        'A spawn automatically replenishes itself with power until the energy in the room reaches 300 units.': '当房间中用于孵化的能量小于 300 时，母巢将会自动开始恢复能量，直到其能量等于 300 点。',
        'Leaderboards reset to zero each month, while your game process continues.': '排行榜每个月都会重置，您的游戏进度并不会受到影响。',
        'Use links to save on creep building and CPU.': '使用 Link 可以减少需要生产的 creep 数量并节省 CPU。',
        'Use storage to not lose surplus of mined resources.': '使用仓库来存储开采出来的过量资源。'
    };
    const tips = [
        { 'en-US': 'Do you want to turn off tips of the day?', 'zh-CN': '您想关闭每日提示吗？', 'reuse': true },
        { 'en-US': 'Tip of the day:', 'zh-CN': '每日提示：', 'reuse': true },
        { 'en-US': 'Don\'t show tips', 'zh-CN': '不再显示提示', 'reuse': true },
        { 'en-US': 'Next tip', 'zh-CN': '下一个提示', 'reuse': true },
        {
            'selector': '.tutorial-content > section > p > span',
            'zh-CN': translateMultiple(TIP_CONTENT),
            'reuse': true
        },
        {
            // 后面这个奇葩的"3个房间"是因为在 sidebar 中会有一个 /\d+ rooms/ 正则先将其翻译为中文，所以这里需要调整一下
            'en-US': /You cannot have more than 3 (rooms|个房间) in the Novice Area./,
            'zh-CN': '在新手区（Novice Area）中您最多可以控制 3 个房间。',
            'reuse': true
        }
    ];
    /**
     * 添加每日提示
     * 因为每日提示内容较多，并且不是每次都能看到，所以这里做成动态引入以提高性能
     */
    const getTips = function () {
        const tipTipOfTheDay = localStorage.getItem('tipTipOfTheDay');
        // 已经禁用了每日提示
        if (Number(tipTipOfTheDay) === -1)
            return [];
        // 如果还没看过每日提示，或者提示显示日期已经过了一天了，就添加每日提示内容
        if (!tipTipOfTheDay || Number(tipTipOfTheDay) + (24 * 60 * 60 * 1000) < new Date().getTime()) {
            return tips;
        }
        return [];
    };

    const CONSTRUCT_NOTICE = {
        'Choose location': '选择位置',
        'Place your spawn': '放置您的母巢'
    };
    const TOOLTIP_LABEL = {
        'World': '世界',
        'Room overview': '房间总览',
        'Replay room history': '回放房间录像',
        'View / Pan': '查看 / 拖动',
        'Create Flag': '创建旗帜',
        'Construct': '建造',
        'Customize': '自定义房间设置',
        'Pause&nbsp;tracking': '停止追踪',
        'Clear': '清空日志',
        'Main&nbsp;memory': '主内存',
        'Segments': '分段内存',
        'Hide side panel': '隐藏侧边栏',
        'Display options': '显示设置',
        'Place spawn': '放置母巢'
    };
    const content$3 = {
        hashs: ['#!/room', '#!/sim/custom', '#!/sim/survival', '#!/sim/tutorial/', '#!/history'],
        content: [
            // 禁止翻译代码、控制台、内存字段
            dontTranslate('.ace_editor'),
            dontTranslate('.console-messages-list'),
            dontTranslate('.memory-content'),
            dontTranslate('.memory-segment-content'),
            dontTranslate('form.console-input'),
            {
                'selector': 'div.tooltip.ng-scope.ng-isolate-scope > div.tooltip-inner.ng-binding',
                'zh-CN': (el) => {
                    const newContent = TOOLTIP_LABEL[el.innerHTML];
                    if (newContent) {
                        el.innerHTML = newContent;
                        // 某些中文的 tooltip 会每个字都换行，非常难看，所以指定一个宽度将其撑开
                        el.style.minWidth = `${18 * newContent.length}px`;
                    }
                },
                'reuse': true
            },
            {
                'en-US': 'The Controller in this room is already captured by another player. It seems that somebody has come here ahead of you. Please choose another room.',
                'zh-CN': '该房间的控制器已被另一位玩家占领。看起来有人比您先到了这里。请选择另一个房间。',
                'reuse': true
            },
            // 下方 Script 面板
            { 'en-US': 'Script', 'zh-CN': '脚本' },
            { 'en-US': 'Branch:', 'zh-CN': '分支：', 'reuse': true },
            { 'en-US': 'Modules', 'zh-CN': '模块', 'reuse': true },
            { 'en-US': 'Choose active branch:', 'zh-CN': '选择活动分支', 'reuse': true },
            { 'en-US': 'Add normal module', 'zh-CN': '添加普通模块', 'reuse': true },
            { 'en-US': 'Add binary module', 'zh-CN': '添加二进制模块', 'reuse': true },
            {
                'selector': 'section > section > div:nth-child(2) > div.modules-list > form > input',
                'zh-CN': (el) => {
                    el.placeholder = '输入新模块名称...';
                },
                'reuse': true
            },
            // // 下方 Console 面板
            { 'en-US': 'Console', 'zh-CN': '控制台' },
            // // 下方 Memory 面板
            { 'en-US': 'Memory', 'zh-CN': '内存' },
            // 为了放置内存字段被错误翻译，内存面板被整个禁止翻译了，所以这个也就用不到了
            // {
            //     'selector': 'div.tab-pane > .ng-scope > section > div:nth-child(2) > div > form > input',
            //     'zh-CN': (el: HTMLInputElement) => {
            //         el.placeholder = '添加新的内存监视路径，例如：creeps.John'
            //     }
            // },
            { 'en-US': 'SEGMENT #:', 'zh-CN': '片段 #:', 'reuse': true },
            { 'en-US': 'Sign:', 'zh-CN': '签名:', 'reuse': true },
            // 右侧 panel 名
            // 装扮面板
            { 'en-US': 'Decorations', 'zh-CN': '装饰' },
            { 'en-US': 'View in inventory', 'zh-CN': '在库存中查看' },
            { 'en-US': 'World Map', 'zh-CN': '世界地图' },
            // 入侵者面板
            { 'en-US': 'Invasion', 'zh-CN': '入侵' },
            { 'en-US': 'Type', 'zh-CN': '类型' },
            { 'en-US': 'Melee', 'zh-CN': '近战' },
            { 'en-US': 'Ranged', 'zh-CN': '远程' },
            { 'en-US': 'Healer', 'zh-CN': '治疗' },
            { 'en-US': 'Size', 'zh-CN': '大小' },
            { 'en-US': 'Small', 'zh-CN': '小型' },
            { 'en-US': 'Big', 'zh-CN': '大型' },
            { 'en-US': 'Boosted', 'zh-CN': '强化' },
            { 'en-US': 'Create an invader', 'zh-CN': '生成入侵者' },
            // 坐标面板
            { 'en-US': 'Cursor', 'zh-CN': '坐标' },
            { 'en-US': 'Terrain:', 'zh-CN': '地形：' },
            {
                'selector': '.cursor.ng-isolate-scope > div > div > div > span',
                'zh-CN': translateMultiple({
                    'plain': '平原（plain）',
                    'swamp': '沼泽（swamp）',
                    'wall': '墙（wall）'
                }),
                'protect': true,
                'reuse': true
            },
            // RoomObject 面板
            { 'en-US': 'Position:', 'zh-CN': '位置：', 'reuse': true },
            { 'en-US': 'Hits:', 'zh-CN': '生命值：', 'reuse': true },
            { 'en-US': 'Owner:', 'zh-CN': '所有者：', 'reuse': true },
            { 'en-US': 'Energy:', 'zh-CN': '能量：', 'reuse': true },
            { 'en-US': 'Cooldown:', 'zh-CN': '冷却：', 'reuse': true },
            { 'en-US': 'Decay in:', 'zh-CN': '剩余时间：', 'reuse': true },
            { 'en-US': 'Public:', 'zh-CN': '公开：', 'reuse': true },
            { 'en-US': 'Name:', 'zh-CN': '名称：', 'reuse': true },
            { 'en-US': 'Fatigue:', 'zh-CN': '疲劳：', 'reuse': true },
            { 'en-US': 'Time to live:', 'zh-CN': '剩余存活时间：', 'reuse': true },
            { 'en-US': 'Make public', 'zh-CN': '设为公开', 'reuse': true },
            { 'en-US': 'Make non-public', 'zh-CN': '设为不公开', 'reuse': true },
            { 'en-US': 'Notify me when attacked', 'zh-CN': '被攻击时通知我', 'reuse': true },
            { 'en-US': 'Destroy this structure', 'zh-CN': '摧毁该建筑', 'reuse': true },
            { 'en-US': 'Click again to confirm', 'zh-CN': '再次点击以确认', 'reuse': true },
            { 'en-US': 'Mineral:', 'zh-CN': '矿物：', 'reuse': true },
            { 'en-US': 'Density:', 'zh-CN': '储量：', 'reuse': true },
            { 'en-US': 'Amount:', 'zh-CN': '剩余量：', 'reuse': true },
            { 'en-US': 'Regeneration in:', 'zh-CN': '再生倒计时：', 'reuse': true },
            { 'en-US': 'Learn more', 'zh-CN': '了解更多', 'reuse': true },
            { 'en-US': 'Build an extractor here to mine this mineral deposit.', 'zh-CN': '在此建造一座矿机，以开采该矿藏。', 'reuse': true },
            { 'en-US': 'Level:', 'zh-CN': '等级：', 'reuse': true },
            { 'en-US': 'Safe modes available:', 'zh-CN': '可用安全模式：', 'reuse': true },
            { 'en-US': 'Downgrade in:', 'zh-CN': '降级倒计时：', 'reuse': true },
            { 'en-US': 'Power enabled:', 'zh-CN': '已启用 Power：', 'reuse': true },
            { 'en-US': 'Activate safe mode', 'zh-CN': '激活安全模式', 'reuse': true },
            { 'en-US': 'This action will consume 1 available safe mode activation. Proceed?', 'zh-CN': '这将会消耗掉一次安全模式激活次数，确定继续？', 'reuse': true },
            { 'en-US': 'Unclaim', 'zh-CN': '取消占领', 'reuse': true },
            // 建筑面板
            // 建筑
            { 'en-US': 'Construct', 'zh-CN': '建造', 'reuse': true },
            // 建筑过多弹窗
            {
                'en-US': 'You have too many construction sites. The maximum number of construction sites per player is 100.',
                'zh-CN': '您创建的建筑工地过多。每个玩家能够创建的建筑工地上限为 100。',
                'reuse': true
            },
            // 下方提示
            {
                'selector': 'g > text',
                'zh-CN': translateMultiple(CONSTRUCT_NOTICE),
                'reuse': true
            },
            { 'en-US': 'Available:', 'zh-CN': '可用：', 'reuse': true },
            { 'en-US': 'required', 'zh-CN': '需要', 'reuse': true },
            { 'en-US': 'No controller', 'zh-CN': '无控制器', 'reuse': true },
            { 'en-US': 'Ticks remaining', 'zh-CN': '剩余 tick', 'reuse': true },
            { 'en-US': 'ago', 'zh-CN': '前', 'reuse': true },
            // {
            //     'selector': 'div > div > div > button > .ng-scope > div',
            //     'zh-CN': (el: HTMLElement) => {
            //         el.innerHTML = el.innerHTML.replace('Available:', '可建造数:')
            //         el.innerHTML = el.innerHTML.replace('required', '')
            //         el.innerHTML = el.innerHTML.replace('RCL ', '要求RCL')
            //         el.innerHTML = el.innerHTML.replace('Available', '可建造')
            //         el.innerHTML = el.innerHTML.replace('No controller', '控制器无效')
            //     },
            //     'reuse': true
            // },
            // Spawn 建造弹窗
            { 'en-US': 'Create', 'zh-CN': '建造', 'reuse': true },
            { 'en-US': 'Enter name:', 'zh-CN': '输入名称', 'reuse': true },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            { 'en-US': 'OK', 'zh-CN': '确认', 'reuse': true },
            // 建筑描述
            { 'en-US': 'Contains additional energy which can be used by spawns for spawning bigger creeps.', 'zh-CN': '为母巢提供生产更大体型 creep 所需的额外储能空间。', 'reuse': true },
            { 'en-US': 'Decreases movement cost. Decays over time and requires repair.', 'zh-CN': '降低移动消耗。会随时间衰减，需要维修。', 'reuse': true },
            { 'en-US': 'Blocks movement of all creeps. Requires repair after construction.', 'zh-CN': '能够阻挡所有 creep。建造之后需要维护。', 'reuse': true },
            {
                'en-US': 'Defends creeps and structures on the same tile and blocks enemy movement. Decays over time and requires repair.',
                'zh-CN': '保护位于同一位置的 creep 及建筑，并阻挡敌人移动。会随时间衰减，需要维修。',
                'reuse': true
            },
            {
                'en-US': 'Remotely attacks or heals any creep in a room, or repairs a structure.',
                'zh-CN': '能够对同房间的任意 creep 进行远距离攻击或治疗，也可对建筑进行维护。',
                'reuse': true
            },
            { 'en-US': 'Stores up to 2,000 resource units. Decays over time and requires repair.', 'zh-CN': '能够存储 2,000 点资源。会随时间衰减，需要维修。', 'reuse': true },
            { 'en-US': 'Stores up to 1,000,000 resource units.', 'zh-CN': '能够存储 1,000,000 点资源。', 'reuse': true },
            { 'en-US': 'Remotely transfers energy to another Link in the same room.', 'zh-CN': '能够向同房间的 Link 远距离传送能量。', 'reuse': true },
            { 'en-US': 'Allows to mine a mineral deposit.', 'zh-CN': '允许玩家采集矿物。', 'reuse': true },
            { 'en-US': 'Produces mineral compounds and boosts creeps.', 'zh-CN': '能够制造矿物化合物并强化 creep。', 'reuse': true },
            { 'en-US': 'Sends any resources to a\u00A0Terminal in another room.', 'zh-CN': '能够向另一房间的终端发送任意资源。', 'reuse': true },
            { 'en-US': 'Produces trade commodities.', 'zh-CN': '能够生产可交易商品。', 'reuse': true },
            { 'en-US': 'Spawns creeps using energy contained in the room spawns and extensions.', 'zh-CN': '使用房间内母巢与扩展储备的能量生产 creep。', 'reuse': true },
            { 'en-US': 'Provides visibility into a distant room from your script.', 'zh-CN': '能够使您的脚本获取远处一房间的视野。', 'reuse': true },
            { 'en-US': 'Spawns power creeps with special unique powers.', 'zh-CN': '能够生产拥有特殊技能的 Power Creep。', 'reuse': true },
            { 'en-US': 'Launches a nuke to a distant room dealing huge damage to the landing area.', 'zh-CN': '能够向远处一房间发射核弹，对命中区域造成巨大伤害。', 'reuse': true },
            // 右侧面板相关提示
            {
                'selector': 'a.help.ng-scope',
                'zh-CN': (el) => {
                    el.setAttribute('title', '该控制器仅在降级倒计时达到最大值后才可升级（点击了解详情）');
                },
                'reuse': true
            },
            {
                'selector': 'div.damaged.ng-binding.ng-scope > a',
                'zh-CN': (el) => {
                    el.setAttribute('title', '通过升级控制器避免降级（点击了解详情）');
                },
                'reuse': true
            },
            // 建筑工地面板
            { 'en-US': 'Structure:', 'zh-CN': '建筑：', 'reuse': true },
            { 'en-US': 'Progress:', 'zh-CN': '进度：', 'reuse': true },
            { 'en-US': 'Remove construction site', 'zh-CN': '移除建筑工地', 'reuse': true },
            // creep 面板
            { 'en-US': 'Suicide', 'zh-CN': '自毁' },
            { 'en-US': 'View memory', 'zh-CN': '查看内存' },
            { 'en-US': 'Body', 'zh-CN': '部件' },
            // powercreep
            { 'en-US': 'Class:', 'zh-CN': '种类：', 'reuse': true },
            // 房间显示设置 
            { 'en-US': 'Show my names', 'zh-CN': '显示己方名称', 'reuse': true },
            { 'en-US': 'Show hostile names', 'zh-CN': '显示敌方名称', 'reuse': true },
            { 'en-US': 'Show flags', 'zh-CN': '显示旗帜（flag）', 'reuse': true },
            { 'en-US': 'Show flags names', 'zh-CN': '显示旗帜（flag）名称', 'reuse': true },
            { 'en-US': 'Show creeps speech', 'zh-CN': '显示 creep 的对话气泡', 'reuse': true },
            { 'en-US': 'Show visuals', 'zh-CN': '显示房间视觉效果（RoomVisual）。', 'reuse': true },
            { 'en-US': 'Lighting:', 'zh-CN': '光照：', 'reuse': true },
            { 'en-US': 'Swamp texture:', 'zh-CN': '沼泽纹理:', 'reuse': true },
            { 'en-US': 'Hardware acceleration (WebGL)', 'zh-CN': '硬件加速（WebGL）', 'reuse': true },
            { 'en-US': 'Show metrics', 'zh-CN': '显示相关参数', 'reuse': true },
            { 'en-US': 'HD resolution:', 'zh-CN': '高清显示设置:', 'reuse': true },
            { 'en-US': 'Upscaling (performance)', 'zh-CN': '升采样（性能优先）', 'reuse': true },
            { 'en-US': 'Native (quality)', 'zh-CN': '原生分辨率（画质优先）', 'reuse': true },
            { 'en-US': 'Normal', 'zh-CN': '正常', 'reuse': true },
            { 'en-US': 'Low', 'zh-CN': '低', 'reuse': true },
            { 'en-US': 'Disabled', 'zh-CN': '关闭', 'reuse': true },
            { 'en-US': 'Animated', 'zh-CN': '动态', 'reuse': true },
            { 'en-US': 'Static', 'zh-CN': '静态', 'reuse': true },
            // effect面板
            { 'en-US': 'Effects', 'zh-CN': '效果', 'reuse': true },
            // {
            //     'selector': 'div.effect-icon',
            //     'zh-CN': (el: HTMLElement) => {
            //         let text = el.getAttribute('title')
            //         text = text.replace('Ticks remaining', '剩余时长')
            //         el.setAttribute('title', text)
            //     },
            //     'reuse': true
            // },
            {
                'en-US': 'While this structure is alive, it will send invader creeps to all rooms in this sector. It also seems there are some valuable resources inside.',
                'zh-CN': '该建筑存在期间，会向本分区的所有房间派出入侵 creep。其内部似乎藏有珍贵资源。',
                'reuse': true
            },
            // 传送门面板
            { 'en-US': 'Inter-shard Portal', 'zh-CN': '跨 Shard 传送门', 'reuse': true },
            { 'en-US': 'Intra-shard Portal', 'zh-CN': 'Shard 内传送门', 'reuse': true },
            { 'en-US': 'Destination:', 'zh-CN': '目的地：', 'reuse': true },
            // controller
            { 'en-US': 'Reserved:', 'zh-CN': '预订：', 'reuse': true },
            // invader core
            { 'en-US': 'This structure is spawned by its parent nearby.', 'zh-CN': '该建筑由位于附近的父建筑生成', 'reuse': true },
            { 'en-US': 'Deploying in:', 'zh-CN': '剩余部署时间：', 'reuse': true },
            // invader core creep
            {
                'en-US': 'This creep is angry with your harvesting activity here. Its home is located somewhere in this sector.',
                'zh-CN': '您的采集行为激怒了这个 creep。它的出生点位于本分区的某个位置。',
                'reuse': true
            },
            // source keeper lair
            { 'en-US': 'Spawning in:', 'zh-CN': '生成倒计时：', 'reuse': true },
            // deposite
            { 'en-US': 'Deposit:', 'zh-CN': '沉积物：', 'reuse': true },
            { 'en-US': 'Last cooldown:', 'zh-CN': '上一次采集冷却：', 'reuse': true },
            // powerbank
            { 'en-US': 'Power:', 'zh-CN': 'Power：', 'reuse': true },
            { 'en-US': 'This structure emits bright light and splashes of sparks.', 'zh-CN': '这个建筑散发着亮光，飞溅出火星。', 'reuse': true },
            // tombstone
            { 'en-US': 'Death time:', 'zh-CN': '死亡时间：', 'reuse': true },
            // {
            //     'selector': 'div.ng-scope > div.ng-binding.ng-scope',
            //     'zh-CN': (el: HTMLElement) => {
            //         el.innerHTML = el.innerHTML.replace('ago', '之前')
            //     },
            //     'reuse': true
            // }
            // 旗帜放置面板
            { 'en-US': 'Change position', 'zh-CN': '修改位置', 'reuse': true },
            { 'en-US': 'Change color', 'zh-CN': '修改颜色', 'reuse': true },
            { 'en-US': 'Remove flag', 'zh-CN': '移除旗帜', 'reuse': true },
            { 'en-US': 'Color:', 'zh-CN': '主颜色：', 'reuse': true },
            { 'en-US': 'Secondary color:', 'zh-CN': '次颜色：', 'reuse': true },
            {
                'en-US': 'Flag with the same name already exists and will be overwritten!',
                'zh-CN': '相同名称的旗帜已存在，继续创建将覆盖原旗帜！',
                'reuse': true
            },
            // 对象面板 Store 标签 / 空状态
            { 'en-US': 'Store', 'zh-CN': '存储', 'reuse': true },
            { 'en-US': 'Empty', 'zh-CN': '空', 'reuse': true },
            // 建筑/对象类型名（统一来自 screeps-glossary）：
            // - 叠选 view-popup 使用原始 type（小写/camelCase），如 container、constructedWall
            // - 侧栏 aside-block heading 使用 Title Case（如 Factory、Power Spawn），CSS text-transform:uppercase 仅影响显示
            ...getStructureTranslations(),
            // energy 在 view-popup 中显示为 resource；侧栏 heading 为 Resource
            { 'en-US': 'resource', 'zh-CN': '资源', 'reuse': true },
            { 'en-US': 'Resource', 'zh-CN': '资源', 'reuse': true },
            // 资源与商品（来自 screeps-glossary）
            ...getResourceTranslations(),
            // ===== 2026-08 从 build.min.js 补充 =====
            // 新手引导 / 放置 spawn
            { 'en-US': 'Go to Novice Area', 'zh-CN': '前往新手区', 'reuse': true },
            { 'en-US': 'Go to Tutorial', 'zh-CN': '前往教程', 'reuse': true },
            { 'en-US': 'Place first spawn', 'zh-CN': '放置第一个母巢', 'reuse': true },
            { 'en-US': 'Before you start in the real World, we recommend you to take the Tutorial that explains the game basics and everything you are going to face step by step. Have you already taken the tutorial? ', 'zh-CN': '在正式开始之前，我们建议您先通过教程了解游戏基础与将要面对的种种挑战。您是否已经完成了教程？', 'reuse': true },
            { 'en-US': 'Yes, I have', 'zh-CN': '是的，已完成', 'reuse': true },
            { 'en-US': 'Source Keeper', 'zh-CN': 'Source Keeper', 'reuse': true },
            // 房间 / 建筑限制提示
            { 'en-US': 'It is not allowed to destroy a structure when hostile creeps are in the room.', 'zh-CN': '当房间中存在敌对 creep 时，不允许拆除建筑。', 'reuse': true },
            { 'en-US': 'There is a room in safe mode already. You can activate safe mode in only one room at the same time.', 'zh-CN': '已有房间处于安全模式中，同一时间只能在一个房间内激活安全模式。', 'reuse': true },
            { 'en-US': 'There is no Controller in this room. Controllers allow players capture rooms and build facilities in them. A room with no Controller cannot be captured. Please choose another room.', 'zh-CN': '该房间中没有控制器。控制器允许玩家占领房间并建造设施，没有控制器的房间无法被占领。请选择其他房间。', 'reuse': true },
            { 'en-US': 'There is no Controller in this room. Controllers allow players capture rooms and build facilities in them. Construction is impossible in this room.', 'zh-CN': '该房间中没有控制器。控制器允许玩家占领房间并建造设施。此房间中无法进行建造。', 'reuse': true },
            { 'en-US': 'This room is not available for settlement yet. Please choose another room.', 'zh-CN': '该房间暂不开放定居，请选择其他房间。', 'reuse': true },
            { 'en-US': 'You cannot create more than 10,000 flags.', 'zh-CN': '旗帜数量不能超过 10,000 个。', 'reuse': true },
            { 'en-US': 'RCL not enough', 'zh-CN': '房间控制等级不足', 'reuse': true },
            { 'en-US': "You don't have access to claim rooms on this shard.", 'zh-CN': '您没有权限在该 Shard 上占领房间。', 'reuse': true },
            { 'en-US': "You don't have access to spawn in this season world.", 'zh-CN': '您没有权限在此赛季世界中放置母巢。', 'reuse': true },
            { 'en-US': 'You must own or reserve this room to generate invaders.', 'zh-CN': '您必须拥有或预订该房间，才能生成入侵者。', 'reuse': true },
            {
                'en-US': 'This room is marked as Novice Area. Only players with Global Control Level < 4 can spawn here. Please choose another room.',
                'zh-CN': '该房间位于新手区。仅全局控制等级低于 4 的玩家可在此放置母巢。请选择其他房间。',
                'reuse': true
            },
            {
                'selector': '.modal-body, md-dialog-content, .md-dialog-content',
                'zh-CN': (el) => {
                    if (el.innerHTML.includes('build facilities in your own rooms only')) {
                        el.innerHTML = el.innerHTML
                            .replace('<p>You can build facilities in your own rooms only. In order to do that, you must claim the Controller of the room.</p>', '<p>您只能在自己的房间中建造设施。为此，您必须占领该房间的控制器。</p>')
                            .replace('Read more about territory control in <a target="_blank" href="http://docs.screeps.com/control.html" app-nw-external-link="">How to Play</a> articles.', '关于领地控制，请参阅 <a target="_blank" href="https://screeps-cn.gitee.io/control.html" app-nw-external-link="">游戏手册</a>。')
                            .replace('Read more about territory control in <a target="_blank" href="http://docs.screeps.com/control.html" app-nw-external-link>How to Play</a> articles.', '关于领地控制，请参阅 <a target="_blank" href="https://screeps-cn.gitee.io/control.html" app-nw-external-link>游戏手册</a>。');
                    }
                    if (el.innerHTML.includes('Room Controller Level of this room is insufficient')) {
                        el.innerHTML = el.innerHTML
                            .replace('<p>The Room Controller Level of this room is insufficient for building this facility. You have to upgrade your Controller to the needed level.</p>', '<p>该房间的房间控制等级不足以建造此设施。您需要将控制器升级到所需等级。</p>')
                            .replace('Read more about territory control in <a target="_blank" href="http://docs.screeps.com/control.html" app-nw-external-link="">How to Play</a> articles.', '关于领地控制，请参阅 <a target="_blank" href="https://screeps-cn.gitee.io/control.html" app-nw-external-link="">游戏手册</a>。')
                            .replace('Read more about territory control in <a target="_blank" href="http://docs.screeps.com/control.html" app-nw-external-link>How to Play</a> articles.', '关于领地控制，请参阅 <a target="_blank" href="https://screeps-cn.gitee.io/control.html" app-nw-external-link>游戏手册</a>。');
                    }
                    if (el.innerHTML.includes('settle a room outside the Novice Area')) {
                        el.innerHTML = el.innerHTML.replace(/<b>Warning![^<]*<\/b>\s*You are to settle a room outside the Novice Area! The <b>Novice Area<\/b> sector was created in order to protect novice players from fights with more skilled ones in the initial stages of the game\. By settling outside of it, you risk becoming an easy prey in the case you are not familiar with the game yet\.<br><br>Are you sure you want to found your colony here\?/, '<b>警告！</b>您即将在新手区外定居！<b>新手区（Novice Area）</b>用于保护新手玩家，避免在游戏初期与更有经验的玩家交战。如果您尚不熟悉游戏，在区外定居可能成为容易被攻击的目标。<br><br>确定要在此建立殖民地吗？');
                    }
                    if (el.innerHTML.includes('first room with your first spawn')) {
                        el.innerHTML = el.innerHTML
                            .replace('Congratulations!', '恭喜！')
                            .replace('This is your first room with your first spawn. This is where your expansion within the Screeps World gets started.', '这是您的第一个房间和第一座母巢，您在 Screeps 世界中的扩张将从这里开始。')
                            .replace(/Since you have just spawned, we have turned on <strong>safe mode<\/strong> in your room\. It means that no other creep will be able to use any harmful methods in this room\. Safe mode lasts 20,000 game ticks \(approx\. 15 hours depending on the tick duration\), so use this grace period to get familiarized with the game and <a([^>]*)>set up your own defenses<\/a>\./, '由于您刚刚放置母巢，我们已在房间中开启<strong>安全模式</strong>。这意味着其他 creep 无法在此房间使用任何有害方法。安全模式持续 20,000 个游戏 tick（约 15 小时，取决于 tick 时长），请利用这段宽限期熟悉游戏并<a$1>建立自己的防御</a>。')
                            .replace('Good luck and have fun scripting!', '祝您好运，玩得开心！');
                    }
                },
                'reuse': true,
                'ingnoreRepeatedCheck': true
            },
            { 'en-US': 'How to Play', 'zh-CN': '游戏手册', 'reuse': true },
            { 'en-US': 'Congratulations!', 'zh-CN': '恭喜！', 'reuse': true },
            { 'en-US': 'Good luck and have fun scripting!', 'zh-CN': '祝您好运，玩得开心！', 'reuse': true },
            {
                'en-US': 'The room should meet the following requirements:',
                'zh-CN': '房间需满足以下条件：',
                'reuse': true
            },
            {
                'en-US': 'Not occupied by another player. Has the Room Controller for you to capture.\nHas energy sources. Find any claimable room on the game map, enter it,\nand place your first spawn by clicking on any vacant square.',
                'zh-CN': '未被其他玩家占领，并有可供您占领的房间控制器。\n拥有能量源。请在游戏地图上找到任意可占领房间，进入后点击空地放置您的第一座母巢。',
                'reuse': true
            },
            // 脚本编辑器
            { 'en-US': 'Clone branch', 'zh-CN': '克隆分支', 'reuse': true },
            {
                'en-US': 'This branch will be cloned to the new branch. Please enter a new branch name:',
                'zh-CN': '该分支将被克隆到新分支，请输入新分支名称：',
                'reuse': true
            },
            {
                'selector': 'input[placeholder="Branch name"]',
                'zh-CN': (el) => el.setAttribute('placeholder', '分支名称'),
                'reuse': true
            },
            {
                'en-US': 'This pop-up editor is out of sync. Please re-open the editor.',
                'zh-CN': '此弹出式编辑器已不同步，请重新打开编辑器。',
                'reuse': true
            },
            {
                'selector': '.modal-body, md-dialog-content',
                'zh-CN': (el) => {
                    if (!el.innerHTML.includes('only 1 energy source'))
                        return;
                    el.innerHTML = el.innerHTML.replace('There is only 1 energy source in this room. It may create a resource deficit when developing your new colony. We recommend to choose a room with 2 energy sources for your first start in the game.<br><br>Do you really want to place your spawn in this room?', '该房间只有 1 个能量源。在发展新殖民地时可能会造成资源短缺。我们建议首次开局选择拥有 2 个能量源的房间。<br><br>您确定要在此房间放置母巢吗？');
                },
                'reuse': true,
                'ingnoreRepeatedCheck': true
            },
            { 'en-US': 'A branch with this name already exists and will be overwritten!', 'zh-CN': '同名分支已存在，将被覆盖！', 'reuse': true },
            { 'en-US': 'You cannot create more than 30 branches. Please remove some existing branches to clone this branch.', 'zh-CN': '分支数量不能超过 30 个，请先删除部分分支再克隆。', 'reuse': true },
            { 'en-US': 'You have unsaved changes in your current branch! It will be lost if you switch to another branch. Proceed?', 'zh-CN': '当前分支有未保存的修改！切换分支将丢失这些修改，确定继续吗？', 'reuse': true },
            { 'en-US': 'Your remote scripts have been changed. Do you want to replace scripts on your local file system with the remote scripts?', 'zh-CN': '远程脚本已变更，是否用远程脚本替换本地文件系统中的脚本？', 'reuse': true },
            { 'en-US': 'Your remote scripts have been changed. Do you want to replace scripts on your local file system with the remote scripts? Your local changes will be LOST!', 'zh-CN': '远程脚本已变更，是否用远程脚本替换本地文件系统中的脚本？您的本地修改将丢失！', 'reuse': true },
            { 'en-US': 'Your script is not responding. Do you want to terminate it?', 'zh-CN': '您的脚本无响应，是否终止它？', 'reuse': true },
            { 'en-US': 'Not Responding', 'zh-CN': '无响应', 'reuse': true },
            { 'en-US': 'Incorrect memory path', 'zh-CN': '内存路径不正确', 'reuse': true },
            { 'en-US': 'Data length has exceeded 100 KB limit.', 'zh-CN': '数据长度超过 100 KB 限制。', 'reuse': true },
            { 'en-US': 'Always replace without asking', 'zh-CN': '总是直接替换，不再询问', 'reuse': true },
            { 'en-US': 'This action cannot be undone! Are you sure?', 'zh-CN': '该操作无法撤销！确定要继续吗？', 'reuse': true },
            // 创建 creep 对话框
            { 'en-US': 'Create Creep', 'zh-CN': '创建 creep', 'reuse': true },
            { 'en-US': 'Body:', 'zh-CN': '身体：', 'reuse': true },
            {
                'selector': 'input[placeholder="Name"]',
                'zh-CN': (el) => el.setAttribute('placeholder', '名称'),
                'reuse': true
            },
            {
                'selector': '[title="Hide/show (Alt+Enter)"]',
                'zh-CN': (el) => el.setAttribute('title', '隐藏/显示（Alt+Enter）'),
                'reuse': true
            },
            {
                'selector': '[title="New window"]',
                'zh-CN': (el) => el.setAttribute('title', '新窗口'),
                'reuse': true
            },
            // 竞技场激活
            { 'en-US': 'The Arena Mode activation', 'zh-CN': '竞技场模式激活', 'reuse': true },
            {
                'en-US': 'For testing purposes, we have temporary limited access only to the',
                'zh-CN': '出于测试目的，目前仅对 ',
                'reuse': true
            },
            { 'en-US': 'Indiegogo campaign', 'zh-CN': 'Indiegogo 众筹', 'reuse': true },
            {
                'en-US': 'backers. Please enter your activation code sent at your email here:',
                'zh-CN': ' 的支持者开放。请在此输入发送到您邮箱的激活码：',
                'reuse': true
            },
            {
                'en-US': 'If you did not fund the campaign, but feel that you still have to access the Arena, please email us at',
                'zh-CN': '如果您并未参与众筹，但仍认为自己应获得竞技场访问权限，请发邮件至',
                'reuse': true
            },
            ...getTips()
        ]
    };

    const content$4 = {
        hashs: ['#!/sim/custom', '#!/sim/survival', '#!/sim/tutorial/'],
        content: [
            // 自定义面板
            { 'en-US': 'Customize', 'zh-CN': '自定义房间设置', 'reuse': true },
            { 'en-US': 'Choose action:', 'zh-CN': '选择操作：', 'reuse': true },
            { 'en-US': 'Erase', 'zh-CN': '清除目标', 'reuse': true },
            // 建筑列表里也会被翻译，会有点怪，暂时不用
            // { 'en-US': 'Wall', 'zh-CN': 'Wall 地形', 'reuse': true },
            // { 'en-US': 'C. Wall', 'zh-CN': 'Wall 建筑', 'reuse': true },
            // 练习/模拟房间面板
            // ticks速度调整面板
            { 'en-US': 'Simulation Room', 'zh-CN': '模拟器房间', 'reuse': true },
            // {
            //     'selector': 'div.speed.ng-scope > span.ng-binding',
            //     'zh-CN': (el: HTMLElement) => {
            //         el.innerHTML = el.innerHTML.replace('Speed', '速度(Speed)')
            //     },
            //     'reuse': true
            // },
            { 'en-US': 'Leave simulation', 'zh-CN': '退出模拟器', 'reuse': true },
            // 玩家控制权面板
            { 'en-US': 'Player Control', 'zh-CN': '玩家控制', 'reuse': true },
            { 'en-US': 'Player 2', 'zh-CN': '玩家2', 'reuse': true },
            // 模拟器 controller
            { 'en-US': 'Increase level', 'zh-CN': '提升等级', 'reuse': true },
            { 'en-US': 'Decrease level', 'zh-CN': '降低等级', 'reuse': true }
        ]
    };

    const content$5 = {
        hashs: ['#!/sim/tutorial'],
        content: [
            // 在 simTab 页里已经翻译了主要的标题文本，所以这里不再重复翻译
            { 'en-US': 'View scripts on GitHub', 'zh-CN': '在 GitHub 上查看代码' },
            { 'en-US': 'Game UI and basic scripting', 'zh-CN': '游戏 UI 与基础编程', 'reuse': true },
            { 'en-US': 'Upgrading controller', 'zh-CN': '升级控制器', 'reuse': true },
            { 'en-US': 'Building structures', 'zh-CN': '建造建筑', 'reuse': true },
            { 'en-US': 'Auto-spawning creeps', 'zh-CN': '自动生成 creep', 'reuse': true },
            { 'en-US': 'Defending your room', 'zh-CN': '防御您的房间', 'reuse': true },
            { 'en-US': 'Don\'t know how to code in JavaScript?', 'zh-CN': '不知道如何编写 JavaScript 代码？', 'reuse': true },
            { 'en-US': 'Check out this free interactive course!', 'zh-CN': '看看这个免费的互动教程！', 'reuse': true },
            { 'en-US': 'Ok', 'zh-CN': '确定', 'reuse': true },
            // 重玩章节提示，因为里边包含动态字符串（章节名），所以这里用选择器拿到并翻译
            {
                'selector': 'app-dlg-confirm > app-confirm > main > p',
                'zh-CN': (el) => {
                    const oldContent = trim(el.innerHTML);
                    if (!oldContent.startsWith('This will remove your existing code from the'))
                        return;
                    const tutorialName = oldContent.match(/"tutorial-\d{1,}"/g);
                    el.innerHTML = `这将会移除 ${tutorialName} 分支上现存的代码，确定要重新开始这一教程部分吗？`;
                },
                'reuse': true
            }
        ]
    };

    /**
     * 翻译 Objective 元素
     *
     * 目标元素（Objective）是指教程中加粗的文本，分为以下两种：
     * - 目标型元素：指示下一步应该做什么（例如：点击控制台面板）
     * - 文档型元素：一个列表，列出了相关的文档
     *
     * @param contents 正文替换内容
     * @param linkHrefs 链接替换内容
     * @returns 用于翻译 Objective 元素的内容
     */
    const getObjectiveTranslationContent = function (contents, linkHrefs) {
        const contentsIndex = Object.keys(contents);
        return [
            // 翻译所有行动目标，注意这里的选择器是目标元素最前面的小箭头，向右的就作为行动目标解析
            {
                'selector': '.objective > .fa-caret-right',
                'zh-CN': (el) => {
                    // 获取到原始对象
                    const objectiveEl = el.parentElement;
                    // 倒叙匹配翻译文本，因为前面有个小箭头，匹配起来会更浪费性能
                    const targetContentKey = contentsIndex.find(key => trim(objectiveEl.innerHTML).endsWith(key));
                    if (!targetContentKey)
                        return;
                    // 匹配成功，进行翻译，这里是肯定能取到值的，因为 targetContentKey 一定是 contents 的键
                    const newContent = contents[targetContentKey];
                    objectiveEl.innerHTML = objectiveEl.innerHTML.replace(targetContentKey, newContent);
                },
                'reuse': true,
                // 因为这里 selector 获取的是前面的小箭头，而这个是不会变的，所以需要跳过查重检查
                'ingnoreRepeatedCheck': true
            },
            // 翻译所有文档目标，注意这里的选择器是目标元素最前面的小箭头，向下的就作为文档目标解析
            {
                'selector': '.objective a',
                'zh-CN': (el) => {
                    // 翻译链接文本
                    const newContent = contents[trim(el.innerHTML)];
                    if (newContent)
                        el.innerHTML = newContent;
                    // 翻译链接网址
                    const newHref = linkHrefs[el.href];
                    if (newHref)
                        el.href = newHref;
                },
                'reuse': true
            }
        ];
    };
    /**
     * 获取每个教程章节中都包含的 UI 翻译内容
     */
    const getBaseUIContent = function () {
        return [
            { 'en-US': 'Back', 'zh-CN': '返回', 'reuse': true },
            { 'en-US': 'Start', 'zh-CN': '开始', 'reuse': true },
            { 'en-US': 'Next', 'zh-CN': '下一步', 'reuse': true },
            { 'en-US': 'Got it', 'zh-CN': '明白了', 'reuse': true },
            { 'en-US': 'Code', 'zh-CN': '代码', 'reuse': true },
            { 'en-US': 'Stay', 'zh-CN': '留在这里', 'reuse': true },
            { 'en-US': 'Documentation:', 'zh-CN': '文档：', 'reuse': true }
        ];
    };

    /**
     * 教程正文
     */
    const TUTORIAL_CONTENT = {
        'This tutorial will help you learn basic game concepts step by step.\nYou can take it later, but we strongly advise you to do it now, before you start a real game.': '这个教程将帮助您一步步地了解这个游戏的基础概念。您可以稍后再进行这个教程，但是我们强烈建议您在开始真正的游戏前先来试试手。',
        'If you experience any performance issues, please note that Screeps is best played in Chrome browser.': '如果您遇到任何性能问题，请注意，使用 Chrome 浏览器可以获得最佳的 Screeps 游戏体验。',
        'Screeps is a game for programmers. If you don\'t know how to code in JavaScript, check out this&nbsp;<a app-nw-external-link="" href="https://codecademy.com/learn/javascript" target="_blank">free interactive course</a>.': 'Screeps 是一个为程序员们设计的游戏，如果您不知道如何编写 JavaScript 代码，来试试这个 <a app-nw-external-link="" href="https://codecademy.com/learn/javascript" target="_blank">免费的交互式课程</a>',
        'Remember that if you accidentally close a hint window in the tutorial, you can always open it again with this button.': '请记住，如果您不小心关闭了教程中的提示窗口，只需要点一下这个按钮就能重新打开它。',
        'Let\'s begin. This is a playing field called a "room". In the real game, rooms are connected to each other with\nexits, but in the simulation mode only one room is available to you.': '让我们开始吧！这是一个被称为 “房间（room）” 的游戏窗口，在实际游戏中，房间会通过出口（exit）与其他房间相连，但是在模拟模式下，只有一个房间可以供您使用。',
        'The object in the center of the screen is your first spawn, your colony center.': '屏幕中心的这个小东西是您的第一个母巢，它是您的殖民地核心。',
        'You play by writing code in the panel in the bottom of the screen.': '您将通过在屏幕底部的面板中编写代码来进行游戏。',
        'You can enter your code in this field. It will run once.': '您可以通过在这个输入框中输入代码来执行它，代码只会运行一次。',
        'Your command returns a response (or execution error) in the console below. All output is duplicated into your browser console (<strong>Ctrl+Shift+J</strong>) where you can expand objects for debugging purposes.\nYou can open and close the bottom panel by pressing <strong>Alt+Enter</strong>.': '您的命令在下面的控制台中返回响应（或执行错误）。所有日志都同步复制到了浏览器的控制台中（<strong>Ctrl+Shift+J</strong>）中，您可以在其中展开对象以更好的进行调试。您可以通过按下 <strong>Alt+Enter</strong> 打开和关闭底部面板。',
        'Now we\'ll write something real.': '现在，让我们写点真正的代码。',
        'Your spawn creates new units called "creeps" by its method <code>spawnCreep</code>.\nUsage of this method is described in the <a href="http://docs.screeps.com" app-nw-external-link="" target="_blank">documentation</a>. Each creep has a name and certain body parts that give it\nvarious skills.': '您的母巢可以通过 <code>spawnCreep</code> 方法创建名为 “creep” 的新单位。可以在 <a href="https://screeps-cn.gitee.io/index.html" app-nw-external-link="" target="_blank">本文档</a> 中找到该方法的介绍。每个 creep 都有一个名字（name）和一定量的身体部件（body part），不同的身体部件会带来不同的能力。',
        'You can address your spawn by its name the following way: <code>Game.spawns[\'Spawn1\']</code>.': '您可以使用母巢的名字来获取到它，就像这样：<code>Game.spawns[\'Spawn1\']</code>。',
        'Great! You now have a creep with the name "Harvester1" that you can control.': '棒极了！您现在拥有了一个名为 “Harvester1” 的 creep，您可以控制它做很多事情。',
        'You can see all the characteristics of your creep (or other objects) by utilizing the "View" action.': '通过 “查看” 功能，您可以看到您 creep（或者其他任何对象）的所有属性。',
        'Here you can see the characteristics of the object you are now looking at.\nValues of each characteristic and functions of body parts are described in the documentation.': '在这里您可以看到选中对象的属性。每个属性的值和身体部件的功能都可以在文档中找到相关介绍。',
        'It is time to put the creep to work! This yellow square is an energy source — a valuable game resource.\nIt can be harvested by creeps with one or more <code>WORK</code> body parts and transported to the spawn by creeps with <code>CARRY</code> parts.': '现在是时候让这个 creep 去工作了！这个黄色小方块是一个能量源（Source） —— 一种宝贵的游戏资源。它可以被带有一个或多个 <code>WORK</code> 身体部件的 creep 采集，并由带有 <code>CARRY</code> 部件的 creep 运送到母巢。',
        'To give your creep a permanently working command, the console is not enough, since we want the creep to work all the time.\nSo we\'ll be using the Script tab rather than the console.': '要给您的 creep 设置一个永久工作指令光靠控制台是不够的，因为我们更希望 creep 可以一直工作下去。所以我们将使用脚本面板而不是控制台。',
        'Here you can write scripts that will run on a permanent basis, each game tick in a loop.\nIt allows writing constantly working programs to control behaviour of your creeps which will work even while you\nare offline (in the real game only, not the Simulation Room mode).': '您在这里写下的代码每个游戏 tick 都会执行一遍。所以您可以编写一段持续工作的程序来让 creep 一直干活，哪怕您已经离线了（仅就实际游戏而言，对于模拟模式并不生效）。',
        'To commit a script to the game so it can run, use this button or <strong>Ctrl+Enter</strong>.': '使用此按钮或按 <strong>Ctrl+Enter</strong> 向游戏提交脚本，使其开始运行。',
        'The code for each Tutorial section is created in its own branch. You can view code from these branches for\nfurther use in your scripts.': '每个教程章节的代码都会创建并保存到独有的分支中。您可以从这些分支中查看代码以便以后使用。',
        'To send a creep to harvest energy, you need to use the methods described in the documentation section below.\nCommands will be passed each game tick. The <code>harvest</code> method requires that the energy source is adjacent to the creep.': '想让 creep 去采集能量，您需要使用下面 “文档” 小节中介绍的方法，这些指令每个游戏 tick 都会被执行。而 <code>harvest</code> 方法则需要在 creep 相邻的位置上有一个能量源。',
        'You give orders to a creep by its name this way: <code>Game.creeps[\'Harvester1\']</code>.\nUse the <code>FIND_SOURCES</code> constant as an argument to the <code>Room.find</code> method.': '您可以通过 creep 的名字来获取到它并对其下达命令，就像这样：<code>Game.creeps[\'Harvester1\']</code>。把 <code>FIND_SOURCES</code> 常量作为参数传递给 <code>Room.find</code> 方法，就可以找到房间中的能量源。',
        'A bubbling yellow spot inside the creep means that it has started collecting energy from the source.': 'creep 身体里逐渐变大的黄色圆点代表它已经开始从能量源中采集能量了。',
        'To make the creep transfer energy back to the spawn, you need to use the method\n<code>Creep.transfer</code>.\nHowever, remember that it should be done when the creep is next to the spawn, so the creep needs to walk back.': '想要让 creep 把能量运送回母巢，您需要使用 <code>Creep.transfer</code> 方法。但是请记住，这个方法只有在 creep 和母巢相邻的时候才能正确执行，所以需要让 creep 先走回来。',
        'If you modify the code by adding the check <code>.store.getFreeCapacity()&nbsp;&gt;&nbsp;0</code> to the creep,\nit will be able to go back and forth on its own, giving energy to the spawn and returning to the source.': '当您把 <code>.store.getFreeCapacity()&nbsp;&gt;&nbsp;0</code> 作为检查条件添加到代码里时，creep 应该就可以自己一步步的把能量搬运回母巢然后走回能量源。',
        'Great! This creep will now work as a harvester until it dies. Remember that almost any creep has a life cycle of 1500\ngame ticks, then it "ages" and dies (this behavior is disabled in the Tutorial).': '太好了！现在这个 creep 将会一直作为采集者（harvester）工作直到死亡。请记住，几乎所有的 creep 都有 1500 游戏 tick 的生命周期，在此之后它就会“老去”然后死亡（这个设定在本教程中并不生效）。',
        'Let\'s create another worker creep to help the first one. It will cost another 200 energy units, so you may\nneed to wait until your harvester collects enough energy. The <code>spawnCreep</code> method will return an\nerror code <code>ERR_NOT_ENOUGH_ENERGY</code> (-6) until then.': '让我们孵化新的 creep 来帮助第一个。这会消耗掉 200 点能量，所以您可能需要等到采集单位收集到足够的能量。<code>spawnCreep</code> 方法会返回错误码 <code>ERR_NOT_ENOUGH_ENERGY</code>（-6）直到您能量足够为止。',
        'Remember: to execute code once just type it in the "Console" tab.': '请记住：想要执行一次性的代码的话，直接在 “控制台” 面板中输入就可以了。',
        'The second creep is ready, but it won\'t move until we include it into the program.': '第二个 creep 已经就绪了，但是它现在还不会动，所以我们需要将其添加进我们的程序。',
        'To set the behavior of both creeps we could just duplicate the entire script for the second one,\nbut it\'s much better to use the <code>for</code> loop against all the screeps in <code>Game.creeps</code>.': '想要给所有的 creep 都设置行为，只需要把整个脚本为新的 creep 复制一遍就好了，但是更好的做法是使用 <code>for</code> 循环来遍历 <code>Game.creeps</code> 中的所有 creep。',
        'Now let\'s improve our code by taking the workers\' behavior out into a separate <em>module</em>. Create a module called <code>role.harvester</code>\nwith the help of the Modules section on the left of the script editor and define a <code>run</code> function inside the <code>module.exports</code> object,\ncontaining the creep behavior.': '现在，让我们把工作单位的行为逻辑封装到一个单独的 <em>module</em> 里来改善我们的代码。使用模块功能创建一个名为 <code>role.harvester</code> 的模块，您可以在脚本编辑器的左侧找到它。然后在 <code>module.exports</code> 对象中定义一个 <code>run</code> 函数来存放 creep 的行为逻辑。',
        'Now you can rewrite the main module code, leaving only the loop and a call to your new module by the method\n<code>require(\'role.harvester\')</code>.': '现在，您可以重写 main 模块的代码，只留下 loop 函数，并通过 <code>require(\'role.harvester\')</code> 方法调用您的新模块。',
        'It\'s much better now!': '现在看起来好多了！',
        'By adding new roles and modules to your creeps this way, you can control and manage the work of many creeps.\nIn the next Tutorial section, we’ll develop a new creep role.': '通过这种方法向您的 creep 添加新的角色和模块，由此控制和管理众多 creep 的工作。在下一节里，我们将开发一个新的 creep 角色。'
    };
    /**
     * 行动目标文本
     */
    const OBJECTIVE_CONTENT = {
        'Game world': '游戏世界',
        'Your colony': '您的殖民地',
        'Game object': '游戏对象',
        'Scripting basics': '脚本基础',
        'Create a worker creep with the body array <code>[WORK,CARRY,MOVE]</code> and name <code>Harvester1</code> (the name is important for the tutorial!).\nYou can type the code in the console yourself or copy&nbsp;&amp;&nbsp;paste the hint below.': '创建一个身体部件为 <code>[WORK,CARRY,MOVE]</code> 并且名字叫做 <code>Harvester1</code>（这个名字对本教程来说非常重要！）的工人 creep。您可以自己在控制台中输入这些代码，或者复制&nbsp;&amp;&nbsp;粘贴下面的提示。',
        'Hide the editor panel with <strong>Alt+Enter</strong> and select your creep with the help of the "View" action.': '按下 <strong>Alt+Enter</strong> 键来隐藏编辑器面板并在 “查看” 功能下选中您的 creep',
        'Click the "Console" tab.': '点击 “控制台” 面板。',
        'Type anything in this field and press Enter.': '在这里随便输点什么然后按回车键。',
        'Click the "Script" tab.': '点击 “脚本” 面板。',
        'Send your creep to harvest energy by typing code in the "Script" tab.': '通过在 “脚本” 面板中键入代码来让您的 creep 前去采集能量。',
        'Extend the creep program so that it can transfer harvested energy to the spawn and return back to work.': '拓展您的 creep 程序，使其可以将采集到的能量运送（transfer）回母巢中并重新开始工作。',
        'Spawn a second creep with the body <code>[WORK,CARRY,MOVE]</code> and name <code>Harvester2</code>.': '孵化第二个 creep，其身体部件为 <code>[WORK,CARRY,MOVE]</code> 并命名为 <code>Harvester2</code>。',
        'Expand your program to both the creeps.': '拓展您的程序，使其可以适用到所有 creep 上。',
        'Create a <code>role.harvester</code> module.': '创建 <code>role.harvester</code> 模块。',
        'Organizing scripts using modules': '使用模块组织代码',
        'Include the <code>role.harvester</code> module in the main module.': '将 <code>role.harvester</code> 模块引入到 main 模块中。'
    };
    /**
     * 帮助文档更换
     */
    const OBJECTIVE_LINK = {
        'http://docs.screeps.com/introduction.html#Game-world': `${DOCUMENT_CN}/introduction.html#%E6%B8%B8%E6%88%8F%E4%B8%96%E7%95%8C`,
        'http://docs.screeps.com/introduction.html#Your-colony': `${DOCUMENT_CN}/introduction.html#%E5%B1%9E%E5%9C%B0%EF%BC%88Colony%EF%BC%89`,
        'http://docs.screeps.com/creeps.html': `${DOCUMENT_CN}/creeps.html`,
        'http://docs.screeps.com/global-objects.html#Game-object': `${DOCUMENT_CN}/global-objects.html#Game-%E5%AF%B9%E8%B1%A1`,
        'http://docs.screeps.com/api/#StructureSpawn.spawnCreep': `${DOCUMENT_CN}/api/#StructureSpawn.spawnCreep`,
        'http://docs.screeps.com/scripting-basics.html': `${DOCUMENT_CN}/scripting-basics.html`,
        'http://docs.screeps.com/api/#Game.creeps': `${DOCUMENT_CN}/api/#Game.creeps`,
        'http://docs.screeps.com/api/#RoomObject.room': `${DOCUMENT_CN}/api/#RoomObject.room`,
        'http://docs.screeps.com/api/#Room.find': `${DOCUMENT_CN}/api/#Room.find`,
        'http://docs.screeps.com/api/#Creep.moveTo': `${DOCUMENT_CN}/api/#Creep.moveTo`,
        'http://docs.screeps.com/api/#Creep.harvest': `${DOCUMENT_CN}/api/#Creep.harvest`,
        'http://docs.screeps.com/modules.html': `${DOCUMENT_CN}/modules.html`,
        'http://docs.screeps.com/api/#Creep.store': `${DOCUMENT_CN}/api/#Creep.store`,
        'http://docs.screeps.com/api/#Creep.transfer': `${DOCUMENT_CN}/api/#Creep.transfer`
    };
    const content$6 = {
        hashs: ['#!/sim/tutorial/1'],
        content: [
            ...getBaseUIContent(),
            { 'en-US': 'Next section', 'zh-CN': '下一节', 'reuse': true },
            { 'en-US': 'Welcome to Screeps!', 'zh-CN': '欢迎来到 Screeps！', 'reuse': true },
            { 'en-US': 'JavaScript Reference:', 'zh-CN': 'JavaScript 参考：', 'reuse': true },
            // 翻译所有教程文本
            {
                'selector': '.tutorial-content.ng-scope > section > p',
                'zh-CN': translateMultiple(TUTORIAL_CONTENT),
                'reuse': true
            },
            // 翻译所有目标文本
            ...getObjectiveTranslationContent(OBJECTIVE_CONTENT, OBJECTIVE_LINK)
        ]
    };

    /**
     * 教程正文
     */
    const TUTORIAL_CONTENT$1 = {
        'In this Tutorial section we’ll talk about a key strategic object in your room: <strong>Room Controller</strong>.\nBy controlling this invincible structure you can build facilities in the room.\nThe higher the controller level, the more structures available to build.': '在本教程部分中，我们将来介绍您房间中的重要战略目标：<strong>房间控制器</strong>（controller）。控制这个不可摧毁的小东西将允许您在房间中建造建筑。控制器的等级越高，允许建造的建筑就越多。',
        'You will need a new worker creep to upgrade your controller level. Let\'s call it "Upgrader1".\nIn following sections we\'ll discuss how to create creeps automatically, but for now let\'s send a\ncommand manually to the console.': '您将需要一个新 creep 工作单位去升级您的控制器等级，让我们称其为 “Upgrader1”。在接下来的章节中我们将介绍如何自动创建 creep，但是现在让我们还是和之前一样在控制台中输入下面的命令。',
        'Creep "Upgrader1" went to perform the same task as the harvester, but we don\'t want it to. We need to differentiate creep roles.': 'creep “Upgrader1” 将执行和 harvester 相同的任务，但是我们并不想让它这么做。我们需要一个不同的 creep 角色（role）。',
        'To do that, we need to utilize the <code>memory</code> property of each creep that allows writing custom information\ninto the creep\'s "memory". Let\'s do this to assign different roles to our creeps.': '为此，我们需要利用每个 creep 都有的 <code>memory</code> 属性，该属性允许在 creep 的“内存”中写入自定义信息。这样，我们就可以给 creep 分配不同的角色。',
        'All your stored memory is accessible via the global <code>Memory</code> object. You can use it any way you like.': '您储存的所有内存信息都可以通过全局对象 <code>Memory</code> 访问。您可以按任意方式使用它。',
        'You can check your creeps\' memory in either the creep information panel on the left or on the "Memory" tab.': '您可以在左侧的 creep 信息面板或者 “内存” 面板中查看您 creep 的内存。',
        'Now let\'s define the behavior of the new creep. Both creeps should harvest energy, but the creep with the role\n<code>harvester</code> should bring it to the spawn, while the creep with the role <code>upgrader</code>\nshould go to the Controller and apply the function <code>upgradeController</code> to it (you can get the\nController object with the help of the <code>Creep.room.controller</code> property).': '现在，让我们来定义新 creep 的行为逻辑。两种 creep 都需要采集能量，但是角色为 <code>harvester</code> 的 creep 需要把能量带回到母巢，而角色为 <code>upgrader</code> 的 creep 需要走到控制器旁然后对其执行 <code>upgradeController</code> 方法（您可以通过 <code>Creep.room.controller</code> 属性获取到 creep 所在房间的控制器对象）。',
        'In order to do this, we’ll create a new module called <code>role.upgrader</code>.': '为此，我们需要创建一个名为 <code>role.upgrader</code> 的新模块。',
        'In our main module, all creeps run the same role. We need to divide their behavior depending on the previously\ndefined property <code>Creep.memory.role</code> by connecting the new module.': '在我们的 main 模块中，所有的 creep 都在扮演相同的角色。我们需要使用先前定义的 <code>Creep.memory.role</code> 属性区分它们的行为，注意不要忘记导入新模块哦。',
        'Perfect, you have upgraded your Controller level!': '干得好，您已经成功升级了您控制器的等级！',
        '<strong>Important:</strong> If you don’t upgrade your Controller within 20,000 game ticks, it loses one level.\nOn reaching level 0, you will lose control over the room, and another player will be able to capture it freely.\nMake sure that at least one of your creeps regularly performs the function <code>upgradeController</code>.': '<strong>重要：</strong>如果您在 20,000 游戏 tick 内都没有升级您的控制器的话，它将会损失一个等级。当降至 0 级时，您将失去对房间的控制权，并且其他的玩家可以毫无代价的将其占领。请确保至少有一个 creep 定期执行 <code>upgradeController</code> 方法。'
    };
    /**
     * 行动目标文本
     */
    const OBJECTIVE_CONTENT$1 = {
        'Spawn a creep with the body <code>[WORK,CARRY,MOVE]</code> and the name <code>Upgrader1</code>.': '孵化一个身体为 <code>[WORK,CARRY,MOVE]</code> 且名称为 <code>Upgrader1</code> 的 creep。',
        'Write a property <code>role=\'harvester\'</code> into the memory of the harvester creep and <code>role=\'upgrader\'</code>\n— to the upgrader creep with the help of the console.': '使用控制台将属性 <code>role=\'harvester\'</code> 写入采集单位的内存，将 <code>role=\'upgrader\'</code> 写入升级单位的内存。',
        'Create a new module <code>role.upgrader</code> with the behavior logic of your new creep.': '创建名为 <code>role.upgrader</code> 的新模块，并写入您新 creep 的行为逻辑。',
        'Apply the logic from the module <code>role.upgrader</code> to the creep with the role <code>upgrader</code>\nand check how it performed.': '将 <code>role.upgrader</code> 模块中的逻辑应用到拥有 <code>upgrader</code> 角色的 creep 身上并检查其表现。'
    };
    /**
     * 帮助文档更换
     */
    const OBJECTIVE_LINK$1 = {
        'http://docs.screeps.com/control.html': `${DOCUMENT_CN}/control.html`,
        'http://docs.screeps.com/api/#Game.spawns': `${DOCUMENT_CN}/control`,
        'http://docs.screeps.com/api/#StructureSpawn.spawnCreep': `${DOCUMENT_CN}/api/#StructureSpawn.spawnCreep`,
        'http://docs.screeps.com/global-objects#Memory-object': `${DOCUMENT_CN}/global-objects.html#Memory-%E5%AF%B9%E8%B1%A1`,
        'http://docs.screeps.com/api/#Creep.memory': `${DOCUMENT_CN}/api/#Creep.memory`,
        'http://docs.screeps.com/api/#RoomObject.room': `${DOCUMENT_CN}/api/#RoomObject.room`,
        'http://docs.screeps.com/api/#Room.controller': `${DOCUMENT_CN}/api/#Room.controller`,
        'http://docs.screeps.com/api/#Creep.upgradeController': `${DOCUMENT_CN}/api/#Creep.upgradeController`
    };
    const content$7 = {
        hashs: ['#!/sim/tutorial/2'],
        content: [
            ...getBaseUIContent(),
            { 'en-US': 'Next section', 'zh-CN': '下一节', 'reuse': true },
            { 'en-US': 'Control', 'zh-CN': '控制', 'reuse': true },
            { 'en-US': 'Memory object', 'zh-CN': 'Memory 对象', 'reuse': true },
            // 翻译所有教程文本
            {
                'selector': '.tutorial-content.ng-scope > section > p',
                'zh-CN': translateMultiple(TUTORIAL_CONTENT$1),
                'reuse': true
            },
            // 翻译所有目标文本
            ...getObjectiveTranslationContent(OBJECTIVE_CONTENT$1, OBJECTIVE_LINK$1)
        ]
    };

    /**
     * 教程正文
     */
    const TUTORIAL_CONTENT$2 = {
        'The Controller upgrade gives access to some new structures: walls, ramparts, and extensions.\nWe’ll discuss walls and ramparts in the next Tutorial section, for now let’s talk about extensions.': '控制器升级解锁了新的建筑：墙、城墙以及扩展。我们将在下一节讨论墙和城墙，现在让我们先来了解一下扩展。',
        '<b>Extensions</b> are required to build larger creeps. A creep with only one body part of one type works poorly.\nGiving it several <code>WORKs</code> will make him work proportionally faster.': '<b>扩展</b> 被用来孵化更大型的 creep。每种身体类型只有一个部件的 creep 工作并不高效。多为其添加几个 <code>WORK</code> 部件可以让它们成比例的提高效率。',
        'However, such a creep will be costly and a lone spawn can only contain 300 energy units.\nTo build creeps costing over 300 energy units you need spawn extensions.': '但是，这样的 creep 会更加的昂贵，并且单独一个母巢只能容纳最多 300 点能量。想要孵化成本超过 300 点能量的 creep，您需要扩展。',
        'The second Controller level has <strong>5 extensions</strong> available for you to build.\nThis number increases with each new level.': '二级控制器将允许您建造 <strong>5 个扩展</strong>。每次控制器升级都会解锁更多的扩展。',
        'You can place extensions at any spot in your room, and a spawn can use them regardless of the distance.\nIn this Tutorial we have already placed corresponding construction sites for your convenience.': '您可以在您房间中的任何位置放置扩展，并且母巢可以无视彼此之间的距离直接使用扩展中的能量。为了方便起见，我们已经放置好了对应的建筑工地。',
        'Let’s create a new creep whose purpose is to build structures. This process will be similar to the previous Tutorial sections.\nBut this time let’s set <code>memory</code> for the new creep right in the method <code>Spawn.spawnCreep</code> by\npassing it in the third argument.': '让我们创建一个用于建造建筑的新 creep。这个过程和之前的教程章节类似。但是这次我们将使用 <code>Spawn.spawnCreep</code> 方法的第三个参数直接为新的 creep 设置 <code>memory</code>。',
        'Our new creep won’t move until we define the behavior for the role <code>builder</code>.': '在我们为 <code>builder</code> 角色定义行为逻辑之前，新的 creep 都会傻乎乎的呆在原地。',
        'As before, let’s move this role into a separate module <code>role.builder</code>. The building is carried out\nby applying the method <code>Creep.build</code> to the construction sites searchable by\n<code>Room.find(FIND_CONSTRUCTION_SITES)</code>. The structure requires energy which your creep can harvest on its own.': '和之前一样，我们把这个角色放到单独的模块 <code>role.builder</code> 中。建造是通过对建筑工地执行 <code>Creep.build</code> 方法进行的，而工地则可以通过 <code>Room.find(FIND_CONSTRUCTION_SITES)</code> 搜索得到。建造建筑需要能量，您的 creep 应该自己去采集它们。',
        'To avoid having the creep run back and forth too often but make it deplete the cargo, let’s complicate our logic by\ncreating a new Boolean variable <code>creep.memory.building</code> which will tell the creep when to switch tasks.\nWe\'ll also add new <code>creep.say</code> call and <code>visualizePathStyle</code> option to the <code>moveTo</code>\nmethod to visualize the creep\'s intentions.': '为了避免由于身上资源耗尽而频繁的来回移动，让我们通过添加一个新的布尔变量 <code>creep.memory.building</code> 来增强一下代码，这个变量将会告诉 creep 应该何时切换任务。我们还调用了 <code>creep.say</code> 并且在 <code>moveTo</code> 方法中添加了 <code>visualizePathStyle</code> 选项来可视化 creep 的移动路径。',
        'Let’s create a call of the new role in the main module and wait for the result.': '让我们在 main 模块中引用新的角色并瞧瞧会发生什么。',
        'Your extensions have been built. Now let’s learn to work with them.': '您的扩展已经造好了。现在让我们了解一下如何使用它们。',
        'Maintaining extensions requires you to teach your harvesters to carry energy not just to a spawn but also to\nextensions. To do this, you can either use the <code>Game.structures</code> object or search within the room\nwith the help of <code>Room.find(FIND_STRUCTURES)</code>. In both cases, you will need to filter the list of\nitems on the condition <code>structure.structureType == STRUCTURE_EXTENSION</code> (or, alternatively, <code>structure instanceof StructureExtension</code>)\nand also check them for energy load, as before.': '想要维护扩展，您需要教会您的采集单位把能量运输到扩展而不仅仅是母巢。为此，您需要使用 <code>Game.structures</code> 对象或者在对应的房间执行 <code>Room.find(FIND_STRUCTURES)</code> 方法进行搜索。无论使用哪种方式，您都需要用判断条件 <code>structure.structureType == STRUCTURE_EXTENSION</code>（或者 <code>structure\n instanceof StructureExtension</code>）对结果列表进行筛选，还有别忘了检查它们存有多少能量（就像之前检查 creep 一样）。',
        'To know the total amount of energy in the room, you can use the property <code>Room.energyAvailable</code>.\nLet’s add the output of this property into the console in order to track it during the filling of extensions.': '想要了解房间里总共有多少能量可以用于孵化，您可以使用 <code>Room.energyAvailable</code> 属性。让我们把这个属性输出到控制台中以便在扩展填充期间对其进行追踪。',
        'Excellent, all the structures are filled with energy. It’s time to build somebody large!': '非常好，所有的建筑都填满了能量。是时候建造一些大家伙了！',
        'In total, we have 550 energy units in our spawn and extensions. It is enough to build a creep with the body\n<code>[WORK,WORK,WORK,WORK,CARRY,MOVE,MOVE]</code>. This creep will work 4 times faster than a regular worker\ncreep. Its body is heavier, so we’ll add another <code>MOVE</code> to it. However, two parts are still not\nenough to move it at the speed of a small fast creep which would require 4x<code>MOVEs</code> or building a road.': '现在我们的母巢和扩展中总共有 550 点能量。这已经足够建造一个身体部件为 <code>[WORK,WORK,WORK,WORK,CARRY,MOVE,MOVE]</code> 的 creep 了。这个 creep 的效率是普通工作单位的 4 倍。但是这也让它变得更重，所以我们给它添加了额外的 <code>MOVE</code> 部件。但是，两个 <code>MOVE</code> 也没办法让它跑得像小 creep 那样快，除非我们给他添加 4 个 <code>MOVE</code> 或者修一条路。',
        'Building this creep took energy from all storages and completely drained them.': '孵化这个 creep 会把所有存储的能量完全耗尽。',
        'Now let’s select our creep and watch it work.': '现在，选中我们的 creep 然后看着它努力的工作（<i>译者注：没有人不喜欢看蚂蚁搬家</i>）。',
        'As you can see on the right panel, this powerful creep harvests 8 energy units per tick.\nA few such creeps can completely drain an energy source before it refills thus giving your colony a\nmaximum energy boost.': '您可以在右边的这个面板中看到，这个超强的 creep 每 tick 能采集 8 点能量。两三个这样的 creep 就可以在一个能量源恢复能量之前将其完全采干，并由此为您的殖民地带来最大化的能量收益。',
        'Hence, by upgrading your Controller, constructing new extensions and more powerful creeps, you\nconsiderably improve the effectiveness of your colony work. Also, by replacing a lot of small creeps\nwith fewer large ones, you save CPU resources on controlling them which is an important prerequisite to\nplay in the online mode.': '因此，通过升级您的控制器，建造新的扩展和更强大的 creep，您殖民地的效率将会被极大的提升。并且，您可以用大型的 creep 代替一群小型的 creep 来减少用于操控它们的 CPU，请记住它，这在多人游戏里非常重要。',
        'In the next section, we’ll talk about how to set up the automatic manufacturing of new creeps.': '在下一小节中，我们将介绍如何建立起新 creep 的自动孵化机制。'
    };
    /**
     * 行动目标文本
     */
    const OBJECTIVE_CONTENT$2 = {
        'Spawn a creep with the body <code>[WORK,CARRY,MOVE]</code>, the name <code>Builder1</code>, and <code>{role:\'builder\'}</code>\nas its memory.': '孵化一个身体部件为 <code>[WORK,CARRY,MOVE]</code>，名字为 <code>Builder1</code>，并且内存为 <code>{role:\'builder\'}</code> 的 creep。',
        'Create the module <code>role.builder</code> with a behavior logic for a new creep.': '创建一个名为 <code>role.builder</code> 的模块，并写入新 creep 的行为逻辑。',
        'By using the module <code>role.builder</code> in the new creep, build all 5 extensions.': '通过在新 creep 上应用 <code>role.builder</code> 模块来建造全部 5 个 extension。',
        'Refine the logic in the module <code>role.harvester</code>.': '优化 <code>role.harvester</code> 模块中的逻辑。',
        'Fill all the 5 extensions and the spawn with energy.': '找到全部的 5 个 extension 以及 spawn 并填充能量。',
        'Spawn a creep with the body <code>[WORK,WORK,WORK,CARRY,MOVE,MOVE]</code>, the name <code>HarvesterBig</code>, and\n<code>harvester</code> role.': '孵化一个身体部件为 <code>[WORK,WORK,WORK,CARRY,MOVE,MOVE]</code>，名称为 <code>HarvesterBig</code> 的 creep 并且设为 <code>harvester</code> 角色。',
        'Click on the creep Harvester2.': '点击 creep Harvester2'
    };
    /**
     * 帮助文档更换
     */
    const OBJECTIVE_LINK$2 = {
        'http://docs.screeps.com/api/#StructureSpawn.spawnCreep': `${DOCUMENT_CN}/api/#StructureSpawn.spawnCreep`,
        'http://docs.screeps.com/api/#RoomObject.room': `${DOCUMENT_CN}/api/#RoomObject.room`,
        'http://docs.screeps.com/api/#Room.find': `${DOCUMENT_CN}/api/#Room.find`,
        'http://docs.screeps.com/api/#Creep.build': `${DOCUMENT_CN}/api/#Creep.build`,
        'http://docs.screeps.com/api/#Creep.say': `${DOCUMENT_CN}/api/#Creep.say`,
        'http://docs.screeps.com/api/#Game.structures': `${DOCUMENT_CN}/api/#Game.structures`,
        'http://docs.screeps.com/api/#StructureExtension': `${DOCUMENT_CN}/api/#StructureExtension`,
        'http://docs.screeps.com/api/#Room.energyAvailable': `${DOCUMENT_CN}/api/#Room.energyAvailable`
    };
    const content$8 = {
        hashs: ['#!/sim/tutorial/3'],
        content: [
            ...getBaseUIContent(),
            { 'en-US': 'Next section', 'zh-CN': '下一节', 'reuse': true },
            // 翻译所有教程文本
            {
                'selector': '.tutorial-content.ng-scope > section > p',
                'zh-CN': translateMultiple(TUTORIAL_CONTENT$2),
                'reuse': true
            },
            // 翻译所有目标文本
            ...getObjectiveTranslationContent(OBJECTIVE_CONTENT$2, OBJECTIVE_LINK$2)
        ]
    };

    /**
     * 教程正文
     */
    const TUTORIAL_CONTENT$3 = {
        'Until now, we have created new creeps directly in the console. It’s not a good idea to do it constantly since\nthe very idea of Screeps is making your colony control itself. You will do well if you teach your spawn to\nproduce creeps in the room on its own.': '到目前为止，我们都是通过在控制台中输入命令来手动创建新的 creep。我们并不推荐经常这么做，因为 Screeps 的主旨就是让您的殖民地实现自我控制。更好的做法是教会您这个房间中的母巢自己生产 creep。',
        'This is a rather complicated topic and many players spend months perfecting and refining their auto-spawning\ncode. But let’s try at least something simple and master some basic principles to start with.': '这是一个相当复杂的问题，许多玩家会花费几个月的时间来完善和增强他们的自动孵化代码。但是先让我们从简单开始，来了解一些相关的基本原则。',
        'You will have to create new creeps when old ones die from age or some other reasons. Since there are no\nevents in the game to report death of a particular creep, the easiest way is to just count the number of\nrequired creeps, and if it becomes less than a defined value, to start spawning.': '您需要在老的 creep 因为寿命或其他原因死掉时孵化新的 creep。由于游戏中没有事件机制来报告特定 creep 的死亡。所以最简单的方式就是通过统计每种 creep 的数量，一旦其数量低于给定值，就开始孵化。',
        'There are several ways to count the number of creeps of the required type. One of them is filtering\n<code>Game.creeps</code> with the help of the <code>_.filter</code> function and using the role in\ntheir memory. Let’s try to do that and bring the number of creeps into the console.': '有很多种方法可以统计指定类型的 creep 数量。其中一种就是通过 <code>_.filter</code> 方法以及 creep 内存中的 role 字段对 <code>Game.creeps</code> 进行筛选。让我们尝试一下，并把 creep 的数量显示在控制台中。',
        'Let’s say we want to have at least two harvesters at any time. The easiest way to achieve this is to run\n<code>StructureSpawn.spawnCreep</code> each time we discover it’s less than this number. You may not define its\nname (it will be given automatically in this case), but don’t forget to define the needed role.': '假设我们最少需要维持两个采集单位（harvester），最简单的办法就是：每当我们发现它们的数量小于这个值时，就执行 <code>StructureSpawn.spawnCreep</code> 方法。您可能还没想好它们应该叫什么（这一步我们会自动给它们起名字），但是不要忘了给他们设置需要的角色（role）。',
        'We may also add some new <code>RoomVisual</code> call in order to visualize what creep is being spawned.': '我们还会添加一些新的 <code>RoomVisual</code> 来显示当前正在孵化的 creep。',
        'Now let’s try to emulate a situation when one of our harvesters dies. You can now give the command\n<code>suicide</code> to the creep via the console or its properties panel on the right.': '现在让我们模拟一下，当一个采集单位死掉了的情况。您可以在控制台中对指定 creep 执行 <code>suicide</code> 命令，或者直接在右侧的属性面板中点击 “自杀” 按钮。',
        'As you can see from the console, after we lacked one harvester, the spawn instantly started building a new\none with a new name.': '您可以看到，当我们失去了一个采集单位后，母巢会立刻开始孵化新的 creep，并且它还有个全新的名字。',
        'An important point here is that the memory of dead creeps is not erased but kept for later reuse.\nIf you create creeps with random names each time it may lead to memory overflow, so you should clear\nit in the beginning of each tick (prior to the creep creation code).': '还有一件事，由于死亡 creep 的内存我们之后可能会用到，所以它们并不会被自动清除。如果您每次都用随机名称去孵化新 creep 的话，内存可能会因此溢出，所以您需要在每个 tick 开始的时候将它们清除掉（creep 创建代码之前）。',
        'Now the memory of the deceased is relegated to oblivion which saves us resources.': '现在，死者的内存被回收掉了，这有助于帮助我们节省资源。',
        'Apart from creating new creeps after the death of old ones, there is another way to maintain the needed number\nof creeps: the method <code>StructureSpawn.renewCreep</code>. Creep aging is disabled in the Tutorial, so we recommend\nthat you familiarize yourself with it on your own.': '除了在老 creep 死掉之后再创建一个新的，还有其他的方法可以把 creep 的数量维持在期望值：<code>StructureSpawn.renewCreep</code> 方法。不过在本教程中 creep 的老化已经被禁用了，所以我们建议您自己尝试了解一下。'
    };
    /**
     * 行动目标文本
     */
    const OBJECTIVE_CONTENT$3 = {
        'Add the output of the number of creeps with the role <code>harvester</code> into the console.': '把 <code>harvester</code> 角色的 creep 数量显示在控制台中。',
        'Add the logic for <code>StructureSpawn.spawnCreep</code> in your main module.': '在您的 main 模块中添加 <code>StructureSpawn.spawnCreep</code> 相关逻辑。',
        'Make one of the harvesters suicide.': '让某个采集单位自杀。',
        'Add code to clear the memory.': '添加清理内存的代码。'
    };
    /**
     * 帮助文档更换
     */
    const OBJECTIVE_LINK$3 = {
        'http://docs.screeps.com/api/#Game.creeps': `${DOCUMENT_CN}/api/#Game.creeps`,
        'http://docs.screeps.com/api/#StructureSpawn.spawnCreep': `${DOCUMENT_CN}/api/#StructureSpawn.spawnCreep`,
        'http://docs.screeps.com/api/#RoomVisual': `${DOCUMENT_CN}/api/#RoomVisual`,
        'http://docs.screeps.com/api/#Creep.suicide': `${DOCUMENT_CN}/api/#Creep.suicide`,
        'http://docs.screeps.com/api/#StructureSpawn.renewCreep': `${DOCUMENT_CN}/api/#StructureSpawn.renewCreep`
    };
    const content$9 = {
        hashs: ['#!/sim/tutorial/4'],
        content: [
            ...getBaseUIContent(),
            { 'en-US': 'Next section', 'zh-CN': '下一节', 'reuse': true },
            // 翻译所有教程文本
            {
                'selector': '.tutorial-content.ng-scope > section > p',
                'zh-CN': translateMultiple(TUTORIAL_CONTENT$3),
                'reuse': true
            },
            // 翻译所有目标文本
            ...getObjectiveTranslationContent(OBJECTIVE_CONTENT$3, OBJECTIVE_LINK$3)
        ]
    };

    /**
     * 教程正文
     */
    const TUTORIAL_CONTENT$4 = {
        'The world of Screeps is not the safest place. Other players may have claims on your territory.\nBesides, your room may be raided by neutral NPC creeps occasionally. So you ought to think about your\ncolony defense in order to develop it successfully.': 'Screeps 的世界并不安全。其他玩家可能想要占领您的领土。此外，您的房间也会偶尔遭到中立 NPC creep 的袭击。所以，您需要好好考虑殖民地的防御，这样才能更安全地发展自己。',
        'This hostile creep has come from the left entry and attacked your colony. It’s good that we have walls to\nrestrain it temporarily. But they will fall sooner or later, so we need to deal with the problem.': '敌方 creep 从房间左边的入口入侵并袭击了您的殖民地。由于我们有墙可以暂时抵挡它的进攻，所以目前问题不大。但是墙迟早会被打穿，所以我们需要尽快解决这个问题。',
        'The surest way to fend off an attack is using the room <strong>Safe Mode</strong>.\nIn safe mode, no other creep will be able to use any harmful methods in the room (but you’ll still be able to defend against strangers).': '抵御进攻最可靠的方法就是使用房间的 <strong>安全模式</strong>（Safe Mode）。在安全模式中，房间中任何非己方 creep 都无法执行任何有害的操作（但是您依旧可以进行反抗。）',
        'The safe mode is activated via the room controller which should have activations available to use.\nLet’s spend one activation to turn it on in our room.': '安全模式是通过房间控制器（controller）激活的，不过首先我们要有可用的激活次数。现在让我们在房间中启动安全模式。',
        'As you can see, the enemy creep stopped attacking the wall – its harmful methods are blocked.\nWe recommend that you activate safe mode when your defenses fail.': '如您所见，敌方 creep 已经不再进攻墙了——它的有害操作被阻止了。我们建议您在房间的防御失效时再激活安全模式。',
        'Now let’s cleanse the room from unwanted guests.': '现在，让我们把这些不速之客清理掉。',
        'Towers are the easiest way to actively defend a room. They use energy and can be targeted at any creep in a room\nto attack or heal it. The effect depends on the distance between the tower and the target.': '塔是防御房间最简单直接的手段。它们可以消耗能量来治疗或攻击房间中的任何 creep。治疗/攻击效果取决于塔和目标之间的直线距离。',
        'To start with, let’s lay a foundation for our new tower. You can set any place you wish inside the walls\nand place the construction site there with the help of the button “Construct” on the upper panel.': '首先，让我们给新的塔打好地基。您可以在墙之内的任何位置放置塔的建筑工地，通过顶部面板中的“建造”按钮找到它。',
        'The creep Builder1 has immediately started the construction. Let’s wait until it finishes.': 'creep Builder1 立刻反应过来并开始了建造。现在让我们等它造好。',
        'A tower uses energy, so let’s set the harvester role to bring energy to the tower along with other structures.\nTo do this, you need to add the constant <code>STRUCTURE_TOWER</code> to the filter of structures your\nharvester is aimed at.': '塔需要能量，所以让我们改造一下 harvester 角色，让其可以把能量带到塔和其他建筑中。想要实现这个功能，您需要将 <code>STRUCTURE_TOWER</code> 常量添加到用于筛选您采集单位目标的 filter 中。',
        'Excellent, your tower is ready to use!': '棒极了，您的塔已经准备就绪了！',
        'Like a creep, a tower has several similar methods: <code>attack</code>, <code>heal</code>, and\n<code>repair</code>. Each action spends 10 energy units. We need to use <code>attack</code> on the closest\nenemy creep upon its discovery. Remember that distance is vital: the effect can be several times stronger\nwith the same energy cost!': '就像 creep 一样，塔也有几个类似的方法：<code>attack</code> - 攻击，<code>heal</code> - 治疗，以及 <code>repair</code> - 维修。每个操作都会消耗 10 点能量。一旦发现了敌人，我们就需要使用 <code>attack</code> 方法攻击距离最近的敌方 creep。请记住，距离非常重要：在相同的能量消耗下，操作带来的效果可能会有好几倍的差距。',
        'To get the tower object directly you can use its ID from the right panel and the method <code>Game.getObjectById</code>.': '想要获取塔的对象，您可以使用它的 ID（右侧面板中）以及 <code>Game.getObjectById</code> 方法。',
        'The enemy creep is eliminated and our colony can breathe easy. However, the invader has damaged some walls during the brief\nattack. You’d better set up auto-repair.': '敌方 creep 被消灭，我们终于可以松口气了。但是，在刚才短暂的袭击中，入侵者还是对一些墙造成了伤害。您最好设置一下自动维修机制。',
        'Damaged structures can be repaired by both creeps and towers. Let’s try to use a tower for that.\nWe’ll need the method <code>repair</code>. You will also need the method <code>Room.find</code> and a filter to locate the damaged walls.': 'creep 和塔都可以修复受损的建筑，这次让我们用塔来试一下。使用 <code>repair</code> 方法可以完成这个任务。除此之外，您还需要使用 <code>Room.find</code> 方法和一个 filter 去筛选那些受损的墙。',
        'Note that since walls don’t belong to any player, finding them requires the constant <code>FIND_STRUCTURES</code>\nrather than <code>FIND_MY_STRUCTURES</code>.': '请注意，由于墙不属于任何玩家，所以我们需要使用 <code>FIND_STRUCTURES</code> 常量进行搜索而不是 <code>FIND_MY_STRUCTURES</code>。',
        'All the damage from the attack has been repaired!': '所有在袭击中受损的建筑都被修好了！',
        'Congratulations, you have completed the Tutorial! Now you have enough knowledge and code to start playing in\nthe online mode. Choose your room, found a colony, and set out on your own quest for domination in the\nworld of Screeps!': '恭喜，您已经完成了全部的教程！现在您已经有足够的知识和代码可以在线上模式中游玩了。挑选您的房间，建立殖民地，然后按照您的意愿在 Screeps 的世界中建立统治！',
        'If you want to delve deeper in the subtleties of the game or have any questions, please feel free to refer to:': '如果您想更深入的了解游戏或者有任何疑问，请随时参考：'
    };
    /**
     * 行动目标文本
     */
    const OBJECTIVE_CONTENT$4 = {
        'Defending your room': '防御您的房间',
        'Activate safe mode.': '激活安全模式。',
        'Place the construction site for the tower (manually or using the code below).': '放置塔的建筑工地（手动或使用下面的代码）。',
        'Add <code>STRUCTURE_TOWER</code> to the module <code>role.harvester</code> and wait for the energy to appear in the tower.': '在 <code>role.harvester</code> 模块中添加 <code>STRUCTURE_TOWER</code>，然后等待能量运送到塔中。',
        'Destroy the enemy creep with the help of the tower.': '使用塔消灭敌方 creep。',
        'Repair all the damaged walls.': '修复所有受损的墙。'
    };
    /**
     * 帮助文档更换
     */
    const OBJECTIVE_LINK$4 = {
        'http://docs.screeps.com/defense.html': `${DOCUMENT_CN}/defense.html`,
        'http://docs.screeps.com/api/#StructureController.activateSafeMode': `${DOCUMENT_CN}/api/#StructureController.activateSafeMode`,
        'http://docs.screeps.com/api/#StructureTower': `${DOCUMENT_CN}/api/#StructureTower`,
        'http://docs.screeps.com/api/#Room.createConstructionSite': `${DOCUMENT_CN}/api/#Room.createConstructionSite`,
        'http://docs.screeps.com/api/#Game.getObjectById': `${DOCUMENT_CN}/api/#Game.getObjectById`,
        'http://docs.screeps.com/api/#RoomObject.pos': `${DOCUMENT_CN}/api/#RoomObject.pos`,
        'http://docs.screeps.com/api/#RoomPosition.findClosestByRange': `${DOCUMENT_CN}/api/#RoomPosition.findClosestByRange`,
        'http://docs.screeps.com/api/#StructureTower.attack': `${DOCUMENT_CN}/api/#StructureTower.attack`,
        'http://docs.screeps.com/api/#Room.find': `${DOCUMENT_CN}/api/#Room.find`,
        'http://docs.screeps.com/api/#StructureTower.repair': `${DOCUMENT_CN}/api/#StructureTower.repair`
    };
    const content$a = {
        hashs: ['#!/sim/tutorial/5'],
        content: [
            ...getBaseUIContent(),
            { 'en-US': 'Slack chat', 'zh-CN': 'Slack 聊天', 'reuse': true },
            { 'en-US': 'Finish', 'zh-CN': '完成', 'reuse': true },
            // 翻译所有教程文本
            {
                'selector': '.tutorial-content.ng-scope > section > p',
                'zh-CN': translateMultiple(TUTORIAL_CONTENT$4),
                'reuse': true
            },
            // 翻译所有目标文本
            ...getObjectiveTranslationContent(OBJECTIVE_CONTENT$4, OBJECTIVE_LINK$4)
        ]
    };

    var tutorial = [content$5, content$6, content$7, content$8, content$9, content$a];

    /**
     * 生成一个用于替换类名的翻译内容
     *
     * @param selector 要替换的 html 元素的选择器
     * @param oldClass 要替换的旧类名
     * @param newClass 要替换成的新类名
     */
    const changeElementClassName = function (selector, oldClass, newClass) {
        return {
            selector,
            'zh-CN': (el) => {
                el.className = el.className.replace(oldClass, newClass);
            },
            'reuse': true
        };
    };
    const content$b = {
        hashs: ['#!/overview/power', '#!/power-promo'],
        content: [
            // 无 Power Creep 时
            { 'en-US': 'You have no Power Creeps yet.', 'zh-CN': '您还没有 Power Creep。' },
            { 'en-US': 'You need 1 free Power Level in your account to create a new Power Creep.', 'zh-CN': '您需要一个账户内空余的 Power 等级来创建新的 Power Creep。' },
            { 'en-US': 'Upgrade', 'zh-CN': '升级' },
            { 'en-US': 'Back', 'zh-CN': '返回', 'reuse': true },
            { 'en-US': 'Create creep', 'zh-CN': '创建 creep' },
            { 'en-US': 'Select class', 'zh-CN': '选择职业', 'reuse': true },
            {
                'en-US': 'A creep working mainly in the rear, at your base, though it can be used as a saboteur in offensive operations.',
                'zh-CN': '这种 creep 主要在后方基地工作，不过也可在进攻中充当破坏者。',
                'reuse': true
            },
            {
                'en-US': 'This power creep is not very useful on its own, but it’s a team player. It influences and affects regular creeps, both friendly and hostile.',
                'zh-CN': '这种 Power Creep 单独作战并不突出，但擅长团队配合，能影响友方和敌方的普通 creep。',
                'reuse': true
            },
            {
                'en-US': 'This creep class prefers working alone. Due to its skills, it’s a very effective performer in your economy or as a war machine when defending or attacking.',
                'zh-CN': '这种 creep 更适合单独行动。凭借其技能，无论是发展经济，还是在攻防中作为战争机器，都十分高效。',
                'reuse': true
            },
            { 'en-US': '(Under development)', 'zh-CN': '（开发中）', 'reuse': true },
            { 'en-US': 'Learn more', 'zh-CN': '了解更多' },
            { 'en-US': 'Global Power Level:', 'zh-CN': '全局 Power 等级：', 'reuse': true },
            { 'en-US': '.', 'zh-CN': '。', 'reuse': true },
            { 'en-US': 'Required creep level:', 'zh-CN': 'creep 等级需求：', 'reuse': true },
            { 'en-US': 'Required level', 'zh-CN': '等级需求', 'reuse': true },
            // 有 Power Creep 时
            { 'en-US': 'Back to Overview', 'zh-CN': '返回总览', 'reuse': true },
            {
                'en-US': /You have \d+ experimentation periods left/,
                'zh-CN': (text) => text.replace('You have', '您还剩余').replace('experimentation periods left', '个实验期')
            },
            { 'en-US': 'Collapse all', 'zh-CN': '收起所有', 'reuse': true },
            { 'en-US': 'Expand all', 'zh-CN': '展开所有', 'reuse': true },
            { 'en-US': 'Create new creep', 'zh-CN': '创建新的 creep' },
            { 'en-US': 'not spawned', 'zh-CN': '未孵化', 'reuse': true },
            {
                'en-US': /lvl \d/,
                'zh-CN': (text) => text.replace('lvl', '等级 '),
                'reuse': true
            },
            // pc技能
            // 通用
            {
                'en-US': /Consumes \d+ ops resource units./,
                'zh-CN': (text) => text.replace('Consumes', '消耗 ').replace('ops resource units.', '点 ops 资源。'),
                'reuse': true
            },
            {
                'en-US': /Cooldown \d+ ticks./,
                'zh-CN': (text) => text.replace('Cooldown', '冷却').replace('ticks.', 'tick。'),
                'reuse': true
            },
            {
                'en-US': /Effect duration \d+ ticks./,
                'zh-CN': (text) => text.replace('Effect duration', '效果持续').replace('ticks.', 'tick。'),
                'reuse': true
            },
            {
                'en-US': /Range \d+ squares./,
                'zh-CN': (text) => text.replace('Range', '距离').replace('squares.', '格。'),
                'reuse': true
            },
            // GENERATE_OPS
            { 'en-US': 'Generate', 'zh-CN': '生产 ', 'reuse': true },
            { 'en-US': 'Consumes', 'zh-CN': '消耗', 'reuse': true },
            { 'en-US': 'ops resource units.', 'zh-CN': ' 单位的 ops。', 'reuse': true },
            // OPERATE_SPAWN
            { 'en-US': 'Reduce spawn time by', 'zh-CN': '减少孵化时间 ', 'reuse': true },
            // OPERATE_EXTENSION
            { 'en-US': 'Instantly fill', 'zh-CN': '使用目标（容器、仓库或终端）中的能量立即充满房间内 ', 'reuse': true },
            { 'en-US': 'of all extensions in the room using energy from the target structure (container, storage, or terminal).', 'zh-CN': '的所有 extension。', 'reuse': true },
            { 'en-US': 'Cooldown 50 ticks.', 'zh-CN': '冷却 50 tick。', 'reuse': true },
            // OPERATE_TOWER
            { 'en-US': 'Increase damage, repair and heal amount by', 'zh-CN': '提升塔的伤害、修复与治疗效果 ', 'reuse': true },
            // OPERATE_STORAGE
            { 'en-US': 'Increase capacity by', 'zh-CN': '提高仓库的容量 ', 'reuse': true },
            { 'en-US': 'units.', 'zh-CN': ' 点。', 'reuse': true },
            // OPERATE_LAB
            { 'en-US': 'Increase reaction amount by', 'zh-CN': '提高实验室的反应产物数量 ', 'reuse': true },
            // OPERATE_OBSERVER
            { 'en-US': 'Grant unlimited range.', 'zh-CN': '给予无限制的观察范围。', 'reuse': true },
            { 'en-US': 'Effect duration', 'zh-CN': '效果持续 ', 'reuse': true },
            { 'en-US': 'ticks.', 'zh-CN': ' tick。', 'reuse': true },
            // OPERATE_TERMINAL
            { 'en-US': 'Decrease transfer energy cost and cooldown by', 'zh-CN': '降低传送所需能量以及冷却 ', 'reuse': true },
            // DISRUPT_SPAWN
            { 'en-US': 'Pause spawning process.', 'zh-CN': '暂停孵化进程。', 'reuse': true },
            // DISRUPT_TOWER
            { 'en-US': 'Reduce effectiveness by', 'zh-CN': '减少塔的效果', 'reuse': true },
            // DISRUPT_SOURCE
            { 'en-US': 'Pause energy regeneration.', 'zh-CN': '暂停能量源能量再生。', 'reuse': true },
            // SHIELD
            {
                'en-US': 'Create a temporary non-repairable rampart structure on the same square with',
                'zh-CN': '在当前位置创建一个临时且无法维修的城墙，拥有 ',
                'reuse': true
            },
            {
                'en-US': 'hits.\nCannot be used on top of another rampart.',
                'zh-CN': '点生命值。不能在已有城墙的位置上使用。',
                'reuse': true
            },
            // FORTIFY
            {
                'en-US': 'Make a wall or rampart tile invulnerable to all creep attacks and powers.',
                'zh-CN': '使一个墙或城墙地块免疫所有来自 creep 的攻击和 Power 效果。',
                'reuse': true
            },
            // OPERATE_FACTORY
            {
                'en-US': 'Set the level of the factory to the level of the power. This action is permanent, it cannot be undone, and another power level cannot be applied. Apply the same power again to renew its effect.',
                'zh-CN': '将工厂等级设为该能力的等级。该操作是永久性的，无法撤销，也不能再施加其他等级的该能力。再次施加同一能力可刷新其效果。',
                'reuse': true
            },
            // REGEN_SOURCE
            { 'en-US': 'Regenerate', 'zh-CN': '再生 ', 'reuse': true },
            { 'en-US': 'energy units in a source every 15 ticks.', 'zh-CN': '点能量（每 15 tick，在能量源中）。', 'reuse': true },
            // REGEN_MINERAL
            { 'en-US': 'mineral units in a deposit every 10 ticks.', 'zh-CN': '点矿物（沉积物中，每 10 tick）。', 'reuse': true },
            // OPERATE_POWER
            { 'en-US': 'Increase power processing speed of a Power Spawn by', 'zh-CN': '使 Power Spawn 的 Power 处理速度每 tick 提高 ', 'reuse': true },
            { 'en-US': 'units per tick.', 'zh-CN': '点。', 'reuse': true },
            // DISRUPT_TERMINAL
            { 'en-US': 'Block withdrawing resources from the terminal.', 'zh-CN': '阻止从终端中取出资源。', 'reuse': true },
            // OPERATE_CONTROLLER
            {
                'en-US': 'Increase max limit of energy that can be used for upgrading a Level 8 Controller each tick by',
                'zh-CN': '增加 8 级控制器的每 tick 能量升级上限 ',
                'reuse': true
            },
            { 'en-US': 'energy units.', 'zh-CN': ' 点。', 'reuse': true },
            // 翻译血量、容量以及升级按钮，这些文本都是放在 ::before 伪类的 content 里的
            changeElementClassName('.creep-char--ca', 'creep-char--ca', 'creep-char--ca-cn'),
            changeElementClassName('.creep-char--xp', 'creep-char--xp', 'creep-char--xp-cn'),
            changeElementClassName('._actions > ._upgrade', '_upgrade', '_upgrade-cn'),
            {
                'en-US': 'You cannot delete a Power Creep which is spawned in the world',
                'zh-CN': '您不能删除一个已经生成的 Power Creep。',
                'reuse': true
            },
            { 'en-US': 'Ok', 'zh-CN': '确定', 'reuse': true },
            { 'en-US': 'Activate', 'zh-CN': '激活', 'reuse': true },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            { 'en-US': 'Enter creep name', 'zh-CN': '输入 creep 名称', 'reuse': true },
            { 'en-US': 'Required Field', 'zh-CN': '必填内容', 'reuse': true },
            { 'en-US': 'This action cannot be undone without deleting the creep.', 'zh-CN': '该操作将无法撤销，除非直接删除该 creep。', 'reuse': true },
            { 'en-US': 'Do you want to proceed and use', 'zh-CN': '您确定要使用 ', 'reuse': true },
            { 'en-US': 'for this creep?', 'zh-CN': ' 为该 creep 提升等级吗？', 'reuse': true },
            {
                'en-US': 'You can activate a 24-hour experimentation period to work on your Power Creeps builds without losing levels.                 During an experimentation period:',
                'zh-CN': '开启 24 小时实验期后，您可以测试 Power Creep 的配置而不会损失等级。实验期间：',
                'reuse': true
            },
            {
                'en-US': 'Power Creeps are deleted immediately without delay.',
                'zh-CN': 'Power Creep 可以被立刻删除，而不会启动删除倒计时。',
                'reuse': true
            },
            {
                'en-US': 'You don\'t lose Global Power Levels when you delete a Power Creep.',
                'zh-CN': '删除 Power Creep 时不会损失全局 Power 等级。',
                'reuse': true
            },
            {
                'en-US': /You have \d+ periods left. Would you like to activate it?/,
                'zh-CN': (text) => text.replace('You have', '您还剩 ').replace('periods left. Would you like to activate it?', '个实验期。是否要激活一个？'),
                'reuse': true
            },
            {
                'en-US': 'Experimentation period active:',
                'zh-CN': '实验期已激活，剩余时间：',
                'reuse': true
            },
            { 'en-US': 'Do you really want to delete this creep?', 'zh-CN': '确定要删除这个 creep 吗？', 'reuse': true },
            { 'en-US': 'Do you really want to rename this creep?', 'zh-CN': '确定要重命名这个 creep 吗？', 'reuse': true },
            { 'en-US': 'This creep is being deleted', 'zh-CN': '此 creep 正在删除中', 'reuse': true },
            { 'en-US': 'This creep will be deleted soon', 'zh-CN': '此 creep 即将被删除', 'reuse': true },
            { 'en-US': 'Cancel deletion', 'zh-CN': '取消删除', 'reuse': true },
            { 'en-US': 'You have reached the maximum creep level', 'zh-CN': '您已达到 creep 等级上限', 'reuse': true },
            { 'en-US': 'You need to have a Power Spawn in the world.', 'zh-CN': '您需要在世界中拥有一座 Power Spawn。', 'reuse': true },
            // Power 纪元宣传 / 删除确认 / 命名校验
            { 'en-US': 'Jump into Power Era', 'zh-CN': '进入 Power 纪元', 'reuse': true },
            { 'en-US': 'Power Era on Screeps has begun!', 'zh-CN': 'Screeps 的 Power 纪元已经开启！', 'reuse': true },
            { 'en-US': 'The first Power Creep class is', 'zh-CN': '首个 Power Creep 职业现已', 'reuse': true },
            { 'en-US': 'available now: Operator', 'zh-CN': '开放：Operator', 'reuse': true },
            {
                'en-US': 'Upgrade your Global Power level to 3 immediately',
                'zh-CN': '立即将全局 Power 等级提升至 3',
                'reuse': true
            },
            {
                'en-US': 'to spawn your first Power Creep!',
                'zh-CN': '以生成您的第一个 Power Creep！',
                'reuse': true
            },
            { 'en-US': 'Read blog post', 'zh-CN': '阅读博客文章', 'reuse': true },
            {
                'en-US': 'Your Power Level should be less than 3.',
                'zh-CN': '您的 Power 等级须低于 3。',
                'reuse': true
            },
            { 'en-US': 'The offer is limited:', 'zh-CN': '优惠限时：', 'reuse': true },
            { 'en-US': 'remaining.', 'zh-CN': '后结束。', 'reuse': true },
            {
                'en-US': 'Your account Global Power Level is not enough.',
                'zh-CN': '您账户的全局 Power 等级不足。',
                'reuse': true
            },
            {
                'en-US': 'Name has reached maximum limit of 50 characters allowed',
                'zh-CN': '名称已达到 50 个字符的上限',
                'reuse': true
            },
            { 'en-US': 'You will', 'zh-CN': '您将', 'reuse': true },
            { 'en-US': 'lose 1 Power Level', 'zh-CN': '失去 1 点 Power 等级', 'reuse': true },
            { 'en-US': 'in your account!', 'zh-CN': '（账户内）！', 'reuse': true },
            {
                'en-US': /\d+ experimentation periods left/,
                'zh-CN': (text) => text.replace('experimentation periods left', '个实验期剩余'),
                'reuse': true
            }
        ]
    };
    // 由于 pc 的血量、容量和升级按钮的文本都是放在 ::before 里的，所以这里需要伪造一个新的 ::before 来替换内容
    // 升级按钮也用 before 就 nm 离谱
    const style = document.createElement('style');
    style.innerHTML = `
.creep-char--ca-cn::before {
    content: '容量';
    color: #4B4B4B;
    margin-right: 3px;
    display: inline-block;
}
.creep-char--xp-cn::before {
    content: '血量';
    color: #4B4B4B;
    margin-right: 3px;
    display: inline-block;
}
._upgrade-cn {
    display: inline-flex;
    justify-content: center;
    height: 21px;
    width: 62px;
    border: 1px solid rgba(89, 115, 255, 0.4);
    border-radius: 10.5px;
    cursor: pointer;
    color: #5973ff;
    transition: all .3s ease;
}
._upgrade-cn::before {
    content: '升级';
    position: relative;
    top: 1px;
    font-size: 11px;
}
`;
    document.querySelector('head').appendChild(style);

    const content$c = {
        hashs: ['#!/market/all', '#!/market/my', '#!/market/history', '#!/market2'],
        content: [
            // 市场 header 部分
            { 'en-US': 'Market allows to automatically trade resources with other players.', 'zh-CN': '市场允许您和其他玩家自动交易资源。' },
            { 'en-US': 'Learn more', 'zh-CN': '了解更多' },
            { 'en-US': 'All orders', 'zh-CN': '全部订单' },
            { 'en-US': 'My orders', 'zh-CN': '我的订单' },
            { 'en-US': 'History', 'zh-CN': '订单历史' },
            { 'en-US': 'Choose resource:', 'zh-CN': '选择资源：', 'reuse': true },
            { 'en-US': 'No orders', 'zh-CN': '暂无订单', 'reuse': true },
            { 'en-US': 'Back to resources list', 'zh-CN': '返回资源列表', 'reuse': true },
            { 'en-US': 'Your market history is empty', 'zh-CN': '您的市场历史记录为空', 'reuse': true },
            // 无订单时的翻译
            { 'en-US': 'You have no orders', 'zh-CN': '您还没有订单', 'reuse': true },
            { 'en-US': 'Create an order using the', 'zh-CN': '创建订单请参考', 'reuse': true },
            { 'en-US': 'Market API.', 'zh-CN': '市场 API。', 'reuse': true },
            { 'en-US': 'Create order', 'zh-CN': '创建订单', 'reuse': true },
            // 资源与商品名称（来自 screeps-glossary）
            ...getResourceTranslations()
        ]
    };

    const content$d = {
        hashs: ['#!/market/all', '#!/market2/all'],
        content: [
            // 市场->全部订单
            { 'en-US': 'Raw resources', 'zh-CN': '原始资源' },
            { 'en-US': 'Factory production', 'zh-CN': '工厂产物' },
            { 'en-US': 'Lab production', 'zh-CN': '实验室产物' },
            // 订单明细
            { 'en-US': 'Refresh', 'zh-CN': '刷新' },
            { 'en-US': 'Target room:', 'zh-CN': '目标房间：' },
            { 'en-US': 'Selling', 'zh-CN': '出售中' },
            { 'en-US': 'Buying', 'zh-CN': '求购中' },
            { 'en-US': 'Order ID', 'zh-CN': '订单标识', 'reuse': true },
            { 'en-US': 'Price', 'zh-CN': '单价', 'reuse': true },
            { 'en-US': 'Available', 'zh-CN': '可用', 'reuse': true },
            { 'en-US': 'Remaining', 'zh-CN': '剩余', 'reuse': true },
            { 'en-US': 'Total', 'zh-CN': '总量', 'reuse': true },
            { 'en-US': 'Room', 'zh-CN': '房间', 'reuse': true },
            { 'en-US': 'Range', 'zh-CN': '距离', 'reuse': true },
            { 'en-US': 'Price history', 'zh-CN': '历史单价' },
            { 'en-US': 'Date', 'zh-CN': '日期' },
            { 'en-US': 'Transactions', 'zh-CN': '交易次数' },
            { 'en-US': 'Total volume', 'zh-CN': '总成交量' },
            { 'en-US': 'Price (avg ± stddev)', 'zh-CN': '单价（均价 ± 标准差）' },
            {
                'en-US': /Price \(avg .+ stddev\)/,
                'zh-CN': '单价（均价 ± 标准差）',
                'reuse': true
            },
            { 'en-US': 'Back to resources list', 'zh-CN': '返回资源列表', 'reuse': true },
            { 'en-US': 'No orders', 'zh-CN': '暂无订单', 'reuse': true },
            { 'en-US': 'this page', 'zh-CN': '此页面', 'reuse': true },
            {
                'en-US': 'A special item that allows its owner to activate 60 days of CPU subscription. You can buy or activate tokens on the',
                'zh-CN': '此特殊物品可让持有者激活 60 天 CPU 订阅。您可以在',
                'reuse': true
            },
            // 翻译订单
            {
                'selector': '#mat-dialog-0 > app-dlg-resource-orders > header:nth-child(6) > div:nth-child(1) > span',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace(/orders?/g, '个订单');
                }
            },
            {
                'selector': '#mat-dialog-0 > app-dlg-resource-orders > header:nth-child(8) > div > span',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace(/orders?/g, '个订单');
                }
            }
        ]
    };

    const content$e = {
        hashs: ['#!/market/my', '#!/market2/my'],
        content: [
            // 市场->我的订单
            { 'en-US': 'Refresh', 'zh-CN': '刷新' },
            { 'en-US': 'Order ID', 'zh-CN': '订单标识' },
            { 'en-US': 'Type', 'zh-CN': '类型' },
            { 'en-US': 'Active', 'zh-CN': '有效' },
            { 'en-US': 'Price', 'zh-CN': '单价' },
            { 'en-US': 'Available', 'zh-CN': '可用' },
            { 'en-US': 'Remaining', 'zh-CN': '剩余' },
            { 'en-US': 'Total', 'zh-CN': '总量' },
            { 'en-US': 'Room', 'zh-CN': '房间' },
            { 'en-US': 'Expires in', 'zh-CN': '将在……后过期' }
        ]
    };

    const content$f = {
        hashs: ['#!/market/history', '#!/market2/history'],
        content: [
            // 市场->订单历史
            // 表头
            { 'en-US': 'Expand all', 'zh-CN': '展开全部' },
            { 'en-US': 'Refresh', 'zh-CN': '刷新' },
            { 'en-US': 'Date', 'zh-CN': '成交时间', 'reuse': true },
            { 'en-US': 'Shard', 'zh-CN': 'Shard', 'reuse': true },
            { 'en-US': 'Tick', 'zh-CN': 'tick', 'reuse': true },
            { 'en-US': 'Change', 'zh-CN': '余额变动', 'reuse': true },
            { 'en-US': 'Balance', 'zh-CN': '余额', 'reuse': true },
            { 'en-US': 'Description', 'zh-CN': '描述', 'reuse': true },
            // 明细
            { 'en-US': 'Resources', 'zh-CN': '资源', 'reuse': true },
            { 'en-US': 'Owner', 'zh-CN': '订单发起人', 'reuse': true },
            { 'en-US': 'Dealer', 'zh-CN': '成交人', 'reuse': true },
            { 'en-US': 'Fee type', 'zh-CN': '费用类型', 'reuse': true },
            { 'en-US': 'Add amount', 'zh-CN': '订单量增加', 'reuse': true },
            { 'en-US': 'Order ID', 'zh-CN': '订单标识', 'reuse': true },
            { 'en-US': 'Price', 'zh-CN': '单价', 'reuse': true },
            // 费用类型
            { 'en-US': 'Extend order', 'zh-CN': '扩充订单', 'reuse': true },
            { 'en-US': 'Change price', 'zh-CN': '变更单价', 'reuse': true },
            // 描述类
            { 'en-US': 'Market fee', 'zh-CN': '市场费用', 'reuse': true },
            {
                'en-US': 'Resources sold via market order',
                'zh-CN': '通过市场订单卖出资源',
                'reuse': true
            },
            {
                'en-US': 'Resources bought via market order',
                'zh-CN': '通过市场订单买入资源',
                'reuse': true
            },
            // 历史为空
            { 'en-US': 'You have no orders', 'zh-CN': '您还没有订单' },
            { 'en-US': 'Your market history is empty', 'zh-CN': '您的市场历史记录为空', 'reuse': true },
            { 'en-US': 'Create an order using the', 'zh-CN': '若要创建订单请使用' },
            { 'en-US': 'Market API', 'zh-CN': '市场 API' },
            // 页尾
            { 'en-US': 'Newer', 'zh-CN': '更新的记录' },
            { 'en-US': 'Older', 'zh-CN': '更早的记录' }
        ]
    };

    var market = [content$c, content$d, content$e, content$f];

    const content$g = {
        hashs: ['#!/inventory'],
        content: [
            // 介绍
            {
                'en-US': 'This section contains ephemeral resources that are stored directly in your account.',
                'zh-CN': '这里展示了直接存储在您账户中的临时资源。',
                'reuse': true
            },
            // 装饰状态
            { 'en-US': 'Activate', 'zh-CN': '启用', 'reuse': true },
            { 'en-US': 'Active', 'zh-CN': '启用', 'reuse': true },
            { 'en-US': 'Global active', 'zh-CN': '全局启用', 'reuse': true },
            { 'en-US': 'Not active', 'zh-CN': '未启用', 'reuse': true },
            // 全局通用
            { 'en-US': 'All', 'zh-CN': '全部', 'reuse': true },
            { 'en-US': 'Ok', 'zh-CN': '好的', 'reuse': true },
            // 类型选择框
            { 'en-US': 'Type', 'zh-CN': '类别', 'reuse': true },
            { 'en-US': 'Badge', 'zh-CN': '徽章', 'reuse': true },
            { 'en-US': 'Creep', 'zh-CN': 'creep 皮肤', 'reuse': true },
            { 'en-US': 'Graffiti', 'zh-CN': '涂鸦', 'reuse': true },
            { 'en-US': 'Wall texture', 'zh-CN': '墙材质', 'reuse': true },
            { 'en-US': 'Floor texture', 'zh-CN': '地面材质', 'reuse': true },
            // 主题选择框
            { 'en-US': 'Theme', 'zh-CN': '主题', 'reuse': true },
            { 'en-US': 'Nature', 'zh-CN': '自然', 'reuse': true },
            { 'en-US': 'Winter', 'zh-CN': '凛冬', 'reuse': true },
            { 'en-US': 'Alien', 'zh-CN': '异域', 'reuse': true },
            { 'en-US': 'Sea', 'zh-CN': '海洋', 'reuse': true },
            { 'en-US': 'Fire', 'zh-CN': '火焰', 'reuse': true },
            { 'en-US': 'Desert', 'zh-CN': '沙漠', 'reuse': true },
            { 'en-US': 'Mono', 'zh-CN': '单色', 'reuse': true },
            { 'en-US': 'Custom Color', 'zh-CN': '自定义颜色', 'reuse': true },
            // 排序选择框
            { 'en-US': 'Sort', 'zh-CN': '排序', 'reuse': true },
            { 'en-US': 'New to old', 'zh-CN': '从新到旧', 'reuse': true },
            { 'en-US': 'Old to new', 'zh-CN': '从旧到新', 'reuse': true },
            { 'en-US': 'Rare to common', 'zh-CN': '品质从稀有到常见', 'reuse': true },
            { 'en-US': 'Common to rare', 'zh-CN': '品质从常见到稀有', 'reuse': true },
            { 'en-US': 'Rooms', 'zh-CN': '房间', 'reuse': true },
            { 'en-US': 'CPU Unlock', 'zh-CN': 'CPU 解锁', 'reuse': true },
            { 'en-US': 'Pixels', 'zh-CN': '像素', 'reuse': true },
            { 'en-US': 'Access keys', 'zh-CN': '访问密钥', 'reuse': true },
            { 'en-US': 'Access Keys', 'zh-CN': '访问密钥', 'reuse': true },
            { 'en-US': 'Buy Access Keys', 'zh-CN': '购买访问密钥', 'reuse': true },
            { 'en-US': 'Unlimited Access Keys', 'zh-CN': '无限访问密钥', 'reuse': true },
            { 'en-US': 'Unlimited access', 'zh-CN': '无限访问', 'reuse': true },
            {
                'en-US': 'Grants access to special features and events.',
                'zh-CN': '用于解锁特殊功能与活动。',
                'reuse': true
            },
            {
                'en-US': 'Get full access to all features once and for all',
                'zh-CN': '一次性永久解锁全部功能',
                'reuse': true
            },
            { 'en-US': 'Get full access to all', 'zh-CN': '一次性永久解锁全部', 'reuse': true },
            { 'en-US': 'features once and for all', 'zh-CN': '功能', 'reuse': true },
            { 'en-US': 'In-game Market', 'zh-CN': '游戏内市场', 'reuse': true },
            {
                'en-US': /Sale! \d+% discount on all items until .+ in our Item Shop/,
                'zh-CN': (text) => text
                    .replace(/^Sale! /, '物品商店所有物品限时 ')
                    .replace(' discount on all items until ', '% 折扣，活动截至 ')
                    .replace(' in our Item Shop', ''),
                'reuse': true
            },
            { 'en-US': 'You have no decorations yet', 'zh-CN': '您还没有装饰物', 'reuse': true },
            { 'en-US': 'Drag to take from Steam', 'zh-CN': '从 Steam 拖拽物品至此', 'reuse': true },
            // 目标房间
            { 'en-US': 'Target room:', 'zh-CN': '目标房间：', 'reuse': true },
            // 中央抽奖区域
            {
                'en-US': 'Pixelization is available',
                'zh-CN': '可将像素转化为装饰物',
                'reuse': true
            },
            { 'en-US': 'You need', 'zh-CN': '您需要\u00A0', 'reuse': true },
            { 'en-US': 'to pixelize one decoration.', 'zh-CN': '\u00A0来抽取装饰物', 'reuse': true },
            {
                'en-US': 'Only decorations from this set will be pixelized, but the cost will be higher.',
                'zh-CN': '只有限定主题的装饰物会被抽到，但是价格会更高。',
                'reuse': true
            },
            { 'en-US': 'Restrict by theme', 'zh-CN': '限定主题', 'reuse': true },
            { 'en-US': 'How to get pixels?', 'zh-CN': '如何获取像素？', 'reuse': true },
            { 'en-US': 'Pixelization progress', 'zh-CN': '像素收集进度', 'reuse': true },
            {
                'en-US': 'Get 500 and pixelize your first decoration!',
                'zh-CN': '获取 500 像素并抽取您的第一个装饰！',
                'reuse': true
            },
            {
                'en-US': /^Get [\d,]+ and pixelize your first decoration!$/,
                'zh-CN': (text) => text
                    .replace(/^Get /, '获取 ')
                    .replace(' and pixelize your first decoration!', ' 像素并抽取您的第一个装饰！'),
                'reuse': true
            },
            {
                'en-US': /^[\d,]+ and pixelize your first decoration!$/,
                'zh-CN': (text) => text.replace(' and pixelize your first decoration!', ' 像素并抽取您的第一个装饰！'),
                'reuse': true
            },
            // 侧边栏 Steam 交互相关
            { 'en-US': 'error connecting to Steam', 'zh-CN': '连接至 Steam 时发生错误', 'reuse': true },
            { 'en-US': 'Drag to Transfer to Steam', 'zh-CN': '拖拽物品转移到 Steam 库存', 'reuse': true },
            {
                'en-US': 'Dragged decorations will be deactivated.',
                'zh-CN': '被拖拽的物品将会变为未启用状态',
                'reuse': true
            },
            { 'en-US': 'Transfer to Steam', 'zh-CN': '转移到 Steam 库存', 'reuse': true },
            { 'en-US': 'Convert to pixels', 'zh-CN': '分解为像素', 'reuse': true },
            { 'en-US': 'Convert to Pixels', 'zh-CN': '分解为像素', 'reuse': true },
            { 'en-US': 'Are you sure you want to convert decoration(s) back to pixels?', 'zh-CN': '确定要将这些装饰物分解为像素吗？', 'reuse': true },
            { 'en-US': 'You', 'zh-CN': '您', 'reuse': true },
            { 'en-US': 'can not', 'zh-CN': '将不能', 'reuse': true },
            { 'en-US': 'use decoration in the future.', 'zh-CN': '继续使用此装饰物', 'reuse': true },
            { 'en-US': 'Steam inventory', 'zh-CN': 'Steam 库存', 'reuse': true },
            {
                'en-US': 'Steam Community Market',
                'zh-CN': 'Steam 社区市场',
                'reuse': true
            },
            {
                'en-US': 'Taking from Steam...',
                'zh-CN': '正在从 Steam 库存获取...',
                'reuse': true
            },
            {
                'en-US': 'Transfering to Steam...',
                'zh-CN': '正在转移至 Steam 库存...',
                'reuse': true
            },
            // 分解
            { 'en-US': 'Convert', 'zh-CN': '分解', 'reuse': true },
            {
                'en-US': 'These decorations will be converted back to',
                'zh-CN': '这些装饰物将会分解为',
                'reuse': true
            },
            {
                'en-US': 'This decoration will be converted back to',
                'zh-CN': '这个装饰物将会分解为',
                'reuse': true
            },
            { 'en-US': 'This action', 'zh-CN': '这个操作', 'reuse': true },
            { 'en-US': 'can not be undone', 'zh-CN': '不能被撤销', 'reuse': true },
            {
                'en-US': '. Your decorations will be lost.',
                'zh-CN': '。您的装饰物会消失。',
                'reuse': true
            },
            {
                'en-US': '. Your decoration will be lost.',
                'zh-CN': '。您的装饰物会消失。',
                'reuse': true
            },
            {
                'en-US': 'Decoration successfully converted.',
                'zh-CN': '装饰物分解成功',
                'reuse': true
            },
            {
                'en-US': 'Decorations successfully converted.',
                'zh-CN': '装饰物分解成功',
                'reuse': true
            },
            { 'en-US': 'You got', 'zh-CN': '您获得了', 'reuse': true },
            {
                'en-US': 'Congratulations! You have pixelized new decorations!',
                'zh-CN': '恭喜！您抽到了新的装饰物！',
                'reuse': true
            },
            // 底边栏
            { 'en-US': 'Select all', 'zh-CN': '全选', 'reuse': true },
            {
                'en-US': 'Are you sure you want to deactivate decoration(s)?',
                'zh-CN': '确定要停用勾选的装饰吗？',
                'reuse': true
            },
            {
                'en-US': 'They will be saved in your account and can be reactivated in the future.',
                'zh-CN': '这些装饰将会继续存储在您的账户中，您可以之后再启用它们。',
                'reuse': true
            },
            { 'en-US': 'Deactivate', 'zh-CN': '停用', 'reuse': true },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            // 这里暂时放弃显示选中了多少个内容
            { 'en-US': /Unselect \(\d+\)/, 'zh-CN': () => '取消选中', 'reuse': true },
            // {
            //     'selector': 'button.btn.btn--transparent',
            //     'zh-CN': (el: HTMLElement) => {
            //         el.innerHTML = el.innerHTML.replace('Unselect', '撤销选择')
            //     },
            //     'protect': true,
            //     'reuse': true
            // },
            // 明细
            // 皮肤明细
            {
                'en-US': 'You can use this image to decorate your creeps.',
                'zh-CN': '您可以用此物品来装饰您的 creep。',
                'reuse': true
            },
            { 'en-US': 'Name Filter', 'zh-CN': '名称过滤器', 'reuse': true },
            {
                'en-US': 'You can enter multiple filters.',
                'zh-CN': '您可以输入多个过滤器',
                'reuse': true
            },
            { 'en-US': 'Exclude', 'zh-CN': '除外', 'reuse': true },
            { 'en-US': 'Alpha', 'zh-CN': '透明度', 'reuse': true },
            { 'en-US': 'Brightness', 'zh-CN': '亮度', 'reuse': true },
            { 'en-US': 'Convert back to', 'zh-CN': '分解为 ', 'reuse': true },
            { 'en-US': 'Back edit', 'zh-CN': '返回编辑', 'reuse': true },
            { 'en-US': 'Decoration activated', 'zh-CN': '装饰已启用', 'reuse': true },
            { 'en-US': 'Activate now', 'zh-CN': '立刻启用', 'reuse': true },
            { 'en-US': 'Got it', 'zh-CN': '好的', 'reuse': true },
            // {
            //     'selector': 'p.ng-star-inserted > div',
            //     'zh-CN': (el: HTMLElement) => {
            //         el.innerHTML = el.innerHTML.replace('Decoration', '装饰')
            //         el.innerHTML = el.innerHTML.replace('activated.', '已启用')
            //     }
            // },
            {
                'en-US': 'You can convert it back to',
                'zh-CN': '您可以在停用之后把它分解为 ',
                'reuse': true
            },
            { 'en-US': 'after deactivation', 'zh-CN': '停用后', 'reuse': true },
            // 涂鸦明细
            {
                'en-US': 'You can place this image as a graffiti on walls.',
                'zh-CN': '您可以将涂鸦放置在墙面上。',
                'reuse': true
            },
            {
                'en-US': 'Adjustable brightness and lighting animation.',
                'zh-CN': '可调节的亮度和发光动画',
                'reuse': true
            },
            { 'en-US': 'Animation', 'zh-CN': '动画', 'reuse': true },
            { 'en-US': 'Flash', 'zh-CN': '闪光', 'reuse': true },
            { 'en-US': 'None', 'zh-CN': '静止', 'reuse': true },
            { 'en-US': 'Slow', 'zh-CN': '慢速', 'reuse': true },
            { 'en-US': 'Fast', 'zh-CN': '快速', 'reuse': true },
            { 'en-US': 'Blink', 'zh-CN': '闪烁', 'reuse': true },
            { 'en-US': 'Neon', 'zh-CN': '霓虹', 'reuse': true },
            // 墙纸
            {
                'en-US': 'You can place this image as a room-wide wall texture.',
                'zh-CN': '您可以将此墙材质应用于一个房间。',
                'reuse': true
            },
            { 'en-US': 'Stroke Brightness', 'zh-CN': '描边亮度', 'reuse': true },
            { 'en-US': 'Choose room', 'zh-CN': '选择房间', 'reuse': true },
            // 地砖
            {
                'en-US': 'You can place this image as a room-wide floor texture.',
                'zh-CN': '您可以将此地面材质应用于一个房间。',
                'reuse': true
            },
            {
                'en-US': 'Adjustable brightness.',
                'zh-CN': '可调节亮度',
                'reuse': true
            },
            { 'en-US': 'Background Brightness', 'zh-CN': '背景亮度', 'reuse': true },
            { 'en-US': 'Foreground Alpha', 'zh-CN': '前景透明度', 'reuse': true },
            { 'en-US': 'Roads Brightness', 'zh-CN': '道路亮度', 'reuse': true },
            { 'en-US': 'Foreground Brightness', 'zh-CN': '前景亮度', 'reuse': true },
            // 徽章/头像
            {
                'en-US': 'You can choose this icon as your account badge',
                'zh-CN': '您可以将此图标作为您的账户徽章（头像）',
                'reuse': true
            },
            {
                'en-US': 'You can choose this icon as your account badge.',
                'zh-CN': '您可以将此图标作为您的账户徽章（头像）。',
                'reuse': true
            },
            {
                'en-US': 'You can use this image to decorate your objects.',
                'zh-CN': '您可以用此物品来装饰您的对象。',
                'reuse': true
            },
            {
                'en-US': 'You can place this image as a room-wide texture.',
                'zh-CN': '您可以将此材质应用于整个房间。',
                'reuse': true
            },
            { 'en-US': 'This room already has an active decoration', 'zh-CN': '该房间已有启用中的装饰', 'reuse': true },
            {
                'en-US': 'Сongratulations! You have successfully purchased this decorations.',
                'zh-CN': '恭喜！您已成功购买这些装饰。',
                'reuse': true
            },
            // 购买CPU
            {
                'en-US': 'This item allows you to unlock full CPU in your account for 1 day.',
                'zh-CN': '此物品可以让您解锁账户中的全额 CPU 1 天。',
                'reuse': true
            },
            {
                'en-US': 'Remember that by buying resources in our store',
                'zh-CN': '请记住，通过在我们的商店购买物品，',
                'reuse': true
            },
            {
                'en-US': 'you support game development! ☻',
                'zh-CN': '您就是在支持我们的游戏开发！☻',
                'reuse': true
            },
            {
                'en-US': 'All prices exclude VAT where applicable.',
                'zh-CN': '所有价格均不含增值税（如适用）。',
                'reuse': true
            },
            { 'en-US': 'or', 'zh-CN': '或者', 'reuse': true },
            { 'en-US': 'in-game market', 'zh-CN': '在游戏内市场购买', 'reuse': true },
            {
                'en-US': 'Activates full unlocked',
                'zh-CN': '完全激活全额 CPU',
                'reuse': true
            },
            { 'en-US': 'CPU indefinitely!', 'zh-CN': '无限期！', 'reuse': true },
            { 'en-US': 'Lifetime CPU', 'zh-CN': '终生 CPU', 'reuse': true },
            { 'en-US': 'You have', 'zh-CN': '您目前拥有 ', 'reuse': true },
            // pixel
            {
                'en-US': 'Pixels are used to pixelize new decorations.',
                'zh-CN': '像素可以用来抽取新的装饰物。',
                'reuse': true
            },
            {
                'en-US': 'Generate pixels in-game',
                'zh-CN': '通过游戏内指令',
                'reuse': true
            },
            { 'en-US': 'using command', 'zh-CN': '生成 pixel', 'reuse': true },
            {
                'en-US': /^This will consume [\d,]+ CPU\.$/,
                'zh-CN': (text) => text.replace('This will consume ', '这将消耗 ').replace(' CPU.', ' CPU。'),
                'reuse': true
            },
            {
                'en-US': 'This will consume 5,000 CPU.',
                'zh-CN': '这将消耗 5,000 CPU。',
                'reuse': true
            },
            {
                'en-US': 'Learn more about CPU.',
                'zh-CN': '了解更多 CPU 的知识',
                'reuse': true
            },
            // 会导致无法更新内容，暂时禁用
            // {
            //     'selector': 'app-store-pixel > section > div > button.btn',
            //     'zh-CN': (el: HTMLElement) => {
            //         el.innerHTML = el.innerHTML.replace('Buy', '购买')
            //         el.innerHTML = el.innerHTML.replace('for', '仅需')
            //     },
            //     'reuse': true
            // },
            // access key
            {
                'en-US': 'Grants access to the Seasonal World or a special event in the Persistent World.',
                'zh-CN': '获得参与赛季世界或者特殊事件的权限。',
                'reuse': true
            },
            {
                'en-US': /^No rank in .+$/,
                'zh-CN': (text) => translateNoRank(text),
                'reuse': true
            },
            // 装饰编辑 / 房间选择 / 转移与激活数量弹窗
            { 'en-US': 'Do you really want to reset all changes?', 'zh-CN': '确定要重置全部修改吗？', 'reuse': true },
            { 'en-US': 'My rooms', 'zh-CN': '我的房间', 'reuse': true },
            { 'en-US': 'Reserved rooms', 'zh-CN': '已预订房间', 'reuse': true },
            {
                'selector': 'h1, h2, h3, .modal-title, md-dialog-content, .mat-dialog-title, [class*="prompt"]',
                'zh-CN': (el) => {
                    const html = el.innerHTML;
                    if (!html.includes('do you want to transfer') && !html.includes('do you want to activate'))
                        return;
                    el.innerHTML = html
                        .replace('How many <span class="--color-text-pixels">Pixels</span> do you want to transfer?', '您要转移多少 <span class="--color-text-pixels">像素</span>？')
                        .replace('How many <span class="--color-text-cpu-unlock">CPU Unlocks</span> do you want to transfer?', '您要转移多少 <span class="--color-text-cpu-unlock">CPU 解锁</span>？')
                        .replace('How many <span class="--color-text-cpu-unlock">CPU Unlocks</span> do you want to activate?', '您要激活多少 <span class="--color-text-cpu-unlock">CPU 解锁</span>？')
                        .replace('How many <span class="--color-text-keys">Access keys</span> do you want to transfer?', '您要转移多少 <span class="--color-text-keys">访问密钥</span>？');
                },
                'reuse': true,
                'ingnoreRepeatedCheck': true
            },
            {
                'selector': 'button, .btn, [mat-button]',
                'zh-CN': (el) => {
                    const html = el.innerHTML;
                    if (html.includes('to Steam') && (html.includes('Transfer') || html.includes('app-icon-'))) {
                        el.innerHTML = html
                            .replace(/^Transfer(&nbsp;|\s)/, '转移$1')
                            .replace(/(&nbsp;|\s)to Steam$/, '$1到 Steam');
                        return;
                    }
                    if (html.includes('app-icon-cpu-unlock') && html.includes('Activate')) {
                        el.innerHTML = html.replace(/^Activate(&nbsp;|\s)/, '激活$1');
                    }
                },
                'reuse': true,
                'ingnoreRepeatedCheck': true
            }
        ]
    };

    const PROFILE_SEASON_TITLE = {
        'POWER<br>POINTS': 'Power 点数',
        'POWER<br>RANK': 'Power 排名',
        'CONTROL<br>POINTS': '控制点数',
        'EXPANSION<br>RANK': '扩张排名'
    };
    const content$h = {
        hashs: ['#!/profile'],
        content: [
            { 'en-US': 'View Steam profile', 'zh-CN': '查看 Steam 个人资料' },
            { 'en-US': 'Send message', 'zh-CN': '发送信息' },
            { 'en-US': 'My overview', 'zh-CN': '我的总览' },
            { 'en-US': 'Current month', 'zh-CN': '本月统计' },
            { 'en-US': 'Last season', 'zh-CN': '上一赛季', 'reuse': true },
            { 'en-US': 'EXPANSION', 'zh-CN': '扩张' },
            { 'en-US': 'CONTROL', 'zh-CN': '控制' },
            { 'en-US': 'POINTS', 'zh-CN': '点数', 'reuse': true },
            { 'en-US': 'RANK', 'zh-CN': '排名', 'reuse': true },
            { 'en-US': 'Show all', 'zh-CN': '显示全部', 'reuse': true },
            { 'en-US': 'Hide', 'zh-CN': '收起', 'reuse': true },
            { 'en-US': 'User not found', 'zh-CN': '未找到该用户', 'reuse': true },
            {
                'selector': '.profile-season .title',
                'zh-CN': translateMultiple(PROFILE_SEASON_TITLE),
                'reuse': true
            },
            getOverviewHeaderContent()
        ]
    };

    const content$i = {
        hashs: ['#!/rank'],
        content: [
            { 'en-US': 'Search by name', 'zh-CN': '搜索玩家名' },
            { 'en-US': 'Rank', 'zh-CN': '排名' },
            { 'en-US': 'Player', 'zh-CN': '玩家' },
            { 'en-US': 'Control points', 'zh-CN': '控制点数' },
            { 'en-US': 'Power points', 'zh-CN': 'Power 点数' },
            { 'en-US': 'Expansion Rank', 'zh-CN': '扩张排行榜' },
            { 'en-US': 'Power Rank', 'zh-CN': 'Power 排行榜' },
            {
                'en-US': 'The leaderboard of players expansion during a month. You earn rating points for upgrading any of your Controllers.',
                'zh-CN': '本排行统计了玩家在本月的扩张程度。您可以通过升级任何属于您的控制器来获得排名积分。'
            },
            {
                'en-US': 'The leaderboard of power gained during a month. You earn rating points for processing power in your Power Spawns.',
                'zh-CN': '本排行统计了玩家本月获得的 Power。您可以通过在 Power Spawn 中处理 Power 来获得排名积分。'
            },
            {
                'en-US': 'In the end of the month, your rank is reset.',
                'zh-CN': '在月末时您的排名将会被重置。'
            },
            { 'en-US': 'YOUR RANK', 'zh-CN': '您的排名' },
            { 'en-US': 'Your Rank', 'zh-CN': '您的排名', 'reuse': true },
            { 'en-US': 'Leaderboards', 'zh-CN': '排行榜', 'reuse': true },
            { 'en-US': 'No rank', 'zh-CN': '暂无排名', 'reuse': true },
            {
                'en-US': /^No rank in .+$/,
                'zh-CN': (text) => translateNoRank(text),
                'reuse': true
            },
            { 'en-US': 'Learn more', 'zh-CN': '了解更多' }
        ]
    };

    /**
     * 账户管理入口页面
     * @see https://screeps.com/a/#!/account
     */
    const content$j = {
        hashs: ['#!/account'],
        content: [
            { 'en-US': 'Account', 'zh-CN': '账户' },
            { 'en-US': 'Notifications', 'zh-CN': '通知' },
            { 'en-US': 'Player name', 'zh-CN': '玩家昵称' },
            { 'en-US': 'Badge', 'zh-CN': '徽标' },
            { 'en-US': 'E-mail', 'zh-CN': '邮箱' },
            { 'en-US': 'Password', 'zh-CN': '密码', 'reuse': true },
            { 'en-US': 'Auth tokens', 'zh-CN': '验证令牌' },
            {
                'en-US': 'Keep yourself notified about what is happening in the game.',
                'zh-CN': '让自己时刻了解游戏中发生了什么。'
            },
            { 'en-US': 'Learn more', 'zh-CN': '了解更多', 'reuse': true },
            {
                'en-US': 'Link your Steam account to use the same account in both web and Steam versions of the game.',
                'zh-CN': '关联您的 Steam 账户，以便在网页版和 Steam 版游戏中使用同一账户。'
            },
            {
                'en-US': 'You can link your GitHub account and automatically pull code to Screeps from any of your GitHub repositories.',
                'zh-CN': '您可以关联 GitHub 账户，并让 Screeps 自动从您的任意 GitHub 仓库拉取代码。'
            },
            { 'en-US': 'CPU Unlock', 'zh-CN': 'CPU 解锁', 'reuse': true },
            { 'en-US': 'CPU Unlock:', 'zh-CN': 'CPU 解锁：', 'reuse': true },
            { 'en-US': 'Notifications enabled', 'zh-CN': '启用通知' },
            { 'en-US': 'Send interval', 'zh-CN': '通知发送间隔', 'reuse': true },
            { 'en-US': 'Send when online', 'zh-CN': '在线时是否发送', 'reuse': true },
            { 'en-US': 'Notify on errors', 'zh-CN': '代码异常时通知', 'reuse': true },
            { 'en-US': 'Notify on new messages', 'zh-CN': '有新消息时通知', 'reuse': true },
            // 通知间隔与说明
            { 'en-US': 'Yes', 'zh-CN': '是', 'reuse': true },
            { 'en-US': 'No', 'zh-CN': '否', 'reuse': true },
            { 'en-US': 'Steam', 'zh-CN': 'Steam', 'reuse': true },
            { 'en-US': 'GitHub', 'zh-CN': 'GitHub', 'reuse': true },
            { 'en-US': 'Lifetime', 'zh-CN': '永久', 'reuse': true },
            { 'en-US': 'Active', 'zh-CN': '已激活', 'reuse': true },
            { 'en-US': 'Inactive', 'zh-CN': '未激活', 'reuse': true },
            { 'en-US': 'No tokens', 'zh-CN': '暂无令牌', 'reuse': true },
            {
                'en-US': /^(\d+) tokens?$/,
                'zh-CN': (text) => text.replace(/(\d+) tokens?/, '$1 个令牌'),
                'reuse': true
            },
            { 'en-US': '5 min', 'zh-CN': '5 分钟', 'reuse': true },
            { 'en-US': '10 min', 'zh-CN': '10 分钟', 'reuse': true },
            { 'en-US': '30 min', 'zh-CN': '30 分钟', 'reuse': true },
            { 'en-US': '3 hours', 'zh-CN': '3 小时', 'reuse': true },
            { 'en-US': '6 hours', 'zh-CN': '6 小时', 'reuse': true },
            { 'en-US': '12 hours', 'zh-CN': '12 小时', 'reuse': true },
            { 'en-US': '3 days', 'zh-CN': '3 天', 'reuse': true },
            { 'en-US': 'Immediately', 'zh-CN': '立即', 'reuse': true },
            { 'en-US': 'Every 5 min', 'zh-CN': '每 5 分钟', 'reuse': true },
            { 'en-US': 'Every 10 min', 'zh-CN': '每 10 分钟', 'reuse': true },
            { 'en-US': 'Every 30 min', 'zh-CN': '每 30 分钟', 'reuse': true },
            { 'en-US': 'Every 1 hour', 'zh-CN': '每 1 小时', 'reuse': true },
            { 'en-US': 'Every 3 hours', 'zh-CN': '每 3 小时', 'reuse': true },
            { 'en-US': 'Every 6 hours', 'zh-CN': '每 6 小时', 'reuse': true },
            { 'en-US': 'Every 12 hours', 'zh-CN': '每 12 小时', 'reuse': true },
            { 'en-US': 'Every 24 hours', 'zh-CN': '每 24 小时', 'reuse': true },
            { 'en-US': 'Every 3 days', 'zh-CN': '每 3 天', 'reuse': true },
            { 'en-US': 'Never', 'zh-CN': '从不', 'reuse': true },
            {
                'en-US': 'All notifications will be grouped and mailed out periodically using this interval.',
                'zh-CN': '所有通知将按此间隔合并后定期发送邮件。',
                'reuse': true
            },
            {
                'en-US': 'Send notifications when your script throws an error.',
                'zh-CN': '当您的脚本抛出错误时发送通知。',
                'reuse': true
            },
            {
                'en-US': 'Please specify your e-mail address first.',
                'zh-CN': '请先设置您的邮箱地址。',
                'reuse': true
            },
            // steam 关联
            {
                'en-US': 'Do you really want to unlink your Steam account?',
                'zh-CN': '您确定要解除和 Steam 账户的关联吗？',
                'reuse': true
            },
            { 'en-US': 'LINK TO STEAM', 'zh-CN': '关联 Steam', 'reuse': true },
            { 'en-US': 'Steam user', 'zh-CN': 'Steam 用户' },
            { 'en-US': 'Steam profile link visible', 'zh-CN': 'Steam 个人资料是否可见' },
            // github 关联
            {
                'en-US': 'Do you really want to unlink your GitHub account?',
                'zh-CN': '您确定要解除和 GitHub 账户的关联吗？',
                'reuse': true
            },
            { 'en-US': 'LINK TO GITHUB', 'zh-CN': '关联 GitHub', 'reuse': true },
            { 'en-US': 'GitHub user', 'zh-CN': 'GitHub 用户' },
            { 'en-US': 'Sync from repository', 'zh-CN': '从仓库同步' },
            { 'en-US': 'Not set', 'zh-CN': '未设置' },
            {
                'en-US': 'All your scripts in Screeps account will be overwritten with this action! Are you sure?',
                'zh-CN': '此操作将覆盖您 Screeps 账户中的所有脚本！确定要继续吗？',
                'reuse': true
            },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            { 'en-US': 'OK', 'zh-CN': '确定', 'reuse': true },
            { 'en-US': 'Learn how to commit scripts from local machine', 'zh-CN': '了解如何从本地机器提交代码' }
        ]
    };

    /**
     * 徽标配置页
     * @see https://screeps.com/a/#!/account/badge
     */
    const content$k = {
        hashs: ['#!/account/badge'],
        content: [
            { 'en-US': 'Shape', 'zh-CN': '形态', 'reuse': true },
            { 'en-US': 'Color 1', 'zh-CN': '颜色 1', 'reuse': true },
            { 'en-US': 'Color 2', 'zh-CN': '颜色 2', 'reuse': true },
            { 'en-US': 'Color 3', 'zh-CN': '颜色 3', 'reuse': true },
            { 'en-US': 'Save', 'zh-CN': '保存', 'reuse': true },
            { 'en-US': 'Change symbol', 'zh-CN': '选择图案', 'reuse': true },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            { 'en-US': 'Flip', 'zh-CN': '反转', 'reuse': true },
            { 'en-US': 'Random badge', 'zh-CN': '随机徽标', 'reuse': true },
            { 'en-US': 'Choose your symbol:', 'zh-CN': '选择您的图案', 'reuse': true }
        ]
    };

    /**
     * 邮箱配置页
     * @see https://screeps.com/a/#!/account/email
     */
    const content$l = {
        hashs: ['#!/account/email'],
        content: [
            { 'en-US': 'Change e-mail', 'zh-CN': '邮箱设置' },
            { 'en-US': 'New e-mail', 'zh-CN': '新的邮箱' },
            { 'en-US': 'Save', 'zh-CN': '保存' },
            { 'en-US': 'Cancel', 'zh-CN': '取消' },
            {
                'en-US': 'Please specify your e-mail address first.',
                'zh-CN': '请先设置您的邮箱地址。',
                'reuse': true
            }
        ]
    };

    /**
     * 密码重置配置页
     * @see https://screeps.com/a/#!/account/password
     */
    const content$m = {
        hashs: ['#!/account/password'],
        content: [
            { 'en-US': 'Change password', 'zh-CN': '修改密码' },
            { 'en-US': 'Old Password', 'zh-CN': '旧密码' },
            { 'en-US': 'New Password', 'zh-CN': '新密码' },
            { 'en-US': 'Confirm Password', 'zh-CN': '确认密码' },
            { 'en-US': 'Password doesn\'t match.', 'zh-CN': '密码不匹配。', 'reuse': true },
            { 'en-US': 'Your current password.', 'zh-CN': '您的当前密码。', 'reuse': true },
            {
                'en-US': 'Must be at least 8 characters including one uppercase letter, one special character and alphanumeric characters.',
                'zh-CN': '最少需要 8 个字符，包含一个大写字母、一个特殊字符以及数字和字母字符。',
                'reuse': true
            },
            { 'en-US': 'Once again please.', 'zh-CN': '请再次输入。', 'reuse': true },
            { 'en-US': 'Save', 'zh-CN': '保存' },
            { 'en-US': 'Cancel', 'zh-CN': '取消' }
        ]
    };

    const TOOLTIP_LABEL$1 = {
        'Turn off rate limiting for 2 hours': '解除 2 小时的访问速率限制',
        'Remove': '移除'
    };
    /**
     * 验证令牌管理
     * @see https://screeps.com/a/#!/account/auth-tokens
     */
    const content$n = {
        hashs: ['#!/account/auth-tokens'],
        content: [
            { 'en-US': 'Auth Tokens', 'zh-CN': '验证令牌' },
            { 'en-US': 'Add new auth token', 'zh-CN': '添加一个新的验证令牌' },
            { 'en-US': 'Description (optional)', 'zh-CN': '描述（可选）' },
            { 'en-US': 'Only selected endpoints:', 'zh-CN': '仅允许访问选中接口' },
            { 'en-US': 'Generate token', 'zh-CN': '生成令牌' },
            {
                'en-US': 'You can create tokens to authenticate to our Web API endpoints in external tools.\nThese tokens allow to skip solving CAPTCHA on login, but rate limiting is applied.',
                'zh-CN': '您可以创建令牌，供外部工具调用我们的 Web API 接口时进行身份验证。这些令牌可让您在登录时跳过验证码，但仍会受到访问速率限制。',
                'reuse': true
            },
            {
                'en-US': 'You can create tokens to authenticate to our Web API endpoints in external tools. These tokens allow to skip solving CAPTCHA on login, but rate limiting is applied.',
                'zh-CN': '您可以创建令牌，供外部工具调用我们的 Web API 接口时进行身份验证。这些令牌可让您在登录时跳过验证码，但仍会受到访问速率限制。',
                'reuse': true
            },
            { 'en-US': 'Memory segments', 'zh-CN': '内存片段', 'reuse': true },
            { 'en-US': 'Memory segments:', 'zh-CN': '内存片段：', 'reuse': true },
            {
                'en-US': 'Specify memory segments IDs separated by a comma or space. Leave blank to allow access to all memory segments.',
                'zh-CN': '请用逗号或空格分隔内存片段 ID。留空则允许访问全部内存片段。'
            },
            { 'en-US': 'Token:', 'zh-CN': '令牌：', 'reuse': true },
            { 'en-US': 'Proceed', 'zh-CN': '继续', 'reuse': true },
            { 'en-US': 'Rate limiting will be turned off for 2 hours.', 'zh-CN': '访问速率限制将关闭 2 小时。', 'reuse': true },
            { 'en-US': 'Success! You can close this window now.', 'zh-CN': '成功！您现在可以关闭此窗口。', 'reuse': true },
            { 'en-US': 'Full access', 'zh-CN': '完全访问权限', 'reuse': true },
            { 'en-US': 'WebSockets (console)', 'zh-CN': 'WebSockets (控制台)', 'reuse': true },
            { 'en-US': 'WebSockets (rooms)', 'zh-CN': 'WebSockets (房间)', 'reuse': true },
            {
                'en-US': 'Be sure to record your generated token, it will not be shown again!',
                'zh-CN': '请务必妥善保管该令牌，它将不会再次显示！',
                'reuse': true
            },
            { 'en-US': 'OK', 'zh-CN': '明白', 'reuse': true },
            {
                'selector': 'div.tooltip.ng-scope.ng-isolate-scope > div.tooltip-inner.ng-binding',
                'zh-CN': (el) => {
                    const newContent = TOOLTIP_LABEL$1[el.innerHTML];
                    if (newContent)
                        el.innerHTML = newContent;
                },
                'reuse': true
            }
        ]
    };

    /**
     * GitHub 集成
     * @see https://screeps.com/a/#!/account/github
     */
    const content$o = {
        hashs: ['#!/account/github'],
        content: [
            { 'en-US': 'GitHub Integration', 'zh-CN': 'GitHub 集成' },
            { 'en-US': 'Sync from:', 'zh-CN': '同步来源：' },
            { 'en-US': 'Reset', 'zh-CN': '重置', 'reuse': true },
            { 'en-US': 'Sync', 'zh-CN': '同步', 'reuse': true },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            {
                'selector': '[placeholder="Select repository"]',
                'zh-CN': (el) => el.setAttribute('placeholder', '选择仓库'),
                'reuse': true
            },
            {
                'selector': 'input[placeholder="Folder"]',
                'zh-CN': (el) => el.setAttribute('placeholder', '文件夹'),
                'reuse': true
            }
        ]
    };

    /**
     * 运行时设置
     * @see https://screeps.com/a/#!/account/runtime
     */
    const content$p = {
        hashs: ['#!/account/runtime'],
        content: [
            { 'en-US': 'Runtime', 'zh-CN': '运行时' },
            {
                'en-US': 'These settings control how your script is executed in runtime.',
                'zh-CN': '这些设置控制您的脚本在运行时如何执行。'
            },
            { 'en-US': 'Virtual machine', 'zh-CN': '虚拟机' },
            { 'en-US': 'Isolated (default)', 'zh-CN': '隔离（默认）', 'reuse': true },
            { 'en-US': 'Shared (legacy)', 'zh-CN': '共享（旧版）', 'reuse': true }
        ]
    };

    /**
     * CPU 解锁 / 订阅
     * @see https://screeps.com/a/#!/account/subscription
     */
    const content$q = {
        hashs: ['#!/account/subscription'],
        content: [
            { 'en-US': 'CPU Unlock', 'zh-CN': 'CPU 解锁', 'reuse': true },
            { 'en-US': 'CPU Unlock:', 'zh-CN': 'CPU 解锁：', 'reuse': true },
            { 'en-US': 'Lifetime', 'zh-CN': '永久', 'reuse': true },
            { 'en-US': 'Active', 'zh-CN': '已激活', 'reuse': true },
            { 'en-US': 'Inactive', 'zh-CN': '未激活', 'reuse': true },
            { 'en-US': 'Next renewal:', 'zh-CN': '下次续订：' },
            { 'en-US': 'There is a problem with your Steam subscription', 'zh-CN': '您的 Steam 订阅出现问题' },
            { 'en-US': 'View on Steam', 'zh-CN': '在 Steam 上查看' },
            { 'en-US': 'Order', 'zh-CN': '订购', 'reuse': true },
            { 'en-US': 'Cancel subscription', 'zh-CN': '取消订阅' },
            { 'en-US': 'Activate', 'zh-CN': '激活', 'reuse': true },
            { 'en-US': 'You have got', 'zh-CN': '您已获得', 'reuse': true },
            {
                'en-US': 'of game subscription time converted from your CPU Credits. Please note that once activated, you will not be able to suspend this subscription.',
                'zh-CN': '的游戏订阅时长（由 CPU 点数转换而来）。请注意，激活后将无法暂停此订阅。',
                'reuse': true
            }
        ]
    };

    var account = [content$j, content$k, content$l, content$m, content$n, content$o, content$p, content$q];

    const content$r = {
        hashs: ['#!/enter'],
        content: [
            { 'en-US': 'Persistent World', 'zh-CN': '永恒世界' },
            {
                'selector': 'body > app2-router-outlet > app-enter-base > section > p',
                'zh-CN': '无限制地发展您的殖民地，在这个巨大的永恒世界的历史上留下您的印记。'
            },
            {
                'selector': 'body > app2-router-outlet > app-enter-base > section > p',
                'zh-CN': '无限制地发展您的殖民地，在这个巨大的永恒世界的历史上留下您的印记。'
            },
            { 'en-US': 'Enter', 'zh-CN': '进入', 'reuse': true },
            { 'en-US': 'Seasonal World', 'zh-CN': '赛季世界' },
            {
                'selector': 'body > app2-router-outlet > app-enter-base > aside > div.__intro.--flex.--hcenter.--vcenter.--column > p',
                'zh-CN': '在赛季排名中拔得头筹，<br _ngcontent-yvh-c3="">并在和其他玩家的竞争中<br _ngcontent-yvh-c3="">赢取超棒的奖励。'
            },
            {
                'en-US': 'The season entry fee is changed according to the following schedule:',
                'zh-CN': '赛季入场费用将按以下时间表调整：'
            },
            {
                'en-US': 'Grants access to the Seasonal World or a special event in the Persistent World.',
                'zh-CN': '解锁赛季世界或永恒世界中的特殊事件',
                'reuse': true
            },
            {
                'en-US': 'Remember that by buying resources in our store',
                'zh-CN': '请记住，在我们的商店中购买资源',
                'reuse': true
            },
            {
                'en-US': 'you support game development! ☻',
                'zh-CN': '就是在支持游戏开发！☻',
                'reuse': true
            },
            {
                'en-US': 'All prices exclude VAT where applicable.',
                'zh-CN': '所有价格均不含增值税（如适用）。 ',
                'reuse': true
            },
            { 'en-US': 'or', 'zh-CN': '或者' },
            { 'en-US': 'in-game market', 'zh-CN': '\u00A0游戏内市场' },
            { 'en-US': 'In-game Market', 'zh-CN': '游戏内市场', 'reuse': true },
            {
                'en-US': 'CPU Unlock',
                'zh-CN': 'CPU 解锁',
                'reuse': true
            },
            {
                'en-US': 'This item allows you to unlock full CPU in your account for 1 day.',
                'zh-CN': '此物品可让您的账户解锁完整 CPU，持续 1 天。',
                'reuse': true
            },
            { 'en-US': 'Lifetime CPU Unlock', 'zh-CN': '永久 CPU 解锁', 'reuse': true },
            { 'en-US': 'Get full CPU permanently', 'zh-CN': '永久获得完整 CPU', 'reuse': true },
            { 'en-US': 'with no time limit', 'zh-CN': '不受时间限制', 'reuse': true },
            { 'en-US': 'Activate', 'zh-CN': '激活', 'reuse': true },
            { 'en-US': 'You have', 'zh-CN': '您拥有', 'reuse': true },
            /* {
                'selector': 'body > app2-router-outlet > app-enter-base > aside > div.__intro.--flex.--hcenter.--vcenter.--column > div.--flex.--column > app-time-left',
                'zh-CN': (el: HTMLElement) => {
                     el.innerHTML = el.innerHTML.replace('d', '天')
                    // el.innerHTML = el.innerHTML.replace('left', ' 剩余')
                },
                'reuse': true
            }, */
            { 'en-US': 'View details', 'zh-CN': '了解更多细节' },
            { 'en-US': 'To join the season you need to have', 'zh-CN': '要加入赛季，您需要持有' },
            { 'en-US': 'season keys.', 'zh-CN': '赛季钥匙。' },
            {
                'en-US': 'You need a Steam license or full unlocked CPU to start playing in the Persistent World.',
                'zh-CN': '在永恒世界游玩您需要一个 Steam 许可或完全解锁的 CPU 权限。'
            },
            { 'en-US': 'Screeps on Steam', 'zh-CN': '在 Steam 上的 Screeps' },
            { 'en-US': 'Steam license', 'zh-CN': 'Steam 许可证', 'reuse': true },
            {
                'en-US': 'Steam game license includes limited 20 CPU with no expiration',
                'zh-CN': 'Steam 游戏许可证永久提供上限为 20 的 CPU 额度',
                'reuse': true
            },
            { 'en-US': 'Gives limited 20 CPU indefinitely', 'zh-CN': '永久提供上限为 20 的 CPU 额度' },
            { 'en-US': 'CPU Unlocks', 'zh-CN': 'CPU 解锁' },
            { 'en-US': 'Activates full unlocked CPU for 1 day each', 'zh-CN': '每一个可以激活一天完全解锁的 CPU 权限' },
            { 'en-US': 'I have a coupon', 'zh-CN': '我有一个优惠码' },
            { 'en-US': 'Enter your coupon code', 'zh-CN': '输入您的优惠码' },
            { 'en-US': 'Code', 'zh-CN': '优惠码' },
            { 'en-US': 'Required Field', 'zh-CN': '必填' },
            { 'en-US': 'Start from a clean slate', 'zh-CN': '从零开始', 'reuse': true },
            { 'en-US': 'on equal footing with other players', 'zh-CN': '与其他玩家在同一起点', 'reuse': true },
            { 'en-US': 'and compete for valuable rewards.', 'zh-CN': '争夺丰厚奖励。', 'reuse': true },
            { 'en-US': 'FREE ENTRY', 'zh-CN': '免费参加', 'reuse': true },
            { 'en-US': 'Ok', 'zh-CN': '确定' },
            { 'en-US': 'Cancel', 'zh-CN': '取消' },
            {
                'en-US': 'You already have an active subscription. Would you like to convert this credits coupon into subscription time? The conversion will be done based on 90 credits/day rate.',
                'zh-CN': '您已有有效订阅。是否要将此点数兑换券转换为订阅时长？兑换比例为每天 90 点。',
                'reuse': true
            },
            {
                'en-US': 'You still have CPU Credits to spend. To activate your subscription under the new model, please convert your Credits into subscription days.',
                'zh-CN': '您仍有 CPU 点数未使用。要按新模式激活订阅，请先将点数转换为订阅天数。',
                'reuse': true
            },
            {
                'selector': 'body > app2-router-outlet > app-enter-base p, app-enter-base p',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML
                        .replace('Develop your colony and make your mark <br>in the history of this huge everlasting world.', '无限制地发展您的殖民地，在这个巨大永恒世界的历史上留下您的印记。')
                        .replace('Develop your colony and make your mark in the history of this huge everlasting world.', '无限制地发展您的殖民地，在这个巨大永恒世界的历史上留下您的印记。');
                },
                'reuse': true,
                'ingnoreRepeatedCheck': true
            },
            { 'en-US': 'Get Access', 'zh-CN': '获取通行权限', 'reuse': true },
            { 'en-US': 'View first season', 'zh-CN': '查看首个赛季', 'reuse': true },
            {
                'selector': 'app-enter-base li, app-enter-base .__actions, app-enter-base section',
                'zh-CN': (el) => {
                    if (!el.innerHTML.includes('A new season every 3 months'))
                        return;
                    el.innerHTML = el.innerHTML.replace(/<b>A new season every 3 months<\/b> introduces different arenas and\s*challenges to keep the meta changing and leave room for\s*newcomers\./, '<b>每 3 个月开启新赛季</b>，引入不同的竞技场与挑战，保持环境变化并为新人留出空间。');
                },
                'reuse': true,
                'ingnoreRepeatedCheck': true
            },
            {
                'en-US': 'Buy with',
                'zh-CN': '花费',
                'reuse': true
            },
            { 'en-US': 'Access Keys', 'zh-CN': '访问密钥', 'reuse': true },
            { 'en-US': 'Your Steam key:', 'zh-CN': '您的 Steam 密钥：', 'reuse': true }
        ]
    };

    const content$s = {
        hashs: ['#!/shards', '#!/shards2'],
        content: [
            { 'en-US': 'Shards', 'zh-CN': 'Shard' },
            {
                'selector': '._back',
                'zh-CN': (el) => {
                    el.setAttribute('content', '选择世界');
                }
            },
            { 'en-US': 'World shards are isolated from each other and run your code separately.', 'zh-CN': '各个世界 Shard 彼此独立，并分别运行您的代码。' },
            { 'en-US': 'Your creeps can travel between them using special portals.', 'zh-CN': '您的 creep 可通过特殊传送门在不同 Shard 之间穿行。' },
            { 'en-US': 'Learn more', 'zh-CN': '了解更多' },
            { 'en-US': 'claimable rooms', 'zh-CN': '可占领房间', 'reuse': true },
            { 'en-US': 'active players', 'zh-CN': '活跃玩家', 'reuse': true },
            { 'en-US': 'avg tick duration', 'zh-CN': '每 tick 平均时间', 'reuse': true },
            { 'en-US': 'CPU limit', 'zh-CN': 'CPU 限制', 'reuse': true },
            // 重新分配后不会立刻显示，暂时隐藏
            // { 'en-US': /CPU assigned/, 'zh-CN': (text: string) => text.replace('assigned', '被分配'), 'reuse': true, 'protect': true },
            { 'en-US': 'Re-assign CPU', 'zh-CN': '重新分配 CPU', 'reuse': true },
            { 'en-US': 'Unused CPU left:', 'zh-CN': '剩余未分配 CPU：' },
            { 'en-US': 'Save CPU', 'zh-CN': '保存 CPU 分配' },
            { 'en-US': 'Cancel', 'zh-CN': '取消' },
            // 分配确认提示
            { 'en-US': 'You\'re going to re-assign your CPU to the following shards:', 'zh-CN': '您将把 CPU 重新分配给以下 Shard：', 'reuse': true },
            { 'en-US': 'You will not be able to change these settings in the next', 'zh-CN': '在接下来的 ', 'reuse': true },
            { 'en-US': /hours/, 'zh-CN': (text) => text.replace('hours', '小时里您将无法再次编辑该配置'), 'reuse': true },
            { 'en-US': 'Do you want to proceed?', 'zh-CN': '确定要继续吗？', 'reuse': true },
            { 'en-US': 'Ok', 'zh-CN': '确定', 'reuse': true },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            { 'en-US': 'You have exceeded shard CPU limit', 'zh-CN': '已超出该 Shard 的 CPU 上限', 'reuse': true }
        ]
    };

    /**
     * 图表右上角的下拉框选项
     */
    const GRAPH_SELECT_LIST$1 = {
        'None': '无',
        'Owner control level': '所有者的房间控制等级',
        'Claimable': '是否可被占领',
        'Minerals': '矿物类型',
        'Power enabled': 'Power 启用状态',
        'Control points for the last 1 hour': '过去1小时控制点数增长',
        'Control points for the last 24 hours': '过去24小时控制点数增长',
        'Control points for the last 7 days': '过去7天控制点数增长',
        'Energy harvested for the last 1 hour': '过去1小时能量采集',
        'Energy harvested for the last 24 hours': '过去24小时能量采集',
        'Energy harvested for the last 7 days': '过去7天能量采集',
        'Energy spent on construction for the last 1 hour': '过去1小时的能量 - 建筑消耗',
        'Energy spent on construction for the last 24 hours': '过去24小时的能量 - 建筑消耗',
        'Energy spent on construction for the last 7 days': '过去7天的能量 - 建筑消耗',
        'Energy spent on creeps for the last 1 hour': '过去1小时的能量 - 孵化消耗',
        'Energy spent on creeps for the last 24 hours': '过去24小时的能量 - 孵化消耗',
        'Energy spent on creeps for the last 7 days': '过去7天的能量 - 孵化消耗',
        'Creeps produced for the last 1 hour': '过去1小时的 creep 孵化',
        'Creeps produced for the last 24 hours': '过去24小时的 creep 孵化',
        'Creeps produced for the last 7 days': '过去7天的 creep 孵化',
        'Creeps lost for the last 1 hour': '过去1小时的 creep 损失',
        'Creeps lost for the last 24 hours': '过去24小时的 creep 损失',
        'Creeps lost for the last 7 days': '过去7天的 creep 损失',
        'Power processed for the last 1 hour': '过去 1 小时的 Power 处理量',
        'Power processed for the last 24 hours': '过去 24 小时的 Power 处理量',
        'Power processed for the last 7 days': '过去 7 天的 Power 处理量'
    };
    /**
     * 旧版本地图
     * @see https://screeps.com/a/#!/map/shard3
     */
    const content$t = {
        hashs: ['#!/map/', '#!/map'],
        content: [
            {
                'en-US': 'Check out alpha version of the new world map with support of Decorations and Map Visuals (coming soon)',
                'zh-CN': '切换到支持装饰与地图视觉效果（即将推出）的新版世界地图'
            },
            {
                'selector': '.room-search > input',
                'zh-CN': (el) => {
                    el.setAttribute('placeholder', '通过房间名或玩家名搜索……');
                },
                'reuse': true
            },
            { 'en-US': 'Display:', 'zh-CN': '显示：', 'reuse': true },
            {
                'en-US': /^Display: /,
                'zh-CN': (text) => text.replace(/^Display: /, '显示：').replace(/Owner control level|Claimable|Minerals|Power enabled|Control points for the last 1 hour|Control points for the last 24 hours|Control points for the last 7 days|Energy harvested for the last 1 hour|Energy harvested for the last 24 hours|Energy harvested for the last 7 days|Energy spent on construction for the last 1 hour|Energy spent on construction for the last 24 hours|Energy spent on construction for the last 7 days|Energy spent on creeps for the last 1 hour|Energy spent on creeps for the last 24 hours|Energy spent on creeps for the last 7 days|Creeps produced for the last 1 hour|Creeps produced for the last 24 hours|Creeps produced for the last 7 days|Creeps lost for the last 1 hour|Creeps lost for the last 24 hours|Creeps lost for the last 7 days|Power processed for the last 1 hour|Power processed for the last 24 hours|Power processed for the last 7 days|None/g, (m) => GRAPH_SELECT_LIST$1[m] || m),
                'reuse': true
            },
            { 'en-US': 'Toggle units', 'zh-CN': '开关单位显示', 'reuse': true },
            { 'en-US': 'Owner:', 'zh-CN': '所有者：', 'reuse': true },
            { 'en-US': 'None', 'zh-CN': '无', 'reuse': true },
            /* {
                'selector': 'map-float-info .room-novice.ng-binding.ng-scope',
                'zh-CN': (el: HTMLElement) => {
                    el.innerHTML = el.innerHTML.replace('Novice area', '新手区')
                    el.innerHTML = el.innerHTML.replace('days left', '天剩余')
                },
                'reuse': true
            }, */
            /* {
                'selector': '.room-name.ng-binding',
                'zh-CN': (el: HTMLElement) => {
                    el.innerHTML = el.innerHTML.replace('Room', '房间')
                },
                'reuse': true
            }, */
            { 'en-US': 'Room', 'zh-CN': '房间', 'reuse': true },
            { 'en-US': 'Novice area', 'zh-CN': '新手区', 'reuse': true },
            { 'en-US': 'days left', 'zh-CN': '天剩余', 'reuse': true },
            { 'en-US': 'Safe mode', 'zh-CN': '安全模式', 'reuse': true },
            { 'en-US': 'Not available', 'zh-CN': '未开放', 'reuse': true },
            { 'en-US': 'Sign:', 'zh-CN': '签名：', 'reuse': true },
            { 'en-US': 'Reservation:', 'zh-CN': '预订：', 'reuse': true },
            { 'en-US': 'Mineral:', 'zh-CN': '矿物类型：', 'reuse': true },
            { 'en-US': 'Density:', 'zh-CN': '储量：', 'reuse': true },
            { 'en-US': 'Power enabled:', 'zh-CN': '已启用 Power：', 'reuse': true },
            { 'en-US': 'Control points:', 'zh-CN': '控制点数增长：', 'reuse': true },
            { 'en-US': 'Energy harvested:', 'zh-CN': '能量采集量：', 'reuse': true },
            { 'en-US': 'Energy spent:', 'zh-CN': '能量消耗量：', 'reuse': true },
            { 'en-US': 'Body parts produced:', 'zh-CN': '身体部件生产数量：', 'reuse': true },
            { 'en-US': 'Body parts lost:', 'zh-CN': '身体部件损失数量：', 'reuse': true },
            { 'en-US': 'Power processed:', 'zh-CN': 'Power 处理量：', 'reuse': true },
            // 未选择房间时
            { 'en-US': 'Welcome to the', 'zh-CN': '欢迎来到 ', 'reuse': true },
            { 'en-US': 'screeps world', 'zh-CN': 'SCREEPS 世界', 'reuse': true },
            { 'en-US': 'Choose a room to found your colony.', 'zh-CN': '选择一个房间来建立您的殖民地。', 'reuse': true },
            { 'en-US': 'First time?', 'zh-CN': '第一次尝试？', 'reuse': true },
            { 'en-US': 'See tips how to choose', 'zh-CN': '看看这个帮您选择的小贴士', 'reuse': true },
            { 'en-US': 'OK', 'zh-CN': '好的', 'reuse': true },
            { 'en-US': 'Select your room', 'zh-CN': '挑选您的房间', 'reuse': true },
            { 'en-US': 'Another area', 'zh-CN': '另一个区域', 'reuse': true },
            { 'en-US': 'Random room', 'zh-CN': '随机房间', 'reuse': true },
            {
                'selector': '.stats > div:nth-child(2) > span',
                'zh-CN': translateMultiple({
                    'Ultra': '超高',
                    'High': '高',
                    'Moderate': '中等',
                    'Low': '低'
                }),
                'protect': true,
                'reuse': true
            },
            // 翻译下拉框当前选中值
            {
                'selector': 'button > span.toggle-text.ng-scope > span > b',
                'zh-CN': translateMultiple(GRAPH_SELECT_LIST$1),
                'reuse': true
            },
            // 翻译下拉框选项
            {
                'selector': 'a.ng-binding.ng-scope',
                'zh-CN': translateMultiple(GRAPH_SELECT_LIST$1),
                'reuse': true
            },
            { 'en-US': 'Room not found', 'zh-CN': '未找到该房间' },
            // 失败之后的提示框
            { 'en-US': 'Oops!', 'zh-CN': '真糟糕！' },
            {
                'selector': '.modal-body.alert > div > p',
                'zh-CN': translateMultiple({
                    'It seems that you have lost all your spawns. But cheer up! Losing is fun in Screeps! Your scripts are always with you, your Global Control Level is well and alive, and you can start from scratch and quickly regain your former glory.': '看起来您好像已经失去了所有的 spawn。但是不要灰心！在 Screeps 中失败何尝不是一种乐趣！您的代码始终都在，您的全局控制等级也没有损失，现在您可以从零开始轻松重现往日的荣光！',
                    'Click on the Respawn button below, and all your buildings and creeps will become unowned so that you can reset your spawn in any vacant room on the map. And don\'t forget to <a href="http://docs.screeps.com/defense.html" app-nw-external-link="">build defenses</a> this time!': `点击下方的重生按钮，您将失去现存所有的建筑和 creep，然后您就可以在地图上的任意无主房间重新放置 spawn。这次可不要忘了 <a href="${DOCUMENT_CN}/defense.html" app-nw-external-link="">构建防御</a>！`,
                    'Learn more about birth and death in <a href="http://docs.screeps.com/respawn.html" app-nw-external-link="">this article</a>.': `点击 <a href="${DOCUMENT_CN}/respawn.html" app-nw-external-link="">本文</a> 来了解更多重生与失败的信息。`
                })
            },
            { 'en-US': 'Cancel', 'zh-CN': '取消' }
        ]
    };

    /**
     * 新版本地图
     * @see https://screeps.com/a/#!/map2/shard3
     */
    const content$u = {
        hashs: ['#!/map2'],
        content: [
            { 'en-US': 'Owner:', 'zh-CN': '所有者：', 'reuse': true },
            { 'en-US': 'None', 'zh-CN': '无', 'reuse': true },
            { 'en-US': 'Safe mode', 'zh-CN': '安全模式', 'reuse': true },
            { 'en-US': 'Not available', 'zh-CN': '未开放', 'reuse': true },
            { 'en-US': 'Sign:', 'zh-CN': '签名：', 'reuse': true },
            { 'en-US': 'Reservation:', 'zh-CN': '预订：', 'reuse': true },
            { 'en-US': 'Mineral:', 'zh-CN': '矿物类型：', 'reuse': true },
            { 'en-US': 'Density:', 'zh-CN': '储量：', 'reuse': true },
            { 'en-US': 'Random Room', 'zh-CN': '随机房间', 'reuse': true },
            { 'en-US': 'Display', 'zh-CN': '展示项目：', 'reuse': true },
            { 'en-US': 'Owner control level', 'zh-CN': '所有者的房间控制等级', 'reuse': true },
            { 'en-US': 'Minerals', 'zh-CN': '矿物类型', 'reuse': true },
            { 'en-US': 'Settings', 'zh-CN': '设置', 'reuse': true },
            { 'en-US': 'Preferences', 'zh-CN': '偏好' },
            { 'en-US': 'Show player units', 'zh-CN': '显示玩家单位' },
            { 'en-US': 'Show map visuals', 'zh-CN': '显示地图视觉效果' },
            { 'en-US': 'Highlight claimable areas', 'zh-CN': '高亮可占领房间' },
            {
                'selector': '.__search > input',
                'zh-CN': (el) => {
                    el.setAttribute('placeholder', '通过房间名或玩家名搜索……');
                }
            },
            {
                'selector': 'a.__shards',
                'zh-CN': (el) => el.setAttribute('title', '切换 Shard'),
                'reuse': true
            }
        ]
    };

    var map = [content$t, content$u];

    /**
     * 游戏首页
     * @see https://screeps.com/
     */
    const content$v = {
        hashs: [''],
        content: [
            // 右顶栏
            { 'en-US': 'Status', 'zh-CN': '服务器状态' },
            { 'en-US': 'Docs', 'zh-CN': '文档' },
            { 'en-US': 'Blogs', 'zh-CN': '博客' },
            { 'en-US': 'Forum', 'zh-CN': '讨论组' },
            { 'en-US': 'Sign in', 'zh-CN': '登录' },
            { 'en-US': 'MMO sandbox game for programmers', 'zh-CN': '为程序员量身打造的 MMO 沙盒游戏' },
            { 'en-US': 'It means "scripting creeps"', 'zh-CN': 'Screeps 一词意为“为 creep 编写脚本”（scripting creeps）。' },
            {
                'en-US': 'It\'s an open-source game for programmers,\nwherein the core mechanic is programming',
                'zh-CN': 'Screeps 是一款面向编程爱好者的开源 MMO RTS 沙盒游戏，其核心机制是为您的单位编写 AI。'
            },
            {
                'en-US': 'your units\' AI.\nYou control your colony by writing JavaScript.',
                'zh-CN': '您可以通过书写 JavaScript 代码来掌控自己的殖民地。'
            },
            { 'en-US': 'MMO real-time sandbox with huge persistent world', 'zh-CN': '在广阔永恒的世界中畅玩 MMO 实时沙盒游戏' },
            { 'en-US': 'View on', 'zh-CN': '浏览' },
            { 'en-US': 'Live demo', 'zh-CN': '在线试玩' },
            { 'en-US': 'No registration required', 'zh-CN': '无需注册' },
            { 'en-US': 'Coming soon', 'zh-CN': '即将开放' },
            {
                'selector': 'section.sc-products > div.sc-products__arena > div.sc-products__arena-header > div',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace('Match-based gameplay versus <br> other players', '与其他玩家对抗的匹配对战机制');
                }
            },
            { 'en-US': 'Steam page', 'zh-CN': 'Steam 页面' },
            { 'en-US': 'Subscribe for news', 'zh-CN': '订阅获取新闻' },
            {
                'selector': '#subscribe-dialog > div > h2',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace('Enter your email to stay tuned <br> for news about Screeps Arena development:', '输入您的邮箱来获取 Screeps Arena 的最新进展');
                }
            },
            { 'en-US': 'Subscribe', 'zh-CN': '订阅' },
            { 'en-US': 'Cancel', 'zh-CN': '取消' },
            {
                'selector': 'section.sc-scripting > div > div.sc-block > header > div',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace('Play by', '游戏方式');
                    el.innerHTML = el.innerHTML.replace('<b>S</b>cripting', '写<b>代码</b>');
                }
            },
            {
                'selector': 'section.sc-scripting > div > div.sc-block > ul > li',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace('<em>Real programming</em>, not just pseudocode. You can use libs from real projects.', '<em>用真实的代码编程</em>，而不是伪代码。您可以使用实际项目中的库。');
                    el.innerHTML = el.innerHTML.replace('Use JavaScript or ', '使用 JavaScript 或者通过 WebAssembly');
                    el.innerHTML = el.innerHTML.replace('compile other languages', '编译其它语言。');
                    el.innerHTML = el.innerHTML.replace(' via WebAssembly.', '');
                    el.innerHTML = el.innerHTML.replace('<a class="link" href="http://docs.screeps.com/">Docs and game API</a> of a full-fledged platform.', '包含完整详细的 <a class="link" href="https://screeps-cn.gitee.io/">游戏文档及 API</a>。');
                }
            },
            {
                'selector': 'body > main > section.sc-world > div > div.sc-block',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace('Programmable', '可编程的');
                    el.innerHTML = el.innerHTML.replace('<b>W</b>orld', '<b>世</b>界');
                    el.innerHTML = el.innerHTML.replace('<em>Huge persistent world</em> consisting of 70,000 interconnected game rooms.', '拥有 70,000 个内部相通的游戏房间的<em>巨大永恒世界</em>。');
                    el.innerHTML = el.innerHTML.replace('<em>40-server cluster</em> (160 CPU cores) processing player scripts using Node.js.', '由 <em>40 台服务器组成的集群</em>（160 个 CPU 核心）使用 Node.js 处理玩家脚本。');
                    el.innerHTML = el.innerHTML.replace('Programmable world living a continuous life <em>24/7 in real-time</em> even when you\'re offline.', '可编程世界 <em>在现实中 24/7 不停歇地运行</em>，当您下线后亦是如此。');
                }
            },
            {
                'selector': 'body > main > section.sc-sandbox > div > div.sc-block',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace('Open Source', '开源');
                    el.innerHTML = el.innerHTML.replace('<b>S</b>andbox', '<b>沙</b>盒');
                    el.innerHTML = el.innerHTML.replace('Engine released on <a class="link" href="https://github.com/screeps/screeps">GitHub</a> as an open and moddable program platform.', '游戏引擎在 <a class="link" href="https://github.com/screeps/screeps">GitHub</a> 上作为一个开源且可修改的程序平台发布。');
                    el.innerHTML = el.innerHTML.replace('You can <em>change any aspect</em> of game objects\' behavior.', '您可以 <em>修改</em> 游戏内部对象的 <em>任何行为特征</em>。');
                    el.innerHTML = el.innerHTML.replace('<em>Contribute</em> to the game engine development and <em>earn in-game benefits</em>.', '为游戏引擎做出 <em>贡献</em> 来获得 <em>游戏内的回报</em>。');
                }
            },
            { 'en-US': 'What people say', 'zh-CN': '人们的评价' },
            {
                'selector': 'div.sc-reviews__left-side > a > div',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace('Read reviews on Steam', '浏览 Steam 上的评论');
                    el.innerHTML = el.innerHTML.replace(/(\d+)%&nbsp;of&nbsp;([\d,]+)&nbsp;reviews are positive/, '$2\u00A0条评价中有\u00A0$1%\u00A0为好评');
                }
            },
            {
                'selector': 'body > footer > div > section > header > div',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML.replace(/Our news\s*/, '相关新闻');
                    el.innerHTML = el.innerHTML.replace('in Twitter', '来自 Twitter');
                }
            }
        ]
    };

    /**
     * 注册页
     * @see https://screeps.com/a/#!/register
     */
    const content$w = {
        hashs: ['#!/register'],
        content: [
            { 'en-US': 'Player Name', 'zh-CN': '玩家名' },
            { 'en-US': 'E-mail', 'zh-CN': '邮箱' },
            // 用户名
            {
                'en-US': 'Other players will see this unique name at your rooms, creeps, and structures. At least 3 alphanumeric characters.',
                'zh-CN': '其他玩家会在您的房间、creep 以及建筑上看到这个唯一的名字。需要至少三个数字或字母字符。',
                'reuse': true
            },
            {
                'en-US': /Minimum \d characters./,
                'zh-CN': (text) => text.replace('Minimum', '至少').replace('characters.', '个字符。'),
                'reuse': true
            },
            {
                'en-US': 'This name is already used by another user.',
                'zh-CN': '该名称已经被其他玩家使用了。',
                'reuse': true
            },
            {
                'en-US': 'Only alphanumeric characters are allowed.',
                'zh-CN': '仅允许使用数字或字母字符。',
                'reuse': true
            },
            // 邮箱
            {
                'en-US': 'You will be able to use this e-mail to notify yourself on custom events via in-game API. No spam, we promise.',
                'zh-CN': '您可以通过游戏内 API，在自定义事件发生时向该邮箱发送通知。我们保证不会发送垃圾邮件。',
                'reuse': true
            },
            {
                'en-US': 'Must be a valid e-mail address.',
                'zh-CN': '必须为有效的邮箱地址。',
                'reuse': true
            },
            {
                'en-US': 'This e-mail is already used by another user.',
                'zh-CN': '该邮箱已经被其他玩家使用了。',
                'reuse': true
            },
            // 密码
            {
                'en-US': 'Must be at least 8 characters including at least one numeric character.',
                'zh-CN': '最少需要 8 个字符，包括至少一个数字字符。',
                'reuse': true
            },
            {
                'en-US': 'Please include at least one non-numeric character.',
                'zh-CN': '请确保至少有一个非数字字符。',
                'reuse': true
            },
            {
                'en-US': 'Confirm Password',
                'zh-CN': '确认密码'
            },
            {
                'en-US': 'Once again please.',
                'zh-CN': '请重复一遍您的密码。',
                'reuse': true
            },
            {
                'en-US': 'Password doesn\'t match.',
                'zh-CN': '密码不匹配。',
                'reuse': true
            },
            // 邮箱确认
            { 'en-US': 'Verify E-mail', 'zh-CN': '邮箱确认', 'reuse': true },
            { 'en-US': 'We have sent a confirmation e-mail to you.', 'zh-CN': '我们已向您发送了一份确认邮件。', 'reuse': true },
            { 'en-US': 'Please check your mail and click the link there.', 'zh-CN': '请检查您的邮件并点击其中的链接。', 'reuse': true },
            {
                'en-US': 'By submitting this information you acknowledge that you have read and agree to be bound by the',
                'zh-CN': '提交这些信息，即表示您确认您已阅读并同意 '
            },
            { 'en-US': 'Register', 'zh-CN': '注册' },
            { 'en-US': 'Set username', 'zh-CN': '设置用户名', 'reuse': true },
            // 重置密码
            { 'en-US': 'Password Reset', 'zh-CN': '重置密码' },
            { 'en-US': 'Please specify your account e-mail address.', 'zh-CN': '请输入您账户的邮箱地址。' },
            { 'en-US': 'Send', 'zh-CN': '发送' },
            { 'en-US': 'This e-mail does not exist.', 'zh-CN': '邮箱不存在。', 'reuse': true },
            {
                'en-US': 'We have sent an e-mail to your account address with the instructions of how to change your password.',
                'zh-CN': '我们已向您的账户地址发送了一封电子邮件，其中包含如何更改密码的说明。',
                'reuse': true
            },
            { 'en-US': 'I don\'t want to use in-game notifications', 'zh-CN': '我不想使用游戏内通知', 'reuse': true },
            { 'en-US': 'You can specify your e-mail later in your account settings.', 'zh-CN': '您可以稍后在账户设置中填写邮箱。', 'reuse': true },
            { 'en-US': 'I have an account at screeps.com', 'zh-CN': '我已有 screeps.com 账户', 'reuse': true },
            { 'en-US': 'Only alphanumeric and special characters are allowed.', 'zh-CN': '仅允许使用字母、数字和特殊字符。', 'reuse': true },
            { 'en-US': 'Please include at least one numeric character.', 'zh-CN': '请至少包含一个数字字符。', 'reuse': true },
            { 'en-US': 'Must be at least 8 characters including at least one numeric letter.', 'zh-CN': '最少需要 8 个字符，包括至少一个数字。', 'reuse': true },
            { 'en-US': 'Change Password', 'zh-CN': '修改密码', 'reuse': true },
            { 'en-US': 'Your New Password', 'zh-CN': '新密码', 'reuse': true },
            { 'en-US': 'An error occured while performing the request', 'zh-CN': '执行请求时发生错误', 'reuse': true },
            { 'en-US': 'Your password has been changed successfully.', 'zh-CN': '您的密码已成功修改。', 'reuse': true },
            { 'en-US': 'This password reset link is no longer valid.', 'zh-CN': '此密码重置链接已失效。', 'reuse': true },
            { 'en-US': 'Done!', 'zh-CN': '完成！', 'reuse': true },
            { 'en-US': 'Your account has been activated!', 'zh-CN': '您的账户已激活！', 'reuse': true },
            { 'en-US': 'Click the button below to proceed to the game.', 'zh-CN': '请点击下方按钮进入游戏。', 'reuse': true },
            { 'en-US': 'Your email has been successfully verified.', 'zh-CN': '您的邮箱已成功验证。', 'reuse': true },
            { 'en-US': 'Error', 'zh-CN': '错误', 'reuse': true },
            { 'en-US': 'An error occured while verifying your email.', 'zh-CN': '验证邮箱时发生错误。', 'reuse': true },
            { 'en-US': 'contact our support', 'zh-CN': '联系我们的支持', 'reuse': true },
            { 'en-US': 'for further details.', 'zh-CN': '以获取更多信息。', 'reuse': true },
            {
                'en-US': 'New account registration is disabled on the Public Test Realm server.',
                'zh-CN': '公共测试服务器已关闭新账户注册。',
                'reuse': true
            }
        ]
    };

    /**
     * 消息面板
     * @see https://screeps.com/a/#!/messages
     */
    const content$x = {
        hashs: ['#!/messages'],
        content: [
            { 'en-US': /Messages to \S+/, 'zh-CN': (text) => `${text.replace('Messages to', '与')} 的聊天消息` },
            { 'en-US': 'View user profile', 'zh-CN': '查看用户资料' },
            { 'en-US': 'Send', 'zh-CN': '发送' },
            { 'en-US': 'Hide sent', 'zh-CN': '隐藏已发送', 'reuse': true },
            { 'en-US': 'No messages yet', 'zh-CN': '暂无消息', 'reuse': true },
            {
                'en-US': 'No messages here yet.',
                'zh-CN': '这里还没有消息。',
                'reuse': true
            },
            {
                'en-US': 'You can send a message to another player using his profile page.',
                'zh-CN': '您可以通过对方的资料页面向其发送消息。',
                'reuse': true
            },
            { 'en-US': 'You can use', 'zh-CN': '您可以使用 ' },
            { 'en-US': 'Markdown', 'zh-CN': 'Markdown' },
            { 'en-US': 'to format your message', 'zh-CN': ' 来格式化您的消息' },
            {
                'selector': '.page-content.ng-scope textarea',
                'zh-CN': (el) => el.setAttribute('placeholder', '输入新消息...'),
                'reuse': true
            }
        ]
    };

    /**
     * 游戏大厅 / 赛季排行榜 / 早期预览
     */
    const content$y = {
        hashs: ['#!/lobby', '#!/game-lobby', '#!/survival', '#!/arena', '#!/early-preview', '#!/early-preview-request', '#!/g', '#!/ea', '#!/seasons', '#!/season-world-landing'],
        content: [
            // 游戏大厅
            { 'en-US': 'World', 'zh-CN': '世界', 'reuse': true },
            {
                'en-US': 'Stake your claim in a huge, constantly expanding, persistent world, and develop your colony as you compete with other players for control over the territory.',
                'zh-CN': '在广阔且持续扩张的永恒世界中占领领地，与其他玩家竞争并发展您的殖民地。',
                'reuse': true
            },
            { 'en-US': 'Survival', 'zh-CN': '生存', 'reuse': true },
            {
                'en-US': 'Defend from NPC creeps, wave after wave, trying to stay as long as you can.',
                'zh-CN': '抵御一波又一波 NPC creep 的进攻，尽可能长时间坚守。',
                'reuse': true
            },
            {
                'en-US': 'Defend from computer-lead creeps, wave after wave, trying to stay as long as you can.',
                'zh-CN': '抵御一波又一波由电脑控制的 creep 进攻，尽可能长时间坚守。',
                'reuse': true
            },
            {
                'en-US': 'Play against others in a confined arena fighting for energy and points.',
                'zh-CN': '在封闭竞技场中与其他玩家争夺能量与积分。',
                'reuse': true
            },
            { 'en-US': 'Duel', 'zh-CN': '决斗', 'reuse': true },
            {
                'en-US': 'Fight with a random player opponent 1 vs 1 until any of you wins.',
                'zh-CN': '与随机匹配的玩家进行 1 对 1 对决，直到一方获胜。',
                'reuse': true
            },
            { 'en-US': 'Temporarily disabled', 'zh-CN': '暂时停用', 'reuse': true },
            { 'en-US': 'In Development', 'zh-CN': '开发中', 'reuse': true },
            { 'en-US': 'Your Rank', 'zh-CN': '您的排名', 'reuse': true },
            { 'en-US': 'EARLY PREVIEW STARTS ON MAY 20', 'zh-CN': '早期预览将于 5 月 20 日开始', 'reuse': true },
            // 排行榜通用
            { 'en-US': 'Season:', 'zh-CN': '赛季：', 'reuse': true },
            { 'en-US': 'No results yet', 'zh-CN': '暂无结果', 'reuse': true },
            { 'en-US': 'Score', 'zh-CN': '得分', 'reuse': true },
            { 'en-US': 'View replay', 'zh-CN': '查看回放', 'reuse': true },
            { 'en-US': 'First page', 'zh-CN': '第一页', 'reuse': true },
            { 'en-US': 'Previous page', 'zh-CN': '上一页', 'reuse': true },
            { 'en-US': 'Next page', 'zh-CN': '下一页', 'reuse': true },
            { 'en-US': 'Last page', 'zh-CN': '最后一页', 'reuse': true },
            // 早期预览申请
            { 'en-US': 'Early Preview join request', 'zh-CN': '早期预览加入申请', 'reuse': true },
            {
                'en-US': 'We gradually invite new players into the Early Preview as the capacity grows. Please fill in the following form if you want to join too.',
                'zh-CN': '随着容量增加，我们会逐步邀请新玩家加入早期预览。如果您也想加入，请填写以下表单。',
                'reuse': true
            },
            { 'en-US': 'Your name', 'zh-CN': '您的姓名', 'reuse': true },
            { 'en-US': 'Birth date:', 'zh-CN': '出生日期：', 'reuse': true },
            { 'en-US': 'Date', 'zh-CN': '日', 'reuse': true },
            { 'en-US': 'Month', 'zh-CN': '月', 'reuse': true },
            { 'en-US': 'Year', 'zh-CN': '年', 'reuse': true },
            { 'en-US': 'You are:', 'zh-CN': '您的身份：', 'reuse': true },
            { 'en-US': 'Please Select', 'zh-CN': '请选择', 'reuse': true },
            { 'en-US': 'Student', 'zh-CN': '学生', 'reuse': true },
            { 'en-US': 'Tech geek', 'zh-CN': '技术爱好者', 'reuse': true },
            { 'en-US': 'Tech professional', 'zh-CN': '技术从业者', 'reuse': true },
            { 'en-US': 'None of the above', 'zh-CN': '以上都不是', 'reuse': true },
            {
                'en-US': 'Please explain why you would like to access the Early Preview:',
                'zh-CN': '请说明您希望访问早期预览的原因：',
                'reuse': true
            },
            { 'en-US': 'Submit', 'zh-CN': '提交', 'reuse': true },
            {
                'en-US': 'Thank you! Your request has been submitted. We will contact you when we have more capacity available.',
                'zh-CN': '谢谢！您的申请已提交。容量增加后我们会与您联系。',
                'reuse': true
            },
            // 早期预览申请表（管理页 /ea）
            { 'en-US': 'Birth', 'zh-CN': '出生日期', 'reuse': true },
            { 'en-US': 'Email', 'zh-CN': '邮箱', 'reuse': true },
            { 'en-US': 'Name', 'zh-CN': '名称', 'reuse': true },
            { 'en-US': 'Qualify', 'zh-CN': '资格', 'reuse': true },
            { 'en-US': 'User', 'zh-CN': '用户', 'reuse': true },
            { 'en-US': 'Description', 'zh-CN': '描述', 'reuse': true },
            { 'en-US': 'Hide sent', 'zh-CN': '隐藏已发送', 'reuse': true },
            // 赛季落地页 / 通行
            { 'en-US': 'Get Access', 'zh-CN': '获取通行权限', 'reuse': true },
            { 'en-US': 'View first season', 'zh-CN': '查看首个赛季', 'reuse': true },
            {
                'selector': 'li, section, article, .__actions',
                'zh-CN': (el) => {
                    if (!el.innerHTML.includes('A new season every 3 months'))
                        return;
                    el.innerHTML = el.innerHTML.replace(/<b>A new season every 3 months<\/b> introduces different arenas and\s*challenges to keep the meta changing and leave room for\s*newcomers\./, '<b>每 3 个月开启新赛季</b>，引入不同的竞技场与挑战，保持环境变化并为新人留出空间。');
                },
                'reuse': true,
                'ingnoreRepeatedCheck': true
            }
        ]
    };

    /**
     * CPU 管理页
     * @see https://screeps.com/a/#!/cpu
     */
    const content$z = {
        hashs: ['#!/cpu'],
        content: [
            { 'en-US': 'Manage your CPU', 'zh-CN': '管理您的 CPU' },
            { 'en-US': 'CPU Credits', 'zh-CN': 'CPU 点数', 'reuse': true },
            { 'en-US': 'CPU limit', 'zh-CN': 'CPU 限制', 'reuse': true },
            { 'en-US': 'Credits', 'zh-CN': '点数', 'reuse': true },
            { 'en-US': 'Get more', 'zh-CN': '获取更多', 'reuse': true },
            { 'en-US': 'Off', 'zh-CN': '关闭', 'reuse': true },
            { 'en-US': 'Blocked', 'zh-CN': '已封禁', 'reuse': true },
            { 'en-US': 'Change', 'zh-CN': '更改', 'reuse': true },
            { 'en-US': 'Cancel', 'zh-CN': '取消', 'reuse': true },
            { 'en-US': 'Save', 'zh-CN': '保存', 'reuse': true },
            { 'en-US': 'Days Left', 'zh-CN': '剩余天数', 'reuse': true },
            { 'en-US': 'Next charge date:', 'zh-CN': '下次扣费日期：', 'reuse': true },
            { 'en-US': '1 CPU Credit', 'zh-CN': '1 点 CPU', 'reuse': true },
            { 'en-US': '1ms CPU time limit', 'zh-CN': '1ms CPU 时间限制', 'reuse': true },
            { 'en-US': '1 day', 'zh-CN': '1 天', 'reuse': true },
            {
                'en-US': 'are spent to execute your scripts on the game server on a daily basis.\nYou can set a',
                'zh-CN': '会按天消耗，用于在游戏服务器上执行您的脚本。您可以设置',
                'reuse': true
            },
            {
                'en-US': 'are spent to execute your scripts on the game server on a daily basis. You can set a',
                'zh-CN': '会按天消耗，用于在游戏服务器上执行您的脚本。您可以设置',
                'reuse': true
            },
            {
                'en-US': 'for scripts execution in the range between 20 and 300.\nYou can change the value any time without limitation.',
                'zh-CN': '用于脚本执行，范围为 20 到 300。您可以随时更改该值，没有次数限制。',
                'reuse': true
            },
            {
                'en-US': 'for scripts execution in the range between 20 and 300. You can change the value any time without limitation.',
                'zh-CN': '用于脚本执行，范围为 20 到 300。您可以随时更改该值，没有次数限制。',
                'reuse': true
            },
            {
                'en-US': 'on your game tick execution within',
                'zh-CN': '用于您每个游戏 tick 的执行，持续',
                'reuse': true
            },
            { 'en-US': 'You have insufficient credits', 'zh-CN': '您的点数不足', 'reuse': true },
            {
                'en-US': /^You will be charged \d+ credits$/,
                'zh-CN': (text) => text.replace('You will be charged ', '将扣除 ').replace(' credits', ' 点'),
                'reuse': true
            },
            {
                'en-US': /^You will be refunded \d+ credits$/,
                'zh-CN': (text) => text.replace('You will be refunded ', '将退还 ').replace(' credits', ' 点'),
                'reuse': true
            },
            {
                'selector': '.cpu-desc',
                'zh-CN': (el) => {
                    el.innerHTML = el.innerHTML
                        .replace('<b>CPU Credits</b> are spent to execute your scripts on the game server on a daily basis.', '<b>CPU 点数</b>会按天消耗，用于在游戏服务器上执行您的脚本。')
                        .replace('You can set a <b>CPU limit</b> for scripts execution in the range between 20 and 300.', '您可以将脚本执行的 <b>CPU 限制</b>设置在 20 到 300 之间。')
                        .replace('You can change the value any time without limitation.', '您可以随时更改该值，没有次数限制。')
                        .replace('<b>1 CPU Credit</b> = <b>1ms CPU time limit</b> on your game tick execution within <b>1 day</b>.', '<b>1 点 CPU</b> = 在 <b>1 天</b>内，每个游戏 tick 可使用 <b>1ms CPU 时间限制</b>。');
                },
                'reuse': true
            }
        ]
    };

    /**
     * 问题上报
     * @see https://screeps.com/a/#!/report-problem
     */
    const content$A = {
        hashs: ['#!/report-problem'],
        content: [
            { 'en-US': 'Report a problem', 'zh-CN': '问题上报' },
            { 'en-US': 'Before submitting the form below, please note the following:', 'zh-CN': '提交下方表单前，请注意以下事项：' },
            { 'en-US': 'You can use our', 'zh-CN': '您可以使用我们的 ' },
            { 'en-US': 'Slack chat', 'zh-CN': 'Slack 聊天室' },
            { 'en-US': 'to get a quick answer to your question from our community members.', 'zh-CN': ' 向社区成员快速提问。' },
            { 'en-US': 'Please leave your feature request in', 'zh-CN': '功能建议请发到 ' },
            { 'en-US': 'this forum section', 'zh-CN': '此论坛分区' },
            { 'en-US': 'where other players can join its discussion.', 'zh-CN': '，以便其他玩家一起讨论。' },
            {
                'en-US': 'If you report a bug, please specify your client and OS and attach a screenshot or screencast showing the issue.',
                'zh-CN': '如果您要报告缺陷，请注明客户端与操作系统，并附上能复现问题的截图或录屏。'
            },
            { 'en-US': 'Urgent', 'zh-CN': '紧急' },
            {
                'en-US': 'Check this box if your request requires immediate attention, for example when your account is not functioning properly. Please do so only when absolutely necessary.',
                'zh-CN': '仅在需要立即处理时勾选此项，例如账户无法正常使用。请务必只在确有必要时勾选。'
            },
            { 'en-US': 'Submit', 'zh-CN': '提交', 'reuse': true },
            { 'en-US': 'Your request has been successfully submitted.', 'zh-CN': '您的请求已成功提交。', 'reuse': true },
            {
                'selector': 'input[placeholder="Your email address"]',
                'zh-CN': (el) => el.setAttribute('placeholder', '您的邮箱地址'),
                'reuse': true
            },
            {
                'selector': 'input[placeholder="Subject"]',
                'zh-CN': (el) => el.setAttribute('placeholder', '主题'),
                'reuse': true
            },
            {
                'selector': 'textarea[placeholder="Description"]',
                'zh-CN': (el) => el.setAttribute('placeholder', '描述'),
                'reuse': true
            },
            {
                'selector': 'input[placeholder="Your client and OS version"]',
                'zh-CN': (el) => el.setAttribute('placeholder', '您的客户端与操作系统版本'),
                'reuse': true
            }
        ]
    };

    var pages = [
        content,
        content$1,
        content$2,
        ...tutorial,
        content$3,
        content$4,
        content$b,
        ...market,
        content$h,
        content$i,
        ...account,
        content$r,
        content$s,
        ...map,
        content$g,
        content$v,
        content$w,
        content$x,
        content$y,
        content$z,
        content$A
    ];

    try {
        // 设置初始翻译源
        updateSource(document.location.hash, pages);
        // 翻译初始内容
        translate([document.body]);
        listener({
            // 页面变更时重新加载翻译源
            onHashChange: updateSource,
            // 内容变更时翻译后续内容
            onElementChange: translate
        });
    }
    catch (error) {
        console.warn('[screeps-chinese-pack] 初始化失败', error);
    }

}());
