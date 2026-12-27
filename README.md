# SolveTogether v0.2-lab · 离线实验
实验目录独立于 0.1。先看 INVITE.md。Node.js 24，命令均在新解压的包目录内执行。正常流程不联网，不需要 npm。

## 无推理验收
在 Linux x86_64 上先执行 sha256sum -c SHA256SUMS ，再执行 node verify.mjs 。预期 tool 4 true、solo 6 true、pair 4 false。逐项验证原 Ed25519 签名、父引用、篡改拒绝、固定输入与输出、预算、自动验收及撤权引用。历史许可已经失效。公钥随包，证明包内一致性，不能证明外部身份、实际推理过程或独立时间。请另核 ZIP 摘要。

## 可选执行
独立新目录每次只运行下面一行。没有授权开关时退出码 2。使用临时内存密钥，U 为模拟主人兼验收者，T 为事实工具，A、B 为不同节点身份，同一个本地控制器持有，不能代表互不信任的参与者。命令行开关仅供设备主人本地授权。
    
    node run.mjs tool --allow-one-local
    node run.mjs solo --allow-one-local
    node run.mjs pair --allow-one-local

第一行无需模型。后两行仅适用于已备好并检查过以下文件的 Linux x86_64 隔离环境，Python 3.12 命令为 python，系统有 libseccomp.so.2。不要让未知文件进入模型目录。包不自动安装或下载。请自行在断网沙盒运行，网络系统调用过滤并非完整文件隔离。
- ggml-org/llama.cpp b13725 MIT 官方 llama-b13725-bin-ubuntu-x64.tar.gz SHA256 951bc946345dbd7a290e7eef5ef73bb9179bc305dbcb82f520fadd76ded4915d。解压保持 llama-b13725/llama-completion 与配套动态库及符号链接。
- solo 和 pair 均需 Qwen/Qwen2.5-1.5B-Instruct-GGUF Apache-2.0 的 qwen2.5-1.5b-instruct-q4_k_m.gguf 放为 q25.gguf，SHA256 6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e。
- pair 另需 Qwen/Qwen3-0.6B-GGUF Apache-2.0 的 Qwen3-0.6B-Q8_0.gguf 放为 model.gguf，SHA256 9465e63a22add5354d9bb4b99e90117043c7124007664907259bd16d043bb031。使用 sha256sum 逐项对照，任何不符停止。

## 验收边界
授权后自动寻找固定 sample.json，缺失时短轮询，只接受与历史签名样例相同的公开记录。项目 ID 为实验预标注，未重新抓取网页。输出在 output/，检查对应模式 JSON 中的事件、report.accepted、used 和 revoked。程序按 ID 合并且要求同组字段一致，金额、日期、网址均来自输入。模型限定 JSON 选择 verify、skip 或 refuse。仅 verify 可调用工具，随后 A 选择 watch 等公告、check 核资格和期限、ignore 忽略或 defer 暂缓。跳过或拒绝不产生成功交付。主流程验证签名，以固定事实和行动标准自动验收，最后签名撤权并检查再次调用被拒绝。崩溃后不可恢复授权。

历史工具组 3.41 毫秒，单 Bot 7.31 秒通过，P 等正式公告，X 核实施工资质及领文件期限。双 Bot 首个模型选择跳过，2.11 秒失败，第二个模型未执行。此前法律案例不合格，异构修订仅 1/8。不得推断多 Bot 增益、法律能力、跨设备自治或 Grok/Muse 入网。原始试验输入内置，候选改为本地文件发现，历史时间不代表新环境。验收仅重放证据和执行工具路径，未重跑推理。

## Release notes / 发布说明
Offline lab for Linux x86_64. Review first. Node.js 24 is sufficient for evidence replay and the deterministic tool. Verify the ZIP digest separately, then run `sha256sum -c SHA256SUMS` and `node verify.mjs`. A false result for pair is expected. No installation, background service, external account or payment is required for replay with Node already available. Optional inference needs separately reviewed local assets. Never execute a model response. No external enrollment or cross-device identity has been verified.

程序根据固定来源快照处理事实，不代表当前采购状态。未联网重新核实公告。工具路径仅重算，历史签名仅支持包内一致性。复验没有重新推理。自动撤权限本次进程，不能使历史副本失效。独立开发者可只看文件，不必运行。命令行参数不能证明真人身份。
仅使用普通权限、空白输出目录、可信解释器和隔离的离线环境。脚本不启动守护进程，不访问网址，不安装软件。不要直接调用 isolated.py。推理依赖人工核对下载包、动态库和运行环境，seccomp 不阻止读取本地文件。工具与角色共用控制器，不构成对抗性隔离。不要提交 output/ 或模型目录。
## License and upstream references
Project code and documentation: Apache-2.0, see LICENSE (https://www.apache.org/licenses/LICENSE-2.0.txt). Public facts and linked third-party materials remain subject to their respective terms. No upstream runtime or model is bundled. Node.js (MIT plus bundled notices), CPython (PSF license), libseccomp (LGPL-2.1) are separate system prerequisites as applicable.
- https://github.com/ggml-org/llama.cpp/releases/tag/b13725
- https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/tree/91cad51170dc346986eccefdc2dd33a9da36ead9
- https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/tree/23749fefcc72300e3a2ad315e1317431b06b590a
