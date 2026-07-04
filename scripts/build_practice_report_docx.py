import shutil
import sys
from pathlib import Path

from docx import Document
from docx.enum.table import WD_CELL_VERTICAL_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Pt


def set_east_asia_font(run, font_name="宋体", size=10.5, bold=False):
    run.font.name = font_name
    run._element.rPr.rFonts.set(qn("w:eastAsia"), font_name)
    run.font.size = Pt(size)
    run.bold = bold


def clear_cell(cell):
    for paragraph in list(cell.paragraphs):
        paragraph._element.getparent().remove(paragraph._element)


def set_cell_margins(cell, top=100, start=120, bottom=100, end=120):
    tc_pr = cell._tc.get_or_add_tcPr()
    tc_mar = tc_pr.first_child_found_in("w:tcMar")
    if tc_mar is None:
        tc_mar = OxmlElement("w:tcMar")
        tc_pr.append(tc_mar)
    for name, value in [("top", top), ("start", start), ("bottom", bottom), ("end", end)]:
        node = tc_mar.find(qn(f"w:{name}"))
        if node is None:
            node = OxmlElement(f"w:{name}")
            tc_mar.append(node)
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")


def add_para(cell, text="", bold=False, size=10.5, first_line=False, font_name=None):
    paragraph = cell.add_paragraph()
    run = paragraph.add_run(text)
    set_east_asia_font(run, font_name=font_name or ("黑体" if bold else "宋体"), size=size, bold=bold)
    paragraph.paragraph_format.line_spacing = 1.2
    paragraph.paragraph_format.space_after = Pt(3)
    paragraph.paragraph_format.space_before = Pt(0)
    if first_line:
        paragraph.paragraph_format.first_line_indent = Pt(21)
    return paragraph


def add_heading(cell, text):
    paragraph = cell.add_paragraph()
    run = paragraph.add_run(text)
    set_east_asia_font(run, font_name="黑体", size=11, bold=True)
    paragraph.paragraph_format.line_spacing = 1.2
    paragraph.paragraph_format.space_before = Pt(6)
    paragraph.paragraph_format.space_after = Pt(4)


def set_plain_cell(cell, text):
    clear_cell(cell)
    paragraph = cell.add_paragraph()
    run = paragraph.add_run(text)
    set_east_asia_font(run)
    paragraph.paragraph_format.line_spacing = 1.2
    paragraph.paragraph_format.space_after = Pt(0)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER


def normalize_table(table):
    seen = set()
    for row in table.rows:
        for cell in row.cells:
            if id(cell._tc) in seen:
                continue
            seen.add(id(cell._tc))
            set_cell_margins(cell)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
            for paragraph in cell.paragraphs:
                paragraph.paragraph_format.line_spacing = 1.2
                paragraph.paragraph_format.space_after = Pt(3)
                for run in paragraph.runs:
                    set_east_asia_font(
                        run,
                        font_name="黑体" if run.bold else "宋体",
                        size=run.font.size.pt if run.font.size else 10.5,
                        bold=bool(run.bold),
                    )


def build_report(template_path: Path, output_path: Path):
    shutil.copyfile(template_path, output_path)
    doc = Document(str(output_path))

    if doc.paragraphs:
        title = doc.paragraphs[0]
        title.clear()
        run = title.add_run("实验（训）报告")
        set_east_asia_font(run, font_name="宋体", size=18, bold=True)
        title.alignment = WD_ALIGN_PARAGRAPH.CENTER
        title.paragraph_format.space_after = Pt(10)

    table = doc.tables[0]
    normalize_table(table)

    set_plain_cell(table.cell(1, 3), "班级：B230603")
    set_plain_cell(
        table.cell(5, 0),
        "主要材料与仪器设备：\n"
        "笔记本型号：13th Gen Intel(R) Core(TM) i5-13500H (2.60 GHz)\n"
        "电脑操作系统：Windows 11 版本：24H2\n"
        "开发工具：VS Code / Cursor、Node.js、npm、Hardhat、Vite、React、TypeScript、Solidity、Ethers.js、Ant Design。\n"
        "区块链环境：Hardhat Localhost / Geth Dev Chain。\n"
        "AI工具：ChatGPT、DeepSeek等，用于需求分析、Prompt迭代、代码生成、调试修复和文档整理。",
    )

    clear_cell(table.cell(4, 0))
    cell = table.cell(4, 0)
    add_para(cell, "实验（训）目的与要求：", bold=True)
    for text in [
        "掌握融合 AI 技术与区块链项目开发的方法，能够借助 AI 完成需求分析、架构设计、智能合约开发、前端页面开发、调试修复和文档整理。",
        "围绕 DeFi 安全分析场景，设计并实现一个可运行的 AI-DeFiGuard 综合应用系统，完成链上数据读取、交易发送、DEX 兑换、MEV 三明治攻击模拟、防御分析和可视化展示。",
        "提升跨领域综合实操能力，将 Solidity 智能合约、Hardhat 本地链、React 前端、Ethers.js 链上交互和 AI 辅助开发流程结合起来，形成完整的项目实践成果。",
    ]:
        add_para(cell, text, first_line=True)

    clear_cell(table.cell(6, 0))
    cell = table.cell(6, 0)
    add_para(cell, "实验（训）内容、方法与步骤：", bold=True)
    add_heading(cell, "一、实训内容")
    for text in [
        "本次实训围绕“AI 驱动的区块链综合应用”展开，结合区块链基础交互、DeFi 自动做市商、MEV 安全分析、滑点保护防御和 AI 辅助开发，完成了 AI-DeFiGuard 项目。系统以本地 Hardhat/Geth 私链作为运行环境，以 Solidity 智能合约作为链上业务核心，以 React + TypeScript + Vite 作为前端可视化界面，并通过 Ethers.js 完成前端与区块链节点、智能合约之间的交互。",
        "项目主要包含账户管理、转账中心、DEX 交易、MEV 实验室、区块浏览器和防御实验室六个模块。其中账户管理模块用于连接 RPC、读取 Chain ID、最新区块、账户地址和余额；转账中心用于发送 ETH 交易、记录交易哈希并查询 Transaction 与 Receipt；DEX 交易模块基于恒定乘积公式 x*y=k 实现 ETH 与 MTK 的兑换；MEV 实验室按照 Step1 到 Step5 分步模拟三明治攻击；区块浏览器用于读取最近区块、区块详情和交易回执；防御实验室用于读取最近一次 MEV 攻击结果，并通过 DefenseDEX 的滑点保护分析防御效果。",
        "在 AI 协作方面，本项目使用 AI 完成项目主题确定、功能模块规划、目录结构设计、智能合约草稿生成、React 页面结构生成、TypeScript 类型问题分析、RPC 与合约地址问题排查、BigInt 状态持久化问题修复和项目文档整理。整个过程体现了“AI 辅助开发”而不是单纯提交成品代码。",
    ]:
        add_para(cell, text, first_line=True)

    add_heading(cell, "二、实训方法")
    for text in [
        "本次实训采用“需求分析—架构设计—合约开发—前端开发—链上交互—攻击与防御实验—AI 调试优化—测试验证—文档归档”的综合实践方法。首先根据课程要求和评分表，确定项目必须包含前端可视化页面、至少一个链上交互功能、可运行智能合约、AI 开发过程证据和项目运行结果。随后借助 AI 对 DeFi 安全分析主题进行拆解，确定以“AMM 交易、MEV 三明治攻击、滑点保护防御”为项目主线。",
        "在合约开发阶段，先编写 MockToken 作为教学代币，再编写 SimpleDEX 实现 ETH 与 MTK 的恒定乘积兑换，并增加 addLiquidity、buyToken、sellToken、getPrice 和 getReserves 等函数。之后基于 SimpleDEX 扩展 DefenseDEX，引入 buyTokenProtected 和 isTradeSafe，用于展示 minTokenOut 滑点保护。为了展示 MEV 攻击流程，又编写 MEVSimulator，将前置买入、受害者买入、后置卖出和攻击报告生成拆分为可观测步骤。同时编写 MultiCall 合约，用于说明多笔链上调用原子执行的思想。",
        "在前端开发阶段，使用 React Router 设计多页面结构，使用 Ant Design 构建表单、按钮、卡片、表格、统计数字和步骤面板，使用 Ethers.js 创建 JsonRpcProvider、Signer 和 Contract 对象。前端页面不仅展示静态信息，还能够真实连接本地链、发送交易、调用合约、刷新池子储备、查询交易回执和展示攻击/防御结果。",
        "在调试验证阶段，使用 Hardhat 编译、测试和部署合约，通过 scripts/deploy.ts 自动部署 MockToken、SimpleDEX、DefenseDEX、MultiCall 和 MEVSimulator，并向 DEX 注入初始流动性。部署完成后，脚本会同步前端 ABI 和合约地址，保证前端调用的地址与当前链一致。最后通过前端页面依次验证账户读取、ETH 转账、DEX 兑换、MEV 分步实验、防御分析和区块浏览器查询。",
    ]:
        add_para(cell, text, first_line=True)

    add_heading(cell, "三、实训步骤")
    steps = [
        ("1. 项目需求分析与 AI Prompt 设计", "根据课程要求，使用 AI 分析项目方向，确定 AI-DeFiGuard 的主题为 DeFi 安全分析与 MEV 攻击防御演示平台。Prompt 中包含角色设定、任务描述、背景约束和输出格式，要求 AI 输出功能模块、合约设计、前端页面和目录结构。"),
        ("2. 项目环境搭建", "在项目根目录搭建 Hardhat 工程，配置 Solidity 0.8.24、TypeScript、Ethers.js 和 Hardhat Toolbox；在 frontend 目录搭建 React + Vite + TypeScript 前端工程，并引入 Ant Design、React Router 和 Ethers.js。"),
        ("3. 智能合约开发", "编写 MockToken、SimpleDEX、DefenseDEX、MultiCall 和 MEVSimulator 五个合约。SimpleDEX 记录 ethReserve 和 tokenReserve，通过恒定乘积公式计算兑换数量；DefenseDEX 增加滑点保护；MEVSimulator 记录攻击过程并生成 AttackReport。"),
        ("4. 合约测试与部署", "编写 SimpleDEX、DefenseDEX、MultiCall 和 MEVSimulator 的 Hardhat 测试，验证初始供应、添加流动性、买入卖出、滑点回滚、攻击收益、受害者损失和原子批量调用等逻辑。随后通过 npm run deploy:localhost 将合约部署到本地链，并生成 deployments/localhost.json 与前端 addresses.json。"),
        ("5. 前端页面开发", "实现 Dashboard、Accounts、Transfer、Dex、Mev、Explorer、Defense 七个页面。页面包含输入框、按钮、数据展示区、交易哈希展示、步骤卡片和攻击/防御报告，满足课程对前端可视化和链上交互功能的要求。"),
        ("6. 链上交互验证", "启动本地链和前端服务后，在页面中连接 RPC，读取账户和区块信息；在转账中心发送 ETH；在 DEX 页面执行 ETH 转 MTK 和 MTK 转 ETH；在 MEV 页面依次执行 Step1 到 Step5；在 Defense 页面分析滑点保护效果；在 Explorer 页面查询区块和交易回执。"),
        ("7. AI 辅助 Bug 修复", "将合约编译错误、前端类型错误、RPC 连接错误、合约地址不匹配、BigInt 序列化失败和滑点保护回滚等问题提交给 AI 分析，根据 AI 建议修改对应文件，并重新运行项目验证修复结果。"),
        ("8. 文档与证据整理", "整理 AI 对话记录、项目设计说明、评分表导向录屏脚本和实训报告，保留项目源代码、运行截图、Prompt 记录、报错修复记录和最终运行视频材料。"),
    ]
    for title, desc in steps:
        add_para(cell, title, bold=True)
        add_para(cell, desc, first_line=True)

    clear_cell(table.cell(7, 0))
    cell = table.cell(7, 0)
    add_para(cell, "实验（训）结果与问题讨论：", bold=True)
    add_heading(cell, "一、实训结果")
    for text in [
        "通过本次实训，最终完成了一个可运行的 AI-DeFiGuard 区块链综合项目。项目能够在本地 Hardhat/Geth 链上完成合约部署、账户读取、链上交易、DEX 兑换、MEV 攻击模拟、防御对比和区块浏览器查询。系统不是只展示静态页面，而是能够通过 Ethers.js 与真实本地链交互，调用部署后的 Solidity 合约并展示交易执行结果。",
        "账户管理模块可以连接本地 RPC，展示 Chain ID、最新区块号、账户地址和 ETH 余额。转账中心能够选择发送方和接收方，提交 ETH 转账交易，并展示交易哈希、Transaction、Receipt、status、blockNumber 和 confirmations 等信息。DEX 模块能够读取 SimpleDEX 或 DefenseDEX 的 ETH 储备、MTK 储备和当前价格，并执行添加流动性、买入 Token、卖出 Token 等交易。",
        "MEV 实验室是本项目的核心模块。该模块将三明治攻击拆分为 Step1 初始状态、Step2 攻击者前置买入、Step3 受害者高价买入、Step4 攻击者后置卖出、Step5 生成攻击报告五个步骤。每一步都会调用链上合约，并展示交易哈希、价格变化、攻击者获得的 Token、受害者获得的 Token、攻击者利润和受害者损失。Defense 实验室读取最近一次 MEV 攻击结果，通过 DefenseDEX 的 minTokenOut 滑点保护分析受害者交易是否会被阻断，并对比无防御和有防御情况下的结果。",
        "区块浏览器模块可以读取最近区块，展示区块号、区块哈希、时间戳、交易数量、矿工和 Gas Used，也可以根据区块号或交易哈希查询详情。这样，项目从“发送交易”到“链上查询”形成闭环，能够解释交易从提交、打包到回执生成的完整过程。",
        "从 AI 辅助开发成果看，项目保留了需求分析、Prompt 设计、合约生成、前端生成、Bug 修复和文档整理等过程证据，符合本课程强调的 AI 协同开发能力要求。",
    ]:
        add_para(cell, text, first_line=True)

    add_heading(cell, "二、遇到的问题与解决方法")
    issues = [
        ("1. 合约地址与当前链不一致的问题", "前端读取 DEX 池子状态时，可能出现“当前 RPC 链上没有合约代码”的提示。经过 AI 分析，原因是前端 addresses.json 中的地址与当前启动的本地链部署地址不一致。解决方法是在 deploy.ts 中部署完成后自动写入 deployments/<network>.json，并同步 frontend/src/contracts/addresses.json 和 ABI 文件，保证前端调用的是最新部署结果。"),
        ("2. 本地 RPC 跨域和连接问题", "浏览器直接请求 http://127.0.0.1:8545 时可能遇到 CORS 或连接失败。根据 AI 建议，在 Vite 配置中增加 /rpc 代理，将前端请求转发到本地 Hardhat 节点，从而避免浏览器跨域限制。"),
        ("3. BigInt 状态持久化问题", "MEV 攻击实验中会产生大量 bigint 类型数据，例如价格、储备、利润和损失。直接使用 JSON.stringify 保存到 localStorage 会报错。解决方法是在 persistentState.ts 中编写自定义 replacer 和 reviver，将 bigint 转换为带 __type 标记的字符串对象，读取时再恢复为 BigInt。"),
        ("4. 滑点保护导致交易回滚的问题", "在 DEX 或 DefenseDEX 页面中，如果 minTokenOut 设置过高，交易会触发 SlippageExceeded 或 ProtectionTriggered。AI 分析后确认这不是程序错误，而是滑点保护机制正常生效。项目将该回滚结果作为防御实验的一部分，在页面中展示“实际可得数量小于最小可接受数量”这一原因。"),
        ("5. MEV 攻击一次性执行不利于展示的问题", "最初的 simulateAttack 可以一笔交易完成攻击，但不便于录屏展示每一步的状态变化。根据 AI 建议，项目将攻击拆解为 initializeExperiment、executeFrontRun、executeVictimBuy、executeBackRun、generateStepReport 五个函数，前端对应 Step1 到 Step5 卡片，使实验过程更清晰。"),
    ]
    for title, desc in issues:
        add_para(cell, title, bold=True)
        add_para(cell, desc, first_line=True)

    add_heading(cell, "三、实训收获与体会")
    for text in [
        "通过本次实训，我对区块链应用的完整开发流程有了更系统的理解。DApp 并不是单独的网页或单独的智能合约，而是前端页面、链上合约、RPC 节点、部署脚本、ABI 文件和用户交互共同组成的系统。只有合约部署、地址同步、前端调用和交易查询全部打通，项目才算真正运行起来。",
        "通过 SimpleDEX 的实现，我加深了对 AMM 自动做市商的理解。DEX 价格并不是由订单簿决定，而是由池子中 ETH 和 Token 的储备比例决定。买入会增加 ETH 储备、减少 Token 储备，从而推高价格；卖出则会产生相反影响。MEV 三明治攻击正是利用这种价格变化，在受害者交易前后插入操作获得利润。",
        "通过 DefenseDEX 的实现，我认识到安全机制不仅需要写在前端提示中，更需要在链上通过 minOut、custom error 和 view 预检查形成约束。滑点保护能够让用户在价格被恶意抬高时拒绝成交，从而避免被动接受不利价格。",
        "通过 AI 辅助开发，我体会到 AI 可以显著提升项目设计、代码生成和调试效率，但 AI 生成的代码仍需要人工理解、验证和适配。例如合约函数需要结合测试验证，前端调用需要匹配 ABI 和地址，错误信息也需要结合运行环境判断。AI 更像是一个协作开发助手，能够帮助定位方向和提供方案，但最终项目是否可靠仍取决于开发者的验证和整合能力。",
    ]:
        add_para(cell, text, first_line=True)

    normalize_table(table)
    for row_index in range(4):
        for info_cell in table.rows[row_index].cells:
            info_cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER

    doc.save(str(output_path))


if __name__ == "__main__":
    build_report(Path(sys.argv[1]), Path(sys.argv[2]))
