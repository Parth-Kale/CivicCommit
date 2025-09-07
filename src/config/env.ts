import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

/**
 * Configuration interface for Golem Base client settings.
 * Contains all configurable parameters for connecting to the Golem Base network.
 */
export interface GolemConfig {
    /** Node ID for the Golem Base network */
    nodeId: number;
    /** HTTP RPC endpoint URL */
    httpRpc: string;
    /** WebSocket RPC endpoint URL */
    wsRpc: string;
    /** Path to the private key file */
    privateKeyFile: string;
    /** Project name used in entity annotations */
    projectName: string;
}

/**
 * Retrieves an environment variable with optional default value.
 * Throws an error if the variable is required but not set.
 * 
 * @param {string} key - Environment variable name
 * @param {string} [defaultValue] - Default value if environment variable is not set
 * @returns {string} The environment variable value or default value
 * @throws {Error} If the environment variable is required but not set
 * 
 * @example
 * ```typescript
 * const rpcUrl = getEnvVar('GOLEM_HTTP_RPC', 'https://default.rpc.url');
 * const requiredVar = getEnvVar('REQUIRED_VAR'); // Throws if not set
 * ```
 */
function getEnvVar(key: string, defaultValue?: string): string {
    const value = process.env[key];
    if (!value && defaultValue === undefined) {
        throw new Error(`Environment variable ${key} is required but not set`);
    }
    return value || defaultValue!;
}

/**
 * Retrieves an environment variable as a number with optional default value.
 * Validates that the value is a valid number and throws an error if not.
 * 
 * @param {string} key - Environment variable name
 * @param {number} [defaultValue] - Default value if environment variable is not set
 * @returns {number} The environment variable value as a number
 * @throws {Error} If the environment variable is not a valid number
 * 
 * @example
 * ```typescript
 * const nodeId = getEnvVarAsNumber('GOLEM_NODE_ID', 60138453025);
 * ```
 */
function getEnvVarAsNumber(key: string, defaultValue?: number): number {
    const value = getEnvVar(key, defaultValue?.toString());
    const num = parseInt(value, 10);
    if (isNaN(num)) {
        throw new Error(`Environment variable ${key} must be a valid number, got: ${value}`);
    }
    return num;
}

/**
 * Golem Base configuration object with default values.
 * Loads configuration from environment variables with sensible defaults.
 * 
 * @example
 * ```typescript
 * console.log(`Node ID: ${golemConfig.nodeId}`);
 * console.log(`RPC URL: ${golemConfig.httpRpc}`);
 * ```
 */
export const golemConfig: GolemConfig = {
    nodeId: getEnvVarAsNumber('GOLEM_NODE_ID', 60138453025),
    httpRpc: getEnvVar('GOLEM_HTTP_RPC', 'https://kaolin.holesky.golem-base.io/rpc'),
    wsRpc: getEnvVar('GOLEM_WS_RPC', 'wss://kaolin.holesky.golem-base.io/rpc/ws'),
    privateKeyFile: getEnvVar('PRIVATE_KEY_FILE', 'private.key'),
    projectName: getEnvVar('PROJECT_NAME', 'CivicCommit')
};

/**
 * Validates that all required environment variables are set.
 * Checks for critical configuration values and provides helpful error messages.
 * 
 * @returns {void}
 * @throws {Error} If required environment variables are missing
 * 
 * @example
 * ```typescript
 * try {
 *   validateConfig();
 *   console.log('Configuration is valid');
 * } catch (error) {
 *   console.error('Configuration error:', error.message);
 * }
 * ```
 */
export function validateConfig(): void {
    // Validate that required environment variables are set
    try {
        getEnvVar('GOLEM_NODE_ID');
        getEnvVar('GOLEM_HTTP_RPC');
        getEnvVar('GOLEM_WS_RPC');
    } catch (error) {
        console.error('Configuration error:', (error as Error).message);
        console.error('Please check your .env file or environment variables.');
        process.exit(1);
    }
}
