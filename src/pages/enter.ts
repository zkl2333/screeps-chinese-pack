const content: PageContent = {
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
            'zh-CN': (el: HTMLElement) => {
                el.innerHTML = el.innerHTML
                    .replace(
                        'Develop your colony and make your mark <br>in the history of this huge everlasting world.',
                        '无限制地发展您的殖民地，在这个巨大永恒世界的历史上留下您的印记。'
                    )
                    .replace(
                        'Develop your colony and make your mark in the history of this huge everlasting world.',
                        '无限制地发展您的殖民地，在这个巨大永恒世界的历史上留下您的印记。'
                    )
            },
            'reuse': true,
            'ingnoreRepeatedCheck': true
        },
        { 'en-US': 'Get Access', 'zh-CN': '获取通行权限', 'reuse': true },
        { 'en-US': 'View first season', 'zh-CN': '查看首个赛季', 'reuse': true },
        {
            'selector': 'app-enter-base li, app-enter-base .__actions, app-enter-base section',
            'zh-CN': (el: HTMLElement) => {
                if (!el.innerHTML.includes('A new season every 3 months')) return
                el.innerHTML = el.innerHTML.replace(
                    /<b>A new season every 3 months<\/b> introduces different arenas and\s*challenges to keep the meta changing and leave room for\s*newcomers\./,
                    '<b>每 3 个月开启新赛季</b>，引入不同的竞技场与挑战，保持环境变化并为新人留出空间。'
                )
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
}

export default content
