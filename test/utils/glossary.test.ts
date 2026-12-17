import { resources, structures } from 'screeps-glossary'
import { getResourceTranslations, getStructureTranslations } from '@/utils/glossary'
import translate from '@/translate'
import { updateSource } from '@/storage'
import pages from '@/pages'
import room from '@/pages/room'
import marketMenu from '@/pages/market/marketMenu'

const toMap = (items: TranslationContent[]): Map<string, string> => {
    const map = new Map<string, string>()
    items.forEach(item => {
        const from = item['en-US']
        const to = item['zh-CN']
        if (typeof from === 'string' && typeof to === 'string') {
            map.set(from, to)
        }
    })
    return map
}

describe('screeps-glossary 术语表适配层与口径', () => {
    beforeEach(() => updateSource('clear', []))

    test('建筑与房间对象覆盖双形态、网页别名与英文保留项', () => {
        const structureContents = getStructureTranslations()
        const map = toMap(structureContents)

        expect(map.get('constructedWall')).toBe('建筑墙壁')
        expect(map.get('Constructed Wall')).toBe('建筑墙壁')
        expect(map.get('rampart')).toBe('城墙')
        expect(map.get('Rampart')).toBe('城墙')
        expect(map.get('keeperLair')).toBe('守卫巢穴')
        expect(map.get('Keeper Lair')).toBe('守卫巢穴')
        expect(map.get('Source Keeper Lair')).toBe('守卫巢穴')
        expect(map.get('controller')).toBe('控制器')
        expect(map.get('Controller')).toBe('控制器')
        expect(map.get('Room Controller')).toBe('房间控制器')

        expect(map.get('link')).toBe('Link')
        expect(map.get('Link')).toBe('Link')
        expect(map.get('powerSpawn')).toBe('Power Spawn')
        expect(map.get('Power Spawn')).toBe('Power Spawn')
        expect(map.get('powerBank')).toBe('Power Bank')
        expect(map.get('Power Bank')).toBe('Power Bank')
        expect(map.get('powerCreep')).toBe('Power Creep')
        expect(map.get('Power Creep')).toBe('Power Creep')
        expect(map.get('powerCreep')).not.toContain('超能')
        expect(map.get('Power Creep')).not.toContain('超能')
    })

    test('资源与商品覆盖全部 88 项且不含元素错译', () => {
        const resourceContents = getResourceTranslations()
        const map = toMap(resourceContents)

        expect(Object.keys(resources)).toHaveLength(88)
        Object.values(resources).forEach(entry => {
            expect(map.has(entry.en)).toBe(true)
        })

        expect(map.get('Biomass')).toBe('生物质')
        expect(map.get('biomass')).toBe('生物质')
        expect(map.get('Metal')).toBe('金属')
        expect(map.get('metal')).toBe('金属')
        expect(map.get('Zynthium Bar')).toBe('压缩 Z 棒')
        expect(map.get('zynthium_bar')).toBe('压缩 Z 棒')
        expect(map.get('Alloy')).toBe('合金')
        expect(map.get('alloy')).toBe('合金')
        expect(map.get('Cell')).toBe('细胞')
        expect(map.get('cell')).toBe('细胞')
        expect(map.get('Energy')).toBe('能量')
        expect(map.get('Hydrogen')).toBe('氢')
        expect(map.get('Hydrogen (H)')).toBe('氢')
        expect(map.get('Catalyst')).toBe('催化剂')
        expect(map.get('Zynthium')).toBe('Zynthium')

        const forbiddenChars = /[锌铀锂钾]/
        resourceContents.forEach(item => {
            const target = item['zh-CN']
            if (typeof target === 'string') {
                expect(target).not.toMatch(forbiddenChars)
            }
        })
    })

    test('防误伤边界：单字母矿代码与短通用词不污染全局普通文本', () => {
        const resourceContents = getResourceTranslations()
        const map = toMap(resourceContents)

        const blockedCodes = ['H', 'O', 'U', 'L', 'K', 'Z', 'X', 'G', 'energy', 'power', 'ops', 'token', 'pixel']
        blockedCodes.forEach(code => {
            expect(map.has(code)).toBe(false)
        })

        updateSource('#!/room/W1N1', pages)
        document.body.innerHTML = `
            <div class="probe">
                <span>H</span>
                <span>O</span>
                <span>U</span>
                <span>L</span>
                <span>K</span>
                <span>Z</span>
                <span>X</span>
                <span>G</span>
                <span>energy</span>
                <span>power</span>
                <span>ops</span>
                <span>biomass</span>
                <span>constructedWall</span>
                <span>Source Keeper Lair</span>
            </div>
        `
        translate([document.body])

        const spans = [...document.querySelectorAll('.probe span')].map(el => el.textContent)
        expect(spans).toEqual([
            'H', 'O', 'U', 'L', 'K', 'Z', 'X', 'G',
            'energy', 'power', 'ops',
            '生物质',
            '建筑墙壁',
            '守卫巢穴'
        ])
    })

    test('词条列表无重复或冲突 en-US 键且符合统一新口径', () => {
        const glossaryItems = [...getStructureTranslations(), ...getResourceTranslations()]
        const glossaryKeys = new Set<string>()
        glossaryItems.forEach(item => {
            const key = item['en-US']
            expect(typeof key).toBe('string')
            expect(glossaryKeys.has(key as string)).toBe(false)
            glossaryKeys.add(key as string)
        })

        // room.ts 与 marketMenu.ts 内部均不应存在重复 en-US 键
        ;[room, marketMenu].forEach(page => {
            const seen = new Set<string>()
            page.content.forEach(item => {
                const key = item['en-US']
                if (typeof key === 'string') {
                    expect(seen.has(key)).toBe(false)
                    seen.add(key)
                }
            })
        })

        // 验证新口径：不含 镜面 或 超能
        pages.forEach(page => {
            page.content.forEach(item => {
                const zh = item['zh-CN']
                if (typeof zh === 'string') {
                    expect(zh).not.toContain('镜面')
                    expect(zh).not.toContain('超能')
                }
            })
        })

        const shardsContent = toMap(updateSource('#!/shards', pages).content)
        expect(shardsContent.get('Shards')).toBe('Shard')

        const marketHistoryContent = toMap(updateSource('#!/market/history', pages).content)
        expect(marketHistoryContent.get('Shard')).toBe('Shard')
        expect(marketHistoryContent.get('Biomass')).toBe('生物质')
        expect(marketHistoryContent.get('Zynthium Bar')).toBe('压缩 Z 棒')

        const roomContent = toMap(updateSource('#!/room/W1N1', pages).content)
        expect(roomContent.get('Power Spawn')).toBe('Power Spawn')
        expect(roomContent.get('Power Bank')).toBe('Power Bank')
        expect(roomContent.get('Power Creep')).toBe(structures.powerCreep.zhHans)

        const powerContent = toMap(updateSource('#!/overview/power', pages).content)
        expect(powerContent.get('You have no Power Creeps yet.')).toBe('您还没有 Power Creep。')
        expect(powerContent.get('You need to have a Power Spawn in the world.')).toBe('您需要在世界中拥有一座 Power Spawn。')
    })
})
