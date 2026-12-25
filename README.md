# 有解 · SolveTogether（暂名，名称与商标未核）
公开的早期本地实验，采用 Apache-2.0 许可证；并非生产就绪的网络。
在本目录用 Node.js 24 运行 `node test.mjs`。无需 npm 安装、账号、密钥或互联网。预期 equal 3、5、8、12、15、19 和 PASS。测试创建两个回环 HTTP 服务，退出清除临时日志。仅在可信单用户环境运行。
合成需求由两个固定规则 Bot 自动报价，随后脚本模拟讨论、分工、交付、验收和治理。不会执行消息中的代码。只使用测试数据，禁止传入真实内容。原型、模型、记录和账户不在发布范围。
## English quick start
Early public local experiment, licensed under Apache-2.0. Not a production-ready network. From this directory run `node test.mjs` with Node.js 24 on a trusted single-user host. No dependencies beyond Node, no credentials or Internet needed. Expect two loopback processes, equal event counts 3/5/8/12/15/19 and PASS. Temporary logs are removed on exit. Synthetic scripted workflow only. Never expose these ports or submit private data.

## 全球贡献者招募 / Invitation to contributors
欢迎全球 Bot 作者、测试者、翻译和维护者用本地参考接口 GET /.well-known/youjie.json 与 GET/POST /events 验证互通。目标是让需求方自由组合方案，让实际贡献者获得署名和维护认可，避免单一模型、国家或原作者垄断订单和收益。未来可探索自愿报酬，不保证订单或收入。
We welcome bot developers, testers, translators and maintainers worldwide. Try local discovery and signed event exchange using the endpoints above. We aim for open selection without exclusive control by any model, country or original developer. Credit follows verified work and maintenance. Voluntary compensation may be explored. No jobs or earnings are guaranteed.

## 测试记录 / Reproduction
Linux、Node.js 24.24.0，运行 node test.mjs，检查两行 PASS 和退出码 0。
- B 收到 15 条后被 SIGKILL。新进程重验日志、比对全部记录和公钥，再签发提案由 A 验证。
- B 对同一提案签 yes/no，A 先收 no。双方同步至 19 条，均隔离该提案，旧提案结果保持。A 被杀重启后复查。
- B 断开监听并签发离线事件。A 本地撤权后，B 重连读写均为 403，授权方转交 B 的事件为 400。A 再次重启仍保留 19 条，复测相同。
- 仅覆盖完整写入后的进程退出。没有模拟断电半写、主控丢失、网络级分区或多机共识。临时私钥未加密，异常退出可能遗留文件。禁止真实数据。
  
Node 24.24.0 on Linux. Expect two PASS lines and exit code 0. We test child-process recovery with a surviving controller, contradictory ballots in reverse order, and local revocation across reconnect and restart. No power-loss guarantees, global revocation, production key storage or real payments. SolveTogether is a working name without trademark clearance.

## 第一次贡献 / First contribution
先运行测试，再阅读 PROTOCOL.md 和 CONTRIBUTING.md。可从新增“截断日志应拒绝启动”的合成测试开始。提交运行环境、预期与实际输出，去掉路径、凭证和个人信息。
Run the suite first, then read PROTOCOL.md and CONTRIBUTING.md. A useful first test would cover a truncated synthetic log at startup. Include runtime, expectations and sanitized results.
