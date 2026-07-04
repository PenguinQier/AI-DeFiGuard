# AI-DeFiGuard 评分表导向录屏脚本

> 目标：严格按照《人工智能驱动区块链项目实践B》评分表录屏。
> 重点不是把所有业务功能从头点一遍，而是逐项证明：AI 如何参与需求分析、Prompt 设计、前端开发、合约开发、Bug 修复、项目运行和过程录屏。

---

## 录屏总顺序

建议按以下顺序录制：

1. 开场说明：项目名称、AI 工具、录屏目标
2. AI 工具界面：展示对话、Prompt、AI 输出
3. 复制代码到编辑器：展示 AI 输出如何进入项目
4. 终端命令：启动、构建、编译或部署
5. 故意制造一个可控报错：展示报错 → 发给 AI → AI 分析 → 修改 → 成功
6. 项目运行成功：页面打开、钱包连接、交易发送、链上数据展示
7. 对照评分表讲解【1】到【5】
8. 总结：AI 最大帮助是什么

这样安排更符合《学生视频录制指南参考.docx》的要求：视频中必须看到 AI 工具界面、输入 Prompt、复制代码、终端命令、报错修复全过程和项目运行成功画面。

---

## 0. 推荐时间安排（8-10分钟）

| 时间 | 内容 | 画面重点 |
| --- | --- | --- |
| 0:00-0:30 | 开场说明 | 项目名称、使用的 AI 工具 |
| 0:30-2:00 | AI需求分析 + Prompt工程 | AI 对话界面、Prompt 输入过程 |
| 2:00-3:30 | 前端代码生成 | AI 输出代码、复制到编辑器、页面组件 |
| 3:30-5:00 | 智能合约开发 | 合约文件、编译/部署命令 |
| 5:00-6:30 | Bug修复全过程 | 故意报错、发给 AI、修改、成功 |
| 6:30-8:30 | 项目运行展示 | 页面打开、钱包连接、交易成功、链上数据 |
| 8:30-9:30 | 总结表达 | AI 最大帮助、项目最终效果 |

---

## 0.1 故意演示一个报错：推荐方案

### 推荐选择：Hardhat geth 网络端口配置错误

这个报错最适合录屏，因为它：

- 是你项目真实遇到过的问题。
- 报错明显，终端能直接显示。
- 修复方式清晰，需要改配置文件。
- 不会破坏合约业务逻辑。
- 修复后可以马上重新运行验证成功。

### 故意制造报错

操作：

1. 打开 `hardhat.config.ts`。
2. 找到 `geth` 网络配置。
3. 临时把 RPC 地址改错，例如：

```ts
url: process.env.GETH_RPC ?? process.env.GETH_RPC_URL ?? 'http://127.0.0.1:8545',
```

4. 确保你的 Geth 实际运行在 8888。
5. 执行：

```bash
npx.cmd hardhat run scripts/deploy.ts --network geth
```

预期报错：

```text
HardhatError: HH108: Cannot connect to the network geth.
Caused by: Error: connect ECONNREFUSED 127.0.0.1:8545
```

录屏讲解：

```text
这里我故意把 Hardhat 的 geth 网络 RPC 地址改成 8545，但我的 Geth 实际运行在 8888，所以部署时出现 ECONNREFUSED。这个报错说明 Hardhat 正在连接一个没有启动节点的端口。
```

### 报错发给 AI

操作：

1. 切到 AI 对话界面。
2. 输入或展示 Prompt：

```text
我运行 npx.cmd hardhat run scripts/deploy.ts --network geth 时出现：
HardhatError: HH108: Cannot connect to the network geth.
Caused by: Error: connect ECONNREFUSED 127.0.0.1:8545

我的 Geth 启动在 http://127.0.0.1:8888。
请帮我分析原因，并指出需要修改哪个文件。
```

讲解：

```text
我把完整报错和实际 Geth 端口发给 AI，让 AI 判断是代码问题、网络问题还是配置问题。
```

### AI 解释原因

讲解：

```text
AI 分析后指出，Hardhat 的 geth 网络配置仍然指向 8545，但实际 Geth 节点运行在 8888，所以连接被拒绝。需要修改 hardhat.config.ts 中 geth 网络的 url。
```

### 根据建议修改

把配置改回正确端口：

```ts
url: process.env.GETH_RPC ?? process.env.GETH_RPC_URL ?? 'http://127.0.0.1:8888',
```

讲解：

```text
我根据 AI 建议把 geth 网络的默认 RPC 地址改回 8888。
```

### 修复成功

重新执行：

```bash
npx.cmd hardhat run scripts/deploy.ts --network geth
```

成功画面：

- 终端输出合约部署地址。
- `frontend/src/contracts/addresses.json` 更新。
- 前端 DEX 或 Accounts 页面能正常连接并读取链上数据。

讲解：

```text
重新运行后部署成功，说明这个 Bug 已经修复。这个过程完整展示了“报错 → 发给 AI → AI 分析 → 修改配置 → 运行成功”。
```

### 录完一定要确认

录完后请保留正确配置：

```ts
http://127.0.0.1:8888
```

避免后续演示继续失败。

---

## 【6】项目运行效果（15分）

> 建议先录这一部分。老师先看到项目能运行，后面的 AI 过程说明会更有说服力。

### 6.1 npm start / dev 启动成功

操作：

```bash
cd frontend
npm.cmd run dev
```

讲解：

```text
首先我启动前端项目。这里使用 Vite 启动 React + TypeScript 前端，终端成功输出本地访问地址，说明项目可以正常运行。
```

取证画面：

- 终端显示 Vite 启动成功。
- 浏览器访问 `http://localhost:5173`。

### 6.2 页面正常打开

操作：

1. 打开浏览器。
2. 进入 `http://localhost:5173`。
3. 展示 Dashboard 首页。

讲解：

```text
浏览器中可以正常打开 AI-DeFiGuard 首页，说明前端路由和页面渲染正常。
```

### 6.3 控制台无红色 Error

操作：

1. 按 F12 打开开发者工具。
2. 切换到 Console。
3. 展示没有红色 Error。

讲解：

```text
我打开浏览器控制台，可以看到当前页面没有红色运行错误，说明前端基础运行状态正常。
```

### 6.4 页面显示正常

操作：

1. 展示左侧导航栏。
2. 展示 Dashboard 总览。
3. 点击几个页面，例如 Accounts、Transfer、Dex。

讲解：

```text
页面中的文字、按钮、表格、卡片等 UI 元素都能正常显示，说明项目页面结构完整。
```

### 6.5 钱包弹窗触发

操作：

1. 点击顶部导航栏右侧 `Connect Wallet`。
2. 如果 MetaMask 弹窗出现，展示授权弹窗。
3. 授权后展示短地址。
4. 点击钱包按钮下拉菜单，点击 `Disconnect`。

讲解：

```text
顶部导航栏增加了标准 DApp 钱包连接按钮。点击后会调用 MetaMask 的 eth_requestAccounts。如果该站点没有被授权过，会弹出 MetaMask 授权窗口；如果之前授权过，MetaMask 会直接返回账户。连接成功后页面显示短地址，断开连接后恢复为 Connect Wallet。
```

注意：

```text
如果录屏时没有弹窗，是因为 MetaMask 已经授权过 localhost。需要在 MetaMask 的 Connected Sites 中断开当前站点，再刷新页面重新点击。
```

### 6.6 交易发送成功

操作：

1. 进入 Transfer 页面。
2. 连接 RPC：`http://127.0.0.1:8888`。
3. 选择发送方账户。
4. 输入接收地址。
5. 输入金额，例如 `1`。
6. 点击发送交易。
7. 展示交易哈希。

讲解：

```text
这里我发送一笔 ETH 转账。交易发送成功后，页面返回 0x 开头的交易哈希，说明前端已经通过 ethers.js 成功发起链上交易。
```

### 6.7 链上数据展示

操作：

1. 在 Transfer 页面展示交易详情和 Receipt。
2. 或进入 Explorer 页面搜索刚才的交易哈希。
3. 展示交易详情、区块号、状态和 Gas 信息。

讲解：

```text
交易发送后，项目可以继续查询链上数据，包括交易详情和交易回执。Receipt 中 status 为 1 表示交易执行成功，blockNumber 表示交易已经被打包进区块。
```

---

## 【1】AI需求分析能力（10分）

打开文档：

```text
docs/人工智能驱动区块链项目实践B_项目设计说明.md
```

### 1.1 AI生成项目架构图

操作：

1. 滚动到【1.1 AI生成项目架构图】。
2. 展示 Mermaid 架构图。

讲解：

```text
这一部分展示 AI 帮我生成的项目系统架构图。架构包括用户、React 前端、Ethers.js Provider/Signer、本地 Hardhat/Geth 链，以及 MockToken、SimpleDEX、DefenseDEX、MEVSimulator、MultiCall 和 Explorer 模块。
```

### 1.2 AI规划功能模块

操作：

1. 滚动到【1.2 AI规划功能模块】。
2. 展示功能模块表格。

讲解：

```text
AI 将项目规划为多个功能模块，包括账户管理、转账中心、DEX 交易、MEV 实验室、区块浏览器和防御实验室，模块数量超过 4 个，满足评分要求。
```

### 1.3 AI设计数据结构

操作：

1. 展示智能合约数据结构表。
2. 展示前端状态结构表。

讲解：

```text
AI 不只是规划页面，还设计了数据结构。合约层包括 ethReserve、tokenReserve、AttackReport、StepExperiment 等；前端层包括 persistentState、mevExperimentStore 和 mevStore，用于保存页面状态和实验结果。
```

### 1.4 AI分析技术选型

操作：

1. 展示技术选型表。

讲解：

```text
AI 对技术栈进行了分析，前端选择 React、TypeScript、Vite、Ant Design 和 ethers.js；合约选择 Solidity、Hardhat 和 OpenZeppelin；本地链使用 Hardhat Node 和 Geth Dev Chain。
```

### 1.5 AI生成目录结构

操作：

1. 展示项目目录树。

讲解：

```text
AI 输出了项目目录结构，包含 contracts、scripts、test、frontend 和 docs 等目录。实际项目也是按照这个结构实现的。
```

---

## 【2】Prompt工程能力（15分）

### 2.1 包含角色设定

操作：

1. 展示【2.1 包含角色设定】。
2. 展示角色表格。

讲解：

```text
我在 Prompt 中明确给 AI 设置角色，例如前端工程师、高级前端工程师、区块链架构工程师和 Ethers.js 调试专家。这样 AI 的回答会更贴合当前任务。
```

### 2.2 包含任务描述

操作：

1. 展示 MEV Step1-Step5 的 Prompt 示例。

讲解：

```text
这个 Prompt 明确描述了任务：把 MEV 页面从一键执行改造成 Step1 到 Step5 分步实验模式，并指定修改哪些文件、新增哪些组件、状态如何保存。
```

### 2.3 包含背景信息

操作：

1. 展示 Day1 到 Day6 的项目背景说明。

讲解：

```text
我会告诉 AI 当前项目已经完成哪些阶段，例如 Day1 框架、Day2 合约、Day3 MEV 合约、Day4 账户管理等。这样 AI 不会重复生成项目，而是基于已有工程增量开发。
```

### 2.4 包含输出格式

操作：

1. 展示输出格式 Prompt。

讲解：

```text
我要求 AI 按【修改文件】、【新增文件】、【执行命令】等格式输出，方便我检查代码修改，也方便整理成项目文档。
```

### 2.5 多轮对话优化能力

操作：

1. 展示多轮对话优化表。

讲解：

```text
这个项目是多轮迭代完成的。比如先实现 Accounts，再修复 Geth CORS；先实现 MEV 一键攻击，再根据评分要求改成 Step1 到 Step5；先实现 Explorer，再补充 ABI 解码。
```

### 2.7 Prompt可复现性

操作：

1. 展示可复现 Prompt。

讲解：

```text
这里记录了一条完整 Prompt，其他人可以按照这条 Prompt 复现项目核心设计，包括账户、转账、DEX、MEV、Explorer 和 Defense 模块。
```

### 2.8 代码适配修改

操作：

1. 展示代码适配修改表。

讲解：

```text
AI 生成的代码没有直接照搬，而是经过了项目适配。例如把一次性 MEV 攻击改成分步实验，把静态合约地址改成部署后自动同步 addresses.json，把 Explorer 增加 ABI 解码。
```

---

## 【3】AI辅助前端开发能力（12分）

### 3.1 AI生成前端代码

操作：

1. 打开 `frontend/src/pages`。
2. 展示 Accounts、Transfer、Dex、Mev、Explorer、Defense 页面。
3. 打开 `frontend/src/components`。
4. 展示多个组件文件。

讲解：

```text
AI 辅助生成并完善了 React 前端代码，包括账户管理、转账中心、DEX 交易、MEV 实验、区块浏览器和防御实验室。
```

### 3.2 包含输入框

操作：

1. 在页面中展示输入框：
   - Accounts 的 RPC 地址。
   - Transfer 的接收地址和金额。
   - Dex 的 ETH / Token 数量。
   - Mev 的攻击者、受害者和攻击金额。
   - Explorer 的搜索框。

讲解：

```text
项目页面包含多个输入组件，例如 RPC 地址、账户地址、交易金额、合约地址、minTokenOut 和区块/交易搜索框。
```

### 3.3 包含按钮

操作：

1. 展示按钮：
   - 连接
   - 发送交易
   - 添加流动性
   - Step1 到 Step5
   - 搜索
   - 开始防御分析

讲解：

```text
每个模块都有明确的操作按钮，用户可以通过按钮触发 RPC 请求、发送交易或调用合约。
```

### 3.4 包含数据展示区

操作：

1. 展示账户余额。
2. 展示交易详情。
3. 展示 DEX 储备量。
4. 展示 MEV 攻击报告。
5. 展示 Explorer 区块列表。

讲解：

```text
项目包含多个结果展示区域，能够展示链上账户、余额、交易回执、池子储备、攻击利润、受害者损失和区块信息。
```

### 3.5 连接钱包功能

操作：

1. 点击顶部 `Connect Wallet`。
2. 展示 MetaMask 连接结果。
3. 展示短地址。
4. 点击下拉菜单断开连接。

讲解：

```text
这里实现了标准 DApp 钱包连接能力，使用 ethers v6 的 BrowserProvider 连接 MetaMask，并显示钱包地址和 Chain ID。
```

### 3.6 组件数量≥3个

操作：

1. 展示 `frontend/src/components` 目录。
2. 打开几个组件，例如：
   - `AccountCard`
   - `TransactionDetailCard`
   - `Step1InitialStateCard`
   - `BlockDetailDrawer`
   - `WalletConnectButton`

讲解：

```text
项目独立组件数量远超 3 个，包括账户卡片、交易详情卡片、MEV 步骤卡片、区块详情 Drawer 和钱包连接按钮。
```

---

## 【4】AI辅助智能合约开发能力（15分）

### 4.1 AI生成合约代码

操作：

1. 打开 `contracts` 目录。
2. 展示五个合约：
   - `MockToken.sol`
   - `SimpleDEX.sol`
   - `DefenseDEX.sol`
   - `MultiCall.sol`
   - `MEVSimulator.sol`

讲解：

```text
AI 辅助生成并完善了五个 Solidity 合约。MockToken 是 ERC20 教学代币，SimpleDEX 是普通 AMM，DefenseDEX 是防御版 DEX，MultiCall 用于原子批量调用，MEVSimulator 用于三明治攻击模拟。
```

### 4.2 包含状态变量

操作：

1. 打开 `SimpleDEX.sol`。
2. 展示：

```solidity
ethReserve
tokenReserve
```

3. 打开 `MEVSimulator.sol`。
4. 展示：

```solidity
mapping(address => StepExperiment) experiments
```

讲解：

```text
合约中有明确的状态变量。SimpleDEX 用 ethReserve 和 tokenReserve 保存池子储备，MEVSimulator 用 experiments 保存每个攻击者的分步实验状态。
```

### 4.3 合约函数完整性

操作：

1. 在 `SimpleDEX.sol` 中展示：
   - `addLiquidity`
   - `buyToken`
   - `sellToken`
   - `getPrice`
   - `getReserves`
2. 在 `MEVSimulator.sol` 中展示：
   - `initializeExperiment`
   - `executeFrontRun`
   - `executeVictimBuy`
   - `executeBackRun`
   - `generateStepReport`

讲解：

```text
合约包含状态变更函数和查询函数。状态变更函数会改变链上数据，例如添加流动性和买卖 Token；查询函数用于读取价格、储备和实验状态。
```

### 4.5 包含事件 Event

操作：

1. 展示 `SimpleDEX.sol` 中的：

```solidity
LiquidityAdded
TokenBought
TokenSold
```

2. 展示 `MEVSimulator.sol` 中的：

```solidity
Step1Initialized
Step2FrontRun
Step3VictimBuy
Step4BackRun
Step5ReportGenerated
```

讲解：

```text
合约中定义了事件，用于记录链上行为，例如添加流动性、买入、卖出和 MEV 每一步实验过程。
```

### 4.6 合约编译通过

操作：

```bash
npx.cmd hardhat compile
```

讲解：

```text
这里展示合约可以正常编译，说明 Solidity 代码没有语法错误。项目中因为 MEVSimulator 结构体较复杂，最终启用了 optimizer 和 viaIR 解决 Stack too deep 问题。
```

### 4.7 合约部署成功

操作：

```bash
npx.cmd hardhat run scripts/deploy.ts --network geth
```

讲解：

```text
部署脚本会依次部署 MockToken、SimpleDEX、DefenseDEX、MultiCall 和 MEVSimulator，并同步 ABI 和合约地址到前端。
```

---

## 【5】AI辅助Bug修复能力（12分）

> 这一部分必须展示真实 Bug，不要只口头说。建议至少展示两个。

### 5.1 展示真实报错

推荐展示 Bug：

1. 现场故意演示：Hardhat geth RPC 端口写错，触发 `ECONNREFUSED 127.0.0.1:8545`。
2. 历史截图展示：CORS 报错。
3. 历史截图展示：`Stack too deep` 编译报错。

讲解：

```text
项目开发中遇到过真实错误，例如 Geth RPC 跨域、Hardhat 端口配置错误、DEX 添加流动性失败和 Solidity 编译 Stack too deep。这里我现场演示一个可控报错：把 geth RPC 端口临时改错，触发连接失败。
```

### 5.2 报错发给 AI

操作：

1. 展示与 AI 的对话截图。
2. 展示把完整报错粘贴给 AI 的过程。

示例讲解：

```text
我把完整的报错信息发给 AI，而不是只说“项目坏了”。例如这里我把 ECONNREFUSED 127.0.0.1:8545 的完整终端报错发给 AI，并告诉它我的 Geth 实际运行在 8888。
```

### 5.3 AI解释原因

讲解示例：

```text
AI 分析后指出，这不是合约代码错误，而是 Hardhat geth 网络配置错误。Hardhat 正在连接 8545，但 Geth 实际运行在 8888，所以需要修改 hardhat.config.ts。
```

另一个示例：

```text
Stack too deep 是因为 MEVSimulator 分步实验结构体和局部变量较多，Solidity 默认编译路径栈空间不足，需要开启 viaIR。
```

### 5.4 根据建议修改

展示修改内容：

1. 现场演示的端口配置修复：

```ts
url: process.env.GETH_RPC ?? process.env.GETH_RPC_URL ?? 'http://127.0.0.1:8888',
```

2. 历史 Bug：Geth CORS 修复：

```bash
--http.corsdomain "*" --http.vhosts "*"
```

3. 历史 Bug：`Stack too deep` 修复：

```ts
viaIR: true
```

4. 历史 Bug：`SimpleDEX.sol` 添加流动性修复：

```solidity
ethReserve += msg.value;
tokenReserve += tokenAmount;
```

讲解：

```text
我根据 AI 的分析修改了实际配置和代码，而不是只停留在解释层面。
```

### 5.5 修复成功

操作：

1. 展示重新运行成功。
2. 展示页面功能恢复。

讲解：

```text
修复后，重新执行部署命令可以成功连接 geth 网络。再进入前端页面，可以正常读取链上数据，说明修复成功。
```

### 5.6 多次修复记录

操作：

1. 打开项目设计说明文档【5.6 多次修复记录】。
2. 展示 Bug 修复表格。

讲解：

```text
文档中记录了多次真实修复，包括 CORS、端口配置、合约地址不匹配、添加流动性失败、Stack too deep 和 ABI 解码不足。
```

---

## 【7】AI开发过程录屏（15分）

### 7.1 录屏时长 ≥ 5 分钟

讲解：

```text
本视频完整展示项目运行、AI 对话、Prompt、代码修改、终端命令和 Bug 修复过程，时长超过 5 分钟。
```

### 7.2 展示 AI 工具界面

操作：

1. 展示 ChatGPT / Codex 对话界面。

讲解：

```text
这里展示我使用 AI 工具进行项目开发的过程。
```

### 7.3 展示输入 Prompt

操作：

1. 展示至少一个自己写的 Prompt。

讲解：

```text
这个 Prompt 中包含角色设定、任务描述、背景信息和输出格式。
```

### 7.4 展示复制代码

操作：

1. 展示 AI 输出代码。
2. 展示代码被应用到编辑器中的文件。

讲解：

```text
AI 给出代码后，我将它应用到项目中，并根据现有工程结构进行调整。
```

### 7.5 展示终端命令

操作：

1. 展示：

```bash
npm.cmd run dev
npm.cmd run build
npx.cmd hardhat compile
npx.cmd hardhat run scripts/deploy.ts --network geth
```

讲解：

```text
录屏中展示了项目启动、前端构建、合约编译和部署命令。
```

### 7.6 展示报错修复过程

操作：

1. 展示报错。
2. 展示 AI 分析。
3. 展示修改代码。
4. 展示重新运行成功。

讲解：

```text
这里展示一次完整的“报错 → AI分析 → 修改 → 验证成功”的闭环。
```

### 7.7 录屏连续或标注

讲解：

```text
录屏中我会按照评分表顺序连续展示，也会在文档中标注每一部分对应的评分项。
```

---

## 【8】项目讲解与表达能力（送分项）

### 8.1 说明项目名称和功能

讲解：

```text
我的项目叫 AI-DeFiGuard，是一个 AI 辅助开发的 DeFi 安全分析与 MEV 攻击/防御演示平台。
```

### 8.2 说明使用的 AI 工具

讲解：

```text
我使用 AI 工具辅助完成需求分析、Prompt 设计、前端开发、智能合约开发和 Bug 修复。
```

### 8.3 展示并解释 Prompt

讲解：

```text
这个 Prompt 里我设置了 AI 的角色，说明了当前项目背景，明确了要修改的文件和输出格式，所以 AI 输出更符合项目实际需求。
```

### 8.4 说明 AI 的最大帮助

讲解：

```text
AI 对我帮助最大的是把复杂项目拆成多个可实现模块，并在遇到真实 Bug 时帮助分析原因。例如 CORS、Stack too deep 和 DEX 流动性失败，都是通过把报错发给 AI 后逐步修复的。
```

---

## 最终结尾话术

```text
以上就是 AI-DeFiGuard 项目的评分表导向展示。
这个项目覆盖了 AI 需求分析、Prompt 工程、AI 辅助前端开发、AI 辅助智能合约开发、AI 辅助 Bug 修复和项目运行效果。
项目不是一次性生成，而是通过多轮 Prompt、代码适配和真实调试逐步完成。
最终系统可以完成钱包连接、RPC 连接、账户读取、ETH 转账、DEX 交易、MEV 攻击模拟、区块浏览和防御分析。
```
