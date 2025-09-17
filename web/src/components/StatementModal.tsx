'use client';

import React from 'react';

const roleLabels = {
  politician: "Politician",
  organization: "Organization",
  dev: "Developer",
  citizen: "Citizen",
  activist: "Activist"
};

const roleColors = {
  politician: "bg-purple-100 text-purple-800",
  organization: "bg-blue-100 text-blue-800",
  dev: "bg-green-100 text-green-800",
  citizen: "bg-yellow-100 text-yellow-800",
  activist: "bg-red-100 text-red-800"
};

interface StatementModalProps {
  statement: any;
  isOpen: boolean;
  onClose: () => void;
}

const StatementModal: React.FC<StatementModalProps> = ({ statement, isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 backdrop-blur-3xl flex items-center justify-center z-50 p-4">
      <div className="modal-container modal-pop max-w-2xl w-full max-h-[90vh]">
        <div className="modal-content overflow-y-auto bg-white rounded-2xl shadow-elegant border-glow">
          <div className="p-6">
            <div className="flex justify-between items-start mb-6">
              <h2 className="text-2xl md:text-3xl font-bold text-black">Statement Details</h2>
              <button
                onClick={onClose}
                className="text-gray-500 hover:text-gray-700 text-2xl transition-colors duration-200"
              >
                &times;
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Statement</h3>
                <p className="text-gray-800 text-lg">{statement.content}</p>
              </div>

              <div>
                {/*<h3 className="text-sm font-medium text-gray-500 mb-2">Author Name</h3>*/}
                <p className="text-gray-800 text-m text-right px-10">
                  -{statement.metadata.stringAnnotations.author || 'N/A'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Role</h3>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${roleColors[statement.metadata.stringAnnotations.role as keyof typeof roleColors] || 'bg-gray-100 text-gray-800'}`}>
                    {roleLabels[statement.metadata.stringAnnotations.role as keyof typeof roleLabels] || statement.metadata.stringAnnotations.role}
                  </span>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Expiry Date</h3>
                  <p className="text-gray-800">
                    {statement.metadata.numericAnnotations.expiry 
                      ? new Date(statement.metadata.numericAnnotations.expiry).toLocaleDateString()
                      : 'N/A'
                    }
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Submitted On</h3>
                  <p className="text-gray-800">
                    {statement.metadata.numericAnnotations.timestamp 
                      ? new Date(statement.metadata.numericAnnotations.timestamp).toLocaleDateString()
                      : 'N/A'
                    }
                  </p>
                </div>

                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">Status</h3>
                  <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800`}>
                    Verified
                  </span>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Submitter Address</h3>
                <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg">
                  {statement.metadata.stringAnnotations.submitter_addr || statement.metadata.owner || 'N/A'}
                </p>
              </div>

              {statement.metadata.stringAnnotations.ipfs_hash && (
                <div>
                  <h3 className="text-sm font-medium text-gray-500 mb-2">IPFS Hash</h3>
                  <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg">
                    {statement.metadata.stringAnnotations.ipfs_hash}
                  </p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-medium text-gray-500 mb-2">Entity Key</h3>
                <p className="text-gray-800 font-mono text-sm break-all bg-gray-50 p-3 rounded-lg">
                  {statement.entityKey}
                </p>
              </div>

              <div className="pt-6 border-t border-gray-200">
                <button
                  onClick={onClose}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-8 rounded-lg transition-colors duration-200 w-full md:w-auto"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatementModal;