'use client';
import { useState, useCallback } from 'react';
import { useGolemClient } from './useGolemClient';
import { submitStatement } from '../lib/arkiv-operations'; 

interface SubmissionResult {
  txHash: string;
  entityKey: string;
  timestamp: number;
}

export function useStatementSubmission() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transactionHash, setTransactionHash] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<SubmissionResult | null>(null);
  const { arkivWalletClient } = useGolemClient(); // Destructured WalletClient

  const reset = useCallback(() => {
    setIsSubmitting(false);
    setError(null);
    setTransactionHash(null);
    setSubmissionResult(null);
  }, []);

  const submit = async (
    statement: string, 
    role: string, 
    expiryDays: number, 
    author: string,
    ipfsHash?: string
  ): Promise<SubmissionResult> => {
    if (!arkivWalletClient) {
      throw new Error('Arkiv wallet client not initialized. Please connect your wallet.');
    }

    setIsSubmitting(true);
    setError(null);
    setTransactionHash(null);
    setSubmissionResult(null);

    try {
      const { entityKey, txHash } = await submitStatement(
        arkivWalletClient, 
        statement, 
        role, 
        expiryDays, 
        author, 
        ipfsHash
      );

      console.log('Submission successful, entityKey:', entityKey, 'txHash:', txHash);
      
      if (entityKey && txHash) {
        setTransactionHash(txHash);
        
        const result: SubmissionResult = {
          txHash,
          entityKey,
          timestamp: Date.now()
        };
        
        setSubmissionResult(result);
        return result;
      } else {
        throw new Error('Submission failed to return entity key or transaction hash.');
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Submission failed';
      console.error('Submission error:', errorMessage, err);
      setError(errorMessage);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    submit,
    isSubmitting,
    error,
    transactionHash,
    submissionResult,
    canSubmit: !!arkivWalletClient,
    reset
  };
}