import {
  createClient,
  type GolemBaseCreate,
  type GolemBaseClient,
  type CreateEntityReceipt,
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

/**
 * Submits a political statement to the Golem Base network.
 * Creates an entity with the statement text, role, and metadata annotations.
 * 
 * @param {GolemBaseClient} client - The Golem Base client instance
 * @param {string} statementText - The text content of the political statement
 * @param {string} role - The role of the submitter (must be a valid role from VALID_ROLE_IDS)
 * @param {number} expiryDays - Number of days until the statement expires
 * @param {string} [ipfsHash] - Optional IPFS hash for additional data storage
 * @returns {Promise<CreateEntityReceipt[]>} Array of entity creation receipts
 * @throws {Error} If statement submission fails or role is invalid
 */
export async function submitStatement(
  client: GolemBaseClient,
  statementText: string,
  role: string,
  expiryDays: number,
  author: string, // New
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
        new Annotation("role", role),
        new Annotation("ipfs_hash", ipfsHash || ""),
        new Annotation("submitter_addr", await client.getOwnerAddress()),
        new Annotation("author", author)
      ],
      numericAnnotations: [
        new Annotation("timestamp", Date.now()),
        new Annotation("expiry", Date.now() + expiryDays * 86400000)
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
        new Annotation("proof_ipfs_hash", proofIpfsHash || ""),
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
 * @returns {Promise<any[]>} Array of processed entities with metadata
 */
export async function getProjectEntities(client: GolemBaseClient, projectName: string = "civic-commit"): Promise<any[]> {
  try {
    console.log('DEBUG: Querying entities for project:', projectName);
    const results = await client.queryEntities(`project="${projectName}"`);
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
              expiresAtBlock: metadata.expiresAtBlock,
              owner: metadata.owner,
              stringAnnotations,
              numericAnnotations
            }
          };
        } catch (e: any) {
          console.error(`Error processing entity ${entity.entityKey}:`, e);
          return {
            entityKey: entity.entityKey,
            content: decoder.decode(entity.storageValue),
            error: (e as Error).message
          };
        }
      })
    );

    const validEntities = processedEntities.filter((e) => !e.error);
    console.log('DEBUG: Successfully processed', validEntities.length, 'entities');
    return validEntities;
  } catch (e : any) {
    console.error("Error querying entities:", e);
    throw new Error(`Failed to query entities: ${e.message}`);
  }
}

/**
 * Retrieves a specific entity by its entity key
 */


/**
 * Retrieves all entities without filtering (for debugging)
 */
export async function getAllEntities(client: GolemBaseClient): Promise<any[]> {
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
              expiresAtBlock: metadata.expiresAtBlock,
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
export function sortEntities(entities: any[], sortOrder: 'newest' | 'oldest'|'expiry-asc'|'expiry-desc' = 'newest') {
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
export function filterEntitiesByRole(entities: any[], role: string) {
  return entities.filter(entity => {
    return entity.metadata?.stringAnnotations?.role === role;
  });
}

/**
 * Filters entities by submitter address (case-insensitive).
 */
export function filterEntitiesBySubmitter(entities: any[], submitterAddress: string) {
  return entities.filter(entity => {
    const submitterAddr = entity.metadata?.stringAnnotations?.submitter_addr;
    return submitterAddr?.toLowerCase() === submitterAddress.toLowerCase();
  });
}

/**
 * Filters entities by date range using dd-mm-yyyy format.
 */
export function filterEntitiesByDateRange(entities: any[], beginDateStr: string, endDateStr: string) {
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