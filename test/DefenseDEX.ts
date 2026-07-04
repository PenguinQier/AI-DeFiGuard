import { expect } from 'chai';
import { ethers } from 'hardhat';
import { parseEther } from 'ethers';
import type { HardhatEthersSigner } from '@nomicfoundation/hardhat-ethers/signers';
import type { DefenseDEX, MockToken } from '../typechain-types';

const INIT_ETH = parseEther('10');
const INIT_TOKEN = parseEther('100000');

describe('DefenseDEX', () => {
  let owner: HardhatEthersSigner;
  let alice: HardhatEthersSigner;
  let token: MockToken;
  let dex: DefenseDEX;

  beforeEach(async () => {
    [owner, alice] = await ethers.getSigners();

    const MockToken = await ethers.getContractFactory('MockToken');
    token = (await MockToken.deploy()) as unknown as MockToken;
    await token.waitForDeployment();

    const DefenseDEX = await ethers.getContractFactory('DefenseDEX');
    dex = (await DefenseDEX.deploy(await token.getAddress())) as unknown as DefenseDEX;
    await dex.waitForDeployment();

    await token.approve(await dex.getAddress(), INIT_TOKEN);
    await dex.addLiquidity(INIT_TOKEN, { value: INIT_ETH });
  });

  describe('buyTokenProtected — happy path', () => {
    it('mirrors buyToken when minOut is satisfied', async () => {
      const ethIn = parseEther('1');
      const expected = (ethIn * INIT_TOKEN) / (INIT_ETH + ethIn);

      const balBefore = await token.balanceOf(alice.address);
      await expect(dex.connect(alice).buyTokenProtected(expected, { value: ethIn }))
        .to.emit(dex, 'TokenBought')
        .withArgs(alice.address, ethIn, expected);
      expect((await token.balanceOf(alice.address)) - balBefore).to.equal(expected);
    });
  });

  describe('buyTokenProtected — defense triggers', () => {
    it('reverts with ProtectionTriggered carrying expected + actual', async () => {
      const ethIn = parseEther('1');
      const realOut = (ethIn * INIT_TOKEN) / (INIT_ETH + ethIn);
      const wantedMin = realOut + 1n;

      await expect(dex.connect(alice).buyTokenProtected(wantedMin, { value: ethIn }))
        .to.be.revertedWithCustomError(dex, 'ProtectionTriggered')
        .withArgs(alice.address, wantedMin, realOut);
    });

    it('reverts on zero ETH', async () => {
      await expect(
        dex.connect(alice).buyTokenProtected(0, { value: 0 }),
      ).to.be.revertedWithCustomError(dex, 'ZeroAmount');
    });
  });

  describe('isTradeSafe — read-only pre-check', () => {
    it('returns safe=true and the right expectedOut on a normal trade', async () => {
      const ethIn = parseEther('1');
      const expected = (ethIn * INIT_TOKEN) / (INIT_ETH + ethIn);
      const [safe, out] = await dex.isTradeSafe(ethIn, expected);
      expect(safe).to.equal(true);
      expect(out).to.equal(expected);
    });

    it('returns safe=false when minTokenOut is too high', async () => {
      const ethIn = parseEther('1');
      const expected = (ethIn * INIT_TOKEN) / (INIT_ETH + ethIn);
      const [safe] = await dex.isTradeSafe(ethIn, expected + 1n);
      expect(safe).to.equal(false);
    });

    it('returns safe=false on zero input', async () => {
      const [safe, out] = await dex.isTradeSafe(0, 0);
      expect(safe).to.equal(false);
      expect(out).to.equal(0n);
    });
  });

  describe('inherits SimpleDEX semantics', () => {
    it('still rejects plain ETH transfer', async () => {
      await expect(
        alice.sendTransaction({ to: await dex.getAddress(), value: parseEther('1') }),
      ).to.be.revertedWith('use buyToken');
    });

    it('owner field is correct after construction', async () => {
      expect(await dex.owner()).to.equal(owner.address);
    });
  });
});
