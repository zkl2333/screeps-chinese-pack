import { getResourceTranslations } from '@/utils/glossary'

const content: PageContent = {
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
}

export default content
