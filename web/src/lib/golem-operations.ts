import {
  createClient,
  type GolemBaseCreate,
  type GolemBaseClient,
  type CreateEntityReceipt,
  type UpdateEntityReceipt,
  type GolemBaseUpdate,
  Annotation
} from "golem-base-sdk";

import DOMPurify from 'dompurify';

import { 
  VALID_ROLES, 
  isRoleValid, 
  getRoleConfig, 
  VALID_ROLE_IDS, 
  validateStatementInput 
} from "./roles";
import { parseDateString } from "./dateValidation";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const sanitizeInput = (text: string): string => {
  return DOMPurify.sanitize(text.trim())
}

interface GolemEntity {
  entityKey: string;
  content: string;
  metadata: {
    expiresAtBlock: string;
    owner: string;
    stringAnnotations?: Record<string, string>;
    numericAnnotations?: Record<string, number>;
  };
}

/**
 * Submits a political statement to the Golem Base network.
 * Creates an entity with the statement text, role, metadata annotations, and initial verification status.
 * 
 * @param {GolemBaseClient} client - The Golem Base client instance
 * @param {string} statementText - The text content of the political statement
 * @param {string} role - The role of the submitter (must be a valid role from VALID_ROLE_IDS)
 * @param {number} expiryDays - Number of days until the statement expires
 * @param {string} author - The author name or identifier
 * @param {string} [ipfsHash] - Optional IPFS hash for additional data storage
 * @returns {Promise<CreateEntityReceipt[]>} Array of entity creation receipts
 * @throws {Error} If statement submission fails or role is invalid
 */
export async function submitStatement(
  client: GolemBaseClient,
  statementText: string,
  role: string,
  expiryDays: number,
  author: string,
  ipfsHash?: string
): Promise<CreateEntityReceipt[]> {
  
  console.log('DEBUG: submitStatement called with:', {
    statementText: statementText.substring(0, 50) + '...',
    role,
    expiryDays,
    ipfsHash,
    clientType: typeof client
  });

  validateStatementInput(role, expiryDays);
  const btl = expiryDays * 1440 * 30;
  
  const creates: GolemBaseCreate[] = [
    {
      data: encoder.encode(sanitizeInput(statementText)),
      btl: btl,
      stringAnnotations: [
        new Annotation("project", "CivicCommit"),
        new Annotation("type", "statement"),
        new Annotation("role", role),
        new Annotation("ipfs_hash", ipfsHash || ""),
        new Annotation("submitter_addr", await client.getOwnerAddress()),
        new Annotation("author", author), 
        new Annotation("verification_status", "pending"),
        new Annotation("verified_by", "X"),
        new Annotation("verification_reason", " X")
      ],
      numericAnnotations: [
        new Annotation("timestamp", Date.now()),
        new Annotation("expiry", Date.now() + expiryDays * 86400000),
        new Annotation("verified_on", Date.now())
      ]
    }
  ];

  console.log('DEBUG: Creating entities with annotations:', {
    stringAnnotations: creates[0].stringAnnotations,
    numericAnnotations: creates[0].numericAnnotations
  });

  try {
    const receipts: CreateEntityReceipt[] = await client.createEntities(creates);
    console.log('DEBUG: Entity creation successful. Entity Key:', receipts[0]?.entityKey);
    return receipts;
  } catch (e) {
    console.error('DEBUG: Entity creation failed:', e);
    throw new Error(`Failed to submit statement: ${(e as Error).message}`);
  }
}

export async function submitVerificationQuery(
  client: GolemBaseClient,
  walletAddress: string,
  role: string,
  durationDays: number,
  proofText?: string,
  proofIpfsHash?: string
): Promise<CreateEntityReceipt[]> {
  
  console.log('DEBUG: submitVerificationQuery called with:', {
    walletAddress,
    role,
    durationDays,
    proofText: proofText?.substring(0, 50) + '...',
    proofIpfsHash,
    clientType: typeof client
  });

  // Validate input
  if (durationDays < 30 || durationDays > 365) {
    throw new Error('Duration must be between 30 and 365 days');
  }

  const btl = durationDays * 1440 * 30;
  
  const creates: GolemBaseCreate[] = [
    {
      data: encoder.encode(sanitizeInput(proofText || `Role verification request for ${role}`)),
      btl: btl,
      stringAnnotations: [
        new Annotation("project", "CivicCommit"),
        new Annotation("type", "verification_query"),
        new Annotation("role", role),
        new Annotation("wallet_address", walletAddress),
        new Annotation("ipfs_hash", proofIpfsHash || ""),
        new Annotation("status", "pending")
      ],
      numericAnnotations: [
        new Annotation("timestamp", Date.now()),
        new Annotation("expiry", Date.now() + durationDays * 86400000),
        new Annotation("duration_days", durationDays)
      ]
    }
  ];

  console.log('DEBUG: Creating verification entity with annotations:', {
    stringAnnotations: creates[0].stringAnnotations,
    numericAnnotations: creates[0].numericAnnotations
  });

  try {
    const receipts: CreateEntityReceipt[] = await client.createEntities(creates);
    console.log('DEBUG: Verification entity creation successful. Entity Key:', receipts[0]?.entityKey);
    return receipts;
  } catch (e) {
    console.error('DEBUG: Verification entity creation failed:', e);
    throw new Error(`Failed to submit verification query: ${(e as Error).message}`);
  }
} 

/**
 * Retrieves all project entities from the Golem Base network.
 * Queries entities with the project annotation matching the configured project name.
 * 
 * @param {GolemBaseClient} client - The Golem Base client instance
 * @param {string} projectName - The project name to filter by
 * @returns {Promise<GolemEntity[]>} Array of processed entities with metadata
 */
export async function getProjectEntities(client: GolemBaseClient, projectName: string = "CivicCommit", entityType: string = "statement"): Promise<GolemEntity[]> {
  try {
    console.log('DEBUG: Querying entities for project:', projectName);
    const results = await client.queryEntities(`project="${projectName}" && type="${entityType}"`);
    console.log('DEBUG: Found', results.length, 'entities');
    
    const processedEntities = await Promise.all(
      results.map(async (entity: any) => {
        try {
          const metadata = await client.getEntityMetaData(entity.entityKey);
          
          // Convert Annotation objects to simple key-value pairs
          const stringAnnotations = metadata.stringAnnotations?.reduce((acc: any, ann: any) => {
            acc[ann.key] = ann.value;
            return acc;
          }, {});
          
          const numericAnnotations = metadata.numericAnnotations?.reduce((acc: any, ann: any) => {
            acc[ann.key] = ann.value;
            return acc;
          }, {});

          return {
            entityKey: entity.entityKey,
            content: decoder.decode(entity.storageValue),
            metadata: {
              expiresAtBlock: metadata.expiresAtBlock.toString(),
              owner: metadata.owner,
              stringAnnotations,
              numericAnnotations
            }
          };
        } catch (e: any) {
          console.error(`Error processing entity ${entity.entityKey}:`, e);
          return null;
        }
      })
    );

    const validEntities = processedEntities.filter((e) => e !== null);
    console.log('DEBUG: Successfully processed', validEntities.length, 'entities');
    return validEntities;
  } catch (e : any) {
    console.error("Error querying entities:", e);
    throw new Error(`Failed to query entities: ${e.message}`);
  }
}

/**
 * Retrieves all entities without filtering (for debugging)
 */
export async function getAllEntities(client: GolemBaseClient): Promise<GolemEntity[]> {
  try {
    console.log('DEBUG: Querying ALL entities');
    const results = await client.queryEntities("");
    console.log('DEBUG: Found', results.length, 'total entities in network');
    
    const processedEntities = await Promise.all(
      results.map(async (entity: any) => {
        try {
          const metadata = await client.getEntityMetaData(entity.entityKey);
          
          // Convert Annotation objects to simple key-value pairs
          const stringAnnotations = metadata.stringAnnotations?.reduce((acc: any, ann: any) => {
            acc[ann.key] = ann.value;
            return acc;
          }, {});
          
          const numericAnnotations = metadata.numericAnnotations?.reduce((acc: any, ann: any) => {
            acc[ann.key] = ann.value;
            return acc;
          }, {});

          return {
            entityKey: entity.entityKey,
            content: decoder.decode(entity.storageValue),
            metadata: {
              expiresAtBlock: metadata.expiresAtBlock.toString(),
              owner: metadata.owner,
              stringAnnotations,
              numericAnnotations
            }
          };
        } catch (e: any) {
          console.error(`Error processing entity ${entity.entityKey}:`, e);
          return null;
        }
      })
    );

    return processedEntities.filter(entity => entity !== null);
  } catch (e : any) {
    console.error("Error querying all entities:", e);
    throw new Error(`Failed to query entities: ${e.message}`);
  }
}

/**
 * Sorts entities by various criteria including timestamp and expiry date.
 */
export function sortEntities(entities: GolemEntity[], sortOrder: 'newest' | 'oldest'|'expiry-asc'|'expiry-desc' = 'newest') {
  return entities.sort((a, b) => {
    const getTimestamp = (entity: any) => {
      return entity.metadata?.numericAnnotations?.timestamp || 0;
    };

    const getExpiry = (entity: any) => {
      return entity.metadata?.numericAnnotations?.expiry || 0;
    };

    const timestampA = getTimestamp(a);
    const timestampB = getTimestamp(b);
    const expiryA = getExpiry(a);
    const expiryB = getExpiry(b);

    switch(sortOrder) {
      case 'newest':
        return timestampB - timestampA;
      case 'oldest':
        return timestampA - timestampB;
      case 'expiry-asc':
        return expiryA - expiryB;
      case 'expiry-desc':
        return expiryB - expiryA;
      default:
        return timestampA - timestampB;
    }   
  });
}

/**
 * Filters entities by a specific role.
 */
export function filterEntitiesByRole(entities: GolemEntity[], role: string) {
  return entities.filter(entity => {
    return entity.metadata?.stringAnnotations?.role === role;
  });
}

/**
 * Filters entities by submitter address (case-insensitive).
 */
export function filterEntitiesBySubmitter(entities: GolemEntity[], submitterAddress: string) {
  return entities.filter(entity => {
    const submitterAddr = entity.metadata?.stringAnnotations?.submitter_addr;
    return submitterAddr?.toLowerCase() === submitterAddress.toLowerCase();
  });
}

/**
 * Filters entities by date range using dd-mm-yyyy format.
 */
export function filterEntitiesByDateRange(entities: GolemEntity[], beginDateStr: string, endDateStr: string) {
  try {
    const beginTimestamp = parseDateString(beginDateStr);
    const endTimestamp = parseDateString(endDateStr) + 86399999;

    if (beginTimestamp > endTimestamp) {
      throw new Error(`Begin date (${beginDateStr}) must be before or equal to end date (${endDateStr})`);
    }

    return entities.filter(entity => {
      const entityTimestamp = entity.metadata?.numericAnnotations?.timestamp || 0;
      return entityTimestamp >= beginTimestamp && entityTimestamp <= endTimestamp;
    });
  } catch (error) {
    throw new Error(`Date range validation failed: ${(error as Error).message}`);
  }
}

/**
 * NEW: Filters statements by verification status
 * 
 * @param {GolemEntity[]} entities - Array of entities to filter
 * @param {string} status - Verification status to filter by ('pending', 'verified', 'rejected')
 * @returns {GolemEntity[]} Array of statements matching the verification status
 */
export function filterStatementsByVerificationStatus(entities: GolemEntity[], status: 'pending' | 'verified' | 'rejected') {
  return entities.filter(entity => {
    return entity.metadata?.stringAnnotations?.verification_status === status;
  });
}

/**
 * NEW: Filters statements that are pending verification
 * 
 * @param {GolemEntity[]} entities - Array of entities to filter
 * @returns {GolemEntity[]} Array of pending statements
 */
export function filterPendingStatements(entities: GolemEntity[]): GolemEntity[] {
  return filterStatementsByVerificationStatus(entities, 'pending');
}

/**
 * NEW: Filters statements that have been verified
 * 
 * @param {GolemEntity[]} entities - Array of entities to filter
 * @returns {GolemEntity[]} Array of verified statements
 */
export function filterVerifiedStatements(entities: GolemEntity[]): GolemEntity[] {
  return filterStatementsByVerificationStatus(entities, 'verified');
}

/**
 * NEW: Filters statements that have been rejected
 * 
 * @param {GolemEntity[]} entities - Array of entities to filter
 * @returns {GolemEntity[]} Array of rejected statements
 */
export function filterRejectedStatements(entities: GolemEntity[]): GolemEntity[] {
  return filterStatementsByVerificationStatus(entities, 'rejected');
}

/**
 * NEW: Filters statements verified by a specific verifier address
 * 
 * @param {GolemEntity[]} entities - Array of entities to filter
 * @param {string} verifierAddress - Verifier's wallet address (case-insensitive)
 * @returns {GolemEntity[]} Array of statements verified by the specified address
 */
export function filterStatementsByVerifier(entities: GolemEntity[], verifierAddress: string): GolemEntity[] {
  return entities.filter(entity => {
    const verifier = entity.metadata?.stringAnnotations?.verified_by || "";
    return verifier.toLowerCase() === verifierAddress.toLowerCase();
  });
}

/**
 * Updates an existing statement's verification status
 * 
 * @param {GolemBaseClient} client - The Golem Base client instance
 * @param {string} entityKey - The entity key to update
 * @param {string} newStatus - New verification status ('verified' or 'rejected')
 * @param {string} verifierAddress - Address of the verifier performing the update
 * @param {string} [reason] - Optional reason for the verification decision
 * @returns {Promise<UpdateEntityReceipt[]>} Array of update receipts
 * @throws {Error} If entity update fails
 */
export async function updateStatementVerification(
  client: GolemBaseClient,
  entityKey: `0x${string}`,
  newStatus: 'verified' | 'rejected',
  verifierAddress: string,
  reason?: string
): Promise<UpdateEntityReceipt[]> {
  
  console.log('DEBUG: updateStatementVerification called with:', {
    entityKey,
    newStatus,
    verifierAddress,
    reason
  });

  try {
    // Get the current entity data and metadata to preserve everything
    const currentStorageValue = await client.getStorageValue(entityKey);
    const currentMetadata = await client.getEntityMetaData(entityKey);
    
    // Convert existing annotations to preserve them
    const existingStringAnnotations = currentMetadata.stringAnnotations?.reduce((acc: any, ann: any) => {
      acc[ann.key] = ann.value;
      return acc;
    }, {}) || {};

    const existingNumericAnnotations = currentMetadata.numericAnnotations?.reduce((acc: any, ann: any) => {
      acc[ann.key] = ann.value;
      return acc;
    }, {}) || {};

    console.log('DEBUG: Existing annotations to preserve:', {
      string: existingStringAnnotations,
      numeric: existingNumericAnnotations
    });

    // Create updated annotations by merging existing ones with new verification info
    const updatedStringAnnotations = {
      ...existingStringAnnotations,
      verification_status: newStatus,
      verified_by: verifierAddress,
      ...(reason && { verification_reason: reason })
    };

    const updatedNumericAnnotations = {
      ...existingNumericAnnotations,
      verified_on: Date.now()
    };

    // Convert back to Annotation arrays
    const stringAnnotations = Object.entries(updatedStringAnnotations).map(([key, value]) => 
      new Annotation(key, value as string)
    );

    const numericAnnotations = Object.entries(updatedNumericAnnotations).map(([key, value]) => 
      new Annotation(key, value as number)
    );

    const updates: GolemBaseUpdate[] = [
      {
        entityKey,
        data: currentStorageValue,
        btl: Number(currentMetadata.expiresAtBlock),
        stringAnnotations,
        numericAnnotations
      }
    ];

    console.log('DEBUG: Full update payload:', {
      entityKey,
      dataLength: currentStorageValue.length,
      btl: currentMetadata.expiresAtBlock,
      stringAnnotations: stringAnnotations.map(a => ({ key: a.key, value: a.value })),
      numericAnnotations: numericAnnotations.map(a => ({ key: a.key, value: a.value }))
    });

    const receipts: UpdateEntityReceipt[] = await client.updateEntities(updates);
    console.log('DEBUG: Statement verification update successful. Receipt:', receipts[0]);
    return receipts;

  } catch (e) {
    console.error('DEBUG: Statement verification update failed:', e);
    const errorMessage = e instanceof Error ? e.message : 'Unknown error';
    console.error('DEBUG: Full error details:', e);
    throw new Error(`Failed to update statement verification: ${errorMessage}`);
  }
}

/**
 * Batch update multiple statements' verification status at once
 * 
 * @param {GolemBaseClient} client - The Golem Base client instance
 * @param {Array<{entityKey: string, status: string, reason?: string}>} updates - Array of update specifications
 * @param {string} verifierAddress - Address of the verifier performing the updates
 * @returns {Promise<UpdateEntityReceipt[]>} Array of update receipts
 */
export async function batchUpdateStatementVerification(
  client: GolemBaseClient,
  updates: Array<{
    entityKey: `0x${string}`;
    status: 'verified' | 'rejected';
    reason?: string;
  }>,
  verifierAddress: string
): Promise<UpdateEntityReceipt[]> {
  
  console.log('DEBUG: batchUpdateStatementVerification called for', updates.length, 'statements');

  try {
    const updatePromises = updates.map(update => 
      updateStatementVerification(
        client, 
        update.entityKey, 
        update.status, 
        verifierAddress, 
        update.reason
      )
    );

    const results = await Promise.all(updatePromises);
    const allReceipts = results.flat();
    
    console.log('DEBUG: Batch statement verification update completed successfully');
    return allReceipts;

  } catch (e) {
    console.error('DEBUG: Batch statement verification update failed:', e);
    throw new Error(`Failed to batch update statement verification: ${(e as Error).message}`);
  }
}

/**
 * Updates existing verification entities with new status and verification metadata
 * This is for ROLE verification queries (kept for backward compatibility)
 * 
 * @param {GolemBaseClient} client - The Golem Base client instance
 * @param {string} entityKey - The entity key to update
 * @param {string} newStatus - New status ('verified', 'rejected', 'pending_review')
 * @param {string} verifierAddress - Address of the verifier performing the update
 * @param {string} [reason] - Optional reason for status change
 * @returns {Promise<UpdateEntityReceipt[]>} Array of update receipts
 * @throws {Error} If entity update fails
 */
export async function updateVerificationEntity(
  client: GolemBaseClient,
  entityKey: `0x${string}`,
  newStatus: 'verified' | 'rejected' | 'pending_review',
  verifierAddress: string,
  reason?: string
): Promise<UpdateEntityReceipt[]> {
  
  console.log('DEBUG: updateVerificationEntity called with:', {
    entityKey,
    newStatus,
    verifierAddress,
    reason
  });

  try {
    const currentStorageValue = await client.getStorageValue(entityKey);
    const currentMetadata = await client.getEntityMetaData(entityKey);
    
    const existingStringAnnotations = currentMetadata.stringAnnotations?.reduce((acc: any, ann: any) => {
      acc[ann.key] = ann.value;
      return acc;
    }, {}) || {};

    const existingNumericAnnotations = currentMetadata.numericAnnotations?.reduce((acc: any, ann: any) => {
      acc[ann.key] = ann.value;
      return acc;
    }, {}) || {};

    console.log('DEBUG: Existing annotations to preserve:', {
      string: existingStringAnnotations,
      numeric: existingNumericAnnotations
    });

    const updatedStringAnnotations = {
      ...existingStringAnnotations,
      status: newStatus,
      verified_by: verifierAddress,
      verification_timestamp: Date.now().toString(),
      ...(reason && { verification_reason: reason })
    };

    const updatedNumericAnnotations = {
      ...existingNumericAnnotations,
      verification_timestamp: Date.now()
    };

    const stringAnnotations = Object.entries(updatedStringAnnotations).map(([key, value]) => 
      new Annotation(key, value as string)
    );

    const numericAnnotations = Object.entries(updatedNumericAnnotations).map(([key, value]) => 
      new Annotation(key, value as number)
    );

    const updates: GolemBaseUpdate[] = [
      {
        entityKey,
        data: currentStorageValue,
        btl: Number(currentMetadata.expiresAtBlock),
        stringAnnotations,
        numericAnnotations
      }
    ];

    console.log('DEBUG: Full update payload:', {
      entityKey,
      dataLength: currentStorageValue.length,
      btl: currentMetadata.expiresAtBlock,
      stringAnnotations: stringAnnotations.map(a => ({ key: a.key, value: a.value })),
      numericAnnotations: numericAnnotations.map(a => ({ key: a.key, value: a.value }))
    });

    const receipts: UpdateEntityReceipt[] = await client.updateEntities(updates);
    console.log('DEBUG: Entity update successful. Receipt:', receipts[0]);
    return receipts;

  } catch (e) {
    console.error('DEBUG: Entity update failed:', e);
    const errorMessage = e instanceof Error ? e.message : 'Unknown error';
    console.error('DEBUG: Full error details:', e);
    throw new Error(`Failed to update verification entity: ${errorMessage}`);
  }
}

/**
 * Batch update multiple verification entities at once
 * This is for ROLE verification queries (kept for backward compatibility)
 * 
 * @param {GolemBaseClient} client - The Golem Base client instance
 * @param {Array<{entityKey: string, status: string, reason?: string}>} updates - Array of update specifications
 * @param {string} verifierAddress - Address of the verifier performing the updates
 * @returns {Promise<UpdateEntityReceipt[]>} Array of update receipts
 */
export async function batchUpdateVerificationEntities(
  client: GolemBaseClient,
  updates: Array<{
    entityKey: `0x${string}`;
    status: 'verified' | 'rejected' | 'pending_review';
    reason?: string;
  }>,
  verifierAddress: string
): Promise<UpdateEntityReceipt[]> {
  
  console.log('DEBUG: batchUpdateVerificationEntities called for', updates.length, 'entities');

  try {
    const updatePromises = updates.map(update => 
      updateVerificationEntity(
        client, 
        update.entityKey, 
        update.status, 
        verifierAddress, 
        update.reason
      )
    );

    const results = await Promise.all(updatePromises);
    const allReceipts = results.flat();
    
    console.log('DEBUG: Batch update completed successfully');
    return allReceipts;

  } catch (e) {
    console.error('DEBUG: Batch update failed:', e);
    throw new Error(`Failed to batch update verification entities: ${(e as Error).message}`);
  }
}

/**
 * Query verification entities by status and other criteria
 * 
 * @param {GolemBaseClient} client - The Golem Base client instance
 * @param {string} status - Status to filter by ('pending', 'verified', 'rejected')
 * @param {string} [role] - Optional role filter
 * @param {string} [verifier] - Optional verifier address filter
 * @returns {Promise<GolemEntity[]>} Array of matching verification entities
 */
export async function queryVerificationEntities(
  client: GolemBaseClient,
  status?: string,
  role?: string,
  verifier?: string
): Promise<GolemEntity[]> {
  
  console.log('DEBUG: queryVerificationEntities called with:', { status, role, verifier });

  try {
    let query = 'type="verification_query"';
    
    if (status) {
      query += ` AND status="${status}"`;
    }
    
    if (role) {
      query += ` AND role="${role}"`;
    }
    
    if (verifier) {
      query += ` AND verified_by="${verifier}"`;
    }

    console.log('DEBUG: Querying entities with:', query);
    const results = await client.queryEntities(query);
    
    const processedEntities = await Promise.all(
      results.map(async (entity: any) => {
        try {
          const metadata = await client.getEntityMetaData(entity.entityKey);
          
          const stringAnnotations = metadata.stringAnnotations?.reduce((acc: any, ann: any) => {
            acc[ann.key] = ann.value;
            return acc;
          }, {});
          
          const numericAnnotations = metadata.numericAnnotations?.reduce((acc: any, ann: any) => {
            acc[ann.key] = ann.value;
            return acc;
          }, {});

          return {
            entityKey: entity.entityKey,
            content: decoder.decode(entity.storageValue),
            metadata: {
              expiresAtBlock: metadata.expiresAtBlock.toString(),
              owner: metadata.owner,
              stringAnnotations,
              numericAnnotations
            }
          };
        } catch (e) {
          console.error(`Error processing entity ${entity.entityKey}:`, e);
          return null;
        }
      })
    );

    const validEntities = processedEntities.filter(entity => entity !== null);
    console.log('DEBUG: Found', validEntities.length, 'matching verification entities');
    return validEntities;

  } catch (e) {
    console.error('DEBUG: Query failed:', e);
    throw new Error(`Failed to query verification entities: ${(e as Error).message}`);
  }
}