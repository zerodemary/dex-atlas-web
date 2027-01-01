# Dex Atlas • Hand catalog

[在线查看](https://zerodemary.github.io/dex-atlas-web/) 七款五指手的中英文产品规格和三款可交互的手部模型。浏览无需账号，页面无遥测。将 `#wuji/right`、`#sharpa/left` 等片段加在站点根地址后即可直达指定手侧。

## 交互封面

封面使用 Sharpa Wave W02 的右手模型。`src/pinch.webp` 是用 Blender 制作的银色材质渲染，`src/mesh.webp` 是从同一姿势和机位计算的轮廓与等距网格示意。两张图都不是厂商照片。字体 Inter 由本站托管，许可见构建产物 NOTICE.txt。

- 在封面机械手上移动鼠标或用手指横向滑动，可以局部查看网格。键盘聚焦封面后按住空格也能查看。
- 点击封面或按回车进入[捏球姿势的三维视图](https://zerodemary.github.io/dex-atlas-web/#sharpa/pinch)。初始姿势使用 21 个关节角和半径 18.35 mm 的示意球，未模拟接触或受力。可拖动旋转，手动调节关节时隐藏示意球。「封面姿势」恢复姿势，「复位」返回默认张手视图。
- 首页只加载两幅封面图与卡带照片。进入模型页时才加载该手侧的模型和渲染器。缺少官网照片的开源构建会用有许可的模型生成卡带首图。

## 卡片交互

默认以收纳盒展示七张产品卡带，宽屏每排四张，窄屏每排两张。第八个卡槽留空。

- 正面只展示品牌、型号和已有的官方首图。点击翻看三到四项关键参数，再次点击参数区翻回。翻面动画遵循系统的减少动态效果设置。
- 点击背面的「完整参数」或「详情与 3D」进入产品页，例如 [WUJI Hand 2](https://zerodemary.github.io/dex-atlas-web/#wuji/details)。选择「返回图鉴」或按 Esc 返回，保留原来的翻面状态。
- 切换到叠放模式后，左右滑动正面或背面均可换卡，也可以使用箭头、型号选择框或露出的卡角。键盘聚焦卡带时，空格或回车翻面，左右方向键在叠放模式下换卡。
- 详情页列出参数与来源。WUJI 和 Sharpa 使用官方 URDF 转换的模型，Shadow 使用厂商提供、由 MuJoCo Menagerie 转换的 MJCF 模型。页首点阵取样自对应模型，蓝紫色点仅作装饰。缺少厂商模型的产品省略点阵和模型控件。

## 运行与发布

使用 Node.js 22 或更高版本。在项目根目录运行以下命令。

```sh
npm ci --ignore-scripts
npm run build
npm test
python3 -m http.server 3000 --directory dist
```

使用 HTTP 访问，浏览器需支持 JavaScript 模块和 Canvas。本站七张卡带均展示官方产品图，正常浏览时进入带模型的详情页才加载相应手部模型，左右手模型各自独立缓存。打开查看器时，支持 WebGL 2 的设备按需加载同站托管的 Three.js。无 WebGL 2 时改用 Canvas 软件渲染。两种模式共享相机变换和正向运动学，静止时不持续重绘。

构建会重建 dist，仅将明确列出的站点文件写入发布目录。GitHub Pages 使用 GitHub Actions 作为发布源。PR 只做检查，main 分支通过检查后发布。也可将同一 dist 目录放在其他静态服务器的子路径下。

## 封面来源

本站在发布时校验七张封面的 SHA-256。三张新增封面可从对应产品详情页查看出处。

- Optimus 取自 [Tesla 2024 年第二季度报告第 19 页](https://digitalassets.tesla.com/tesla-contents/image/upload/IR/TSLA-Q2-2024-Update.pdf#page=19)。图中为搬运电芯的 Optimus，原报告未注明手部的具体修订号。
- NEO 取自 [1X 官方订购页](https://www.1x.tech/order)的手部局部，Courtesy of 1X。
- Mimic 取自 [M1 发布文章](https://www.mimicrobotics.com/blog/solving-dexterity-a-full-stack-approach)中的白色机械手图片。

## 数据与模型

每个产品的 JSON 文件保存厂商来源链接。主动自由度和总自由度单独列出，缺少数据的字段省略。Optimus 采用 Tesla 第二代发布视频的口径。1X 采用 NEO 的单手指标。Flex 2 采用 V2.8 手册中的关节分类和含前臂的尺寸质量，开合频率采用产品页数据。测试条件不同的数值不能直接排名。模型质量是 URDF 中已标注的连杆质量之和，仅供模型检查，与官网产品重量分列。滑块采用对应模型的角度范围，不作为硬件控制依据。查看器没有接触仿真、碰撞检查或实机测试结果。

- [WUJI Hand 2.3](https://github.com/wuji-technology/wuji-description/tree/21af8a041ede95e8e8c9993db85a2dd7c4646e72/hand2/hand2_3/body) 适用 [MIT](models/wuji-license.txt)。采用含安装座的裸手模型，每侧 20 个主动关节。产品页数据对应 Hand 2，模型修订号仅标识几何和运动学的来源。
- [Sharpa Wave W02](https://github.com/sharpa-robotics/sharpa-urdf-usd-xml/tree/8007f8aba499373bf6cae0e5c2d8fd10148cae36/d01/ha2.0/d01-s-w02) 附 [原许可](models/sharpa-license.txt)、[NOTICE](models/sharpa-notice.txt) 和 [Apache 2.0](models/Apache-2.0.txt)。从 D01S 整机描述的左右 hand_C_MC 节点开始提取手部，每侧 21 个主动关节，不包括机械臂和腕关节。
- [Shadow Hand E3M5](https://github.com/google-deepmind/mujoco_menagerie/tree/0b8773ab17a2472e819ac366cd9f73d4df352435/shadow_hand) 由 Shadow Robot 提供，经 Google DeepMind MuJoCo Menagerie 转换成 MJCF，适用 [Apache 2.0](models/shadow-license.txt)。保留腕部，省略前臂，24 个关节可单独预览，未模拟 20 个驱动器的耦合关系。用 `python3 tools/shadow.py` 校验并重建固定版本。

- [曦诺未来 Flex 2](https://docs.xynova.ai/content/flex2__user-manual__en-US/r20261209101458462-9c066a75/document.html) 保留已授权的官网图片与手册参数，未收录厂商 URDF。

WUJI 和 Sharpa 的视觉网格按 0.01 mm 量化、合并重合顶点并使用 meshoptimizer 简化。查看器使用自定义配色。本站获准展示七款产品的官方图片。Flex 2 封面来自[曦诺未来文档中心](https://docs.xynova.ai/)，Shadow 封面采用[标准五指版](https://shadowrobot.com/dexterous-hand-series/)的持球图。图片授权仅涉及图片展示。照片版权归各厂商所有，不在代码和模型许可范围内。源码不含照片，默认构建及其他仓库的部署仅在有厂商模型时使用模型渲染图，缺少素材的区域留空。本站 main 的发布流程使用 `node build.mjs --photos && node test.mjs --photos`，优先复用已发布的原图，必要时从官网获取，校验 SHA-256 后才写入发布包。第三方许可仅适用于对应材料。构建产物 NOTICE.txt 含模型和第三方依赖的许可信息。

models/manifest.json 记录上游提交、普通文件的 Git blob ID 和 LFS 网格的 SHA-256 及长度。仓库内含已转换的六份模型，安装依赖后常规构建不访问外网。如需重建 WUJI 和 Sharpa 模型，运行 `node tools/prepare.mjs` 下载并检查固定版本。该解析器仅适用于上述三份 URDF。更新模型时重新审查来源、许可、单位和变换，然后核对 models/checksums.json。
