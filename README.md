# Deft Atlas • Hand catalog

[在线查看](https://zerodemary.github.io/dex-atlas-web/) WUJI Hand 2 与 Sharpa Wave W02 的中英文产品规格和交互式模型。浏览无需账号，页面无遥测。将 `#wuji/right`、`#sharpa/left` 等片段加在站点根地址后即可直达指定手侧。

## 卡片交互

宽屏并排展示两张卡，窄屏可点击型号或露出的牌角选择卡片。轻点牌面或按“翻面”查看点阵图，横向拖动产品图旋转右手，选择“3D 模型”操作左右手和关节。牌面光泽随指针位置变化，遵循系统的减少动态效果设置。

卡背点阵由对应右手模型按预设关节角投影、采样生成。色点仅用于装饰，不表示传感器、受力或测试结果。首次翻面或旋转时才加载相应几何数据。

## 运行与发布

使用 Node.js 22 或更高版本。在项目根目录运行以下命令。

```sh
npm ci --ignore-scripts
npm run build
npm test
python3 -m http.server 3000 --directory dist
```

使用 HTTP 访问，浏览器需支持 JavaScript 模块和 Canvas。本站默认展示二代官网原图，点击旋转按钮、横向拖动封面或翻面时加载右手模型，左右手模型各自独立缓存。打开查看器时，支持 WebGL 2 的设备按需加载同站托管的 Three.js。无 WebGL 2 时改用 Canvas 软件渲染。两种模式共享相机变换和正向运动学，静止时不持续重绘。

构建会重建 dist，仅将明确列出的站点文件写入发布目录。GitHub Pages 使用 GitHub Actions 作为发布源。PR 只做检查，main 分支通过检查后发布。也可将同一 dist 目录放在其他静态服务器的子路径下。

## 数据与模型

厂商规格来自 [WUJI Hand 2](https://wuji.tech/zh/hand2) 与 [Sharpa Wave W02](https://www.sharpa.com/zh/pages/w02)。测试条件不同的数值不能直接排名。模型质量是 URDF 中已标注的连杆质量之和，仅供模型检查，与官网产品重量分列。滑块采用 URDF 角度范围，不作为硬件控制依据。查看器没有接触仿真、碰撞检查或实机测试结果。

- [WUJI Hand 2.3](https://github.com/wuji-technology/wuji-description/tree/21af8a041ede95e8e8c9993db85a2dd7c4646e72/hand2/hand2_3/body) 适用 [MIT](models/wuji-license.txt)。采用含安装座的裸手模型，每侧 20 个主动关节。产品页数据对应 Hand 2，模型修订号仅标识几何和运动学的来源。
- [Sharpa Wave W02](https://github.com/sharpa-robotics/sharpa-urdf-usd-xml/tree/8007f8aba499373bf6cae0e5c2d8fd10148cae36/d01/ha2.0/d01-s-w02) 附 [原许可](models/sharpa-license.txt)、[NOTICE](models/sharpa-notice.txt) 和 [Apache 2.0](models/Apache-2.0.txt)。从 D01S 整机描述的左右 hand_C_MC 节点开始提取手部，每侧 21 个主动关节，不包括机械臂和腕关节。

视觉网格按 0.01 mm 量化、合并重合顶点并使用 meshoptimizer 简化。查看器使用自定义配色。本站获准展示两家厂商的二代产品图。照片版权归各厂商所有，不在代码和模型许可范围内。源码不含照片，默认构建及其他仓库的部署以可旋转模型为封面。本站 main 的发布流程使用 `node build.mjs --photos && node test.mjs --photos`，优先复用已发布的原图，必要时从官网获取，校验 SHA-256 后才写入发布包。第三方许可仅适用于对应材料。构建产物 NOTICE.txt 含模型和第三方依赖的许可信息。

models/manifest.json 记录上游提交、普通文件的 Git blob ID 和 LFS 网格的 SHA-256 及长度。仓库内含已转换的四份模型，安装依赖后常规构建不访问外网。如需重建模型，运行 `node tools/prepare.mjs` 下载并检查固定版本。该解析器仅适用于上述三份 URDF。更新模型时重新审查来源、许可、单位和变换，然后核对 models/checksums.json。
