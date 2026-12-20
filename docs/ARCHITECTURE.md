# 运行架构与数据契约

以下为 v0.2.3 静态实现。源码位于 [src](../src/)，构建入口为 [release.py](../release.py)。当前没有模块加载器，脚本共享同一作用域。跨文件函数可在初始化后调用，顶层初始化必须确保依赖已就绪。

## 构建与模块顺序

sky.html 提供页面、样式和两个替换点。先内嵌 license 和 three.js，再按以下顺序用换行和分号分隔脚本。

| 顺序 | 模块和职责 |
| --- | --- |
| 1–3 | engine.js 建立 Three.js 场景与基础图元，campus.js 生成校园环境，models.js 构造机体及姿势 |
| 4–5 | arsenal.js 定义规则和形态，skyline-ui.js 创建双方对象，管理选机、训练设置、方向锁、音效、HUD 与弹窗 |
| 6–8 | equipment.js 管装备实体及浮游单元，combat-state.js 处理指令与受击状态，battle.js 驱动 AI、动作、碰撞、伤害及胜负 |
| 9–10 | input.js 绑定触控与键盘，render.js 启动菜单和帧循环，负责镜头与绘制 |

assets/concepts 为两张概念图，构建脚本没有读取它们。发布包内网页取自根目录 index.html。操作指南从 README 中首次出现的“手机建议横屏”起，截到“## 构建”前，按脚本去除部分 Markdown 标记。保留两处边界和次序，变更后检查离线文本。

## 状态与事件

常规对局由 menu 经 ready 到 play，再经 finish 到 end。render.frame 在方向受阻时跳过推进，普通战斗把帧内模拟拆为至多 1/90 秒的子步。倒计时、结束演出和训练重开另用 elapsed。玩家和 AI 都向 submit 提交，processInputs 仲裁后才执行。触控取消会撤销该触点尚未执行的指令。显示高亮不能证明动作已执行。

训练由 controller 按双方选项分配控制权。敌方为 AI 时任一方归零进入重开等待。木桩断连且耐久未满时恢复，距离超过 24 世界单位时还会移至玩家沿 camDir 偏移 10 单位处。返回菜单清空训练控制和调试选项。以上复位细节为实现记录。

## 数据与兼容

- [arsenal.js](../src/arsenal.js) 的 rules 管通用参数，forms 管形态覆盖。时长通常为秒，手势 tap、guard、chord、primary 为毫秒，输入缓冲为秒，空间距离用世界单位。BOOST 是资源，BP 为界面计量。
- slots 将输入映射到 moves，links 描述后续边。空槽与当前无可用取消边分别处理。pools 配置为 [容量, 单发恢复秒数]，运行时有 max、n、reload、elapsed，恢复间隔为零时不自动装填。共用池需检查所有消费槽和 HUD。
- 命中数组为 [基础伤害, 补正百分点, 倒地值, 可选反应]。[battle.js](../src/battle.js) 的 damage 将基础伤害乘动作倍率及当前连击倍率累加到 raw，本击扣除四舍五入后的累计值与上次累计整数之差，再从倍率减去补正百分点除以 100，受 minScale 下限约束。重置与保护见 [combat-state.js](../src/combat-state.js)。这是临时结算，差异见 [索引](INDEX.md)。
- 当前未发现持久化存档、迁移器或外部配置表。运行态不承诺跨刷新保留。若引入持久化，先确认版本字段、旧数据默认值、迁移失败回退和不可逆影响，再增加旧档读取及往返测试。
