
  import { program } from 'commander';
  import { submitStatement, getProjectEntities, sortEntities} from '../app.js';
  import { VALID_ROLES , isRoleValid, getRoleConfig, VALID_ROLE_IDS} from "../systems/roles.js";


  program
    .name('civic-commit')
    .description('CLI for CivicCommit')
    .version('0.0.1a');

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
          console.error('Error submitting statement:', (error as Error).message);
          process.exit(1);
          }
    });

  program
    .command('list')
    .description('List all CivicCommit statements')
    .option('-j, --json', 'Output as JSON')
    .option('-r, --role <role>', 'Filter by role')
    .option('-s, --submitter <address>', 'Filter by Submitter Address')
    .option('-o, --sort <order>', 'Sort order (newest,oldest,expiry-asc,expiry-desc)', 'newest')
    .action(async (options) => {
      try {
        console.log('Fetching CivicCommit statements...');
        const entities = await getProjectEntities();

        if (entities.length === 0) {
          console.log('No statements found.');
          return;
        }

        let filteredEntities = entities;
        if (options.role) {
          filteredEntities = entities.filter(entity => {
            const roleAnnotation = entity.metadata?.stringAnnotations?.find(
              ann => ann.key === 'role'
            );
            return roleAnnotation?.value === options.role;
          });
        }

        if (options.submitter) {
          filteredEntities = filteredEntities.filter(entity => {
            const submitterAnnotation = entity.metadata?.stringAnnotations.find(
              ann => ann.key === 'submitter_addr'
            );
            return submitterAnnotation?.value?.toLowerCase() === options.submitter.toLowerCase();
          });
        }

        if (options.sort) {
          const validSortOrders = ['newest', 'oldest', 'expiry-asc', 'expiry-desc'];
          if (!validSortOrders.includes(options.sort)) {
            throw new Error(`Invalid sort order. Use one of : ${validSortOrders.join(', ')}`);
          }
          filteredEntities = sortEntities(filteredEntities, options.sort);
        }

        if (options.json) {
          console.log(JSON.stringify(filteredEntities, null, 2));
        } else {

      let filteredEntities = entities;
      if (options.role) {
        filteredEntities = filterEntitiesByRole(filteredEntities, options.role);
      }

      if (options.submitter) {
        filteredEntities = filterEntitiesBySubmitter(filteredEntities, options.submitter);
      }


          console.log(`\nFound ${filteredEntities.length} statement(s):\n`);
          
          filteredEntities.forEach((entity, index) => {
            const roleAnnotation = entity.metadata?.stringAnnotations?.find(ann => ann.key === 'role');
            const expiryAnnotation = entity.metadata?.numericAnnotations?.find(ann => ann.key === 'expiry');
            const timestampAnnotation = entity.metadata?.numericAnnotations?.find(ann => ann.key === 'timestamp');
            const submitterAnnotation = entity.metadata?.stringAnnotations?.find(ann => ann.key === 'submitter_addr');

            console.log(`${index + 1}. Statement: "${entity.content}"`);
            console.log(`   Entity ID: ${entity.entityKey}`);
            console.log(`   Role: ${roleAnnotation?.value || 'Unknown'}`);
            console.log(`   Submitter: ${submitterAnnotation?.value || 'Unknown'}`);

            if (timestampAnnotation) {
              const submissionDate = new Date(Number(timestampAnnotation.value));
              const day = String(submissionDate.getDate()).padStart(2, '0');
              const month = String(submissionDate.getMonth() + 1).padStart(2, '0');
              const year = submissionDate.getFullYear();
              console.log(`   Submitted on: ${day}-${month}-${year}`);
            } else {
              console.log(`   Submitted on: Unknown`);
            }


            console.log(`   Expires at block: ${entity.metadata?.expiresAtBlock ?? 'Unknown'}`);
            if (expiryAnnotation) {
              const expiryDate = new Date(Number(expiryAnnotation.value));
              const day = String(expiryDate.getDate()).padStart(2, '0');
              const month = String(expiryDate.getMonth() + 1).padStart(2, '0');
              const year = expiryDate.getFullYear();
              console.log(`   Expiry date: ${day}-${month}-${year}`);
            } else{
              console.log("   Expiry date : Unknown");
            }
            console.log('');
          });
        }
      } catch (error) {
        console.error('Error fetching statements:', (error as Error).message);
        process.exit(1);
      }

    });

  //Temporary roles till proper implementation
  program
    .command('roles')
    .description('List unique roles from submitted statements')
    .action(async () => {
      try {
        const entities = await getProjectEntities();
        const roles = new Set<string>();


      if (options.beginDate && options.endDate) {
        // Basic date format validation (dd-mm-yyyy)
        const dateRegex = /^\d{2}-\d{2}-\d{4}$/;
        if (!dateRegex.test(options.beginDate) || !dateRegex.test(options.endDate)) {
          throw new Error('Invalid date format. Please use dd-mm-yyyy.');
        }
        filteredEntities = filterEntitiesByDateRange(filteredEntities, options.beginDate, options.endDate);
      } else if (options.beginDate || options.endDate) {
        throw new Error('Both --begin-date and --end-date must be provided for date range filtering.');
      }

      if (options.json) {
        console.log(JSON.stringify(filteredEntities, null, 2));
      } else {

        console.log(`\nFound ${filteredEntities.length} statement(s):\n`);

        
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
        console.error('Error fetching roles:', (error as Error).message);
        process.exit(1);
      }
    });

  // Parse command line arguments
  program.parse();