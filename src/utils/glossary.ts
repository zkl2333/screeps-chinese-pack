import { resources, structures } from 'screeps-glossary'
import type { ResourceEntry } from 'screeps-glossary'

/**
 * 在房间面板中与资源/普通文案冲突，不作为通用建筑 code 匹配的键：
 * - energy：Store 与房间面板中是基础资源「能量」，而非 Dropped Energy
 * - resource：room.ts 中保留为「资源」（view-popup 与侧栏 heading 均有使用）
 */
const SKIP_STRUCTURE_CODES = new Set(['energy', 'resource'])

/**
 * 会污染全局普通文本的资源短码（单字母矿物由 category === 'mineral' 排除）
 */
const UNSAFE_RESOURCE_CODES = new Set(['energy', 'power', 'ops', 'token', 'pixel'])

const toTranslationContents = function (entries: Map<string, string>): TranslationContent[] {
    return Array.from(entries, ([from, to]) => ({
        'en-US': from,
        'zh-CN': to,
        'reuse': true
    }))
}

/**
 * 去掉词条中面向双语对照的尾部英文括号标注，保留网页端简洁译名
 */
const formatResourceZh = function (entry: ResourceEntry): string {
    return entry.zhHans.replace(/\s*\([^)]+\)$/, '')
}

/**
 * 从 screeps-glossary 派生建筑与房间对象词条（包含 code、英文名及网页端特例别名）
 */
export const getStructureTranslations = function (): TranslationContent[] {
    const entries = new Map<string, string>()

    Object.entries(structures).forEach(([code, entry]) => {
        if (!entry) return
        if (!SKIP_STRUCTURE_CODES.has(code) && !entries.has(code)) {
            entries.set(code, entry.zhHans)
        }
        if (!entries.has(entry.en)) {
            entries.set(entry.en, entry.zhHans)
        }
    })

    // 网页端侧栏与面板使用的特例展示名
    if (!entries.has('Room Controller')) entries.set('Room Controller', '房间控制器')
    if (!entries.has('Source Keeper Lair')) {
        entries.set('Source Keeper Lair', structures.keeperLair.zhHans)
    }

    return toTranslationContents(entries)
}

/**
 * 从 screeps-glossary 派生市场与房间容器资源/商品词条（避开单字母矿码与短通用词）
 */
export const getResourceTranslations = function (): TranslationContent[] {
    const entries = new Map<string, string>()

    Object.entries(resources).forEach(([code, entry]) => {
        if (!entry) return
        const zh = formatResourceZh(entry)

        if (!entries.has(entry.en)) {
            entries.set(entry.en, zh)
        }

        if (entry.category === 'mineral') {
            const mineralName = entry.en.replace(/\s*\([A-Z]\)$/, '')
            if (!entries.has(mineralName)) entries.set(mineralName, zh)
            return
        }

        if (!UNSAFE_RESOURCE_CODES.has(code) && !entries.has(code)) {
            entries.set(code, zh)
        }
    })

    return toTranslationContents(entries)
}
