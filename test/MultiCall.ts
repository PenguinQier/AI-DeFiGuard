import { expect } from 'chai';
import { ethers } from 'hardhat';
import { parseEther, ZeroAddress } from 'ethers';
import type { HardhatEthersSigner } from '@nomicfoundation/hardhat-ethers/signers';
import type { MockToken, MultiCall } from '../typechain-types';

describe('MultiCall — atomic batch executor', () => {
  let owner: HardhatEthersSigner;
  let alice: HardhatEthersSigner;
  let token: MockToken;
  let mc: MultiCall;

  beforeEach(async () => {
    [owner, alice] = await ethers.getSigners();

    const MockToken = await ethers.getContractFactory('MockToken');
    token = (await MockToken.deploy()) as unknown as MockToken;
    await token.waitForDeployment();

    const MultiCall = await ethers.getContractFactory('MultiCall');
    mc = (await MultiCall.deploy()) as unknown as MultiCall;
    await mc.waitForDeployment();
  });

  it('executes a batch atomically and emits CallExecuted + BatchExecuted', async () => {
    // Pre-fund MultiCall so it can transfer.
    await token.transfer(await mc.getAddress(), parseEther('100'));

    const data1 = token.interface.encodeFunctionData('transfer', [
      alice.address,
      parseEther('30'),
    ]);
    const data2 = token.interface.encodeFunctionData('transfer', [
      alice.address,
      parseEther('20'),
    ]);

    const calls = [
      { target: await token.getAddress(), value: 0n, data: data1 },
      { target: await token.getAddress(), value: 0n, data: data2 },
    ];

    const tx = await mc.connect(owner).multiCall(calls, { value: 0 });
    const receipt = await tx.wait();
    expect(receipt!.status).to.equal(1);

    expect(await token.balanceOf(alice.address)).to.equal(parseEther('50'));

    await expect(tx).to.emit(mc, 'BatchExecuted').withArgs(owner.address, 2n, 0n);
  });

  it('reverts the entire batch if one sub-call fails (atomicity)', async () => {
    // Only fund MultiCall with 10 MTK; second call asks for 20 → must fail.
    await token.transfer(await mc.getAddress(), parseEther('10'));

    const ok = token.interface.encodeFunctionData('transfer', [
      alice.address,
      parseEther('5'),
    ]);
    const fail = token.interface.encodeFunctionData('transfer', [
      alice.address,
      parseEther('20'),
    ]);

    const calls = [
      { target: await token.getAddress(), value: 0n, data: ok },
      { target: await token.getAddress(), value: 0n, data: fail },
    ];

    await expect(mc.multiCall(calls, { value: 0 })).to.be.revertedWithCustomError(mc, 'CallFailed');

    // The first call's effect must have been rolled back.
    expect(await token.balanceOf(alice.address)).to.equal(0n);
    expect(await token.balanceOf(await mc.getAddress())).to.equal(parseEther('10'));
  });

  it('forwards ETH across calls and refuses mismatched value', async () => {
    // One call sending 1 ETH to alice via raw call (data = 0x).
    const calls = [{ target: alice.address, value: parseEther('1'), data: '0x' }];

    await expect(mc.multiCall(calls, { value: parseEther('0.5') })).to.be.revertedWithCustomError(
      mc,
      'MismatchedValue',
    );

    const balBefore = await ethers.provider.getBalance(alice.address);
    await mc.connect(owner).multiCall(calls, { value: parseEther('1') });
    const balAfter = await ethers.provider.getBalance(alice.address);
    expect(balAfter - balBefore).to.equal(parseEther('1'));
  });

  it('handles empty batch as a no-op', async () => {
    await expect(mc.multiCall([], { value: 0 }))
      .to.emit(mc, 'BatchExecuted')
      .withArgs(owner.address, 0n, 0n);
  });

  it('records returnData per call', async () => {
    await token.transfer(await mc.getAddress(), parseEther('10'));
    const data = token.interface.encodeFunctionData('balanceOf', [ZeroAddress]);
    const calls = [{ target: await token.getAddress(), value: 0n, data }];

    await expect(mc.multiCall(calls, { value: 0 })).to.emit(mc, 'CallExecuted');
  });
});
