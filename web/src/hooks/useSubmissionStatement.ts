'use client';
import { useState, useCallback } from 'react';
import { useGolemClient } from './useGolemClient';
import { submitStatement } from '../lib/golem-operations';

interface SubmissionResult {
  receipts: any[];
  entityKey: string;
  timestamp: number;
}

export function useStatementSubmission() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transactionHash, setTransactionHash] = useState<string | null>(null);
  const [submissionResult, setSubmissionResult] = useState<SubmissionResult | null>(null);
  const { golemClient } = useGolemClient();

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
    if (!golemClient) {
      throw new Error('Golem client not initialized. Please connect your wallet.');
    }

    setIsSubmitting(true);
    setError(null);
    setTransactionHash(null);
    setSubmissionResult(null);

    try {
      const receipts = await submitStatement(
        golemClient, 
        statement, 
        role, 
        expiryDays, 
        author, 
        ipfsHash
      );

      console.log(receipts);
      
      console.log('Submission successful, receipts:', receipts);
      
      if (receipts && receipts.length > 0) {
        const entityKey = receipts[0].entityKey;
        setTransactionHash(entityKey);
        
        const result: SubmissionResult = {
          receipts,
          entityKey,
          timestamp: Date.now()
        };
        
        setSubmissionResult(result);
        return result;
      } else {
        throw new Error('No receipts returned from transaction');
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
    canSubmit: !!golemClient,
    reset
  };
}