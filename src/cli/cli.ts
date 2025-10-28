
import { program } from 'commander';
import  { submitStatement, getProjectEntities, sortEntities, filterEntitiesByRole, filterEntitiesBySubmitter, filterEntitiesByDateRange, hasPrivateKey } from '../core/app.js';
import { VALID_ROLES , isRoleValid, getRoleConfig, VALID_ROLE_IDS} from "../systems/roles.js";
import { validateDateRange } from "../utils/dateValidation.js";

/**
 * CivicCommit CLI Application
 * 
 * A command-line interface for managing political statements on the Golem Base network.
 * Provides commands for submitting, listing, and managing political statements with
 * various filtering and sorting options.
 * 
 * @example
 * ```bash
 * # Submit a new statement
 * npm run cli submit -s "I support renewable energy" -r citizen
 * 
 * # List all statements
 * npm run cli list
 * 
 * # List statements with filters
 * npm run cli list -r citizen --sort newest
 * ```
 */

program
    .name('civic-commit')
    .description('CLI for CivicCommit')
    .version('0.0.2a');

/**
 * Submit Command
 * 
 * Submits a new political statement to the Golem Base network.
 * Validates the role and creates an entity with the statement content.
 */
program
    .command('submit')
    .description('Submit a new political statement')
    .requiredOption('-s, --statement <text>', 'The statement text to submit')
    .requiredOption('-r, --role <role>', `Role of the submitter (choices: ${VALID_ROLE_IDS.join(', ')})`)
    .option('-e, --expiry <days>', 'Days until expiry', '30')
    .option('-i, --ipfs <hash>', 'IPFS hash for additional data')
    .action(async (options) => {
    try {
        if (!isRoleValid(options.role)) {
        throw new Error(`Invalid role. Valid roles are: ${VALID_ROLE_IDS.join(', ')}`);
        }
        
        const roleConfig = getRoleConfig(options.role);
        const expiryDays = parseInt(options.expiry);
        console.log(`Submitting statement: "${options.statement}"`);
        console.log(`Role: ${options.role}, Expiry: ${expiryDays} days`);
        
        const receipts = await submitStatement(
            options.statement,
            options.role,
            expiryDays,
            options.ipfs
        );

        if (receipts.length > 0) {
            console.log('\nSuccess! Statement submitted with the following details:');
            receipts.forEach(receipt => {
            console.log(`Entity ID: ${receipt.entityKey}`);
            console.log(`Expires at block: ${receipt.expirationBlock}`);
            });
        } else {
            console.log('Failed to submit statement.');
        }
        } catch (error) {
        const errorMessage = (error as Error).message;
        if (errorMessage.includes('private.key') || errorMessage.includes('not found')) {
            console.error('Error: Private key file not found.');
            console.error('Please ensure that "private.key" exists in the current directory.');
            console.error('This file is required for authentication with the Golem Base network.');
        } else {
            console.error('Error submitting statement:', errorMessage);
        }
        process.exit(1);
        }
  });

/**
 * List Command
 * 
 * Lists all CivicCommit statements with optional filtering and sorting.
 * Supports filtering by role, submitter address, and date range.
 * Can output results in JSON format or formatted text.
 */
program
  .command('list')
  .description('List all CivicCommit statements')
  .option('-j, --json', 'Output as JSON')
  .option('-r, --role <role>', 'Filter by role')
  .option('-s, --submitter <address>', 'Filter by Submitter Address')
  .option('-o, --sort <order>', 'Sort order (newest,oldest,expiry-asc,expiry-desc)', 'newest')
  .option('-b, --begin-date <date>', 'Filter by start date (dd-mm-yyyy)')
  .option('-e, --end-date <date>', 'Filter by end date (dd-mm-yyyy)')
  .action(async (options) => {
    try {
      console.log('Fetching CivicCommit statements...');
      const entities = await getProjectEntities();

      if (entities.length === 0) {
        console.log('No statements found.');
        return;
      }

      
    let filteredEntities = entities;
    // Apply filters in sequence to progressively narrow results
    // Order matters: date range first (most restrictive), then role, then submitter
    
    // Step 1: Filter by date range if both dates provided

    if (options.beginDate && options.endDate) {
      // Validate date range before filtering
      const dateValidation = validateDateRange(options.beginDate, options.endDate);
      if (!dateValidation.isValid) {
        throw new Error(dateValidation.error);
      }
      filteredEntities = filterEntitiesByDateRange(filteredEntities, options.beginDate, options.endDate);
    } else if (options.beginDate || options.endDate) {
      throw new Error('Both --begin-date and --end-date must be provided for date range filtering.');
    }

     if (options.json) {
      console.log(JSON.stringify(filteredEntities, null, 2));
    } else {
// Step 2: Filter by role (narrows down to specific user types)
    if (options.role) {
      filteredEntities = filterEntitiesByRole(filteredEntities, options.role);
    }

    if (options.submitter) {
      filteredEntities = filterEntitiesBySubmitter(filteredEntities, options.submitter);
    }
    
    if (options.sort) {
      const validSortOrders = ['newest', 'oldest', 'expiry-asc', 'expiry-desc'];
      if (!validSortOrders.includes(options.sort)) {
        throw new Error(`Invalid sort order. Use one of : ${validSortOrders.join(', ')}`);
      }
      filteredEntities = sortEntities(filteredEntities, options.sort);
    }


        console.log(`\nFound ${filteredEntities.length} statement(s):\n`);
        // Display each entity with formatted output
        filteredEntities.forEach((entity, index) => {
          // Extract metadata annotations for display
          // Annotations are key-value pairs stored with each entity
          const roleAnnotation = entity.metadata?.stringAnnotations?.find(ann => ann.key === 'role');
          const expiryAnnotation = entity.metadata?.numericAnnotations?.find(ann => ann.key === 'expiry');
          const timestampAnnotation = entity.metadata?.numericAnnotations?.find(ann => ann.key === 'timestamp');
          const submitterAnnotation = entity.metadata?.stringAnnotations?.find(ann => ann.key === 'submitter_addr');

          // Display basic entity information
          console.log(`${index + 1}. Statement: "${entity.content}"`);
          console.log(`   Entity ID: ${entity.entityKey}`);
          console.log(`   Role: ${roleAnnotation?.value || 'Unknown'}`);
          console.log(`   Submitter: ${submitterAnnotation?.value || 'Unknown'}`);

          // Format and display submission date (dd-mm-yyyy format)
          if (timestampAnnotation) {
            const submissionDate = new Date(Number(timestampAnnotation.value));
            const day = String(submissionDate.getDate()).padStart(2, '0');
            const month = String(submissionDate.getMonth() + 1).padStart(2, '0');
            const year = submissionDate.getFullYear();
            console.log(`   Submitted on: ${day}-${month}-${year}`);
          } else {
            console.log(`   Submitted on: Unknown`);
          }

          // Display blockchain expiry information
          console.log(`   Expires at block: ${entity.metadata?.expiresAtBlock ?? 'Unknown'}`);

          // Format and display expiry date (dd-mm-yyyy format)
          if (expiryAnnotation) {
            const expiryDate = new Date(Number(expiryAnnotation.value));
            const day = String(expiryDate.getDate()).padStart(2, '0');
            const month = String(expiryDate.getMonth() + 1).padStart(2, '0');
            const year = expiryDate.getFullYear();
            console.log(`   Expiry date: ${day}-${month}-${year}`);
          } else{
            console.log("   Expiry date : Unknown");
          }

          // Add blank line between entries for readability
          console.log('');
        });
      }
    } catch (error) {
      const errorMessage = (error as Error).message;

      // Check for missing private key file - the most common setup issue
      // This error occurs when users haven't configured authentication
      if (errorMessage.includes('private.key') || errorMessage.includes('not found')) {
          console.error('Error: Private key file not found.');
          console.error('Please ensure that "private.key" exists in the current directory.');
          console.error('This file is required for authentication with the Golem Base network.');
      } else {
          console.error('Error fetching statements:', errorMessage);
      }
      // Exit with error code to indicate failure to shell/CI systems
      process.exit(1);
    }

  });

/**
 * Roles Command
 * 
 * Lists all unique roles found in submitted statements.
 * Useful for understanding what types of roles are being used in the system.
 */
program
  .command('roles')
  .description('List unique roles from submitted statements')
  .action(async () => {
    try {
      const entities = await getProjectEntities();
      const roles = new Set<string>();


    if (entities.length === 0) {
      console.log('No roles found in submitted statements.');
      return;
    }

      
      entities.forEach(entity => {
        const roleAnnotation = entity.metadata?.stringAnnotations?.find(ann => ann.key === 'role');
        if (roleAnnotation?.value) {
          roles.add(roleAnnotation.value);
        }
      });

      if (roles.size === 0) {
        console.log('No roles found in submitted statements.');
      } else {
        console.log('Available roles:');
        Array.from(roles).sort().forEach(role => {
          console.log(`  - ${role}`);
        });
      }
    } catch (error) {
      const errorMessage = (error as Error).message;
      if (errorMessage.includes('private.key') || errorMessage.includes('not found')) {
          console.error('Error: Private key file not found.');
          console.error('Please ensure that "private.key" exists in the current directory.');
          console.error('This file is required for authentication with the Golem Base network.');
      } else {
          console.error('Error fetching roles:', errorMessage);
      }
      process.exit(1);
    }
  });

/**
 * Check Key Command
 * 
 * Verifies if the private key file exists and is accessible.
 * Useful for troubleshooting authentication issues.
 */
program
  .command('check-key')
  .description('Check if private key file exists')
  .action(() => {
    if (hasPrivateKey()) {
      console.log('✓ Private key file found');
      console.log('The private.key file exists and can be used for authentication.');
    } else {
      console.log('✗ Private key file not found');
      console.log('Please ensure that "private.key" exists in the current directory.');
      console.log('This file is required for authentication with the Golem Base network.');
      process.exit(1);
    }
  });

// Parse command line arguments
program.parse();