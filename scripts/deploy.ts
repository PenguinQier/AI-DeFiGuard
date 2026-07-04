import { ethers, network } from 'hardhat';
import { formatEther, parseEther } from 'ethers';
import * as fs from 'node:fs';
import * as path from 'node:path';

const INITIAL_ETH_LIQUIDITY = parseEther('10');
const INITIAL_TOKEN_LIQUIDITY = parseEther('100000');
const ATTACKER_SEED_TOKENS = parseEther('1000');
const VICTIM_SEED_TOKENS = parseEther('1000');
const CONTRACT_NAMES = ['MockToken', 'SimpleDEX', 'DefenseDEX', 'MultiCall', 'MEVSimulator'] as const;

type ContractName = (typeof CONTRACT_NAMES)[number];
type ContractAddressMap = Record<ContractName, string>;

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function syncFrontendContracts(
  networkName: string,
  chainId: number,
  rpcUrl: string,
  contracts: ContractAddressMap,
) {
  const frontendContractsDir = path.join(__dirname, '..', 'frontend', 'src', 'contracts');
  const abiDir = path.join(frontendContractsDir, 'abi');
  ensureDir(abiDir);

  for (const contractName of CONTRACT_NAMES) {
    const artifactPath = path.join(
      __dirname,
      '..',
      'artifacts',
      'contracts',
      `${contractName}.sol`,
      `${contractName}.json`,
    );
    const artifact = readJsonFile<{ abi: unknown[] }>(artifactPath, { abi: [] });
    fs.writeFileSync(
      path.join(abiDir, `${contractName}.json`),
      JSON.stringify(artifact.abi, null, 2),
    );
  }

  const addressesFile = path.join(frontendContractsDir, 'addresses.json');
  const addressBook = readJsonFile<Record<string, unknown>>(addressesFile, {});
  addressBook[networkName] = {
    network: networkName,
    chainId,
    rpcUrl,
    contracts,
    deployedAt: new Date().toISOString(),
  };
  fs.writeFileSync(addressesFile, JSON.stringify(addressBook, null, 2));
  console.log(`[sync] frontend addresses written to ${path.relative(process.cwd(), addressesFile)}`);
  console.log(`[sync] frontend ABI files written to ${path.relative(process.cwd(), abiDir)}`);
}

async function main() {
  const signers = await ethers.getSigners();
  const [deployer, attacker, victim] = signers;
  if (!deployer) {
    throw new Error(
      'No deployer signer available. For geth, set DEPLOYER_PRIVATE_KEY or unlock an account on the node.',
    );
  }

  const chainId = Number((await ethers.provider.getNetwork()).chainId);
  const rpcUrl =
    network.name === 'geth'
      ? process.env.GETH_RPC ?? process.env.GETH_RPC_URL ?? 'http://127.0.0.1:8888'
      : 'http://127.0.0.1:8545';

  console.log(`\nDeploying to network: ${network.name}`);
  console.log(`[deploy] chainId=${chainId}  rpc=${rpcUrl}`);
  console.log(`[deploy] deployer=${deployer.address}`);
  console.log(
    `[deploy] balance=${formatEther(await ethers.provider.getBalance(deployer.address))} ETH\n`,
  );

  console.log('[1/5] Deploying MockToken...');
  const MockToken = await ethers.getContractFactory('MockToken');
  const token = await MockToken.deploy();
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log(`        MockToken    @ ${tokenAddress}`);

  console.log('[2/5] Deploying SimpleDEX...');
  const SimpleDEX = await ethers.getContractFactory('SimpleDEX');
  const simpleDex = await SimpleDEX.deploy(tokenAddress);
  await simpleDex.waitForDeployment();
  const simpleDexAddress = await simpleDex.getAddress();
  console.log(`        SimpleDEX    @ ${simpleDexAddress}`);

  console.log('[3/5] Deploying DefenseDEX...');
  const DefenseDEX = await ethers.getContractFactory('DefenseDEX');
  const defenseDex = await DefenseDEX.deploy(tokenAddress);
  await defenseDex.waitForDeployment();
  const defenseDexAddress = await defenseDex.getAddress();
  console.log(`        DefenseDEX   @ ${defenseDexAddress}`);

  console.log('[4/5] Deploying MultiCall...');
  const MultiCall = await ethers.getContractFactory('MultiCall');
  const multicall = await MultiCall.deploy();
  await multicall.waitForDeployment();
  const multicallAddress = await multicall.getAddress();
  console.log(`        MultiCall    @ ${multicallAddress}`);

  console.log('[5/5] Deploying MEVSimulator (attached to SimpleDEX)...');
  const MEVSimulator = await ethers.getContractFactory('MEVSimulator');
  const simulator = await MEVSimulator.deploy(simpleDexAddress);
  await simulator.waitForDeployment();
  const simulatorAddress = await simulator.getAddress();
  console.log(`        MEVSimulator @ ${simulatorAddress}`);

  console.log('\n[liq] Seeding SimpleDEX liquidity...');
  let approveTx = await token.approve(simpleDexAddress, INITIAL_TOKEN_LIQUIDITY);
  await approveTx.wait();
  let liqTx = await simpleDex.addLiquidity(INITIAL_TOKEN_LIQUIDITY, {
    value: INITIAL_ETH_LIQUIDITY,
  });
  await liqTx.wait();
  console.log(
    `        SimpleDEX  : ${formatEther(INITIAL_ETH_LIQUIDITY)} ETH + ${formatEther(
      INITIAL_TOKEN_LIQUIDITY,
    )} MTK`,
  );

  console.log('[liq] Seeding DefenseDEX liquidity...');
  approveTx = await token.approve(defenseDexAddress, INITIAL_TOKEN_LIQUIDITY);
  await approveTx.wait();
  // DefenseDEX inherits SimpleDEX; reuse the SimpleDEX abi for typed access
  // because typechain types for DefenseDEX won't exist until the next compile.
  const defenseDexAsSimple = await ethers.getContractAt('SimpleDEX', defenseDexAddress);
  liqTx = await defenseDexAsSimple.addLiquidity(INITIAL_TOKEN_LIQUIDITY, {
    value: INITIAL_ETH_LIQUIDITY,
  });
  await liqTx.wait();
  console.log(
    `        DefenseDEX : ${formatEther(INITIAL_ETH_LIQUIDITY)} ETH + ${formatEther(
      INITIAL_TOKEN_LIQUIDITY,
    )} MTK`,
  );

  if (attacker && victim) {
    console.log('\n[seed] Funding experiment accounts with MTK...');
    const tx1 = await token.mint(attacker.address, ATTACKER_SEED_TOKENS);
    await tx1.wait();
    const tx2 = await token.mint(victim.address, VICTIM_SEED_TOKENS);
    await tx2.wait();
    console.log(`        attacker[${attacker.address}] += ${formatEther(ATTACKER_SEED_TOKENS)} MTK`);
    console.log(`        victim  [${victim.address}] += ${formatEther(VICTIM_SEED_TOKENS)} MTK`);
  } else {
    console.log('\n[seed] (skip) fewer than 3 signers on this network.');
  }

  const [eRes, tRes] = await simpleDex.getReserves();
  const price = await simpleDex.getPrice();
  const deployedContracts: ContractAddressMap = {
    MockToken: tokenAddress,
    SimpleDEX: simpleDexAddress,
    DefenseDEX: defenseDexAddress,
    MultiCall: multicallAddress,
    MEVSimulator: simulatorAddress,
  };

  console.log('\n=== Deployment Summary ===');
  console.log(`  Network         : ${network.name}`);
  console.log(`  Chain ID        : ${chainId}`);
  console.log(`  Deployer        : ${deployer.address}`);
  console.log(`  MockToken       : ${tokenAddress}`);
  console.log(`  SimpleDEX       : ${simpleDexAddress}`);
  console.log(`  DefenseDEX      : ${defenseDexAddress}`);
  console.log(`  MultiCall       : ${multicallAddress}`);
  console.log(`  MEVSimulator    : ${simulatorAddress}`);
  console.log(`  Reserves(simple): ${formatEther(eRes)} ETH / ${formatEther(tRes)} MTK`);
  console.log(`  Spot price      : ${formatEther(price)} ETH per MTK`);
  console.log('==========================\n');

  const outDir = path.join(__dirname, '..', 'deployments');
  ensureDir(outDir);
  const outFile = path.join(outDir, `${network.name}.json`);
  fs.writeFileSync(
    outFile,
    JSON.stringify(
      {
        network: network.name,
        chainId,
        rpcUrl,
        deployer: deployer.address,
        attacker: attacker?.address ?? null,
        victim: victim?.address ?? null,
        contracts: deployedContracts,
        liquidity: {
          ethWei: INITIAL_ETH_LIQUIDITY.toString(),
          tokenWei: INITIAL_TOKEN_LIQUIDITY.toString(),
        },
        deployedAt: new Date().toISOString(),
      },
      null,
      2,
    ),
  );
  console.log(`[deploy] addresses written to ${path.relative(process.cwd(), outFile)}\n`);
  syncFrontendContracts(network.name, chainId, rpcUrl, deployedContracts);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
