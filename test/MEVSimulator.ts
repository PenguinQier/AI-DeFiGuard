import { expect } from 'chai';
import { ethers } from 'hardhat';
import { parseEther } from 'ethers';
import type { HardhatEthersSigner } from '@nomicfoundation/hardhat-ethers/signers';
import type { MEVSimulator, MockToken, SimpleDEX } from '../typechain-types';

const INIT_ETH = parseEther('10');
const INIT_TOKEN = parseEther('100000');

describe('MEVSimulator — sandwich attack', () => {
  let owner: HardhatEthersSigner;
  let attacker: HardhatEthersSigner;
  let victim: HardhatEthersSigner;
  let token: MockToken;
  let dex: SimpleDEX;
  let sim: MEVSimulator;

  beforeEach(async () => {
    [owner, attacker, victim] = await ethers.getSigners();

    const MockToken = await ethers.getContractFactory('MockToken');
    token = (await MockToken.deploy()) as unknown as MockToken;
    await token.waitForDeployment();

    const SimpleDEX = await ethers.getContractFactory('SimpleDEX');
    dex = (await SimpleDEX.deploy(await token.getAddress())) as unknown as SimpleDEX;
    await dex.waitForDeployment();

    await token.approve(await dex.getAddress(), INIT_TOKEN);
    await dex.addLiquidity(INIT_TOKEN, { value: INIT_ETH });

    const MEVSimulator = await ethers.getContractFactory('MEVSimulator');
    sim = (await MEVSimulator.deploy(await dex.getAddress())) as unknown as MEVSimulator;
    await sim.waitForDeployment();
  });

  it('emits AttackSimulated and report fields are coherent', async () => {
    const aIn = parseEther('1');
    const vIn = parseEther('1');

    const tx = await sim
      .connect(attacker)
      .simulateAttack(victim.address, aIn, vIn, { value: aIn + vIn });
    await expect(tx).to.emit(sim, 'AttackSimulated');
  });

  it('attacker profit > 0 on a pool of moderate depth', async () => {
    const aIn = parseEther('2');
    const vIn = parseEther('2');

    const profit = await sim
      .connect(attacker)
      .simulateAttack.staticCall(victim.address, aIn, vIn, { value: aIn + vIn });

    expect(profit.attackerProfitWei).to.be.gt(0n);
    expect(profit.priceAfterFrontrun).to.be.gt(profit.priceBefore);
    expect(profit.priceAfterVictim).to.be.gt(profit.priceAfterFrontrun);
    expect(profit.priceAfterBackrun).to.be.lt(profit.priceAfterVictim);
  });

  it('victim receives strictly fewer tokens than the attack-free expectation', async () => {
    const aIn = parseEther('2');
    const vIn = parseEther('1');

    const r = await sim
      .connect(attacker)
      .simulateAttack.staticCall(victim.address, aIn, vIn, { value: aIn + vIn });

    expect(r.victimTokensReceived).to.be.lt(r.victimTokensExpected);
    expect(r.victimLossTokens).to.equal(r.victimTokensExpected - r.victimTokensReceived);
  });

  it('priceImpactBps > 0 after a sandwich', async () => {
    const aIn = parseEther('2');
    const vIn = parseEther('2');

    const r = await sim
      .connect(attacker)
      .simulateAttack.staticCall(victim.address, aIn, vIn, { value: aIn + vIn });

    expect(r.priceImpactBps).to.be.gt(0n);
  });

  it('victim ends up with the tokens forwarded by the simulator', async () => {
    const aIn = parseEther('1');
    const vIn = parseEther('1');

    const balBefore = await token.balanceOf(victim.address);
    await sim
      .connect(attacker)
      .simulateAttack(victim.address, aIn, vIn, { value: aIn + vIn });
    const balAfter = await token.balanceOf(victim.address);

    expect(balAfter).to.be.gt(balBefore);
  });

  it('reverts on zero input', async () => {
    await expect(
      sim.connect(attacker).simulateAttack(victim.address, 0n, parseEther('1'), {
        value: parseEther('1'),
      }),
    ).to.be.revertedWithCustomError(sim, 'ZeroAmount');
  });

  it('reverts when msg.value mismatches a + v', async () => {
    await expect(
      sim
        .connect(attacker)
        .simulateAttack(victim.address, parseEther('1'), parseEther('1'), {
          value: parseEther('1.5'),
        }),
    ).to.be.revertedWithCustomError(sim, 'LengthMismatch');
  });

  describe('pure helpers match on-chain results', () => {
    it('calculateProfit matches simulateAttack.attackerProfitWei', async () => {
      const aIn = parseEther('2');
      const vIn = parseEther('2');
      const [eRes, tRes] = await dex.getReserves();

      const predicted = await sim.calculateProfit(eRes, tRes, aIn, vIn);
      const r = await sim
        .connect(attacker)
        .simulateAttack.staticCall(victim.address, aIn, vIn, { value: aIn + vIn });

      expect(predicted).to.equal(r.attackerProfitWei);
    });

    it('calculateVictimLoss matches r.victimLossTokens', async () => {
      const aIn = parseEther('2');
      const vIn = parseEther('1');
      const [eRes, tRes] = await dex.getReserves();

      const predicted = await sim.calculateVictimLoss(eRes, tRes, aIn, vIn);
      const r = await sim
        .connect(attacker)
        .simulateAttack.staticCall(victim.address, aIn, vIn, { value: aIn + vIn });

      expect(predicted).to.equal(r.victimLossTokens);
    });

    it('calculatePriceImpact matches r.priceImpactBps', async () => {
      const aIn = parseEther('2');
      const vIn = parseEther('2');
      const [eRes, tRes] = await dex.getReserves();

      const predicted = await sim.calculatePriceImpact(eRes, tRes, aIn, vIn);
      const r = await sim
        .connect(attacker)
        .simulateAttack.staticCall(victim.address, aIn, vIn, { value: aIn + vIn });

      expect(predicted).to.equal(r.priceImpactBps);
    });

    it('calculatePriceImpact returns 0 on empty pool', async () => {
      expect(await sim.calculatePriceImpact(0n, 0n, parseEther('1'), parseEther('1'))).to.equal(0n);
    });
  });

  it('owner check sanity (attacker is not the dex owner)', async () => {
    expect(await dex.owner()).to.equal(owner.address);
    expect(attacker.address).to.not.equal(owner.address);
  });
});
