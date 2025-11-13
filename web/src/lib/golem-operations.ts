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
        new Annotation("verification_status", "pending"), // Initial status
      ],
      numericAnnotations: [
        new Annotation("timestamp", Date.now()),
        new Annotation("expiry", Date.now() + expiryDays * 86400000),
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

/**
 * Creates a verification entity for a statement (called by verifier)
 */
export async function createStatementVerification(
  client: GolemBaseClient,
  statementEntityKey: string,
  status: 'verified' | 'rejected',
  reason: string
): Promise<CreateEntityReceipt[]> {
  
  console.log('DEBUG: createStatementVerification called with:', {
    statementEntityKey,
    status,
    reason
  });

  const btl = 90 * 1440 * 30; // 90 days BTL for verification records
  
  const creates: GolemBaseCreate[] = [
    {
      data: encoder.encode(sanitizeInput(reason)),
      btl: btl,
      stringAnnotations: [
        new Annotation("project", "CivicCommit"),
        new Annotation("type", "statement_verification"),
        new Annotation("statement_entity_key", statementEntityKey),
        new Annotation("status", status),
        new Annotation("verifier_addr", await client.getOwnerAddress()),
        new Annotation("verification_reason", reason)
      ],
      numericAnnotations: [
        new Annotation("timestamp", Date.now()),
        new Annotation("verified_on", Date.now())
      ]
    }
  ];

  try {
    const receipts: CreateEntityReceipt[] = await client.createEntities(creates);
    console.log('DEBUG: Statement verification entity created. Entity Key:', receipts[0]?.entityKey);
    return receipts;
  } catch (e) {
    console.error('DEBUG: Statement verification creation failed:', e);
    throw new Error(`Failed to create statement verification: ${(e as Error).message}`);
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
 * Query verifications for a specific statement
 */
export async function getStatementVerifications(
  client: GolemBaseClient,
  statementEntityKey: string
): Promise<GolemEntity[]> {
  try {
    const query = `project="CivicCommit" && type="statement_verification" && statement_entity_key="${statementEntityKey}"`;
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

    return processedEntities.filter(entity => entity !== null);
  } catch (e) {
    console.error('Error querying statement verifications:', e);
    throw new Error(`Failed to query statement verifications: ${(e as Error).message}`);
  }
}

/**
 * Get the latest verification status for a statement
 */
export async function getStatementVerificationStatus(
  client: GolemBaseClient,
  statementEntityKey: string
): Promise<'verified' | 'rejected' | 'pending'> {
  try {
    const verifications = await getStatementVerifications(client, statementEntityKey);
    
    if (verifications.length === 0) {
      return 'pending';
    }
    
    // Get the most recent verification
    const latestVerification = verifications.reduce((latest, current) => {
      const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
      const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
      return currentTime > latestTime ? current : latest;
    });
    
    return latestVerification.metadata?.stringAnnotations?.status as 'verified' | 'rejected' || 'pending';
  } catch (e) {
    console.error('Error getting statement verification status:', e);
    return 'pending';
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
 * Submits a user verification request (called by user)
 */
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
 * Creates a user verification entity (called by verifier)
 */
export async function createUserVerification(
  client: GolemBaseClient,
  userWalletAddress: string,
  role: string,
  status: 'verified' | 'rejected',
  reason: string,
  durationDays: number = 365
): Promise<CreateEntityReceipt[]> {
  
  console.log('DEBUG: createUserVerification called with:', {
    userWalletAddress,
    role,
    status,
    reason,
    durationDays
  });

  const btl = durationDays * 1440 * 30;
  
  const creates: GolemBaseCreate[] = [
    {
      data: encoder.encode(sanitizeInput(reason)),
      btl: btl,
      stringAnnotations: [
        new Annotation("project", "CivicCommit"),
        new Annotation("type", "user_verification"),
        new Annotation("user_wallet_address", userWalletAddress),
        new Annotation("role", role),
        new Annotation("status", status),
        new Annotation("verifier_addr", await client.getOwnerAddress()),
        new Annotation("verification_reason", reason)
      ],
      numericAnnotations: [
        new Annotation("timestamp", Date.now()),
        new Annotation("verified_on", Date.now()),
        new Annotation("expiry", Date.now() + durationDays * 86400000),
        new Annotation("duration_days", durationDays)
      ]
    }
  ];

  try {
    const receipts: CreateEntityReceipt[] = await client.createEntities(creates);
    console.log('DEBUG: User verification entity created. Entity Key:', receipts[0]?.entityKey);
    return receipts;
  } catch (e) {
    console.error('DEBUG: User verification creation failed:', e);
    throw new Error(`Failed to create user verification: ${(e as Error).message}`);
  }
}

/**
 * Get user's current verification status from user_verification entities
 */
export async function getUserVerificationStatus(
  client: GolemBaseClient,
  userWalletAddress: string
): Promise<GolemEntity[]> {
  try {
    const query = `project="CivicCommit" && type="user_verification" && user_wallet_address="${userWalletAddress}"`;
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

    return processedEntities.filter(entity => entity !== null);
  } catch (e) {
    console.error('Error querying user verification:', e);
    throw new Error(`Failed to query user verification: ${(e as Error).message}`);
  }
}

/**
 * Get the latest verification status for a user
 */
export async function getUserLatestVerificationStatus(
  client: GolemBaseClient,
  userWalletAddress: string
): Promise<'verified' | 'rejected' | 'pending'> {
  try {
    const verifications = await getUserVerificationStatus(client, userWalletAddress);
    
    if (verifications.length === 0) {
      return 'pending';
    }
    
    // Get the most recent verification
    const latestVerification = verifications.reduce((latest, current) => {
      const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
      const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
      return currentTime > latestTime ? current : latest;
    });
    
    return latestVerification.metadata?.stringAnnotations?.status as 'verified' | 'rejected' || 'pending';
  } catch (e) {
    console.error('Error getting user verification status:', e);
    return 'pending';
  }
}

/**
 * Get user's verified role (if any)
 */
export async function getUserVerifiedRole(
  client: GolemBaseClient,
  userWalletAddress: string
): Promise<string | null> {
  try {
    const verifications = await getUserVerificationStatus(client, userWalletAddress);
    
    // Get active verified verifications
    const activeVerifications = verifications.filter(verification => {
      const status = verification.metadata?.stringAnnotations?.status;
      const expiry = verification.metadata?.numericAnnotations?.expiry;
      const isActive = status === 'verified' && (!expiry || expiry > Date.now());
      return isActive;
    });

    if (activeVerifications.length === 0) {
      return null;
    }

    // Get the most recent active verification
    const latestVerification = activeVerifications.reduce((latest, current) => {
      const currentTime = current.metadata?.numericAnnotations?.timestamp || 0;
      const latestTime = latest.metadata?.numericAnnotations?.timestamp || 0;
      return currentTime > latestTime ? current : latest;
    });

    return latestVerification.metadata?.stringAnnotations?.role || null;
  } catch (e) {
    console.error('Error getting user verified role:', e);
    return null;
  }
}

/**
 * Query verification requests (pending user queries)
 */
export async function getVerificationQueries(
  client: GolemBaseClient,
  status?: string
): Promise<GolemEntity[]> {
  try {
    let query = 'project="CivicCommit" && type="verification_query"';
    
    if (status) {
      query += ` && status="${status}"`;
    }

    console.log('DEBUG: Querying verification queries with:', query);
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

    return processedEntities.filter(entity => entity !== null);
  } catch (e) {
    console.error('Error querying verification queries:', e);
    throw new Error(`Failed to query verification queries: ${(e as Error).message}`);
  }
}

/**
 * Query user verification entities (verifier decisions)
 */
export async function getUserVerifications(
  client: GolemBaseClient,
  status?: string
): Promise<GolemEntity[]> {
  try {
    let query = 'project="CivicCommit" && type="user_verification"';
    
    if (status) {
      query += ` && status="${status}"`;
    }

    console.log('DEBUG: Querying user verifications with:', query);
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

    return processedEntities.filter(entity => entity !== null);
  } catch (e) {
    console.error('Error querying user verifications:', e);
    throw new Error(`Failed to query user verifications: ${(e as Error).message}`);
  }
}