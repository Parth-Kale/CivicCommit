import {
  type WalletClient as ArkivBaseWalletClient, 
  type PublicClient as ArkivBasePublicClient, 
  Account,
} from "@arkiv-network/sdk";

// Define custom types that represent the extended Arkiv Client structure
export interface ArkivWalletClient extends ArkivBaseWalletClient {
  account: Account; 
  createEntity: (params: any) => Promise<{ entityKey: string; txHash: string }>;
}

export interface ArkivPublicClient extends ArkivBasePublicClient {
  buildQuery: () => {
    where: (condition: any) => any;
    ownedBy: (address: string) => any;
    withAttributes: (include: boolean) => any;
    withPayload: (include: boolean) => any;
    limit: (limit: number) => any;
    fetch: () => Promise<any>;
  };
}


import { ExpirationTime } from "@arkiv-network/sdk/utils"; 
import { eq } from "@arkiv-network/sdk/query";

import DOMPurify from 'dompurify';

import { 
  validateStatementInput 
} from "./roles";
import { parseDateString } from "./dateValidation";

// FIX: Define TextEncoder and TextDecoder globally for raw payload handling
const encoder = new TextEncoder();
const decoder = new TextDecoder(); 

const sanitizeInput = (text: string): string => {
  return DOMPurify.sanitize(text.trim())
}

// Helper type to match the shape expected by the UI components
export interface ArkivEntity {
  entityKey: string;
  content: string; 
  metadata: {
    owner: string;
    stringAnnotations: Record<string, string>;
    numericAnnotations: Record<string, number>;
  };
}

/**
 * Helper to map Arkiv attributes array to the specific object format 
 * expected by the existing UI components.
 */
const mapAttributesToMetadata = (attributes: { key: string; value: string }[]) => {
  const stringAnnotations: Record<string, string> = {};
  const numericAnnotations: Record<string, number> = {};

  attributes.forEach(attr => {
    const numericKeys = ['timestamp', 'expiry', 'duration_days', 'verified_on'];
    const numberValue = Number(attr.value);
    
    if (numericKeys.includes(attr.key) || (attr.key.endsWith('_on') || attr.key.endsWith('_at') || attr.key.includes('time')) && !isNaN(numberValue)) {
      // Use numeric keys logic for keys ending with time/on/at to ensure they are parsed as numbers
      numericAnnotations[attr.key] = numberValue;
    } else if (numericKeys.includes(attr.key) && !isNaN(numberValue) && attr.value === numberValue.toString()) {
      numericAnnotations[attr.key] = numberValue;
    } else {
      stringAnnotations[attr.key] = attr.value;
    }
  });

  return { stringAnnotations, numericAnnotations };
};

/**
 * Helper: Decodes the raw payload Uint8Array to a string.
 */
const decodePayload = (payload: any): string => {
  if (payload instanceof Uint8Array) {
    // Attempt to decode with error handling
    try {
      return decoder.decode(payload);
    } catch (e) {
      console.warn("Payload decoding failed, treating as empty string.", e);
      return '';
    }
  }
  return '';
};


/**
 * Submits a political statement to the Arkiv network.
 */
export async function submitStatement(
  client: ArkivWalletClient, 
  statementText: string,
  role: string,
  expiryDays: number,
  author: string,
  ipfsHash?: string
): Promise<{ entityKey: string; txHash: string }> {
  
  console.log('DEBUG: submitStatement called with:', {
    statementText: statementText.substring(0, 50) + '...',
    role,
    expiryDays
  });

  validateStatementInput(role, expiryDays);
  
  const sanitizedContent = sanitizeInput(statementText);

  if (!client.account) {
    throw new Error("WalletClient account is missing for submitStatement.");
  }
  const submitterAddress = client.account.address;


  // Construct Attributes (Metadata)
  const attributes = [
    { key: "project", value: "CivicCommit" },
    { key: "type", value: "statement" }, 
    { key: "role", value: role },
    { key: "ipfs_hash", value: ipfsHash || "" },
    { key: "submitter_addr", value: submitterAddress }, 
    { key: "author", value: author },
    { key: "verification_status", value: "pending" },
    { key: "timestamp", value: Date.now().toString() },
    { key: "expiry", value: (Date.now() + expiryDays * 86400000).toString() }
  ];

  try {
    const { entityKey, txHash } = await client.createEntity({
      payload: encoder.encode(sanitizedContent), 
      contentType: "text/plain", 
      attributes: attributes,
      expiresIn: ExpirationTime.fromDays(expiryDays),
    });

    console.log('DEBUG: Entity creation successful. Entity Key:', entityKey);
    return { entityKey, txHash };
  } catch (e) {
    console.error('DEBUG: Entity creation failed:', e);
    throw new Error(`Failed to submit statement: ${(e as Error).message}`);
  }
}

/**
 * Creates a verification entity for a statement (called by verifier)
 */
export async function createStatementVerification(
  client: ArkivWalletClient, 
  statementEntityKey: string,
  status: 'verified' | 'rejected',
  reason: string
): Promise<{ entityKey: string; txHash: string }> {
  
  console.log('DEBUG: createStatementVerification called with:', {
    statementEntityKey,
    status
  });

  const sanitizedReason = sanitizeInput(reason);
  const durationDays = 90; 
  
  if (!client.account) {
    throw new Error("WalletClient account is missing for createStatementVerification.");
  }
  const verifierAddress = client.account.address;

  const attributes = [
    { key: "project", value: "CivicCommit" },
    { key: "type", value: "statement_verification" },
    { key: "statement_entity_key", value: statementEntityKey },
    { key: "status", value: status },
    { key: "verifier_addr", value: verifierAddress }, 
    { key: "verification_reason", value: sanitizedReason },
    { key: "timestamp", value: Date.now().toString() },
    { key: "verified_on", value: Date.now().toString() }
  ];

  try {
    const { entityKey, txHash } = await client.createEntity({
      payload: encoder.encode(sanitizedReason),
      contentType: "text/plain",
      attributes: attributes,
      expiresIn: ExpirationTime.fromDays(durationDays),
    });

    console.log('DEBUG: Statement verification entity created:', entityKey);
    return { entityKey, txHash };
  } catch (e) {
    console.error('DEBUG: Statement verification creation failed:', e);
    throw new Error(`Failed to create statement verification: ${(e as Error).message}`);
  }
}

/**
 * Retrieves all project entities from the Arkiv network.
 */
export async function getProjectEntities(
  client: ArkivPublicClient, 
  projectName: string = "CivicCommit", 
  entityType: string = "statement"
): Promise<ArkivEntity[]> {
  try {
    console.log('DEBUG: Querying entities for project:', projectName);
    
    const query = client.buildQuery(); 
    const result = await query
      .where(eq("project", projectName))
      .where(eq("type", entityType))
      .withAttributes(true)
      .withPayload(true)
      .limit(50) 
      .fetch();

    let allEntities = [...result.entities];

    // Handle Pagination
    let currentResult = result;
    while (currentResult.hasNextPage()) {
      currentResult = await currentResult.next();
      allEntities = [...allEntities, ...currentResult.entities];
    }
    
    console.log('DEBUG: Found', allEntities.length, 'entities');
    
    const processedEntities = allEntities.map((entity: any) => {
      try {
        // FIX: Decode raw text payload directly
        const content = decodePayload(entity.payload);

        const { stringAnnotations, numericAnnotations } = mapAttributesToMetadata(entity.attributes || []);

        const owner = entity.owner || "unknown";

        return {
          entityKey: entity.key || entity.id, 
          content: content,
          metadata: {
            owner: owner,
            stringAnnotations,
            numericAnnotations
          }
        };
      } catch (e: any) {
        console.error(`Error processing entity ${entity.key}:`, e);
        return null;
      }
    });

    const validEntities = processedEntities.filter((e): e is ArkivEntity => e !== null);
    console.log('DEBUG: Successfully processed', validEntities.length, 'entities');
    return validEntities;
  } catch (e : any) {
    console.error("Error querying entities:", e);
    throw new Error(`Failed to query entities: ${e.message}`);
  }
}

/**
 * Query verifications for a specific statement
 */
export async function getStatementVerifications(
  client: ArkivPublicClient, 
  statementEntityKey: string
): Promise<ArkivEntity[]> {
  try {
    const query = client.buildQuery(); 
    const result = await query
      .where(eq("project", "CivicCommit"))
      .where(eq("type", "statement_verification"))
      .where(eq("statement_entity_key", statementEntityKey))
      .withAttributes(true)
      .withPayload(true)
      .fetch();

    
    return result.entities.map((entity: any) => {
        // FIX: Decode raw text payload directly
        const content = decodePayload(entity.payload);

        const { stringAnnotations, numericAnnotations } = mapAttributesToMetadata(entity.attributes || []);
        
        return {
          entityKey: entity.key,
          content: content,
          metadata: {
            owner: entity.owner,
            stringAnnotations,
            numericAnnotations
          }
        };
    });
  } catch (e) {
    console.error('Error querying statement verifications:', e);
    throw new Error(`Failed to query statement verifications: ${(e as Error).message}`);
  }
}

/**
 * Get the latest verification status for a statement
 */
export async function getStatementVerificationStatus(
  client: ArkivPublicClient, 
  statementEntityKey: string
): Promise<'verified' | 'rejected' | 'pending'> {
  // Logic remains the same, relying on getStatementVerifications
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
 * Submits a user verification request (called by user)
 */
export async function submitVerificationQuery(
  client: ArkivWalletClient, 
  walletAddress: string,
  role: string,
  durationDays: number,
  proofText?: string,
  proofIpfsHash?: string
): Promise<{ entityKey: string; txHash: string }> {
  
  console.log('DEBUG: submitVerificationQuery called with:', {
    walletAddress,
    role,
    durationDays
  });

  if (durationDays < 30 || durationDays > 365) {
    throw new Error('Duration must be between 30 and 365 days');
  }
  
  const content = sanitizeInput(proofText || `Role verification request for ${role}`);
  
  const attributes = [
    { key: "project", value: "CivicCommit" },
    { key: "type", value: "verification_query" },
    { key: "role", value: role },
    { key: "wallet_address", value: walletAddress },
    { key: "ipfs_hash", value: proofIpfsHash || "" },
    { key: "status", value: "pending" },
    { key: "timestamp", value: Date.now().toString() },
    { key: "expiry", value: (Date.now() + durationDays * 86400000).toString() },
    { key: "duration_days", value: durationDays.toString() }
  ];

  try {
    const { entityKey, txHash } = await client.createEntity({ 
      payload: encoder.encode(content), 
      contentType: "text/plain",
      attributes: attributes,
      expiresIn: ExpirationTime.fromDays(durationDays),
    });

    console.log('DEBUG: Verification entity creation successful:', entityKey);
    return { entityKey, txHash };
  } catch (e) {
    console.error('DEBUG: Verification entity creation failed:', e);
    throw new Error(`Failed to submit verification query: ${(e as Error).message}`);
  }
}

/**
 * Creates a user verification entity (called by verifier)
 */
export async function createUserVerification(
  client: ArkivWalletClient, 
  userWalletAddress: string,
  role: string,
  status: 'verified' | 'rejected',
  reason: string,
  durationDays: number = 365
): Promise<{ entityKey: string; txHash: string }> {
  
  if (!client.account) {
    throw new Error("WalletClient account is missing for createUserVerification.");
  }
  const verifierAddress = client.account.address;
  
  const attributes = [
    { key: "project", value: "CivicCommit" },
    { key: "type", value: "user_verification" },
    { key: "user_wallet_address", value: userWalletAddress },
    { key: "role", value: role },
    { key: "status", value: status },
    { key: "verifier_addr", value: verifierAddress }, 
    { key: "verification_reason", value: reason },
    { key: "timestamp", value: Date.now().toString() },
    { key: "verified_on", value: Date.now().toString() },
    { key: "expiry", value: (Date.now() + durationDays * 86400000).toString() },
    { key: "duration_days", value: durationDays.toString() }
  ];

  try {
    const { entityKey, txHash } = await client.createEntity({ 
      payload: encoder.encode(reason), 
      contentType: "text/plain",
      attributes: attributes,
      expiresIn: ExpirationTime.fromDays(durationDays),
    });

    return { entityKey, txHash };
  } catch (e) {
    throw new Error(`Failed to create user verification: ${(e as Error).message}`);
  }
}

/**
 * Get user's current verification status from user_verification entities
 */
export async function getUserVerificationStatus(
  client: ArkivPublicClient, 
  userWalletAddress: string
): Promise<ArkivEntity[]> {
  try {
    const query = client.buildQuery(); 
    const result = await query
      .where(eq("project", "CivicCommit"))
      .where(eq("type", "user_verification"))
      .where(eq("user_wallet_address", userWalletAddress))
      .withAttributes(true)
      .withPayload(true)
      .fetch();
    
    return result.entities.map((entity: any) => {
        // FIX: Decode raw text payload directly
        const content = decodePayload(entity.payload);

        const { stringAnnotations, numericAnnotations } = mapAttributesToMetadata(entity.attributes || []);
        
        return {
          entityKey: entity.key,
          content: content,
          metadata: {
            owner: entity.owner,
            stringAnnotations,
            numericAnnotations
          }
        };
    });
  } catch (e) {
    console.error('Error querying user verification:', e);
    throw new Error(`Failed to query user verification: ${(e as Error).message}`);
  }
}

/**
 * Get user's verified role (if any)
 */
export async function getUserVerifiedRole(
  client: ArkivPublicClient, 
  userWalletAddress: string
): Promise<string | null> {
  // Logic remains the same
  try {
    const verifications = await getUserVerificationStatus(client, userWalletAddress);
    
    // Get active verified verifications
    const activeVerifications = verifications.filter((verification: ArkivEntity) => {
      const status = verification.metadata?.stringAnnotations?.status;
      const expiry = verification.metadata?.numericAnnotations?.expiry;
      // Note: Arkiv handles actual entity expiry on chain, but we double check logic here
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
  client: ArkivPublicClient,
  status?: string
): Promise<ArkivEntity[]> {
  try {
    let queryBuilder = client.buildQuery()
      .where(eq("project", "CivicCommit"))
      .where(eq("type", "verification_query"))
      .withAttributes(true)
      .withPayload(true);
    
    if (status) {
      queryBuilder = queryBuilder.where(eq("status", status));
    }

    console.log('DEBUG: Querying verification queries with status:', status);
    const results = await queryBuilder.fetch();
    
    const processedEntities = results.entities.map((entity: any) => {
      try {
        // FIX: Decode raw text payload directly
        const content = decodePayload(entity.payload);

        const { stringAnnotations, numericAnnotations } = mapAttributesToMetadata(entity.attributes || []);
        
        return {
          entityKey: entity.key,
          content: content,
          metadata: {
            owner: entity.owner,
            stringAnnotations,
            numericAnnotations
          }
        };
      } catch (e) {
        console.error(`Error processing entity ${entity.key}:`, e);
        return null;
      }
    });

    return processedEntities.filter((entity: null) => entity !== null);
  } catch (e) {
    console.error('Error querying verification queries:', e);
    throw new Error(`Failed to query verification queries: ${(e as Error).message}`);
  }
}

/**
 * Query user verification entities (verifier decisions)
 */
export async function getUserVerifications(
  client: ArkivPublicClient,
  status?: string
): Promise<ArkivEntity[]> {
  try {
    let queryBuilder = client.buildQuery()
      .where(eq("project", "CivicCommit"))
      .where(eq("type", "user_verification"))
      .withAttributes(true)
      .withPayload(true);
    
    if (status) {
      queryBuilder = queryBuilder.where(eq("status", status));
    }

    console.log('DEBUG: Querying user verifications with status:', status);
    const results = await queryBuilder.fetch();
    
    const processedEntities = results.entities.map((entity: any) => {
      try {
        // FIX: Decode raw text payload directly
        const content = decodePayload(entity.payload);

        const { stringAnnotations, numericAnnotations } = mapAttributesToMetadata(entity.attributes || []);
        
        return {
          entityKey: entity.key,
          content: content,
          metadata: {
            owner: entity.owner,
            stringAnnotations,
            numericAnnotations
          }
        };
      } catch (e) {
        console.error(`Error processing entity ${entity.key}:`, e);
        return null;
      }
    });

    return processedEntities.filter((entity: null) => entity !== null);
  } catch (e) {
    console.error('Error querying user verifications:', e);
    throw new Error(`Failed to query user verifications: ${(e as Error).message}`);
  }
}


// ----------------------------------------------------------------------
// Sorting and Filtering Utilities (All rely on ArkivEntity type and are now clean)
// ----------------------------------------------------------------------

export function sortEntities(entities: ArkivEntity[], sortOrder: 'newest' | 'oldest'|'expiry-asc'|'expiry-desc' = 'newest') {
  return entities.sort((a, b) => {
    // FIX: Explicitly type 'entity' parameter as 'ArkivEntity' to resolve 'implicitly has an any type' errors
    const getTimestamp = (entity: ArkivEntity) => entity.metadata?.numericAnnotations?.timestamp || 0;
    const getExpiry = (entity: ArkivEntity) => entity.metadata?.numericAnnotations?.expiry || 0;

    const timestampA = getTimestamp(a);
    const timestampB = getTimestamp(b);
    const expiryA = getExpiry(a);
    const expiryB = getExpiry(b);

    switch(sortOrder) {
      case 'newest': return timestampB - timestampA;
      case 'oldest': return timestampA - timestampB;
      case 'expiry-asc': return expiryA - expiryB;
      case 'expiry-desc': return expiryB - expiryA;
      default: return timestampA - timestampB;
    }   
  });
}

export function filterEntitiesByRole(entities: ArkivEntity[], role: string) {
  return entities.filter((entity: ArkivEntity) => {
    return entity.metadata?.stringAnnotations?.role === role;
  });
}

export function filterEntitiesBySubmitter(entities: ArkivEntity[], submitterAddress: string) {
  return entities.filter((entity: ArkivEntity) => {
    const submitterAddr = entity.metadata?.stringAnnotations?.submitter_addr;
    return submitterAddr?.toLowerCase() === submitterAddress.toLowerCase();
  });
}

export function filterEntitiesByDateRange(entities: ArkivEntity[], beginDateStr: string, endDateStr: string) {
  try {
    const beginTimestamp = parseDateString(beginDateStr);
    const endTimestamp = parseDateString(endDateStr) + 86399999;

    if (beginTimestamp > endTimestamp) {
      throw new Error(`Begin date (${beginDateStr}) must be before or equal to end date (${endDateStr})`);
    }

    return entities.filter((entity: ArkivEntity) => {
      const entityTimestamp = entity.metadata?.numericAnnotations?.timestamp || 0;
      return entityTimestamp >= beginTimestamp && entityTimestamp <= endTimestamp;
    });
  } catch (error) {
    throw new Error(`Date range validation failed: ${(error as Error).message}`);
  }
}

/**
 * Filters statements by verification status
 */
export function filterStatementsByVerificationStatus(entities: ArkivEntity[], status: 'pending' | 'verified' | 'rejected') {
  return entities.filter((entity: ArkivEntity) => {
    return entity.metadata?.stringAnnotations?.verification_status === status;
  });
}

/**
 * Filters statements that are pending verification
 */
export function filterPendingStatements(entities: ArkivEntity[]): ArkivEntity[] {
  return filterStatementsByVerificationStatus(entities, 'pending');
}

/**
 * Filters statements that have been verified
 */
export function filterVerifiedStatements(entities: ArkivEntity[]): ArkivEntity[] {
  return filterStatementsByVerificationStatus(entities, 'verified');
}

/**
 * Filters statements that have been rejected
 */
export function filterRejectedStatements(entities: ArkivEntity[]): ArkivEntity[] {
  return filterStatementsByVerificationStatus(entities, 'rejected');
}