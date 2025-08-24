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

import { VALID_ROLES , isRoleValid, getRoleConfig, VALID_ROLE_IDS} from "./systems/roles.js";


const filename = "private.key"; // This is only for dev purposes and will be replcaed in Phase 2
if (!fs.existsSync(filename)){
   console.log(`File "${filename}" not found. Aborting.` );
   process.exit(0);
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const keyBytes = fs.readFileSync(filename);
const key: AccountData = new Tagged("privatekey", keyBytes);

const client: GolemBaseClient = await createClient(
    60138453025, //This is the ID of the Node
    key, // The key (will replace this with actual wallet key later in Phase 2)
    'https://kaolin.holesky.golem-base.io/rpc', // The http address
    'wss://kaolin.holesky.golem-base.io/rpc/ws'  // The web socket address
)

async function submitStatement(statementText: string, role: string, expiryDays: number, ipfsHash?: string): Promise<CreateEntityReceipt[]>{
    
    //Stuff to check if the roleis valid or not
    if (!isRoleValid(role)) {
        throw new Error(`Invalid role. Valid roles are: ${VALID_ROLE_IDS.join(', ')}`);
      }
    
      // Get role-specific rules
      const roleConfig = getRoleConfig(role);
      
      // Validate expiry for the specific role
      if (expiryDays < roleConfig.minExpiryDays) {
        throw new Error(`${roleConfig.label} pledges require minimum ${roleConfig.minExpiryDays} day duration`);
      }

    //Here we convert the expiry days number to BTL (Block Time to Live) (NEEDS CLARIFICATION!!!!!!)
    const btl = expiryDays * 1440 * 30; // BTL lasts 2 sec so 1440 = 30sec * 60mins * 24 hours (to make a day)
    
    
    const creates: GolemBaseCreate[] = [
        {
            data: encoder.encode(statementText),    // Actual Data (or short summary if we use IPFS/Filecoin)
            btl: btl,
            stringAnnotations: [
                    new Annotation("project", "CivicCommit"),   //Using this to gather all CivicCommit files together (Huge Database, unknown file address is a big no no :) 
                    new Annotation("role", role),
                    new Annotation("ipfs_hash", ipfsHash ?? ""),
                    new Annotation("submitter_addr", await client.getOwnerAddress())
                ],
            numericAnnotations: [
                    new Annotation("timestamp", Date.now()),
                    new Annotation("expiry", Date.now() + expiryDays * 86400000) //Abosolute expiry timestapmp
                ]
        }
    ];

    try {
        const reciepts: CreateEntityReceipt[] = await client.createEntities(creates);
        console.log(`Statement submitted!`);
        return reciepts;
    }
    catch(e){
        console.log(`Error: `);
        console.log((e as Error).message);
    }

    return [];
}

//Function to store the entity key (Redundant currently)
// This function exists only to save the keys in a json, was used for some testing.

async function saveEntityKey(entityKey: string){
    const file = "statementKeys.json";
    //console.log("saving entityKey");
    let keys: string[] = [];

    if (fs.existsSync(file)){
        keys = JSON.parse(fs.readFileSync(file, "utf-8"));
    }

    if(!keys.includes(entityKey)){
        keys.push(entityKey);
        fs.writeFileSync(file, JSON.stringify(keys,null,2));
    }
}

async function main() {
    
    // Print out the balance

    printBalance();

    const entities = await getProjectEntities();

    //console.log('\nComplete data as JSON:');
    //console.log(JSON.stringify(entities, null, 2));

}

async function printBalance() {
    const address = await client.getOwnerAddress();

    const balanceWei = await client.getRawClient().httpClient.getBalance({
        address: address,
        blockTag: 'latest'
    });

    console.log(`Balance for address ${address} (Wei, Eth):`);
    console.log(`${balanceWei} Wei, ${balanceWei / 10n ** 18n} Eth \n`);
}


async function getProjectEntities() {
    try {
        // Query with proper quoted syntax
        const results = await client.queryEntities('project="CivicCommit"');
        
        // Process results asynchronously
        const processedEntities = await Promise.all(
            results.map(async (entity) => {
                try {
                    const metadata = await client.getEntityMetaData(entity.entityKey);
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

main();


export { submitStatement, getProjectEntities, saveEntityKey, sortEntities };