
/**
 * Calculates the current block number based on a known reference point.
 * Assumes 2-second block time on Golem chain.
 * 
 * @param {number} referenceBlock - The block number at the reference time
 * @param {number} referenceTimestamp - Unix timestamp (in milliseconds) when the reference block was created
 * @returns {number} Estimated current block number
 * 
 * @example
 * // If block 1000 was at timestamp 1640000000000
 * const currentBlock = getCurrentBlock(1000, 1640000000000);
 */

export function CurrentBlock(
    referenceBlock: number,
    referenceTime: number,
  ) : number {
    const BTL_MS = 2000;
    const currentTime = Date.now();
    const timeDiff = currentTime - referenceTime;
  
    const blockDiff = Math.floor(timeDiff / BTL_MS);
    const currentBlock = referenceBlock + blockDiff;
  
    console.log('DEBUG: Block calculation:', {
      referenceBlock,
      referenceTimestamp: new Date(referenceTime).toISOString(),
      now: new Date(currentTime).toISOString(),
      timeDifferenceMs: timeDiff,
      blockDiff,
      currentBlock
    });
  
    return currentBlock;
  }
  
  export const GOLEM_CHAIN_CONFIG = {
    referenceBlock: 1, //  UPDATE: Replace with actual block number
    referenceTimestamp: 1,//UPDATE: Replace with actual timestamp (ms)
    blockTimeMs: 2000 // 2 seconds per block
  };
  
  
  export function getGolemCurrentBlock(): number {
    return CurrentBlock(
      GOLEM_CHAIN_CONFIG.referenceBlock,
      GOLEM_CHAIN_CONFIG.referenceTimestamp
    );
  }
  
  /**
   * Calculates how many blocks remain until a given expiry block.
   * 
   * @param {number} expiryBlock - The block number when the entity expires
   * @returns {number} Number of blocks remaining (0 if already expired)
   */
  export function getBlocksUntilExpiry(expiryBlock: number): number {
    const currentBlock = getGolemCurrentBlock();
    return Math.max(0, expiryBlock - currentBlock);
  }
  

  // need to add calibration logic to automatically update the reference block and timestamp
  