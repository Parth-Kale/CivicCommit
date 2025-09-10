import * as fs from "fs"
import {
    createClient,
    type GolemBaseCreate,
    Annotation,
    Tagged,
    type AccountData,
    type GolemBaseClient,
    type CreateEntityReceipt
  } from "golem-base-sdk"

import { VALID_ROLES , isRoleValid, getRoleConfig, VALID_ROLE_IDS,validateStatementInput} from "../systems/roles.js";
import { golemConfig } from "../config/env.js";
import { parseDateString } from "../utils/dateValidation.js";

const encoder = new TextEncoder();
const decoder = new TextDecoder();

// Lazy initialization of client
let client: GolemBaseClient | null = null;

/**
 * Gets or initializes the Golem Base client with lazy loading.
 * The client is only created when first needed, improving startup performance.
 * 
 * @returns {Promise<GolemBaseClient>} The initialized Golem Base client
 * @throws {Error} If the private key file is not found or client creation fails
 * 
 * @example
 * ```typescript
 * const client = await getClient();
 * const address = await client.getOwnerAddress();
 * ```
 */
async function getClient(): Promise<GolemBaseClient> {
    if (client) {
        return client;
    }

    const filename = golemConfig.privateKeyFile;
    if (!fs.existsSync(filename)){
        throw new Error(`File "${filename}" not found. Please ensure the private key file exists.`);
    }

    const keyBytes = fs.readFileSync(filename);
    const key: AccountData = new Tagged("privatekey", keyBytes);

    client = await createClient(
        golemConfig.nodeId,
        key,
        golemConfig.httpRpc,
        golemConfig.wsRpc
    );

    return client;
}

/**
 * Submits a political statement to the Golem Base network.
 * Creates an entity with the statement text, role, and metadata annotations.
 * 
 * @param {string} statementText - The text content of the political statement
 * @param {string} role - The role of the submitter (must be a valid role from VALID_ROLE_IDS)
 * @param {number} expiryDays - Number of days until the statement expires
 * @param {string} [ipfsHash] - Optional IPFS hash for additional data storage
 * @returns {Promise<CreateEntityReceipt[]>} Array of entity creation receipts
 * @throws {Error} If statement submission fails or role is invalid
 * 
 * @example
 * ```typescript
 * const receipts = await submitStatement(
 *   "I support renewable energy initiatives",
 *   "citizen",
 *   30,
 *   "QmHash123..."
 * );
 * ```
 */
async function submitStatement(statementText: string, role: string, expiryDays: number, ipfsHash?: string): Promise<CreateEntityReceipt[]>{
    
    // Validate the statement input
    validateStatementInput(role, expiryDays);
    //Here we convert the expiry days number to BTL (Block Time to Live)
    const btl = expiryDays * 1440 * 30; // BTL lasts 2 sec so 1440 = 30sec * 60mins * 24 hours (to make a day)
    
    const golemClient = await getClient();
    
    const creates: GolemBaseCreate[] = [    
        {
            data: encoder.encode(statementText),    // Actual Data (or short summary if we use IPFS/Filecoin)
            btl: btl,
            stringAnnotations: [
                    new Annotation("project", golemConfig.projectName),   //Using this to gather all CivicCommit files together (Huge Database, unknown file address is a big no no :) 
                    new Annotation("role", role),
                    new Annotation("ipfs_hash", ipfsHash ?? ""),
                    new Annotation("submitter_addr", await golemClient.getOwnerAddress())
                ],
            numericAnnotations: [
                    new Annotation("timestamp", Date.now()),
                    new Annotation("expiry", Date.now() + expiryDays * 86400000) //Abosolute expiry timestapmp
                ]
        }
    ];

    try {
        const reciepts: CreateEntityReceipt[] = await golemClient.createEntities(creates);
        console.log(`Statement submitted!`);
        return reciepts;
    }
    catch(e){
        console.log(`Error: `);
        console.log((e as Error).message);
        throw new Error(`Failed to submit statement: ` + (e as Error).message);
    }
}

/**
 * Main function that runs when the app is executed directly.
 * Prints balance and fetches project entities for demonstration.
 * 
 * @returns {Promise<void>}
 * 
 * @example
 * ```typescript
 * await main();
 * ```
 */
async function main() {
    
    // Print out the balance

    console.log(" ");
    await printBalance();

    const entities = await getProjectEntities();

    //console.log('\nComplete data as JSON:');
    //console.log(JSON.stringify(entities, null, 2));

}

/**
 * Prints the current balance of the connected wallet address.
 * Displays balance in both Wei and Ether units.
 * 
 * @returns {Promise<void>}
 * @throws {Error} If balance retrieval fails
 * 
 * @example
 * ```typescript
 * await printBalance();
 * // Output: Balance for address 0x... (Wei, Eth):
 * //         1000000000000000000 Wei, 1 Eth
 * ```
 */
async function printBalance() {
    const golemClient = await getClient();
    const address = await golemClient.getOwnerAddress();

    const balanceWei = await golemClient.getRawClient().httpClient.getBalance({
        address: address,
        blockTag: 'latest'
    });

    console.log(`\nBalance for address ${address} (Wei, Eth):`);
    console.log(`${balanceWei} Wei, ${balanceWei / 10n ** 18n} Eth \n`);
}

/**
 * Retrieves all project entities from the Golem Base network.
 * Queries entities with the project annotation matching the configured project name.
 * 
 * @returns {Promise<any[]>} Array of processed entities with metadata
 * @throws {Error} If entity querying fails
 * 
 * @example
 * ```typescript
 * const entities = await getProjectEntities();
 * console.log(`Found ${entities.length} entities`);
 * ```
 */
async function getProjectEntities() {
    try {
        const golemClient = await getClient();
        // Query with proper quoted syntax
        const results = await golemClient.queryEntities(`project="${golemConfig.projectName}"`);
        
        // Process results asynchronously
        const processedEntities = await Promise.all(
            results.map(async (entity) => {
                try {
                    const metadata = await golemClient.getEntityMetaData(entity.entityKey);
                    return {
                        entityKey: entity.entityKey,
                        content: decoder.decode(entity.storageValue),
                        metadata: {
                            expiresAtBlock: metadata.expiresAtBlock,
                            owner: metadata.owner,
                            stringAnnotations: metadata.stringAnnotations,
                            numericAnnotations: metadata.numericAnnotations
                        }
                    };
                } catch (e) {
                    console.error(`Error processing entity ${entity.entityKey}:`, e);
                    return {
                        entityKey: entity.entityKey,
                        content: decoder.decode(entity.storageValue),
                        error: (e as Error).message
                    };
                }
            })
        );

        return processedEntities.filter(e => !e.error);
    } catch (e) {
        console.error("Error querying entities:", e);
        return [];
    }
}

/**
 * Sorts entities by various criteria including timestamp and expiry date.
 * 
 * @param {any[]} entities - Array of entities to sort
 * @param {'newest' | 'oldest' | 'expiry-asc' | 'expiry-desc'} [sortOrder='newest'] - Sort order preference
 * @returns {any[]} Sorted array of entities
 * 
 * @example
 * ```typescript
 * const sortedEntities = sortEntities(entities, 'oldest');
 * const newestFirst = sortEntities(entities, 'newest');
 * ```
 */
function sortEntities(entities: any[], sortOrder: 'newest' | 'oldest'|'expiry-asc'|'expiry-desc' = 'newest'){
    return entities.sort((a, b) => {
        const getTimestamp = (entity: any) => {
            const timestampAnnotation = entity.metadata.numericAnnotations?.find( (ann: any) => ann.key === 'timestamp');
            return timestampAnnotation ? timestampAnnotation.value : 0;
        };

        const getExpiry = (entity: any) => {
            const expiryAnnotation = entity.metadata.numericAnnotations?.find( (ann: any) => ann.key === 'expiry');
            return expiryAnnotation ? expiryAnnotation.value : 0;
        };


        const timestampA = getTimestamp(a);
        const timestampB = getTimestamp(b);
        const expiryA = getExpiry(a);
        const expiryB = getExpiry(b);

        switch(sortOrder){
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
 * 
 * @param {any[]} entities - Array of entities to filter
 * @param {string} role - Role to filter by (case-sensitive)
 * @returns {any[]} Filtered array of entities matching the role
 * 
 * @example
 * ```typescript
 * const citizenStatements = filterEntitiesByRole(entities, 'citizen');
 * const politicianStatements = filterEntitiesByRole(entities, 'politician');
 * ```
 */
function filterEntitiesByRole(entities: any[], role: string) {
    return entities.filter(entity => {
        const roleAnnotation = entity.metadata?.stringAnnotations?.find(
            (ann: any) => ann.key === 'role'
        );
        return roleAnnotation?.value === role;
    });
}

/**
 * Filters entities by submitter address (case-insensitive).
 * 
 * @param {any[]} entities - Array of entities to filter
 * @param {string} submitterAddress - Submitter address to filter by
 * @returns {any[]} Filtered array of entities from the specified submitter
 * 
 * @example
 * ```typescript
 * const myStatements = filterEntitiesBySubmitter(entities, '0x1234...');
 * ```
 */
function filterEntitiesBySubmitter(entities: any[], submitterAddress: string) {
    return entities.filter(entity => {
        const submitterAnnotation = entity.metadata?.stringAnnotations.find(
            (ann: any) => ann.key === 'submitter_addr'
        );
        return submitterAnnotation?.value?.toLowerCase() === submitterAddress.toLowerCase();
    });
}

/**
 * Filters entities by date range using dd-mm-yyyy format.
 * Includes comprehensive date validation and handles edge cases.
 * 
 * @param {any[]} entities - Array of entities to filter
 * @param {string} beginDateStr - Start date in dd-mm-yyyy format
 * @param {string} endDateStr - End date in dd-mm-yyyy format
 * @returns {any[]} Filtered array of entities within the date range
 * @throws {Error} If date validation fails or date range is invalid
 * 
 * @example
 * ```typescript
 * const recentStatements = filterEntitiesByDateRange(entities, '01-01-2023', '31-12-2023');
 * ```
 */
function filterEntitiesByDateRange(entities: any[], beginDateStr: string, endDateStr: string) {
    try {
        const beginTimestamp = parseDateString(beginDateStr);
        // Add 23 hours, 59 minutes, 59 seconds, and 999 milliseconds to the end date to include the whole day
        const endTimestamp = parseDateString(endDateStr) + 86399999; 

        // Validate that begin date is before end date
        if (beginTimestamp > endTimestamp) {
            throw new Error(`Begin date (${beginDateStr}) must be before or equal to end date (${endDateStr})`);
        }

        return entities.filter(entity => {
            const timestampAnnotation = entity.metadata?.numericAnnotations?.find(
                (ann: any) => ann.key === 'timestamp'
            );
            if (!timestampAnnotation) {
                return false;
            }
            const entityTimestamp = Number(timestampAnnotation.value);
            return entityTimestamp >= beginTimestamp && entityTimestamp <= endTimestamp;
        });
    } catch (error) {
        // Re-throw validation errors with clear messages
        throw new Error(`Date range validation failed: ${(error as Error).message}`);
    }
}

/**
 * Checks if the private key file exists without throwing an error.
 * Useful for CLI commands that need to verify setup before attempting operations.
 * 
 * @returns {boolean} True if the private key file exists, false otherwise
 * 
 * @example
 * ```typescript
 * if (hasPrivateKey()) {
 *   console.log('Private key found');
 * } else {
 *   console.log('Private key missing');
 * }
 * ```
 */
function hasPrivateKey(): boolean {
    const filename = golemConfig.privateKeyFile;
    return fs.existsSync(filename);
}

main();

export { submitStatement, getProjectEntities, sortEntities, filterEntitiesByRole, filterEntitiesBySubmitter, filterEntitiesByDateRange, hasPrivateKey };