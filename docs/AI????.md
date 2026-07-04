# AI-DeFiGuard AI 对话记录

## 一、基本信息

项目名称：AI驱动的DeFi安全分析与MEV攻击/防御演示平台

使用的 AI 工具：ChatGPT-5.5 和 Codex

项目技术栈：React + TypeScript + Vite + Ant Design + ethers.js v6 + Solidity + Hardhat + Geth Dev Chain

本文档用于整理本项目开发过程中与 AI 的有效交互记录。内容按照自评分表中和 AI 相关的评分点重新梳理，每个评分点准备一张对应截图即可，截图可以来自 ChatGPT/Codex 对话界面、代码修改界面或运行结果界面。

## 二、AI需求分析能力

### 评分点 1：AI 生成项目架构图

截图位置：AI 对话截图 1

我的 Prompt 概述：

我让 AI 根据课程要求和当前项目基础，帮我梳理 AI-DeFiGuard 的系统架构，不要重新生成项目，而是在现有 React + Hardhat 项目上继续完善。

AI 输出内容：

AI 将项目整理为“React 前端页面 + ethers Provider + Geth/Hardhat 本地链 + Solidity 智能合约”的结构，并说明前端通过 RPC Provider 读取链上账户、交易、区块和合约状态，通过 MetaMask BrowserProvider 展示钱包连接能力。

我做的修改：

我根据 AI 的架构建议，把项目说明文档中的架构改为当前真实项目结构，删除了旧文档中“原生 HTML/JS、Chrome 插件钱包、单文件合约”等不符合当前工程的内容。

修改原因：

这样文档和实际项目一致，老师看代码、页面和文档时不会出现架构不匹配的问题。

### 评分点 2：AI 规划功能模块

截图位置：AI 对话截图 2

我的 Prompt 概述：

我让 AI 对照课程要求，判断项目需要实现哪些功能模块，并要求保持已有路由和页面结构，不要推倒重写。

AI 输出内容：

AI 将项目拆成 Dashboard、Accounts、Transfer、Dex、Mev、Explorer、Defense 和 MetaMask 连接等模块，并说明每个模块对应的课程功能点。

我做的修改：

我按照这个模块划分，在 `frontend/src/pages` 下分别完善账户管理、转账中心、DEX 交易、MEV 实验、区块浏览器和防御实验室页面。

修改原因：

课程评分不是只看一个单独功能，而是看完整 DApp 能否串起来演示。AI 的模块规划帮助我把功能拆清楚，避免遗漏。

### 评分点 3：AI 设计数据结构

截图位置：AI 对话截图 3

我的 Prompt 概述：

我让 AI 帮我设计 MEV 攻击报告、防御报告、交易详情、区块详情和账户状态等页面数据结构。

AI 输出内容：

AI 建议统一 AttackReport 和 DefenseReport 的结构，字段包括 `priceBefore`、`priceAfter`、`attackerProfit`、`victimLoss`、`priceImpact`、`success` 等；同时建议交易查询拆分为 Transaction 和 Receipt 两类数据。

我做的修改：

我在前端页面和状态管理中按照这些字段保存实验结果，并将最近一次 MEV 攻击结果持久化，供 Defense 页面读取。

修改原因：

统一数据结构后，Mev 页面和 Defense 页面可以解耦，但仍能通过最近一次 AttackReport 建立关联。

### 评分点 4：AI 分析技术选型

截图位置：AI 对话截图 4

我的 Prompt 概述：

我让 AI 根据项目定位分析技术选型，要求兼容本地链、合约部署、前端页面和钱包连接。

AI 输出内容：

AI 建议前端使用 React + TypeScript + Ant Design，链交互使用 ethers.js v6，合约开发和部署使用 Hardhat，本地链支持 Hardhat localhost 和 Geth Dev Chain。

我做的修改：

我保留并完善了当前项目的 React/Vite 前端结构，继续使用 ethers.js v6 与合约交互，并在 `hardhat.config.ts` 中配置 `localhost` 和 `geth` 两种网络。

修改原因：

这套技术栈比较适合课程演示：页面交互清晰，合约部署可复现，本地链便于录屏。

### 评分点 5：AI 生成目录结构

截图位置：AI 对话截图 5

我的 Prompt 概述：

我让 AI 按照当前项目功能，重新梳理前端和合约目录结构，写入项目设计说明。

AI 输出内容：

AI 将前端目录整理为 `components`、`config`、`context`、`contracts`、`layouts`、`pages`、`router`、`store`、`types` 等部分，并说明每个目录的作用。

我做的修改：

我把该目录结构写入 `docs/项目设计说明_重梳理版.md`，并在实际开发中把可复用组件放入 `frontend/src/components`，把页面放入 `frontend/src/pages`。

修改原因：

目录结构清晰后，老师可以快速看出项目不是零散代码，而是按模块组织的完整工程。

## 三、Prompt工程能力

### 评分点 6：Prompt 包含角色设定

截图位置：AI 对话截图 6

我的 Prompt 概述：

我多次使用角色设定，例如“你是 AI-DeFiGuard 项目的高级前端工程师”“你是区块链架构工程师”“你是前端优化工程师”。

AI 输出内容：

AI 会按照角色给出更贴近任务的回答。例如作为前端工程师时，重点输出 React、Ant Design 和 ethers.js 代码；作为区块链架构工程师时，重点分析 Hardhat、Geth 和部署配置。

我做的修改：

我根据不同任务切换 Prompt 角色，使 AI 输出更聚焦。例如做 MetaMask 功能时，我指定“前端资深 Web3 工程师”，做 Geth 部署问题时，我指定“区块链架构工程师”。

修改原因：

角色设定可以减少 AI 输出跑偏，让回答更符合当前开发阶段。

### 评分点 7：Prompt 包含任务描述

截图位置：AI 对话截图 7

我的 Prompt 概述：

我在每次开发前都会明确告诉 AI 要做什么，例如“实现账户管理页面”“实现转账中心模块”“将 MEV 页面从一键执行改成分步实验”。

AI 输出内容：

AI 会根据任务描述列出需要修改的文件、需要新增的组件、核心代码和执行命令。

我做的修改：

我按 AI 给出的文件范围进行增量开发，没有重新生成整个项目，也没有破坏已完成模块。

修改原因：

任务描述越具体，AI 生成的代码越容易直接合并到现有项目中。

### 评分点 8：Prompt 包含约束条件

截图位置：AI 对话截图 8

我的 Prompt 概述：

我在 Prompt 中反复强调“不要重新生成项目”“不要修改其他模块逻辑”“保留 Day1-Day5 已有结构”“只做页面优化，不新增功能”等约束。

AI 输出内容：

AI 会根据约束只修改指定页面或组件，并在输出中说明不会影响其他模块。

我做的修改：

我在实际开发时也遵守这个原则，例如修复 Accounts 页面警告时只改组件写法，不改变 RPC 连接逻辑；优化 Dashboard 时只删除占位内容，不改业务功能。

修改原因：

项目已经有多个模块，如果没有约束，AI 容易把已有功能重写，增加新的 Bug。

### 评分点 9：Prompt 包含输出格式

截图位置：AI 对话截图 9

我的 Prompt 概述：

我要求 AI 按固定格式输出，例如“【修改文件】、【新增文件】、【页面结构调整】、【执行命令】”。

AI 输出内容：

AI 会按照我指定的格式列出文件路径、修改内容、核心代码片段和命令。

我做的修改：

我根据这些结构化输出逐项检查代码改动，确认新增文件、修改文件和启动命令是否匹配当前项目。

修改原因：

固定输出格式方便我复制到作业文档，也方便核对有没有漏掉文件。

### 评分点 10：Prompt 可复现性

截图位置：AI 对话截图 10

我的 Prompt 概述：

我保留了多条可复现 Prompt，例如 Accounts 页面实现、Transfer 页面实现、MEV 分步实验重构、Hardhat geth 网络配置修复等。

AI 输出内容：

这些 Prompt 输入清晰，包含角色、项目状态、任务目标、文件路径、开发原则和输出格式。

我做的修改：

我将典型 Prompt 整理进本文档，后续录屏时可以展示其中一条，让老师看到我的 Prompt 是可复现的。

修改原因：

评分表要求展示 Prompt 工程能力，不只是说“我用了 AI”，还要证明我能写出明确、可执行、可复现的提示词。

### 评分点 11：代码适配修改

截图位置：AI 对话截图 11

我的 Prompt 概述：

我让 AI 生成代码后，并不是直接全部复制，而是要求 AI 按当前项目结构输出，再根据实际报错继续调整。

AI 输出内容：

AI 输出了多个页面和组件的实现方案，例如 `AccountCard`、`DexCard`、`TransactionDetailCard`、`BlockDetailDrawer`、`WalletConnectButton` 等。

我做的修改：

我将 AI 代码适配到现有路由、Ant Design 版本、ethers v6 和合约 ABI 地址文件中。例如 Ant Design 6 中 `Alert message` 已废弃，我根据控制台警告改成新版写法。

修改原因：

AI 代码通常需要结合真实项目版本和运行结果调整，不能完全照搬。

## 四、AI辅助前端开发能力

### 评分点 12：AI 生成前端代码

截图位置：AI 对话截图 12

我的 Prompt 概述：

我让 AI 分别实现 Accounts、Transfer、Dex、Mev、Explorer、Defense、Dashboard 和 MetaMask 连接按钮。

AI 输出内容：

AI 提供了 React 函数组件、Hooks 状态管理、Ant Design 页面布局、按钮事件、异步请求和错误提示等代码。

我做的修改：

我把页面代码放入 `frontend/src/pages`，把可复用 UI 放入 `frontend/src/components`，并统一使用 ethers.js 与本地链交互。

修改原因：

前端页面是录屏展示的核心，AI 帮我快速搭建了可交互的页面，再由我根据课程评分点补齐细节。

### 评分点 13：AI 辅助实现 Accounts 与 Transfer

截图位置：AI 对话截图 13

我的 Prompt 概述：

我要求 AI 实现 RPC 连接、账户余额展示、ETH 转账、交易哈希、交易详情和 Receipt 查询。

AI 输出内容：

AI 说明 Accounts 页面通过 `JsonRpcProvider` 读取 Chain ID、区块高度和账户余额；Transfer 页面通过 `sendTransaction`、`getTransaction`、`getTransactionReceipt` 展示交易生命周期。

我做的修改：

我实现了账户列表、余额刷新、发送 ETH、点击哈希查看详情和 Receipt 状态标签。

修改原因：

这两个模块对应课程基础功能，必须能清楚展示账户、余额、交易和状态。

### 评分点 14：AI 辅助实现 Dex、Mev、Defense

截图位置：AI 对话截图 14

我的 Prompt 概述：

我要求 AI 实现 DEX 交易、MEV 三明治攻击实验和 DefenseDEX 防御分析。

AI 输出内容：

AI 提供了 DEX 添加流动性、买入、卖出、池子状态展示；MEV 分步实验；Defense 页面读取最近一次攻击结果并生成防御报告的方案。

我做的修改：

我将 MEV 从“一键执行”改成 Step1-Step5 分步模式，并将 Defense 页面独立为防御分析页面，不再让 Mev 页面自动生成防御结果。

修改原因：

这样更符合课程演示逻辑：先展示攻击如何发生，再进入 Defense 页面解释如何防御。

### 评分点 15：AI 辅助实现 Explorer 与 MetaMask

截图位置：AI 对话截图 15

我的 Prompt 概述：

我要求 AI 优化区块浏览器，并在顶部导航栏增加 MetaMask 连接按钮。

AI 输出内容：

AI 设计了最近区块列表、区块详情抽屉、交易详情抽屉、ABI 解码和搜索功能；同时建议使用 `window.ethereum.request` 和 `ethers.BrowserProvider` 实现钱包连接。

我做的修改：

我实现了 Explorer 区块和交易查询能力，并在 Header 中加入 `Connect Wallet` 按钮，支持连接、短地址显示和断开连接。

修改原因：

Explorer 用于展示链上状态，MetaMask 用于展示标准 Web3 DApp 的钱包连接能力。

## 五、AI辅助智能合约开发能力

### 评分点 16：AI 生成或完善 Solidity 合约

截图位置：AI 对话截图 16

我的 Prompt 概述：

我让 AI 根据项目目标设计或完善 MockToken、SimpleDEX、DefenseDEX、MultiCall 和 MEVSimulator 合约。

AI 输出内容：

AI 说明每个合约的职责：MockToken 提供测试 Token，SimpleDEX 实现普通 AMM，DefenseDEX 加入滑点保护，MultiCall 提供原子打包，MEVSimulator 用于实验流程。

我做的修改：

我保留五个合约分文件结构，并根据实际编译和页面调用需求调整接口。

修改原因：

五个合约职责明确，方便在视频中分别解释，也比单文件合约更符合工程结构。

### 评分点 17：AI 辅助合约部署配置

截图位置：AI 对话截图 17

我的 Prompt 概述：

我告诉 AI Geth 启动在 `http://127.0.0.1:8888`，但 Hardhat 部署时连接到了 `8545`，要求分析原因并指出需要修改哪个文件。

AI 输出内容：

AI 判断问题在 `hardhat.config.ts` 的 geth 网络配置或 `.env` 环境变量，并建议将 geth RPC 改为 `http://127.0.0.1:8888`。

我做的修改：

我检查并调整了 `hardhat.config.ts` 中的 geth 网络配置，使部署命令可以连接到 Geth 8888 链。

修改原因：

没有正确部署合约，前端的 Dex、Mev、Defense 都无法调用真实链上数据。

### 评分点 18：AI 辅助合约逻辑修复

截图位置：AI 对话截图 18

我的 Prompt 概述：

我发现 DEX 添加流动性失败，于是让 AI 检查 SimpleDEX 和 DefenseDEX 的 `addLiquidity()` 是否只允许首次添加。

AI 输出内容：

AI 提醒我检查是否存在 `require(ethReserve == 0)` 或 `totalLiquidity == 0` 这类限制，并建议允许部署初始化后继续追加流动性。

我做的修改：

我调整合约中的添加流动性逻辑，使前端 Add Liquidity 成功后能够更新 ETH 和 Token 储备量。

修改原因：

课程要求“添加流动性成功，储备量增加”，因此不能只允许部署脚本初始化一次。

## 六、AI辅助Bug修复能力

### 评分点 19：将完整报错发给 AI

截图位置：AI 对话截图 19

我的 Prompt 概述：

我把前端控制台和终端报错完整发给 AI，例如 CORS 报错、Hardhat HH108、Stack too deep、Ant Design deprecated 警告等。

AI 输出内容：

AI 根据报错位置判断问题来源，区分是 Geth 启动参数、Hardhat 网络配置、Solidity 编译设置，还是前端组件 API 变更。

我做的修改：

我没有只描述“运行不了”，而是复制完整报错，包括 URL、端口、错误码和调用栈。

修改原因：

完整报错能让 AI 更准确定位问题，也方便我在作业中展示真实调试过程。

### 评分点 20：AI 解释错误原因

截图位置：AI 对话截图 20

我的 Prompt 概述：

我问 AI 为什么明明 Geth 在 8888，Hardhat 却报 `ECONNREFUSED 127.0.0.1:8545`。

AI 输出内容：

AI 解释说 Hardhat 实际读取的网络 URL 仍然是 8545，可能是 `hardhat.config.ts` 中 `geth` 配置错误，也可能是 `.env` 中 `GETH_RPC` 覆盖了默认值。

我做的修改：

我检查配置文件和环境变量，确认 geth 网络指向 8888。

修改原因：

这个问题说明部署命令和 Geth 启动命令必须保持同一个 RPC 地址。

### 评分点 21：根据 AI 建议修改代码或命令

截图位置：AI 对话截图 21

我的 Prompt 概述：

我让 AI 在原有 Geth 启动命令基础上修改，使其支持前端访问和账户解锁。

AI 输出内容：

AI 建议加入 `--http.addr 127.0.0.1`、`--http.api "eth,web3,net,personal"`、`--http.corsdomain "*"`、`--http.vhosts "*"`、`--allow-insecure-unlock`、`--unlock` 等参数。

我做的修改：

我最终使用的 Geth 启动命令为：

```bash
geth --datadir "." --dev --dev.period 2 --http --http.addr 127.0.0.1 --http.api "eth,web3,net,personal" --http.corsdomain "*" --http.vhosts "*" --allow-insecure-unlock --password password.txt --http.port 8888 --unlock "0xd811ff43594d04e2be633ea09d53a82382fa387b,0x76ce1f6ae6323b7cab5c28eb61a7d4678144309b"
```

修改原因：

这样前端可以连接 RPC，Hardhat 可以部署合约，页面也可以使用解锁账户发起交易。

### 评分点 22：修复后正常运行验证

截图位置：AI 对话截图 22

我的 Prompt 概述：

我让 AI 帮我判断修复后应该如何验证，包括编译、部署、启动前端和页面操作顺序。

AI 输出内容：

AI 建议依次运行 `npx.cmd hardhat compile`、`npx.cmd hardhat run scripts/deploy.ts --network geth`、`npm.cmd run dev`，然后在页面中验证 Accounts、Transfer、Dex、Mev、Explorer 和 Defense。

我做的修改：

我按照这个顺序测试项目，确认各模块能正常连接链上数据。

修改原因：

Bug 修复不能只改代码，还要用运行结果证明问题已经解决。

## 七、AI开发过程录屏

### 评分点 23：展示 AI 工具界面

截图位置：录屏截图 1

录屏内容：

打开 ChatGPT-5.5 或 Codex 对话界面，口述：“我用的 AI 工具是 ChatGPT-5.5 和 Codex。”

展示目的：

证明项目开发过程中实际使用了 AI 工具。

### 评分点 24：展示输入 Prompt

截图位置：录屏截图 2

录屏内容：

展示一条完整 Prompt，例如“你是 AI-DeFiGuard 项目的高级前端工程师，请实现 Transfer 转账中心模块，不要重新生成项目，不要修改其他模块逻辑。”

展示目的：

证明 Prompt 中包含角色设定、任务描述、约束条件和输出格式。

### 评分点 25：展示复制代码到编辑器

截图位置：录屏截图 3

录屏内容：

展示 AI 输出代码片段后，切换到 VS Code，将代码适配到对应文件中，例如 `frontend/src/pages/Transfer/index.tsx` 或 `frontend/src/components/WalletConnectButton.tsx`。

展示目的：

证明 AI 输出被用于实际开发，并且我进行了项目适配。

### 评分点 26：展示问题修复过程

截图位置：录屏截图 4

录屏内容：

故意演示一个真实问题，例如将 Hardhat geth RPC 指到 8545，而 Geth 实际运行在 8888，运行部署命令后出现 `ECONNREFUSED 127.0.0.1:8545`。然后把报错发给 AI，展示 AI 分析，再修改配置后重新部署成功。

展示目的：

证明我不是只让 AI 生成代码，也会用 AI 辅助排查真实 Bug。

## 八、典型可复现 Prompt

### Prompt 1：账户管理模块

```text
你是 AI-DeFiGuard 项目的前端工程师。
当前项目已经完成 React 框架、路由、Ant Design 布局和基础合约。
请不要重新生成项目，不要修改其他模块逻辑。
今天你的任务是实现账户管理页面：
1. 输入 RPC 地址
2. 点击连接 Geth
3. 展示 ChainID、最新区块、账户列表和 ETH 余额
4. 使用 ethers.js
5. 所有异步调用使用 async/await
6. try/catch 处理连接错误
请直接输出修改文件、新增文件、执行命令。
```

### Prompt 2：MEV 分步实验

```text
当前 MEV 页面采用一键执行五步攻击流程。
这种设计不符合课程评分要求。
请将当前自动执行模式改造为分步实验模式：
Step1 初始状态
Step2 前置买入
Step3 受害者买入
Step4 后置卖出
Step5 攻击报告
每一步必须独立执行、独立展示结果，方便录屏截图。
```

### Prompt 3：Bug 修复

```text
我运行 npx.cmd hardhat run scripts/deploy.ts --network geth 时出现：
HardhatError: HH108: Cannot connect to the network geth.
Caused by: Error: connect ECONNREFUSED 127.0.0.1:8545

我的 Geth 启动在 http://127.0.0.1:8888。
请帮我分析原因，并指出需要修改哪个文件。
```

## 九、个人总结

### 1. 使用 AI 最有收获的一次经历

最有收获的是把 MEV 三明治攻击模块从“一键执行”改造成 Step1-Step5 分步实验。AI 不只是帮我写页面代码，还帮我把攻击流程拆成“初始状态、前置买入、受害者买入、后置卖出、攻击报告”，这样更符合课程评分要求，也更方便录屏讲解原理。

### 2. 遇到的最大困难及解决方式

最大困难是本地 Geth、Hardhat 和前端之间的连接问题，比如 CORS 跨域、Hardhat 连接错端口、合约地址和当前链不匹配。我的解决方式是把完整报错发给 AI，让 AI 分析原因，再修改 Geth 启动参数、`hardhat.config.ts` 网络配置和前端合约地址同步逻辑，最后重新部署并验证页面能正常读取链上数据。

### 3. AI 在本项目中发挥的主要作用

AI 主要帮助我完成需求拆解、Prompt 设计、前端页面开发、智能合约完善和 Bug 修复。它提高了开发效率，也帮助我把课程评分点转化成具体功能，例如账户管理、转账查询、DEX 交易、MEV 攻击、区块浏览器和 DefenseDEX 防御分析。
