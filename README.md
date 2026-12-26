# Dex Atlas • Hand catalog

[在线查看](https://zerodemary.github.io/dex-atlas-web/) 七款五指手的中英文产品规格、三款可交互的手部模型和一款三维关节示意。浏览无需账号，页面无遥测。将 `#wuji/right`、`#sharpa/left` 等片段加在站点根地址后即可直达指定手侧。

## 卡片交互

默认采用响应式网格，支持切换为叠牌。牌面光泽随指针移动，遵循系统的减少动态效果设置。

- 点击卡片正面翻到背面，拖动模型自由旋转，轻点背面即可翻回。点击右上角的放大图标进入该产品的完整页面，例如 [WUJI Hand 2](https://zerodemary.github.io/dex-atlas-web/#wuji/details)。选择「返回图鉴」或按 Esc 回到图鉴。
- 叠牌时，左右滑动正面或卡背下方的文字区可循环换牌。也可以使用箭头、型号选择框或露出的牌角。键盘按空格或回车翻面，方向键在正面换牌，在背面旋转模型。Shift 加左右方向键可以在背面换牌。
- WUJI 和 Sharpa 的卡背采用官方 URDF 转换的右手模型，Shadow 使用 MJCF 模型。曦诺未来 Flex 2 使用自行绘制的关节示意。其他三款以刻度和可旋转的圆盘组表示自由度。空心部分表示额外的耦合运动。
- 详情页展示产品参数、来源和可用的模型控制项。页首点阵取样自对应模型或关节示意，无模型时用点阵曲线表示卡面自由度。少量蓝紫色点仅作装饰，与触觉或受力无关。

## 运行与发布

使用 Node.js 22 或更高版本。在项目根目录运行以下命令。

```sh
npm ci --ignore-scripts
npm run build
npm test
python3 -m http.server 3000 --directory dist
```

使用 HTTP 访问，浏览器需支持 JavaScript 模块和 Canvas。本站的 WUJI Hand 2、Sharpa Wave W02、Xynova Flex 2 和 Shadow Dexterous Hand 默认展示官方产品图，翻到背面或进入详情时才加载相应手部模型，左右手模型各自独立缓存。打开查看器时，支持 WebGL 2 的设备按需加载同站托管的 Three.js。无 WebGL 2 时改用 Canvas 软件渲染。两种模式共享相机变换和正向运动学，静止时不持续重绘。

构建会重建 dist，仅将明确列出的站点文件写入发布目录。GitHub Pages 使用 GitHub Actions 作为发布源。PR 只做检查，main 分支通过检查后发布。也可将同一 dist 目录放在其他静态服务器的子路径下。

## 数据与模型

每个产品的 JSON 文件保存厂商来源链接。主动自由度和总自由度单独列出，缺少数据的字段省略。Optimus 采用 Tesla 第二代发布视频的口径。1X 采用 NEO 的单手指标。Flex 2 采用 V2.8 手册中的关节分类和含前臂的尺寸质量，开合频率采用产品页数据。测试条件不同的数值不能直接排名。模型质量是 URDF 中已标注的连杆质量之和，仅供模型检查，与官网产品重量分列。滑块采用对应模型的角度范围，不作为硬件控制依据。查看器没有接触仿真、碰撞检查或实机测试结果。

- [WUJI Hand 2.3](https://github.com/wuji-technology/wuji-description/tree/21af8a041ede95e8e8c9993db85a2dd7c4646e72/hand2/hand2_3/body) 适用 [MIT](models/wuji-license.txt)。采用含安装座的裸手模型，每侧 20 个主动关节。产品页数据对应 Hand 2，模型修订号仅标识几何和运动学的来源。
- [Sharpa Wave W02](https://github.com/sharpa-robotics/sharpa-urdf-usd-xml/tree/8007f8aba499373bf6cae0e5c2d8fd10148cae36/d01/ha2.0/d01-s-w02) 附 [原许可](models/sharpa-license.txt)、[NOTICE](models/sharpa-notice.txt) 和 [Apache 2.0](models/Apache-2.0.txt)。从 D01S 整机描述的左右 hand_C_MC 节点开始提取手部，每侧 21 个主动关节，不包括机械臂和腕关节。
- [Shadow Hand E3M5](https://github.com/google-deepmind/mujoco_menagerie/tree/0b8773ab17a2472e819ac366cd9f73d4df352435/shadow_hand) 由 Shadow Robot 提供，经 Google DeepMind MuJoCo Menagerie 转换成 MJCF，适用 [Apache 2.0](models/shadow-license.txt)。保留腕部，省略前臂，24 个关节可单独预览，未模拟 20 个驱动器的耦合关系。用 `python3 tools/shadow.py` 校验并重建固定版本。

- [曦诺未来 Flex 2](https://docs.xynova.ai/content/flex2__user-manual__en-US/r20261209101458462-9c066a75/document.html) 采用用户手册 V2.8 图 1-4 的右手软件限位、关节编号和四指远端 1∶1 联动关系。构建时由 [flex-diagram.mjs](tools/flex-diagram.mjs) 使用基础几何体独立绘制，19 个主动关节可调，另外 4 个关节跟随相应近端指间关节。左手采用镜像，连杆尺寸和轴向仅作示意。未纳入厂商 URDF、网格或 SDK。

WUJI 和 Sharpa 的视觉网格按 0.01 mm 量化、合并重合顶点并使用 meshoptimizer 简化。查看器使用自定义配色。本站获准展示上述四款的官方产品图。Flex 2 封面来自[曦诺未来文档中心](https://docs.xynova.ai/)，Shadow 封面采用[标准五指版](https://shadowrobot.com/dexterous-hand-series/)的持球图。图片授权仅涉及图片展示。照片版权归各厂商所有，不在代码和模型许可范围内。源码不含照片，默认构建及其他仓库的部署以模型渲染图为封面。本站 main 的发布流程使用 `node build.mjs --photos && node test.mjs --photos`，优先复用已发布的原图，必要时从官网获取，校验 SHA-256 后才写入发布包。第三方许可仅适用于对应材料。构建产物 NOTICE.txt 含模型和第三方依赖的许可信息。

models/manifest.json 记录上游提交、普通文件的 Git blob ID 和 LFS 网格的 SHA-256 及长度。仓库内含已转换的六份模型，安装依赖后常规构建不访问外网。如需重建 WUJI 和 Sharpa 模型，运行 `node tools/prepare.mjs` 下载并检查固定版本。该解析器仅适用于上述三份 URDF。更新模型时重新审查来源、许可、单位和变换，然后核对 models/checksums.json。
