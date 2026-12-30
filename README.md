# 盒子云模板

前端与模板层的开源代码，基于 MIT 协议发布。仓库里保留了一份完整可用的 v10 主程序、两个云产品模块、原始客户区模块，以及此前各次发布的快照和打包文件。

早先分发的版本对 PHP 和部分前端脚本做过加密、混淆，也带了远程授权校验。这一版把这些内容全部还原成了可读源码，并移除了授权相关代码和打包工具；目录结构按用途重新归了一下，方便直接看代码和做二次开发。

## 目录

- `apps/heziplus-v10/`：主程序。源码在 `src/`，后端控制器和模型在 `controller/`，生产构建产物在 `HeziPlus/`，已有页面模板和静态资源在 `plugins/`；`output/`、`outputs/`、`Hezi-server-deploy/`、`Hezi 模块源码备份/` 是历次版本快照与压缩包，均已还原并去授权。
- `modules/hezi-mf_cloud/`、`modules/hezi-mf_dcim/`：云计算与 DCIM 模板模块源码。
- `modules/idcsmart-huixinyun/`：客户区模块源码，也用作部分模型结构的明文参照。
- `docs/`：项目公告原图。
- `tools/verify-integrity.py`：本地完整性自检脚本，检查 PHP/JS 语法、压缩包完整性与加密/授权残留。

## 本地运行

主程序前端基于 Vite + Vue 3，依赖按 `pnpm-lock.yaml` 安装：

```bash
cd apps/heziplus-v10
pnpm install
pnpm dev
```

生产构建：

```bash
pnpm build
```

构建输出默认覆盖 `HeziPlus/`。构建过程不再做任何脚本混淆，也不再引入外部授权公钥；产物里的脚本可以直接阅读和调试。

## 关于历史版本

`output/` 和 `outputs/` 下的目录及 ZIP 保留原来的版本命名，内容按当前开源口径重建过：加密的 PHP 包装解成了明文，混淆的 JS 解成了可读脚本，授权接口、拒绝页、证书和提示资源一并去掉。旧压缩包可以直接解压对照，不需要再解密。

## 自检

在仓库根目录运行：

```bash
python tools/verify-integrity.py
```

脚本会遍历所有 PHP、JS 和 ZIP，输出文件数量与检查结果。需要本机装有 `php`、`node` 和 Python 3。

## 许可

见 [LICENSE](LICENSE)。使用、修改和再发布都按 MIT 条款来，无需额外授权。
