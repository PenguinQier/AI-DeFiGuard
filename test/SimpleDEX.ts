import { expect } from 'chai';
import { ethers } from 'hardhat';
import { parseEther } from 'ethers';
import type { HardhatEthersSigner } from '@nomicfoundation/hardhat-ethers/signers';
import type { MockToken, SimpleDEX } from '../typechain-types';

const INIT_ETH = parseEther('10');
const INIT_TOKEN = parseEther('100000');

describe('SimpleDEX', () => {
  let owner: HardhatEthersSigner;
  let alice: HardhatEthersSigner;
  let bob: HardhatEthersSigner;
  let token: MockToken;
  let dex: SimpleDEX;

  beforeEach(async () => {
    [owner, alice, bob] = await ethers.getSigners();

    const MockToken = await ethers.getContractFactory('MockToken');
    token = (await MockToken.deploy()) as unknown as MockToken;
    await token.waitForDeployment();

    const SimpleDEX = await ethers.getContractFactory('SimpleDEX');
    dex = (await SimpleDEX.deploy(await token.getAddress())) as unknown as SimpleDEX;
    await dex.waitForDeployment();
  });

  describe('MockToken', () => {
    it('mints initial supply to deployer', async () => {
      expect(await token.totalSupply()).to.equal(parseEther('1000000'));
      expect(await token.balanceOf(owner.address)).to.equal(parseEther('1000000'));
    });

    it('owner can mint and emits TokenMinted', async () => {
      await expect(token.mint(alice.address, parseEther('500')))
        .to.emit(token, 'TokenMinted')
        .withArgs(alice.address, parseEther('500'));
      expect(await token.balanceOf(alice.address)).to.equal(parseEther('500'));
    });

    it('non-owner cannot mint', async () => {
      await expect(
        token.connect(alice).mint(alice.address, parseEther('1')),
      ).to.be.revertedWithCustomError(token, 'OwnableUnauthorizedAccount');
    });
  });

  describe('SimpleDEX deploy', () => {
    it('rejects zero token address', async () => {
      const SimpleDEX = await ethers.getContractFactory('SimpleDEX');
      await expect(SimpleDEX.deploy(ethers.ZeroAddress)).to.be.revertedWith('token=0');
    });

    it('records owner and token', async () => {
      expect(await dex.owner()).to.equal(owner.address);
      expect(await dex.token()).to.equal(await token.getAddress());
      const [eRes, tRes] = await dex.getReserves();
      expect(eRes).to.equal(0n);
      expect(tRes).to.equal(0n);
    });
  });

  describe('addLiquidity', () => {
    it('seeds the pool and emits event', async () => {
      await token.approve(await dex.getAddress(), INIT_TOKEN);
      await expect(dex.addLiquidity(INIT_TOKEN, { value: INIT_ETH }))
        .to.emit(dex, 'LiquidityAdded')
        .withArgs(owner.address, INIT_ETH, INIT_TOKEN);

      const [eRes, tRes] = await dex.getReserves();
      expect(eRes).to.equal(INIT_ETH);
      expect(tRes).to.equal(INIT_TOKEN);
    });

    it('reverts if non-owner', async () => {
      await token.transfer(alice.address, INIT_TOKEN);
      await token.connect(alice).approve(await dex.getAddress(), INIT_TOKEN);
      await expect(
        dex.connect(alice).addLiquidity(INIT_TOKEN, { value: INIT_ETH }),
      ).to.be.revertedWithCustomError(dex, 'NotOwner');
    });

    it('allows additional liquidity and increases reserves', async () => {
      await token.approve(await dex.getAddress(), INIT_TOKEN * 2n);
      await dex.addLiquidity(INIT_TOKEN, { value: INIT_ETH });
      await expect(dex.addLiquidity(INIT_TOKEN, { value: INIT_ETH }))
        .to.emit(dex, 'LiquidityAdded')
        .withArgs(owner.address, INIT_ETH, INIT_TOKEN);

      const [eRes, tRes] = await dex.getReserves();
      expect(eRes).to.equal(INIT_ETH * 2n);
      expect(tRes).to.equal(INIT_TOKEN * 2n);
    });

    it('reverts on zero amounts', async () => {
      await token.approve(await dex.getAddress(), INIT_TOKEN);
      await expect(dex.addLiquidity(0n, { value: INIT_ETH })).to.be.revertedWithCustomError(
        dex,
        'ZeroAmount',
      );
      await expect(dex.addLiquidity(INIT_TOKEN, { value: 0n })).to.be.revertedWithCustomError(
        dex,
        'ZeroAmount',
      );
    });
  });

  describe('swaps & pricing', () => {
    beforeEach(async () => {
      await token.approve(await dex.getAddress(), INIT_TOKEN);
      await dex.addLiquidity(INIT_TOKEN, { value: INIT_ETH });
    });

    it('initial price is 1e14 wei per MTK (10 ETH / 100k MTK)', async () => {
      // 10e18 * 1e18 / 100000e18 = 1e14
      expect(await dex.getPrice()).to.equal(10n ** 14n);
    });

    it('buyToken increases token reserve drain and price rises afterwards', async () => {
      const priceBefore = await dex.getPrice();
      const ethIn = parseEther('1');
      const expectedOut = (ethIn * INIT_TOKEN) / (INIT_ETH + ethIn);

      const balBefore = await token.balanceOf(alice.address);
      await expect(dex.connect(alice).buyToken(0n, { value: ethIn }))
        .to.emit(dex, 'TokenBought')
        .withArgs(alice.address, ethIn, expectedOut);
      const balAfter = await token.balanceOf(alice.address);
      expect(balAfter - balBefore).to.equal(expectedOut);

      const [eRes, tRes] = await dex.getReserves();
      expect(eRes).to.equal(INIT_ETH + ethIn);
      expect(tRes).to.equal(INIT_TOKEN - expectedOut);

      expect(await dex.getPrice()).to.be.gt(priceBefore);
    });

    it('sellToken transfers ETH out and price drops', async () => {
      await token.transfer(bob.address, parseEther('1000'));
      await token.connect(bob).approve(await dex.getAddress(), parseEther('1000'));

      const priceBefore = await dex.getPrice();
      const tokenIn = parseEther('1000');
      const expectedEthOut = (tokenIn * INIT_ETH) / (INIT_TOKEN + tokenIn);

      const ethBefore = await ethers.provider.getBalance(bob.address);
      const tx = await dex.connect(bob).sellToken(tokenIn, 0n);
      const receipt = await tx.wait();
      const gasCost = receipt!.gasUsed * receipt!.gasPrice;
      const ethAfter = await ethers.provider.getBalance(bob.address);

      expect(ethAfter - ethBefore + gasCost).to.equal(expectedEthOut);
      expect(await dex.getPrice()).to.be.lt(priceBefore);
    });

    it('buy reverts when output below minTokenOut (slippage)', async () => {
      const ethIn = parseEther('1');
      const expectedOut = (ethIn * INIT_TOKEN) / (INIT_ETH + ethIn);
      await expect(
        dex.connect(alice).buyToken(expectedOut + 1n, { value: ethIn }),
      ).to.be.revertedWithCustomError(dex, 'SlippageExceeded');
    });

    it('sell reverts when output below minEthOut (slippage)', async () => {
      await token.transfer(bob.address, parseEther('1000'));
      await token.connect(bob).approve(await dex.getAddress(), parseEther('1000'));
      const tokenIn = parseEther('1000');
      const expectedEthOut = (tokenIn * INIT_ETH) / (INIT_TOKEN + tokenIn);
      await expect(
        dex.connect(bob).sellToken(tokenIn, expectedEthOut + 1n),
      ).to.be.revertedWithCustomError(dex, 'SlippageExceeded');
    });

    it('reverts on zero-amount swap', async () => {
      await expect(dex.connect(alice).buyToken(0n, { value: 0n })).to.be.revertedWithCustomError(
        dex,
        'ZeroAmount',
      );
      await expect(dex.connect(alice).sellToken(0n, 0n)).to.be.revertedWithCustomError(
        dex,
        'ZeroAmount',
      );
    });

    it('plain ETH transfer is rejected', async () => {
      await expect(
        alice.sendTransaction({ to: await dex.getAddress(), value: parseEther('1') }),
      ).to.be.revertedWith('use buyToken');
    });
  });

  describe('pre-liquidity guards', () => {
    it('buy reverts before liquidity is seeded', async () => {
      await expect(
        dex.connect(alice).buyToken(0n, { value: parseEther('1') }),
      ).to.be.revertedWithCustomError(dex, 'InsufficientLiquidity');
    });

    it('sell reverts before liquidity is seeded', async () => {
      await expect(dex.connect(alice).sellToken(1n, 0n)).to.be.revertedWithCustomError(
        dex,
        'InsufficientLiquidity',
      );
    });

    it('getPrice reverts before liquidity is seeded', async () => {
      await expect(dex.getPrice()).to.be.revertedWithCustomError(dex, 'InsufficientLiquidity');
    });
  });
});
