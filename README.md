# Deft Atlas • Hand catalog

WUJI Hand 第一代与 Sharpa Wave W01 的中英文产品规格和 URDF 运动学查看器。浏览无需账号，页面无遥测。模型仅在选中产品时加载。将 #wuji/right、#sharpa/left 等片段加在站点根地址后即可直达指定手侧。

## 运行与发布

使用 Node.js 22 或更高版本。在项目根目录运行以下命令，无需安装依赖。

```sh
node build.mjs
node test.mjs
python3 -m http.server 3000 --directory dist
```

使用 HTTP 访问，浏览器需支持 JavaScript 模块和 Canvas。构建会重建 dist，仅将明确列出的站点文件写入发布目录。GitHub Pages 使用 GitHub Actions 作为发布源。PR 只做检查，main 分支通过检查后发布。也可将同一 dist 目录放在其他静态服务器的子路径下。

## 数据与模型

厂商规格来自 [WUJI Hand](https://wuji.tech/zh/hand) 与 [Sharpa Wave W01](https://www.sharpa.com/zh/pages/w01)。不含 Hand 2、W01 SE 或 W02。测试条件不同的数值不能直接排名。模型质量是 URDF 连杆质量之和，仅供模型检查。滑块采用 URDF 角度范围，不作为硬件控制依据。查看器没有接触仿真、碰撞检查或实机测试结果。

- [WUJI 模型](https://github.com/wuji-technology/wuji-description/tree/21af8a041ede95e8e8c9993db85a2dd7c4646e72/hand/body) 适用 [MIT](models/wuji-license.txt)。
- [Sharpa 模型](https://github.com/sharpa-robotics/sharpa-urdf-usd-xml/tree/8007f8aba499373bf6cae0e5c2d8fd10148cae36/wave_01) 附 [原许可](models/sharpa-license.txt)、[NOTICE](models/sharpa-notice.txt) 和 [Apache 2.0](models/Apache-2.0.txt)。

模型已提取 URDF 运动学字段，视觉网格按 0.01 mm 量化、合并重合顶点并索引化。查看器使用自定义配色。第三方许可仅适用于对应材料。未包含厂商产品照片。

models/manifest.json 记录上游提交和原始文件 Git blob ID。仓库内含已转换的四份模型，常规构建不访问外网。如需重建模型，运行 node tools/prepare.mjs 下载并检查固定版本。该解析器只支持当前四份 URDF。更新模型时重新审查来源、许可、单位和变换，然后核对 models/checksums.json。
