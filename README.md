# AI-DeFiGuard

AI-DeFiGuard 是一个面向教学和实验演示的 DeFi 安全分析平台。项目把 Solidity 智能合约、Hardhat 本地区块链、React 前端和 MEV 攻击/防御实验串在一起，用可视化方式展示“三明治攻击、抢跑交易、滑点保护、防御型 DEX”等核心概念。

这个项目的目标不是做真实攻击工具，而是在本地私链环境中复现风险、观察数据、理解防御机制。

## 功能概览

- 本地账户管理：连接 Hardhat/Geth 节点，查看账户与余额
- ETH 转账：发起转账并按交易哈希查询回执
- DEX 交易：基于恒定乘积 AMM 的 ETH/Token 兑换
- MEV 实验：模拟三明治攻击的前置买入、受害者买入、后置卖出过程
- 防御实验：使用 DefenseDEX 展示滑点保护和链上防御效果
- 区块浏览：查看区块、交易和地址信息
- 前端可视化：用步骤卡片、对比面板和报告卡展示攻击收益、受害者损失、价格影响
- 合约测试：覆盖 AMM、MultiCall、MEVSimulator、DefenseDEX 等核心行为

## 技术栈

### 智能合约

- Solidity 0.8.24
- Hardhat
- TypeScript
- Ethers.js v6
- OpenZeppelin Contracts

### 前端

- React 19
- TypeScript
- Vite
- Ant Design
- React Router
- Axios

## 项目结构

```text
.
|-- contracts/             # Solidity 合约
|-- scripts/               # 部署脚本
|-- test/                  # Hardhat 合约测试
|-- deployments/           # 本地部署结果示例
|-- ignition/              # Hardhat Ignition 模块
|-- frontend/              # React + Vite 前端
|   |-- src/components/    # 通用组件
|   |-- src/pages/         # 页面：账户、转账、DEX、MEV、防御、浏览器
|   |-- src/contracts/     # 前端使用的合约地址与 ABI
|   `-- src/services/      # 链上交互封装
|-- docs/                  # 项目说明和过程文档
|-- hardhat.config.ts
|-- package.json
`-- README.md
```

## 核心合约

| 合约 | 作用 |
| --- | --- |
| `MockToken` | 教学用 ERC20 代币，用于 DEX 兑换和实验账户初始化 |
| `SimpleDEX` | 简化版恒定乘积 AMM，保留可被 MEV 攻击的交易面 |
| `DefenseDEX` | 继承 `SimpleDEX`，增加带语义信息的滑点保护 |
| `MultiCall` | 原子批量调用执行器，用于解释 bundle/批量交易概念 |
| `MEVSimulator` | 在单笔交易中模拟三明治攻击并输出结构化报告 |

## 快速开始

### 1. 安装根目录依赖

```bash
npm install
```

### 2. 安装前端依赖

```bash
cd frontend
npm install
cd ..
```

### 3. 启动本地区块链

```bash
npm run node
```

默认监听：

```text
http://127.0.0.1:8545
chainId: 31337
```

### 4. 部署合约并同步前端 ABI/地址

另开一个终端，在项目根目录执行：

```bash
npm run deploy:localhost
```

部署脚本会完成：

- 部署 `MockToken`
- 部署 `SimpleDEX`、`DefenseDEX`、`MultiCall`、`MEVSimulator`
- 向 DEX 注入初始流动性
- 给实验账户分发测试 Token
- 写入 `deployments/localhost.json`
- 同步前端所需的 ABI 和合约地址到 `frontend/src/contracts/`

### 5. 启动前端

```bash
cd frontend
npm run dev
```

浏览器打开：

```text
http://localhost:5173
```

## 常用命令

### 根目录

```bash
npm run compile            # 编译合约
npm test                   # 运行 Hardhat 测试
npm run node               # 启动 Hardhat 本地节点
npm run deploy:localhost   # 部署到 localhost
```

### 前端目录

```bash
npm run dev       # 启动前端开发服务
npm run build     # 构建生产版本
npm run preview   # 预览构建结果
npm run lint      # 运行 ESLint
```

## 环境变量

根目录 `.env.example`：

```env
DEPLOYER_PRIVATE_KEY=0x...
GETH_RPC=http://127.0.0.1:8888
GETH_CHAIN_ID=1337
```

前端 `frontend/.env.example`：

```env
VITE_API_BASE_URL=/api
VITE_RPC_URL=http://127.0.0.1:8545
```

真实 `.env` 文件不会提交到仓库。

## 实验流程

### MEV 三明治攻击

1. 读取攻击前池子储备和价格
2. 攻击者先买入 Token，推高价格
3. 受害者在更差价格下买入，得到更少 Token
4. 攻击者卖出 Token，回收 ETH
5. 前端展示攻击者收益、受害者损失和价格冲击

### 防御对照

1. 使用同样的交易参数进入 DefenseDEX
2. 前端先调用 `isTradeSafe` 做预检查
3. 链上执行 `buyTokenProtected`
4. 当实际输出低于 `minOut` 时，合约用 `ProtectionTriggered(user, expected, actual)` 回滚
5. 前端解码错误信息并展示防御结果

## 验证状态

当前已验证：

```bash
npm test
npm run compile
cd frontend && npm run build
```

说明：`frontend` 的 `npm run lint` 当前会被若干 React/ESLint 新规则拦截，主要集中在 `react-hooks/set-state-in-effect`、`react-refresh/only-export-components` 和一个 caught error 规则。功能构建不受影响，后续可以单独做一次 lint 整理。

## 安全声明

本项目只用于本地私链、课程实践和安全教学演示。MEV 攻击相关逻辑用于解释风险与验证防御机制，不应用于公链或他人节点环境。

## 不上传的内容

以下内容属于依赖、构建产物、临时文件或课程交付材料，默认不会进入 GitHub：

- `node_modules/`
- `artifacts/`
- `cache/`
- `typechain-types/`
- `frontend/dist/`
- `tmp/`
- `docx/`
- `*.docx`
- `*.xlsx`
- `.env`
