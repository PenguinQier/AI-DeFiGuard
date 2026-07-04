# 《人工智能驱动的区块链项目实践B》期末综合大作业项目设计说明

## 0. 项目基本信息

| 项目 | 内容 |
| --- | --- |
| 项目名称 | AI-DeFiGuard |
| 项目主题 | AI驱动的DeFi安全分析与MEV攻击/防御演示平台 |
| 项目类型 | 区块链应用系统 + 智能合约 + 前端可视化 |
| 开发方式 | AI辅助需求分析、Prompt迭代、代码生成、调试修复与功能完善 |
| 区块链环境 | Hardhat Localhost / Geth Dev Chain |
| 前端技术 | React + TypeScript + Vite + Ant Design + Ethers.js |
| 智能合约技术 | Solidity 0.8.24 + Hardhat + OpenZeppelin |

AI-DeFiGuard 是一个面向区块链教学实验与 DeFi 安全分析场景的演示平台。项目通过前端页面连接本地链，完成账户读取、ETH 转账、DEX 交易、MEV 三明治攻击模拟、区块浏览和 DefenseDEX 防御分析等功能。该项目重点展示 AI 在区块链项目开发全过程中的作用，包括需求拆解、架构设计、前端生成、智能合约编写和 Bug 修复。

---

## 【1】AI需求分析能力

### 1.1 AI生成项目架构图

在项目需求分析阶段，使用 AI 对“区块链 + DeFi + MEV安全演示”主题进行拆解，并生成系统结构。项目采用“前端可视化界面 + Ethers.js链上交互 + Solidity智能合约 + 本地链部署”的架构。

```mermaid
flowchart LR
  User["用户/学生"] --> Frontend["React前端页面"]
  Frontend --> Provider["Ethers.js Provider/Signer"]
  Provider --> LocalChain["Hardhat/Geth本地区块链"]
  LocalChain --> Token["MockToken ERC20"]
  LocalChain --> SimpleDEX["SimpleDEX AMM"]
  LocalChain --> DefenseDEX["DefenseDEX 滑点保护"]
  LocalChain --> MEVSimulator["MEVSimulator 攻击模拟"]
  LocalChain --> MultiCall["MultiCall 批量调用"]
  Frontend --> Explorer["区块浏览器模块"]
```

系统分层如下：

| 层级 | 说明 |
| --- | --- |
| 表现层 | React + Ant Design 页面，负责输入、按钮、状态展示和实验结果可视化 |
| 链上交互层 | Ethers.js 读取账户、发送交易、调用合约、查询区块和交易回执 |
| 合约层 | Solidity 合约实现 ERC20、DEX、MEV模拟和防御机制 |
| 部署与测试层 | Hardhat 编译、测试、部署并同步 ABI 与地址 |
| 数据展示层 | 前端展示交易哈希、区块信息、价格变化、攻击利润、受害者损失等 |

### 1.2 AI规划功能模块

AI 将项目规划为 6 个主要功能模块，满足评分表中“模块数≥4个”的要求。

| 模块 | 页面路径 | 功能说明 |
| --- | --- | --- |
| 账户管理 | `/accounts` | 连接本地 RPC，读取 ChainID、最新区块、账户地址与 ETH 余额 |
| 转账中心 | `/transfer` | 发送 ETH 交易，展示交易哈希、Transaction 和 Receipt 信息 |
| DEX 交易 | `/dex` | 调用 SimpleDEX / DefenseDEX，完成流动性查看、买入和卖出 |
| MEV 实验室 | `/mev` | 分步执行三明治攻击，展示攻击前后价格、攻击者利润和受害者损失 |
| 区块浏览器 | `/explorer` | 查询最近区块、区块详情、交易列表和交易回执 |
| 防御实验室 | `/defense` | 读取 MEV 攻击结果，对比 DefenseDEX 的滑点保护效果 |

### 1.3 AI设计数据结构

AI 辅助设计了智能合约存储结构和前端状态结构。核心数据结构如下。

#### 智能合约数据结构

| 合约 | 数据结构/状态变量 | 作用 |
| --- | --- | --- |
| `MockToken` | `INITIAL_SUPPLY` | 初始发行 1,000,000 MTK 教学代币 |
| `SimpleDEX` | `token`, `owner`, `ethReserve`, `tokenReserve` | 记录交易代币、合约所有者、ETH储备和Token储备 |
| `DefenseDEX` | 继承 `SimpleDEX` | 增加 `ProtectionTriggered` 自定义错误和 `isTradeSafe` 预检查 |
| `MultiCall` | `struct Call { target, value, data }` | 表示一个可批量执行的链上调用 |
| `MEVSimulator` | `struct AttackReport` | 记录攻击前后价格、攻击者输入/输出、受害者损失和价格冲击 |
| `MEVSimulator` | `struct StepExperiment` | 保存分步攻击实验状态 |
| `MEVSimulator` | `mapping(address => StepExperiment) experiments` | 按攻击者地址保存实验进度 |

#### 前端状态结构

| 状态文件 | 作用 |
| --- | --- |
| `persistentState.ts` | 保存账户、转账、DEX、MEV、防御、区块浏览器等模块缓存 |
| `mevExperimentStore.ts` | 保存 MEV 分步实验的每一步结果 |
| `mevStore.ts` | 保存最近一次攻击报告，供 Defense 页面读取 |

### 1.4 AI分析技术选型

AI 对项目技术栈进行了分析，最终选择如下：

| 需求 | 技术选型 | 选择原因 |
| --- | --- | --- |
| 前端框架 | React + TypeScript | 组件化清晰，适合构建多个功能页面，TypeScript 可减少类型错误 |
| 构建工具 | Vite | 启动快，适合课程项目快速开发和录屏演示 |
| UI组件库 | Ant Design | 表单、表格、卡片、统计组件丰富，方便快速完成可视化页面 |
| 链上交互 | Ethers.js v6 | 支持 Provider、Signer、Contract、交易回执查询 |
| 合约语言 | Solidity 0.8.24 | 与以太坊生态兼容，适合编写 ERC20、DEX 和 MEV 模拟合约 |
| 合约框架 | Hardhat | 支持本地链、编译、测试、部署脚本和 TypeScript |
| ERC20实现 | OpenZeppelin | 安全、标准、减少重复代码 |
| 本地区块链 | Hardhat Node / Geth Dev Chain | 便于演示、部署、调试和录屏 |

### 1.5 AI生成目录结构

项目目录结构如下：

```text
AI-DeFiGuard/
├── contracts/
│   ├── MockToken.sol
│   ├── SimpleDEX.sol
│   ├── DefenseDEX.sol
│   ├── MultiCall.sol
│   └── MEVSimulator.sol
├── scripts/
│   └── deploy.ts
├── test/
│   ├── SimpleDEX.ts
│   ├── DefenseDEX.ts
│   ├── MultiCall.ts
│   └── MEVSimulator.ts
├── deployments/
│   ├── localhost.json
│   └── geth.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── config/
│   │   ├── contracts/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── Accounts/
│   │   │   ├── Dashboard/
│   │   │   ├── Defense/
│   │   │   ├── Dex/
│   │   │   ├── Explorer/
│   │   │   ├── Mev/
│   │   │   └── Transfer/
│   │   ├── router/
│   │   ├── services/
│   │   └── store/
│   ├── package.json
│   └── vite.config.ts
├── docs/
├── hardhat.config.ts
├── package.json
└── README.md
```

---

## 【2】Prompt工程能力

### 2.1 包含角色设定

项目开发中没有使用泛泛的“帮我写代码”式提问，而是根据不同阶段为 AI 指定明确角色，使 AI 输出贴合当前工程状态。

| 开发阶段 | 使用的角色设定 | 目的 |
| --- | --- | --- |
| Day4 账户管理 | `你是 AI-DeFiGuard 项目的前端工程师` | 只实现 RPC 连接与账户页面，不重新生成项目 |
| Day4.5 转账中心 | `你是 AI-DeFiGuard 项目的高级前端工程师` | 补齐 ETH 转账、交易详情和 Receipt 查询 |
| Day5 DEX / MEV | `你是 AI-DeFiGuard 项目的前端工程师` | 调用现有 SimpleDEX、DefenseDEX、MEVSimulator |
| Day6 Explorer | `你是 AI-DeFiGuard 项目的高级前端工程师` | 实现教学版区块浏览器和 ABI 解码 |
| Day7 Defense | `你是 AI-DeFiGuard 项目的高级前端工程师` | 实现 MEV 防御分析与对比展示 |
| 调试阶段 | `你是 Solidity 和 Ethers.js 调试专家` | 分析真实报错，定位文件并给出修复方案 |

代表性 Prompt：

```text
你是 AI-DeFiGuard 项目的高级前端工程师。
当前项目已经完成 Accounts、Transfer、Dex、Mev、Explorer、Defense。
请不要重新生成项目，不要修改已经完成模块。
本次任务是优化区块浏览器模块，要求：
B.1 打开后自动显示最近区块；
B.2 点击区块号后展开该区块交易哈希列表；
B.3 点击交易显示详情，合约调用类交易能 ABI 解码；
B.4 输入区块号或交易哈希可快速定位。
```

这种角色设定让 AI 明确自己是“在已有项目中增量开发”，避免破坏 Day1-Day7 已完成模块。

### 2.2 包含任务描述

Prompt 中通常包含当前问题、开发目标、文件范围、验收标准和禁止事项。例如 MEV 模块重构时，Prompt 明确要求从“一键执行”改为“Step1 到 Step5 分步实验模式”：

```text
当前 MEV 页面采用一键执行五步攻击流程，不符合课程评分要求。
请改造为分步实验模式：
Step1 初始状态；Step2 前置买入；Step3 受害者买入；Step4 后置卖出；Step5 攻击报告。
要求每一步独立执行、独立展示结果，并且必须按顺序解锁。
修改 frontend/src/pages/Mev/index.tsx；
新增 Step1InitialStateCard、Step2FrontRunCard、Step3VictimBuyCard、Step4BackRunCard、Step5AttackReportCard；
新增 mevExperimentStore，切换页面和刷新后恢复数据。
```

该 Prompt 不仅说明“要做什么”，还说明“为什么要做”和“做到什么程度算完成”，最终使 MEV 页面符合课程录屏和截图要求。

### 2.3 包含背景信息

为了让 AI 不脱离项目上下文，Prompt 中持续提供已有进度和技术约束：

```text
当前项目已经完成：
Day1 React框架、路由、Ant Design后台布局；
Day2 MockToken、SimpleDEX、测试、部署；
Day3 DefenseDEX、MultiCall、MEVSimulator；
Day4 RPC连接、账户管理；
Day4.5 Transfer转账中心；
Day5 Dex交易中心、Mev实验模块；
Day6 Explorer区块浏览器。
请不要重新生成项目，请直接基于现有工程增量开发。
```

| 背景信息 | 对 AI 输出的影响 |
| --- | --- |
| 已有 Day1-Day7 模块 | AI 不会重复创建路由、布局和基础工程 |
| 课程评分要求 | AI 优先实现可演示、可截图、可解释的功能 |
| Hardhat / Geth 双链环境 | Provider、部署脚本和地址配置考虑多网络兼容 |
| 已有合约名称和页面路径 | AI 能准确修改 `frontend/src/pages/...` 和 `contracts/...` |
| 禁止修改其他模块 | AI 采用增量开发，降低回归风险 |

### 2.4 包含输出格式

Prompt 多次要求 AI 使用固定输出格式，便于检查修改结果和整理作业材料：

```text
输出格式：
【修改文件】
* 文件路径
* 修改内容概述
* 核心修改代码片段

【新增文件】
* 文件路径
* 文件作用
* 核心代码片段

【执行命令】
* npm依赖安装
* 前端启动命令
* 测试/构建命令
```

在 Bug 记录和答辩材料中，又使用了面向证据整理的格式：

```text
问题 1：
报错信息 / 现象：________
排查思路：________
解决方法：________
修复后正常运行截图：________
```

### 2.5 多轮对话优化能力

本项目通过多轮 Prompt 持续迭代，而不是一次性生成。真实过程如下：

| 轮次 | Prompt目标 | AI输出/修改 | 人工判断与后续调整 |
| --- | --- | --- | --- |
| 第1轮 | 实现 Accounts RPC 连接 | 生成账户管理页面，读取 ChainID、区块号、账户和余额 | 后续发现 Geth CORS 问题，继续调试启动参数 |
| 第2轮 | 修复 RPC 与 Geth 8888 连接 | 解释 CORS、8545/8888 配置差异 | 修改 Geth 启动命令，启用 `personal`、CORS 和自动解锁 |
| 第3轮 | 实现 Transfer 转账中心 | 增加 ETH 转账、交易哈希、Transaction 和 Receipt 查询 | 修复 Ant Design 弃用警告 |
| 第4轮 | 实现 DEX 与 MEV 模块 | 生成 DEX 交易页面和一键 MEV 攻击页面 | 根据评分要求将 MEV 改为 Step1-Step5 |
| 第5轮 | 修复 DEX 添加流动性失败 | AI 判断合约只允许首次添加流动性 | 修改 `SimpleDEX.addLiquidity()` 为多次累加储备 |
| 第6轮 | 实现 Explorer 区块浏览器 | 加载最近区块、区块详情、交易详情 | 补充交易哈希展开和 ABI 解码 |
| 第7轮 | 实现 Defense 防御实验室 | 生成滑点保护对比页面 | 将 Mev 与 Defense 解耦，改为先攻击后分析 |
| 第8轮 | 修复合约编译 `Stack too deep` | AI 判断 MEVSimulator 结构体和局部变量过多 | 在 `hardhat.config.ts` 中启用 optimizer 和 `viaIR` |

该过程体现了“描述需求 → AI 输出 → 运行验证 → 暴露问题 → 再次 Prompt 修正”的闭环。

### 2.6 Prompt约束条件设计

为避免 AI 破坏已有模块，Prompt 中反复加入约束：

```text
请不要重新生成项目。
请不要修改其他模块逻辑。
请直接基于当前工程增量开发。
保留 Day1-Day7 已有页面结构和路由。
不要实现与当前任务无关的功能。
所有异步调用使用 async/await。
所有合约调用必须 try/catch，并给用户友好提示。
```

这些约束使 AI 修改集中在指定文件内，例如 Explorer 优化只涉及 `frontend/src/pages/Explorer/index.tsx`、`BlockDetailDrawer.tsx` 和 `TransactionDetailDrawer.tsx`。

### 2.7 Prompt可复现性

以下 Prompt 可以复现本项目核心实现路径：

```text
你是 AI-DeFiGuard 项目的区块链全栈工程师。
请基于现有 Hardhat + React + TypeScript 项目增量开发，不要重新生成项目。
项目目标是构建 DeFi 安全分析与 MEV 攻击/防御演示平台。

必须包含：
1. Accounts：输入 RPC，读取 ChainID、最新区块、账户列表和 ETH 余额；
2. Transfer：发送 ETH，展示交易哈希，查询 Transaction 和 Receipt；
3. Dex：调用 SimpleDEX/DefenseDEX 添加流动性、买入、卖出，展示储备量和价格；
4. Mev：Step1-Step5 分步执行三明治攻击，展示价格变化、利润和损失；
5. Explorer：显示最近区块、区块内交易列表、交易详情和 ABI 解码；
6. Defense：读取最近一次 AttackReport，用户主动执行 DefenseDEX 防御分析。

要求：使用 ethers.js；所有异步调用使用 async/await；所有交易和 RPC 调用使用 try/catch；页面使用 Ant Design；支持 Hardhat localhost 与 Geth Dev Chain；部署后同步 ABI 和 addresses.json。
```

### 2.8 代码适配修改

AI 输出经过了项目化适配：

| AI初始输出/建议 | 最终项目适配 |
| --- | --- |
| 简单 RPC 连接页面 | 抽象 `services/provider.ts`，支持 RPC 缓存、浏览器代理和自动恢复 |
| 只读账户列表 | 增加 `personal_newAccount` 新建账户和 coinbase 自动充值 1000 ETH |
| 普通转账表单 | 增加 pending/success/failed 状态、Transaction 与 Receipt 分区展示 |
| 一次性 MEV 攻击 | 重构为 Step1-Step5 分步实验，并用 `mevExperimentStore` 持久化 |
| Mev 页面同时生成 DefenseReport | 调整为 Mev 只保存 AttackReport，Defense 页面主动读取后再分析 |
| Explorer 只显示交易详情 | 增加区块内交易哈希展开和 ABI 解码函数名/参数 |
| DEX 只允许初始化流动性 | 修改 `addLiquidity()` 支持多次添加，满足“储备量增加”评分点 |
| 静态 Hardhat 地址 | 部署脚本支持 `localhost` 和 `geth`，同步 `addresses.json` |

---

## 【3】AI辅助前端开发能力

### 3.1 AI生成前端代码

AI 辅助完成了完整 React 前端系统。前端采用 `React + TypeScript + Vite + Ant Design + ethers.js`，页面集中在 `frontend/src/pages`，复用组件集中在 `frontend/src/components`。

| 页面/文件 | AI辅助实现内容 | 链上交互 |
| --- | --- | --- |
| `Dashboard/index.tsx` | 项目总览、模块完成状态、网络状态 | 读取当前 RPC 状态 |
| `Accounts/index.tsx` | RPC 连接、账户列表、新建账户、余额刷新 | `eth_accounts`、`eth_getBalance`、`personal_newAccount`、`eth_sendTransaction` |
| `Transfer/index.tsx` | ETH 转账、交易哈希、交易详情、Receipt 查询 | `sendTransaction()`、`getTransaction()`、`getTransactionReceipt()` |
| `Dex/index.tsx` | 添加流动性、买入、卖出、池子状态 | `addLiquidity()`、`buyToken()`、`sellToken()`、`getReserves()` |
| `Mev/index.tsx` | Step1-Step5 三明治攻击实验 | `initializeExperiment()`、`executeFrontRun()`、`executeVictimBuy()`、`executeBackRun()` |
| `Explorer/index.tsx` | 最近区块、区块详情、交易详情、搜索、ABI 解码 | `getBlockNumber()`、`getBlock()`、`getTransaction()`、`getTransactionReceipt()` |
| `Defense/index.tsx` | 防御模式、最近攻击读取、防御分析、对比面板 | `DefenseDEX.getPrice()`、`isTradeSafe()` |

### 3.2 包含输入框

前端所有核心模块均包含输入，且输入会直接影响 RPC 请求或合约调用。

| 页面 | 输入内容 | 作用 |
| --- | --- | --- |
| Accounts | RPC 地址、账户密码 | 连接 Geth/Hardhat、新建账户 |
| Transfer | RPC 地址、发送方、接收方、ETH 金额、交易哈希 | 发送 ETH、查询交易和回执 |
| Dex | RPC 地址、合约地址、账户、ETH 数量、Token 数量、minOut | 添加流动性、买入/卖出 Token |
| Mev | 攻击者、受害者、攻击者 ETH、受害者 ETH、合约地址、minTokenOut | 控制三明治攻击实验参数 |
| Explorer | 区块号或交易哈希 | 快速定位区块详情或交易详情 |
| Defense | RPC 地址、合约地址、minTokenOut、防御模式开关 | 控制 DefenseDEX 防御分析 |

### 3.3 包含按钮

项目中所有链上操作均可通过按钮触发，便于录屏演示。

| 页面 | 关键按钮 | 触发行为 |
| --- | --- | --- |
| Accounts | 连接、新建账户并充值、刷新余额、清空缓存 | 建立 Provider、读取账户、发送充值交易 |
| Transfer | 连接/刷新账户、发送交易、查询交易、清空交易记录 | 发送 ETH、查询 Transaction/Receipt |
| Dex | 连接、刷新池子、添加流动性、ETH→MTK、MTK→ETH | 调用 DEX 合约并刷新储备量 |
| Mev | 读取初始状态、执行前置买入、执行受害者买入、执行后置卖出、生成报告 | 分步执行 MEV 攻击 |
| Explorer | 连接/刷新网络、搜索、刷新、清空搜索记录 | 加载区块、定位交易、清除缓存 |
| Defense | Defense Mode、开始防御分析、刷新数据、清空防御结果 | 生成 DefenseReport 并展示对比 |

### 3.4 包含数据展示区

前端不仅能发交易，也能解释链上状态变化。

| 数据展示区 | 展示内容 |
| --- | --- |
| 网络状态卡片 | Chain ID、最新区块、RPC 地址、连接状态 |
| 账户卡片 | 地址、ETH 余额、新建账户记录 |
| Transfer 详情卡片 | Hash、From、To、Value、Nonce、Gas、Block、Data |
| Receipt 卡片 | Status、Gas Used、Effective Gas Price、Block Number、Confirmations |
| DEX 池子状态 | ETH Reserve、Token Reserve、价格、添加前/添加后储备量 |
| MEV Step 卡片 | 每一步状态、交易哈希、Token 数量、价格变化、攻击日志 |
| AttackReport | 攻击前价格、攻击后价格、价格冲击、攻击者利润、受害者损失 |
| Explorer 表格 | 最近区块、区块内交易哈希列表、交易详情、ABI 解码 |
| Defense 对比面板 | SimpleDEX 攻击结果 VS DefenseDEX 防御结果 |

### 3.5 连接钱包/链上功能

本项目主要面向本地教学链，使用 Geth/Hardhat 节点账户完成签名。链上连接能力通过 `ethers.js` 实现：

| 能力 | 实现方式 | 说明 |
| --- | --- | --- |
| 创建 Provider | `new JsonRpcProvider(rpcUrl)` | 连接 `127.0.0.1:8545` 或 `127.0.0.1:8888` |
| 读取网络 | `provider.getNetwork()` | 获取 Chain ID |
| 读取区块 | `provider.getBlockNumber()` / `provider.getBlock()` | 获取最新区块和区块详情 |
| 读取账户 | `provider.send('eth_accounts', [])` | 获取本地节点账户 |
| 获取 Signer | `provider.getSigner(address)` | 使用解锁账户发送交易 |
| 发送 ETH | `signer.sendTransaction()` | Transfer 模块发送 ETH |
| 调用合约 | `new Contract(address, abi, signer/provider)` | DEX、MEV、Defense 模块调用合约 |
| 查询交易 | `getTransaction()` / `getTransactionReceipt()` | 展示交易本体和执行结果 |

`frontend/src/services/provider.ts` 对 RPC URL 做统一管理，并通过 localStorage 保存最近一次连接地址，刷新页面后可自动恢复。

### 3.6 组件数量≥3个

项目组件数量远超评分要求，且组件有明确复用价值。

| 组件 | 作用 |
| --- | --- |
| `PageHeader` | 页面标题和说明 |
| `AccountCard` | 展示账户地址与 ETH 余额 |
| `DexCard` | 展示 DEX 操作结果 |
| `TransactionDetailCard` | 展示交易详情 |
| `TransactionReceiptCard` | 展示交易回执 |
| `BlockDetailDrawer` | 展示区块详情与区块内交易列表 |
| `TransactionDetailDrawer` | 展示交易详情与 ABI 解码 |
| `ExplorerStats` | 展示区块浏览器网络状态 |
| `Step1InitialStateCard` | MEV Step1 初始状态 |
| `Step2FrontRunCard` | MEV Step2 前置买入 |
| `Step3VictimBuyCard` | MEV Step3 受害者买入 |
| `Step4BackRunCard` | MEV Step4 后置卖出 |
| `Step5AttackReportCard` | MEV Step5 攻击报告 |
| `AttackReportCard` | 展示普通攻击结果 |
| `DefenseReportCard` | 展示防御分析结果 |
| `ComparePanel` | 左右对比攻击与防御效果 |

---

## 【4】AI辅助智能合约开发能力

### 4.1 AI生成合约代码

AI 辅助生成并持续优化了 5 个核心合约，合约位于 `contracts/`。

| 合约 | 定位 | 关键能力 |
| --- | --- | --- |
| `MockToken.sol` | ERC20 教学代币 | 提供 DEX 交易和 MEV 实验所需 MTK |
| `SimpleDEX.sol` | 普通 AMM DEX | 添加流动性、ETH 买 Token、Token 卖 ETH、查询价格和储备 |
| `DefenseDEX.sol` | 防御版 DEX | 基于 `minTokenOut` 的滑点保护和 `ProtectionTriggered` 语义化回滚 |
| `MultiCall.sol` | 原子批量调用合约 | 将多个调用打包执行，用于解释 MEV bundle 原子性 |
| `MEVSimulator.sol` | MEV 三明治攻击模拟器 | 支持一次性攻击和 Step1-Step5 分步实验 |

### 4.2 包含状态变量

合约包含明确链上状态，能够证明交易会改变合约数据。

```solidity
// SimpleDEX.sol
IERC20 public immutable token;
address public immutable owner;
uint256 public ethReserve;
uint256 public tokenReserve;

// MEVSimulator.sol
mapping(address => StepExperiment) public experiments;
```

| 状态变量 | 所在合约 | 作用 |
| --- | --- | --- |
| `token` | `SimpleDEX` | 记录交易对中的 ERC20 Token |
| `owner` | `SimpleDEX` | 限制流动性添加权限 |
| `ethReserve` | `SimpleDEX` | 记录池子 ETH 储备 |
| `tokenReserve` | `SimpleDEX` | 记录池子 Token 储备 |
| `experiments` | `MEVSimulator` | 按攻击者地址保存分步实验进度 |

### 4.3 合约函数完整性

项目包含状态变更函数、view 查询函数和 pure 计算函数。

#### 状态变更函数

| 合约 | 函数 | 状态变化 |
| --- | --- | --- |
| `MockToken` | `mint(address to, uint256 amount)` | 增加指定账户 Token 余额 |
| `SimpleDEX` | `addLiquidity(uint256 tokenAmount)` | 增加 `ethReserve` 和 `tokenReserve` |
| `SimpleDEX` | `buyToken(uint256 minTokenOut)` | ETH 储备增加，Token 储备减少 |
| `SimpleDEX` | `sellToken(uint256 tokenAmount, uint256 minEthOut)` | Token 储备增加，ETH 储备减少 |
| `DefenseDEX` | `buyTokenProtected(uint256 minTokenOut)` | 在满足最小输出时才执行买入 |
| `MultiCall` | `multiCall(Call[] calldata calls)` | 原子执行多个链上调用，任一失败则整体回滚 |
| `MEVSimulator` | `initializeExperiment(...)` | 写入 Step1 实验初始状态 |
| `MEVSimulator` | `executeFrontRun()` | 执行攻击者前置买入 |
| `MEVSimulator` | `executeVictimBuy()` | 执行受害者买入 |
| `MEVSimulator` | `executeBackRun()` | 执行攻击者后置卖出 |
| `MEVSimulator` | `generateStepReport()` | 生成并保存攻击报告指标 |

#### 查询函数

| 合约 | 函数 | 返回内容 |
| --- | --- | --- |
| `SimpleDEX` | `getPrice()` | 当前 Token 价格 |
| `SimpleDEX` | `getReserves()` | ETH 储备和 Token 储备 |
| `DefenseDEX` | `isTradeSafe(uint256 ethAmount, uint256 minTokenOut)` | 当前交易是否满足滑点保护 |
| `MEVSimulator` | `getExperiment(address attacker)` | 指定攻击者的分步实验状态 |
| `MEVSimulator` | `calculateProfit(...)` | 预测攻击者利润 |
| `MEVSimulator` | `calculateVictimLoss(...)` | 预测受害者损失 |
| `MEVSimulator` | `calculatePriceImpact(...)` | 预测价格冲击 |

### 4.4 合约逻辑与课程知识点对应

| 知识点 | 合约实现 |
| --- | --- |
| ERC20 Token | `MockToken` 作为教学代币 |
| AMM 恒定乘积 | `SimpleDEX._getAmountOut()` 使用 `amountIn * reserveOut / (reserveIn + amountIn)` |
| 添加流动性 | `addLiquidity()` 累加 ETH 和 Token 储备 |
| 滑点保护 | `minTokenOut` / `minEthOut` 与 `SlippageExceeded` |
| 三明治攻击 | `MEVSimulator` 前置买入、受害者买入、后置卖出 |
| 原子性 | `MultiCall.multiCall()` 任一子调用失败则整体回滚 |
| 防御分析 | `DefenseDEX.buyTokenProtected()` 和 `isTradeSafe()` |

### 4.5 包含事件 Event

| 合约 | 事件 | 用途 |
| --- | --- | --- |
| `MockToken` | `TokenMinted(address indexed to, uint256 amount)` | 记录代币增发 |
| `SimpleDEX` | `LiquidityAdded(address indexed provider, uint256 ethIn, uint256 tokenIn)` | 记录流动性添加 |
| `SimpleDEX` | `TokenBought(address indexed buyer, uint256 ethIn, uint256 tokenOut)` | 记录 ETH 买 Token |
| `SimpleDEX` | `TokenSold(address indexed seller, uint256 tokenIn, uint256 ethOut)` | 记录 Token 卖 ETH |
| `MultiCall` | `CallExecuted(...)`、`BatchExecuted(...)` | 记录批量调用执行过程 |
| `MEVSimulator` | `AttackSimulated(...)` | 记录一次性攻击结果 |
| `MEVSimulator` | `Step1Initialized`、`Step2FrontRun`、`Step3VictimBuy`、`Step4BackRun`、`Step5ReportGenerated` | 记录分步实验过程 |

### 4.6 合约编译通过

项目使用 Hardhat 编译 Solidity 合约：

```bash
npx.cmd hardhat compile
```

由于 `MEVSimulator.sol` 在分步实验改造后结构体字段较多，曾出现 `Stack too deep`。最终在 `hardhat.config.ts` 中启用 optimizer 和 `viaIR`：

```ts
solidity: {
  version: '0.8.24',
  settings: {
    optimizer: { enabled: true, runs: 200 },
    viaIR: true,
  },
}
```

### 4.7 合约部署成功

部署脚本位于 `scripts/deploy.ts`，支持两种本地链：

```bash
npx.cmd hardhat run scripts/deploy.ts --network localhost
npx.cmd hardhat run scripts/deploy.ts --network geth
```

部署脚本会完成：部署 `MockToken`、`SimpleDEX`、`DefenseDEX`、`MultiCall`、`MEVSimulator`，向 DEX 注入初始流动性，给演示账户发放 MTK，写入 `deployments/<network>.json`，并同步 ABI 与 `frontend/src/contracts/addresses.json`。

---

## 【5】AI辅助Bug修复能力

### 5.1 展示真实报错

项目开发中记录了多类真实 Bug，而不是虚构调试过程。

| 编号 | 报错信息/现象 | 出现位置 |
| --- | --- | --- |
| Bug-01 | `blocked by CORS policy`，前端连接 Geth RPC 失败 | Accounts 页面连接 `127.0.0.1:8545/8888` |
| Bug-02 | `ECONNREFUSED 127.0.0.1:8545` | Hardhat 使用 geth 网络部署时端口配置错误 |
| Bug-03 | `missing revert data ... CALL_EXCEPTION` | DEX 页面使用错误链上的合约地址 |
| Bug-04 | Add Liquidity 失败 | `addLiquidity()` 只允许首次初始化流动性 |
| Bug-05 | `CompilerError: Stack too deep` | `MEVSimulator.sol` 编译失败 |
| Bug-06 | Ant Design `addonBefore` / `message` / `direction` deprecated warning | 前端组件 API 与当前版本不一致 |

### 5.2 报错发给AI

真实调试 Prompt 示例：

```text
当我点击连接时，页面显示连接失败，并且控制台提示：
Access to fetch at 'http://127.0.0.1:8545/' from origin 'http://localhost:5173'
has been blocked by CORS policy.
POST http://127.0.0.1:8545/ net::ERR_FAILED。
请帮我分析原因并给出解决方案。
```

```text
当我想要编译合约 npx hardhat compile 时，终端提示：
CompilerError: Stack too deep.
Try compiling with --via-ir while enabling the optimizer.
请帮我定位原因并修改配置。
```

### 5.3 AI解释原因

| Bug | AI解释 |
| --- | --- |
| CORS blocked | 浏览器从 Vite 页面直接请求 Geth HTTP-RPC，被 CORS 策略拦截，需要 Geth 开启 `--http.corsdomain "*"` 或使用 Vite proxy |
| `ECONNREFUSED 127.0.0.1:8545` | Hardhat 的 geth 网络仍指向 8545，但实际 Geth Dev Chain 开在 8888 |
| DEX `CALL_EXCEPTION` | 前端当前 RPC 链与 `addresses.json` 中合约地址不匹配，调用地址上没有对应函数 |
| Add Liquidity 失败 | 合约原逻辑只允许首次初始化流动性，部署脚本已初始化后，用户再次添加会回滚 |
| `Stack too deep` | `MEVSimulator` 分步实验结构体和局部变量较多，Solidity 默认编译路径栈空间不足 |
| Ant Design warning | 当前 Ant Design 版本废弃了部分旧属性，需要改用新 API，如 `Space.Compact` |

### 5.4 根据建议修改

| 问题 | 修改文件/命令 | 修复方式 |
| --- | --- | --- |
| Geth CORS 失败 | Geth 启动命令 | 增加 `--http.corsdomain "*"`、`--http.vhosts "*"`、`--http.api "eth,web3,net,personal"` |
| geth 部署连错端口 | `hardhat.config.ts` | 新增 `geth` 网络，默认 RPC 改为 `http://127.0.0.1:8888` |
| 合约地址与网络不匹配 | `scripts/deploy.ts`、`frontend/src/contracts/addresses.json` | 部署后自动同步不同网络的合约地址 |
| Add Liquidity 失败 | `contracts/SimpleDEX.sol` | 改为 `ethReserve += msg.value`、`tokenReserve += tokenAmount` |
| MEV 不方便录屏 | `contracts/MEVSimulator.sol`、`frontend/src/pages/Mev/index.tsx` | 增加 Step1-Step5 分步函数和步骤卡片 |
| `Stack too deep` | `hardhat.config.ts` | 启用 optimizer 和 `viaIR: true` |
| 区块浏览器 ABI 解码不足 | `TransactionDetailDrawer.tsx` | 使用 `Interface.parseTransaction()` 解码函数名和参数 |
| 页面切换数据丢失 | `persistentState.ts`、`mevStore.ts`、`mevExperimentStore.ts` | 使用 localStorage 持久化各模块结果 |

### 5.5 修复成功

| 验证方式 | 命令/操作 | 结果 |
| --- | --- | --- |
| 前端构建 | `cd frontend && npm.cmd run build` | TypeScript 与 Vite 构建通过 |
| Geth 连接 | 打开 Accounts，输入 `http://127.0.0.1:8888` | 显示 Chain ID、最新区块、账户余额 |
| 转账验证 | Transfer 页面发送 ETH 并查询哈希 | 展示 Transaction 与 Receipt |
| DEX 验证 | Dex 页面添加流动性 | 展示 Before/After 储备量增加 |
| MEV 验证 | Mev 页面依次执行 Step1-Step5 | 每一步生成独立结果和攻击报告 |
| Explorer 验证 | 搜索区块号或交易哈希 | 展示区块交易列表、交易详情和 ABI 解码 |
| Defense 验证 | Defense 页面点击开始防御分析 | 显示滑点保护是否触发和对比结果 |

### 5.6 多次修复记录

| 编号 | 报错现象 | AI分析 | 修改文件/配置 | 修复结果 |
| --- | --- | --- | --- | --- |
| Bug-01 | Accounts 连接 Geth 报 CORS | Geth HTTP-RPC 未开放跨域 | Geth 启动命令 | 前端可连接 8888 链并读取账户 |
| Bug-02 | Hardhat 部署 geth 网络连接 8545 失败 | `hardhat.config.ts` 网络 URL 不匹配 | `hardhat.config.ts` | `--network geth` 指向 8888 |
| Bug-03 | DEX 连接后 `CALL_EXCEPTION` | 当前链与合约地址不一致 | `scripts/deploy.ts`、`addresses.json` | 重新部署并同步地址后可读取池子 |
| Bug-04 | Add Liquidity 失败 | `addLiquidity()` 只允许初始化一次 | `contracts/SimpleDEX.sol` | 后续可多次添加流动性 |
| Bug-05 | `Stack too deep` | `MEVSimulator` 编译栈过深 | `hardhat.config.ts` | 开启 `viaIR` 后解决 |
| Bug-06 | 区块浏览器不满足 ABI 解码满分点 | 交易详情只展示 input data，未解析函数 | `TransactionDetailDrawer.tsx` | 可显示合约、函数名、签名和参数 |

---

## 6. 与评分表前五项对应关系

| 评分项 | 项目证据 |
| --- | --- |
| 1.1 AI生成项目架构图 | 本文第 1.1 节 Mermaid 架构图 |
| 1.2 AI规划功能模块 | 本文第 1.2 节 6 个功能模块 |
| 1.3 AI设计数据结构 | 本文第 1.3 节合约与前端状态结构 |
| 1.4 AI分析技术选型 | 本文第 1.4 节技术选型表 |
| 1.5 AI生成目录结构 | 本文第 1.5 节项目目录树 |
| 2.1-2.4 Prompt基本要素 | 本文第 2.1-2.4 节 Prompt 示例 |
| 2.5 多轮对话优化 | 本文第 2.5 节多轮迭代表 |
| 2.7 Prompt可复现性 | 本文第 2.7 节可复现 Prompt |
| 2.8 代码适配修改 | 本文第 2.8 节适配修改表 |
| 3.1 AI生成前端代码 | `frontend/src/pages`、`frontend/src/components` |
| 3.2 输入框 | 账户、转账、DEX、MEV、防御页面 |
| 3.3 按钮 | 连接、发送、查询、执行 Step、分析等按钮 |
| 3.4 数据展示区 | 统计卡片、交易详情、区块表格、攻击报告 |
| 3.5 链上连接功能 | Ethers.js Provider、Signer、Contract 调用 |
| 3.6 组件数量≥3 | 多个 StepCard、ReportCard、DetailCard 等组件 |
| 4.1 AI生成合约代码 | `contracts/*.sol` |
| 4.2 状态变量 | `ethReserve`、`tokenReserve`、`experiments` 等 |
| 4.3 函数完整性 | 状态变更函数 + view/pure 查询函数 |
| 4.5 包含事件 | `TokenBought`、`AttackSimulated`、`BatchExecuted` 等 |
| 4.6 编译通过 | `npm run compile` |
| 4.7 部署成功 | `npm run deploy:localhost`、`deployments/*.json` |
| 5.1-5.6 Bug修复 | 本文第 5 节调试记录模板和修复说明 |

---

## 7. 录屏取证建议

为了让文档与录屏、自评分表对应，建议在录屏或截图中标注以下证据：

| 证据编号 | 建议内容 |
| --- | --- |
| 图1 | AI生成项目架构图或需求分析对话 |
| 图2 | AI规划功能模块和目录结构 |
| 图3 | AI生成 Solidity 合约代码 |
| 图4 | AI生成 React 前端页面代码 |
| 图5 | 前端页面成功启动 |
| 图6 | DEX 或 MEV 页面发送链上交易并显示交易哈希 |
| 图7 | 真实报错截图 |
| 图8 | 把报错发给 AI 并得到解释 |
| 图9 | 修改代码后重新运行成功 |
| 图10 | 区块浏览器查询到交易回执 |

---

## 8. 总结

AI-DeFiGuard 项目围绕 DeFi AMM 交易、MEV 三明治攻击和滑点保护防御展开，既包含智能合约开发，也包含前端可视化交互和链上数据展示。项目使用 AI 完成了需求分析、Prompt 设计、目录规划、合约生成、前端开发和错误修复等关键环节，符合《人工智能驱动的区块链项目实践B》期末综合大作业前五项评分要求。
