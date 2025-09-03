import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables from .env file
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export interface GolemConfig {
    nodeId: number;
    httpRpc: string;
    wsRpc: string;
    privateKeyFile: string;
    projectName: string;
}

function getEnvVar(key: string, defaultValue?: string): string {
    const value = process.env[key];
    if (!value && defaultValue === undefined) {
        throw new Error(`Environment variable ${key} is required but not set`);
    }
    return value || defaultValue!;
}

function getEnvVarAsNumber(key: string, defaultValue?: number): number {
    const value = getEnvVar(key, defaultValue?.toString());
    const num = parseInt(value, 10);
    if (isNaN(num)) {
        throw new Error(`Environment variable ${key} must be a valid number, got: ${value}`);
    }
    return num;
}

export const golemConfig: GolemConfig = {
    nodeId: getEnvVarAsNumber('GOLEM_NODE_ID', 60138453025),
    httpRpc: getEnvVar('GOLEM_HTTP_RPC', 'https://kaolin.holesky.golem-base.io/rpc'),
    wsRpc: getEnvVar('GOLEM_WS_RPC', 'wss://kaolin.holesky.golem-base.io/rpc/ws'),
    privateKeyFile: getEnvVar('PRIVATE_KEY_FILE', 'private.key'),
    projectName: getEnvVar('PROJECT_NAME', 'CivicCommit')
};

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
