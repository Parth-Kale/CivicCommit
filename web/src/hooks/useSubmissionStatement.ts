'use client';
import { useState } from 'react';
import { useGolemClient } from './useGolemClient';
import { submitStatement } from '../lib/golem-operations';

export function useStatementSubmission() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transactionHash, setTransactionHash] = useState<string | null>(null);
  const { golemClient } = useGolemClient();

  const submit = async (statement: string, role: string, expiryDays: number, ipfsHash?: string) => {
    if (!golemClient) {
      throw new Error('Golem client not initialized. Please connect your wallet.');
    }

    setIsSubmitting(true);
    setError(null);
    setTransactionHash(null);

    try {
      const receipts = await submitStatement(golemClient, statement, role, expiryDays, ipfsHash);
      console.log(receipts);
      
      if (receipts && receipts.length > 0) {
        setTransactionHash(receipts[0].entityKey);
      }
      
      return receipts;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Submission failed';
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
    canSubmit: !!golemClient
  };
}