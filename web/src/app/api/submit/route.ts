import { NextRequest, NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);

interface SubmitRequest {
  statement: string;
  role: string;
  expiryDays: number;
  walletAddress: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: SubmitRequest = await request.json();
    const { statement, role, expiryDays, walletAddress } = body;

    // Validate required fields
    if (!statement || !role || !expiryDays || !walletAddress) {
      return NextResponse.json(
        { error: 'Missing required fields: statement, role, expiryDays, walletAddress' },
        { status: 400 }
      );
    }

    // Validate statement length
    if (statement.length < 10) {
      return NextResponse.json(
        { error: 'Statement must be at least 10 characters long' },
        { status: 400 }
      );
    }

    if (statement.length > 1000) {
      return NextResponse.json(
        { error: 'Statement must be less than 1000 characters long' },
        { status: 400 }
      );
    }

    // Validate expiry days
    if (expiryDays < 1 || expiryDays > 365) {
      return NextResponse.json(
        { error: 'Expiry days must be between 1 and 365' },
        { status: 400 }
      );
    }

    // Validate wallet address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) {
      return NextResponse.json(
        { error: 'Invalid wallet address format' },
        { status: 400 }
      );
    }

    // Get the path to the CLI script - go up from web/src/app/api/submit to the project root
    const projectRoot = path.join(process.cwd(), '..');
    const cliPath = path.join(projectRoot, 'dist', 'cli', 'cli.js');
    
    // Prepare the command to execute the CLI with proper escaping
    const escapedStatement = statement.replace(/"/g, '\\"');
    const command = `node "${cliPath}" submit -s "${escapedStatement}" -r ${role} -e ${expiryDays}`;

    console.log('Executing command:', command);
    console.log('Working directory:', projectRoot);

    // Execute the CLI command
    const { stdout, stderr } = await execAsync(command, {
      cwd: projectRoot,
      timeout: 30000, // 30 second timeout
      env: { ...process.env, NODE_ENV: 'production' }
    });

    if (stderr) {
      console.error('CLI stderr:', stderr);
    }

    console.log('CLI stdout:', stdout);

    // Check if the command was successful by looking for success indicators
    if (stdout.includes('Statement submitted!') || stdout.includes('submitted successfully')) {
      return NextResponse.json({
        success: true,
        message: 'Statement submitted successfully',
        walletAddress,
        details: stdout
      });
    } else {
      // Parse error from CLI output
      const errorMatch = stdout.match(/Error: (.+)/);
      const errorMessage = errorMatch ? errorMatch[1] : 'Unknown error occurred';
      
      return NextResponse.json({
        success: false,
        error: errorMessage,
        details: stdout
      }, { status: 500 });
    }

  } catch (error) {
    console.error('API Error:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('timeout')) {
        return NextResponse.json({
          success: false,
          error: 'Request timeout - the blockchain operation took too long'
        }, { status: 504 });
      }
      
      return NextResponse.json({
        success: false,
        error: error.message
      }, { status: 500 });
    }

    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}

// Handle other HTTP methods
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  );
}
